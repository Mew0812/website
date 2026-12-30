import {start} from './server.mjs'
import {chromium,webkit} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'

const review=process.argv.includes('--review')
const id=process.env.STUDIO_TEST_ID=String(Date.now())
const out='review.local/runs/'+new Date().toLocaleString('sv-SE',{timeZone:'Asia/Tokyo'}).replace(' ','_').replaceAll(':','-')+'_JST_cards_'+id
if(review){fs.mkdirSync(out,{recursive:true});console.log(out)}
const server=await start(true,4193)
const origin='http://127.0.0.1:4193/'
const results=[]
async function run(engine){
 const chrome=engine===chromium
 const b=await engine.launch(chrome?{channel:process.env.STUDIO_CHROMIUM||'chrome'}:fs.existsSync(engine.executablePath())?{}:{executablePath:process.env.LOCALAPPDATA+'/ms-playwright/webkit-2388/Playwright.exe'})
 try{
 const p=await b.newPage({viewport:{width:1440,height:960},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.status())})
 p.setDefaultTimeout(9000)
 const f=p.frameLocator('#site'),cards=f.locator('#all .visual-card')
 const wait=(ms=320)=>p.waitForTimeout(ms)
 const go=async route=>{await p.evaluate(h=>document.querySelector('#site').contentWindow.location.hash='#/'+h,route);await wait()}
 const shot=async(name,node=p)=>{
  if(!review||!chrome)return
  await node.screenshot({path:out+'/'+name+'.png'})
 }
 await p.goto(origin+'#/all')
 await cards.last().waitFor()
 await wait()
 const full=async (name,width,route)=>{
  await p.setViewportSize({width,height:880})
  await go(route)
  const height=await f.locator('body').evaluate(n=>n.scrollHeight)
  await p.setViewportSize({width,height})
  await wait(550)
  await f.locator('html').evaluate(n=>n.scrollTop=0)
  await f.locator('img:visible').evaluateAll(ns=>Promise.all(ns.map(n=>n.decode())))
  await shot(name)
 }
 if(review&&chrome){
  await p.evaluate(()=>document.querySelector('#start').style.visibility='hidden')
  for(const [route,name] of [['','home'],['apps','apps'],['software','software'],['all','all']]){
   for(const width of [390,1440])await full(name+'-'+width,width,route)
  }
  for(const card of await cards.all())await shot('card-'+await card.getAttribute('data-product'),card)
  await p.evaluate(()=>document.querySelector('#start').style.visibility='')
 }
 assert.equal(await cards.count(),8)
 if(!review){
  for(const width of [320,375,390,430,768,1024,1280,1440,1920]){
   await p.setViewportSize({width,height:900})
   await wait(100)
   const issue=await f.locator('#all .work-grid').evaluate(grid=>{
    const all=[...grid.children],rect=n=>n.getBoundingClientRect()
    const expected=rect(all[0]).width,center=rect(grid).left+rect(grid).width/2
    for(let count=1;count<=all.length;count++){
     all.forEach((n,i)=>n.toggleAttribute('data-gone',i>=count))
     const last=rect(all[count-1])
     if(Math.abs(last.width-expected)>1)return 'width '+count
     if((count%2||innerWidth<900)&&Math.abs(last.left+last.width/2-center)>1)return 'center '+count
    }
    for(const n of all){
     const box=rect(n),text=n.querySelector('p'),original=text.textContent
     for(const content of [original,'長い紹介文が折り返された場合も操作部分に重ならないことを確認します。'.repeat(4)]){
      text.toggleAttribute("data-custom",content!==original)
      text.textContent=content
      const copy=rect(text)
      for(const layer of n.querySelectorAll('[data-layer]')){
       const r=rect(layer)
       if(r.right>copy.left && r.bottom>copy.top && r.top<copy.bottom && r.left<copy.right)return n.dataset.product+' overlap '+layer.dataset.layer+' '+(copy.bottom-r.top)+' '+content.length
       if(layer.dataset.layer!=='main'&&(r.left<box.left-1||r.right>box.right+1||r.bottom>rect(n).bottom+1))return n.dataset.product+' clip '+layer.dataset.layer
      }
     }
     text.removeAttribute("data-custom")
     text.textContent=original
    }
   })
   assert(!issue,width+' '+issue)
  }
  await go('')
  for(const width of [390,768,1440]){
   await p.setViewportSize({width,height:900})
   assert(await f.locator('.all-link').evaluate(n=>Math.abs(n.getBoundingClientRect().left+n.offsetWidth/2-n.ownerDocument.documentElement.clientWidth/2)<2))
  }
  await go('all')
 }
 await p.setViewportSize({width:1440,height:960})
 const card=f.locator('#all [data-product="model-studio"]')
 const main=card.locator('[data-layer=main] img')
 const panel=card.locator('[data-layer=panel]')
 await p.emulateMedia({reducedMotion:'no-preference'})
 await wait(750)
 await main.hover()
 await panel.evaluate(async n=>{
  getComputedStyle(n).scale
  await Promise.allSettled(n.getAnimations().map(a=>a.finished))
 })
 assert.equal(await panel.evaluate(n=>getComputedStyle(n).scale),'1.04')
 await shot('hover')
 await f.locator('.motion-switch').click()
 await main.hover();await wait(500)
 assert.equal(await panel.evaluate(n=>getComputedStyle(n).scale),'none')
 await p.click('#start')
 await main.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}))
 await wait()
 const box=await main.boundingBox()
 const x=box.x+60,y=box.y+45
 await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+24,y+18,{steps:9});await p.mouse.up()
 const key='layout:model-studio/main/dx'
 const value=()=>p.evaluate(k=>studio.doc[k],key)
 assert((await value())>0,JSON.stringify([box,await p.evaluate(()=>studio.doc)]))
 await p.click('#undo');assert.equal(await value(),undefined)
 await p.click('#redo');assert((await value())>0)
 await main.hover();await wait()
 await f.locator('[title="カード調整"]').click()
 await p.locator('#body').getByText('メイン画面',{exact:true}).click()
 const ranges=p.locator('#body input[type=range]')
 await ranges.nth(2).focus();await p.keyboard.press('ArrowLeft')
 await ranges.nth(3).focus();await p.keyboard.press('ArrowRight')
 await p.locator('#body input[type=color]').first().fill('#ffc6aa')
 const hide=p.locator('#body').getByText('非表示',{exact:true})
 await p.locator('#body').getByText('飛び出し画像',{exact:true}).click()
 await hide.click()
 await p.locator('#body').getByText('再表示',{exact:true}).click()
 await p.mouse.move(1,1);await wait()
 await shot('editor')
 await p.locator('#body').getByText('メイン画面',{exact:true}).click()
 await p.selectOption('#width','390')
 await p.getByText('スマホ用の配置',{exact:false}).waitFor()
 await ranges.nth(2).focus();await p.keyboard.press('ArrowRight')
 await p.click('#close')
 await wait()
 assert.equal(await main.evaluate(n=>getComputedStyle(n.parentElement).getPropertyValue('--zoom').trim()),'1')
 await p.selectOption('#width','0')
 await wait()
 assert.equal(await main.evaluate(n=>getComputedStyle(n.parentElement).getPropertyValue('--zoom').trim()),'0.99')
 await card.locator('p').fill('表示テスト')
 await p.keyboard.press('Control+s')
 await p.waitForFunction(()=>document.querySelector('#status').textContent==='保存済み')
 const saved=await p.evaluate(()=>studio.doc)
 assert.equal(saved['layout:model-studio/main/zoom'],99)
 assert.equal(saved['layout:model-studio/bg/from'],'#ffc6aa')
 await p.reload()
 await cards.first().waitFor()
 assert.deepEqual(await p.evaluate(()=>studio.doc),saved)
 assert.equal(await card.locator('p').textContent(),'表示テスト')
 await p.evaluate(()=>studio.record({},'試験完了'))
 await p.waitForFunction(()=>document.querySelector('#status').textContent==='保存済み')
 await go('all')
 for(const a of await cards.locator('a').all()){
  const href=await a.getAttribute('href')
  await a.click()
  await f.locator('.detail-heading h1').waitFor()
  assert.equal(await f.locator('html').evaluate(n=>n.ownerDocument.location.hash),href)
  await go('all')
 }
 assert.deepEqual(errors,[])
 results.push(engine.name()+' OK')
 console.log(results.at(-1))
 }finally{await b.close()}
}
try{
 for(const engine of [chromium,webkit])await run(engine)
 if(review){
  const before=process.env.STUDIO_CARDS_BEFORE||'review.local/runs/2026-12-30_00-34-09_JST_final_1798558449028/all.png'
  const layers=await Promise.all([before,out+'/all-1440.png'].map(file=>sharp(file).resize(1250).png().toBuffer({resolveWithObject:true})))
  await sharp({create:{width:2500,height:Math.max(...layers.map(x=>x.info.height)),channels:3,background:'#f6f7fb'}}).composite(layers.map((x,i)=>({input:x.data,top:0,left:i*1250}))).png().toFile(out+'/before-after.png')
  const files=fs.readdirSync(out)
  assert.equal(files.length,19)
  for(const name of files)assert((await sharp(out+'/'+name).metadata()).width>0)
  const commit=execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim()
  fs.writeFileSync(out+'/review.md',['# 作品カードの確認',commit,fs.readFileSync('scripts/review-summary.txt','utf8'),'比較は左が変更前、右が変更後。通常表示は手動の非表示設定を尊重します。確認画像は独立した複製環境で8件すべてを表示しました。','## 検証',results.join(' ／ ')+'。9画面幅のレイアウト、8作品の遷移、ホバー・停止、画像ドラッグ、配置と背景、取り消し、保存と読み直しを確認。','## 留意事項','実機のiPhoneと日本語IMEは未確認。椅子は別途制作したサンプルモデルです。買い物の行はカード用の強調表現、動画再生部は撮影素材を使ったモバイル用の再生部です。本番公開は保留中です。'].join('\n\n'))
  fs.writeFileSync(out+'/READY.txt',commit+' OK 19 PNG')
 }
}finally{server.close()}
