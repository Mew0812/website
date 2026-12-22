const {buildSync} = require('esbuild')
const {chromium} = require('playwright-core')
const {execFileSync:run} = require('node:child_process')
const path = require('node:path')
const assert = require('node:assert/strict')

function demo(){
  const stores = ['中央ジム','駅前ジム','ホームジム'].map((name,i)=>({id:'s'+i,name}))
  const exercises = ['ベンチプレス','スクワット','ダンベルカール','ショルダープレス','ラットプルダウン','レッグプレス','チェストプレス','シーテッドロー','腕立て伏せ（自重）','腹筋（自重）'].map((name,i)=>({name,id:'ex'+i,recordingMode:i>=8?'reps':'strength'}))
  const workouts=[]
  exercises.forEach(({id},i)=>{
    for(let n=0;n<15;n++){
      const day=new Date()
      day.setDate(day.getDate()-5*(15-n)+2*(i%2))
      day.setHours(18,15+i*5,0,0)
      const weight=i>=8?0:[45,60,8,15,35,85,30,25][i]+Math.floor(n/4)*(i===2?1:2.5)
      workouts.push({id:id+'-'+n,exerciseId:id,date:day.toLocaleDateString('sv-SE'),trainedAt:+day,weight,reps:8+(n+i)%4,sets:2+n%2})
    }
  })
  return {version:9,stores,exercises,workouts,legacySettings:[],storeExercises:exercises.map(e=>({storeId:'s0',exerciseId:e.id}))}
}

module.exports=async function capture(source,out){
  // Bundle only the entry graph, without Vite config, env files or a running server.
  const bundle=buildSync({entryPoints:[path.join(source,'src/main.tsx')],bundle:true,write:false,
    outdir:out,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}})
  const files=new Map(bundle.outputFiles.map(f=>['/'+path.basename(f.path),f.contents]))
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const viewport={width:390,height:844}
    const ctx=await browser.newContext({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:3,
      timezoneId:'Asia/Tokyo',serviceWorkers:'block',offline:true,recordVideo:{dir:out,size:viewport}})
    const origin='https://demo.invalid'
    const blocked=[]
    await ctx.route('**/*',r=>{
      const url=new URL(r.request().url())
      if(url.origin===origin && url.pathname==='/')return r.fulfill({contentType:'text/html',headers:{
        'Content-Security-Policy':"default-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; form-action 'none'"},
        body:'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="/main.css"><div id="root"></div><script src="/main.js"></script></html>'})
      if(url.origin===origin && files.has(url.pathname))return r.fulfill({body:Buffer.from(files.get(url.pathname)),contentType:url.pathname.endsWith('.js')?'text/javascript':'text/css'})
      blocked.push(url.pathname)
      return r.abort()
    })
    const p=await ctx.newPage()
    p.on('pageerror',e=>console.error(e.message))
    p.setDefaultTimeout(4500)
    const wait=ms=>p.waitForTimeout(ms)
    const shot=async name=>{
      await p.evaluate(()=>document.fonts.ready)
      await p.waitForTimeout(650)
      await p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'})
      console.log(name)
      await wait(2200)
    }
    const tap=name=>p.getByRole('button',{name}).first().tap()
    const start=Date.now()
    await p.goto(origin)
    await p.locator('.store-grid:enabled').waitFor()
    await p.evaluate(data=>new Promise((resolve,reject)=>{
      const req=indexedDB.open('myfitness',1)
      req.onsuccess=()=>{
        const db=req.result,tx=db.transaction('data','readwrite')
        tx.objectStore('data').put(data,'main')
        tx.oncomplete=()=>{db.close();resolve()}
        tx.onabort=()=>reject(tx.error)
      }
      localStorage.setItem('myfitness-backup-reminder',data.workouts.at(-1).date.slice(0,7))
    }),demo())
    await p.reload()
    await p.getByText('中央ジム',{exact:true}).waitFor()
    const trim=(Date.now()-start)/1000
    await shot('home')
    await tap('中央ジム')
    await shot('select')
    await tap('ベンチプレス')
    await wait(1500)
    await p.getByLabel('重量 (kg)').fill('57.5')
    await wait(1000)
    await p.getByLabel('回数',{exact:true}).fill('10')
    for(let i=0;i<3;i++){await wait(650);await tap('セット数を増やす')}
    await p.getByLabel('回数',{exact:true}).blur()
    await shot('entry')
    await tap('＋ 記録を保存')
    await wait(2000)
    await p.getByLabel('成長グラフ').evaluate(el=>el.scrollIntoView({behavior:'smooth',block:'start'}))
    await wait(1100)
    await shot('chart')
    await tap('前の記録')
    await wait(1000)
    await shot('recent')
    await p.locator('.app').evaluate(el=>el.scrollTo({top:0,behavior:'smooth'}))
    await wait(900)
    const client=await ctx.newCDPSession(p)
    for(let i=0;i<12;i++){
      await client.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:5+i*19,y:245}]})
      await p.waitForTimeout(22)
    }
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await wait(800)
    await p.getByLabel('店舗を選択').selectOption('__settings__')
    await wait(1150)
    await tap('履歴')
    await shot('history')
    const duration=(Date.now()-start)/1000-trim
    await p.reload()
    await tap('中央ジム')
    await p.getByLabel('店舗を選択').selectOption('__settings__')
    await tap('種目の管理')
    await shot('manage')
    const video=p.video()
    await ctx.close()
    assert.deepEqual(blocked,[])
    run('ffmpeg',['-v','error','-i',await video.path(),'-ss',String(trim+0.25),'-t',String(duration-0.6),'-an','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'intro.mp4')])
  }finally{await browser.close()}
}
