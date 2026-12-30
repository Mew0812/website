import {start} from './server.mjs'
import {chromium} from 'playwright-core'
import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const id=process.env.STUDIO_TEST_ID=String(Date.now())
const stamp=new Date().toLocaleString('sv-SE',{timeZone:'Asia/Tokyo'})
const out='review.local/runs/'+stamp.replace(' ','_').replaceAll(':','-')+'_JST_space_'+id
fs.mkdirSync(out,{recursive:true})
console.log(out)
const db=new DatabaseSync('.studio.local/studio.sqlite',{readOnly:true})
const {doc,id:revision}=db.prepare('SELECT id,doc FROM versions ORDER BY id DESC LIMIT 1').get()
db.close()
// Never transfer profile values or user uploads to the capture browser.
const state=Object.fromEntries(Object.entries(JSON.parse(doc)).filter(([k,v])=>
 (/^hide:(work|category)\/[a-z-]+$/.test(k)&&v===true)||(/^chip:[a-z-]+$/.test(k)&&/^#[a-f0-9]{6}$/i.test(v))))
const server=await start(true)
try{
 const b=await chromium.launch({channel:process.env.STUDIO_CHROMIUM||'msedge'})
 try{
 const p=await b.newPage({viewport:{width:1440,height:940},reducedMotion:'reduce'})
 p.setDefaultTimeout(12000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const f=p.frameLocator('#site')
 const wait=(n=350)=>p.waitForTimeout(n)
 await p.goto('http://127.0.0.1:4191/#/all')
 const cards=f.locator('#all .visual-card:visible')
 await cards.first().waitFor()
 await wait()
 const links=await cards.evaluateAll(ns=>ns.map(n=>[n.dataset.product,n.querySelector('a').hash.slice(2)]))
 assert(links.length)
 const shot=async(name,node=p)=>{
  await node.screenshot({path:out+'/'+name+'.png',animations:'disabled'})
  console.log(name)
 }
 const go=async(route,width)=>{
  await p.setViewportSize({width,height:940})
  await p.evaluate(h=>document.querySelector('#site').contentWindow.location.hash='#/'+h,route)
  await wait()
 }
 const full=async(route,name,width)=>{
  await go(route,width)
  if(route.includes('/'))await f.locator('.detail-heading h1').waitFor()
  await p.setViewportSize({width,height:await f.locator('body').evaluate(n=>n.scrollHeight)})
  await wait(520)
  await f.locator('html').evaluate(n=>n.scrollTop=0)
  await f.locator('img:visible').evaluateAll(ns=>Promise.all(ns.map(n=>n.decode())))
  assert(await f.locator('html').evaluate(n=>n.scrollWidth<=n.clientWidth+1),name)
  await shot(name+'-'+width)
 }
 const set=async values=>{
  await p.evaluate(v=>studio.record(v,'確認用の表示'),values)
  await wait(950)
 }
 await p.evaluate(()=>document.querySelector('#start').style.visibility='hidden')
 await set(state)
 const visible=await cards.evaluateAll(ns=>ns.map(n=>n.dataset.product))
 assert.deepEqual(visible,links.filter(([k])=>!state['hide:work/'+k]).map(([k])=>k))
 for(const route of ['','all','apps','software'])for(const w of [1440,390])await full(route,'current-'+(route||'home'),w)
 if(process.argv.includes('--layout')){
  for(const count of [1,3,5]){
   await set(Object.fromEntries(links.slice(count).map(([id])=>['hide:work/'+id,true])))
   await full('all','count-'+count,1440)
   assert.equal(await cards.count(),count)
  }
  await set({})
  for(const w of [1440,390])await full('all','all',w)
 }else{
  await set({})
  for(const route of ['all','apps','software','games','skills','works','about'])await full(route,route,1440)
  for(const [k,route] of links)await full(route,'detail-'+k,1440)
  await full('all','all',390)
 }
 await go('all',1440)
 assert.equal(await cards.count(),links.length)
 for(const card of await cards.all())await shot('card-'+await card.getAttribute('data-product'),card)
 const main=cards.first().locator('[data-layer=main] img')
 await p.emulateMedia({reducedMotion:'no-preference'})
 await main.hover();await wait(800);await shot('hover')
 await p.evaluate(()=>document.querySelector('#start').style.visibility='')
 await p.click('#start')
 await main.hover();await wait()
 await f.locator('[title="カード調整"]').click()
 await p.mouse.move(1,1);await wait();await shot('editor')
 assert.deepEqual(errors,[])
 const before=process.env.STUDIO_LAYOUT_BASE
 if(process.argv.includes('--layout')&&before){
  for(const key of ['card-block-studio','card-macro-studio','card-model-studio','card-fitness','card-diet','current-all-1440','current-home-1440']){
   const pair=await Promise.all([before,out].map(async dir=>{
    const pic=sharp(dir+'/'+key+'.png')
    if(key==='current-home-1440'){
     const {height,width}=await pic.metadata()
     pic.extract({left:0,top:height-570,width,height:570})
    }
    return pic.png().toBuffer({resolveWithObject:true})
   }))
   const width=pair[0].info.width
   assert.equal(width,pair[1].info.width)
   await sharp({create:{width:width*2+16,height:Math.max(...pair.map(p=>p.info.height)),channels:3,background:'#f6f7fb'}})
    .composite(pair.map(({data},i)=>({input:data,top:0,left:i*(width+16)}))).png().toFile(out+'/compare-'+key+'.png')
  }
 }
 const commit=execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim()
 fs.writeFileSync(out+'/review.md',[stamp+' JST / '+commit+' / 編集版 '+revision,'複製環境、プロフィールは初期表示。',...links.map(([k])=>k+' '+(visible.includes(k)?'表示':'手動非表示')),'画像読み込み・詳細表示・横幅確認済み。Space 掲載は別途照合。'].join('\n'))
 fs.writeFileSync(out+'/READY.txt',commit+' local capture OK')
 }finally{await b.close()}
}finally{server.close()}
