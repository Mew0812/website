import {start} from './server.mjs'
import {chromium,webkit} from 'playwright-core'
import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const review=process.argv.includes('--review')
const stamp=new Date().toLocaleString('sv-SE',{timeZone:'Asia/Tokyo'})
const id=process.env.STUDIO_TEST_ID=String(Date.now())
const out='review.local/runs/'+stamp.replace(' ','_').replaceAll(':','-')+'_JST_detail_'+id
if(review){fs.mkdirSync(out,{recursive:true});console.log(out)}
const db=new DatabaseSync('.studio.local/studio.sqlite',{readOnly:true})
const current=()=>db.prepare('SELECT id,doc FROM versions ORDER BY id DESC LIMIT 1').get()
const version=current()
const doc=JSON.parse(version.doc)
const server=await start(true,4198)
const base='http://127.0.0.1:4198/'
const widths=[320,375,390,430,759,760,768,1024,1159,1160,1280,1440,1920]
async function run(engine){
 const b=await engine.launch(engine===chromium?{channel:process.env.STUDIO_CHROMIUM||'msedge'}:fs.existsSync(engine.executablePath())?{}:{executablePath:process.env.LOCALAPPDATA+'/ms-playwright/webkit-2388/Playwright.exe'})
 try{
 const p=await b.newPage({reducedMotion:'reduce',viewport:{width:1440,height:960}})
 const errors=[]
 p.setDefaultTimeout(15000)
 p.on('pageerror',e=>errors.push(e.message))
 const f=p.frameLocator('#site')
 let settings=review?doc:{}
 await p.route('**/*',async route=>{
  const url=new URL(route.request().url())
  if(url.origin!==base.slice(0,-1))return route.abort()
  if(url.pathname!=='/api/session')return route.continue()
  const response=await route.fetch()
  return route.fulfill({response,json:{...await response.json(),doc:settings}})
 })
 const wait=(n=350)=>p.waitForTimeout(n)
 async function open(query=''){
  await p.goto(base+query,{timeout:60000})
  await f.locator('#latest .visual-card').first().waitFor({state:'attached'})
  await p.evaluate(()=>document.querySelector('#start').style.visibility='hidden')
  await wait(650)
 }
 const go=async route=>{
  await p.evaluate(h=>document.querySelector('#site').contentWindow.location.hash='#/'+h,route)
  await wait()
  if(route.includes('/'))await f.locator('.card-hero').waitFor()
 }
 const resize=async(width,height=920)=>{
  await p.setViewportSize({width,height})
  await wait(100)
  assert(await f.locator('html').evaluate(n=>n.scrollWidth<=n.clientWidth+1),'overflow '+width)
 }
 const shot=async(name,node=p)=>{
  await wait(400)
  await f.locator('body').evaluate(n=>n.ownerDocument.fonts.ready.then(()=>true))
  await f.locator('img:visible').evaluateAll(ns=>Promise.all(ns.map(n=>n.decode())))
  await node.screenshot({path:out+'/'+id+'-'+name+'.png',animations:'disabled',mask:name.startsWith('copy-')?[]:[f.locator('#group-contact .profile-row p:visible')],maskColor:'#dce6f2'})
 }
 const full=async(name,w)=>{
  await resize(w)
  await resize(w,await f.locator('body').evaluate(n=>n.scrollHeight))
  await f.locator('html').evaluate(n=>n.scrollTop=0)
  await shot(name+'-'+w)
 }
 await open()
 const links=await p.evaluate(()=>studio.entries.map(w=>[w.id,w.category+'/'+w.id]))
 assert.equal(links.length,8)
 if(review){
  for(const k of ['','all','apps','software','about','works']){
   await go(k)
   for(const w of [1440,390])await full(k||'home',w)
  }
  await go('all')
  for(const w of [1440,390]){
   await resize(w,2400)
   const todo=f.locator('#all [data-product=todo]:visible')
   if(await todo.count())await shot('todo-after-'+w,todo)
  }
  await go('')
  for(const w of [1440,390]){
   await resize(w,2900)
   await shot('latest-'+w,f.locator('#latest'))
   await shot('categories-'+w,f.locator('#categories'))
  }
 }else{
   for(const w of widths){
    await resize(w)
    const result=await f.locator('#latest .work-grid').evaluate(n=>{
     const rect=e=>e.getBoundingClientRect()
     const cats=[...n.ownerDocument.querySelectorAll('.category-card')].filter(e=>e.offsetHeight)
     const cols=getComputedStyle(n).gridTemplateColumns.split(' ').length
     const boxes=[...n.children].filter(e=>e.offsetHeight).map(rect)
     const texts=[...n.querySelectorAll('.work-copy p')].filter(e=>e.offsetHeight)
     return {cols,align:Math.abs(rect(cats[0]).left-boxes[0].left)<2&&(cols!==3||Math.abs(rect(cats[0]).width-boxes[0].width)<2),overlap:texts.some(t=>[...t.closest('.visual-card').querySelectorAll('[data-layer]')].some(e=>rect(e).right>rect(t).left&&rect(e).top<rect(t).bottom&&rect(e).bottom>rect(t).top))}
    })
    assert.equal(result.cols,w>=1160?3:w>=760?2:1)
    assert(result.align&&!result.overlap,w+JSON.stringify(result))
   }
   await go('all')
   assert.equal(await f.locator('#all .work-grid').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),2)
   settings=Object.fromEntries(links.slice(0,2).map(([key])=>['hide:work/'+key,true]))
   await open()
   assert.equal(await f.locator('#latest .work-card:visible').count(),6)
 }
 // Never send private contact values into clipboard tests.
 const address='review@example.com'
 settings={'text:about/email':{text:address,marks:[]},'share:about/email':true}
 await open()
 await go('about')
 const mail=f.locator('.profile-row[data-slot=email]')
 const copy=mail.locator('.email-copy')
 await mail.evaluate(n=>{
  const win=n.ownerDocument.defaultView
  Object.defineProperty(win.navigator,'clipboard',{value:{writeText:async value=>{win.copied=value}}})
 })
 for(const w of review?[1440,390]:widths) {
  await resize(w)
  if(!review)continue
  await shot('copy-before-'+w,mail)
  await copy.click()
  assert.equal(await copy.textContent(),'コピーしました')
  await shot('copy-after-'+w,mail)
  await wait(2050)
  assert.equal(await copy.textContent(),'コピー')
 }
 await copy.press('Enter')
 assert.equal(await mail.evaluate(n=>n.ownerDocument.defaultView.copied),address)
 await mail.evaluate(n=>n.ownerDocument.defaultView.navigator.clipboard.writeText=async()=>{throw Error()})
 await copy.click()
 assert.match(await copy.textContent(),/手動/)
 settings=review?doc:{}
 await open()
 for(const [key,route] of links){
  await go(route)
  assert(!/関連作品|下書き/.test(await f.locator('main').innerText()))
  assert.equal(await f.locator('.work-intro .detail-art').first().locator('img').count(),3)
  if(review){
   for(const w of [1440,390]){
    await full('detail-'+key,w)
    if(key==='macro-studio'){
     await shot('features-'+w,f.locator('.software-features'))
     await shot('timeline-'+w,f.locator('.detail-section:has(.release)'))
    }
   }
  }else{
   for(const w of widths){
    await resize(w)
    const phone=f.locator('.card-hero>.detail-art .device img')
    if(await phone.count())assert(await phone.evaluate(async n=>{await n.decode();return Math.abs(n.height-n.width*n.naturalHeight/n.naturalWidth)<2}),key+' '+w)
   }
   for(const toggle of [f.locator('.software-features details').first(),f.locator('.detail-section:has(.release)>details')]){
    if(await toggle.count()){
     for(const state of [true,false]){
      await toggle.locator('summary').click()
      assert.equal(await toggle.evaluate(n=>n.open),state)
     }
    }
   }
   await f.locator('.card-hero .zoom-image').click()
   await f.locator('.art-modal[open]').waitFor()
   await f.locator('.art-modal .lightbox-close').click()
  }
 }
 assert.deepEqual(errors,[])
 console.log(engine.name(),'OK')
 }finally{await b.close()}
}
try{
 await run(chromium)
 if(!review)await run(webkit)
 assert.deepEqual(current(),version)
 if(review){
  const commit=execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim()
  const files=fs.readdirSync(out)
  assert(files.every(name=>name.startsWith(id+'-')))
  fs.writeFileSync(out+'/review.md',stamp+' JST / '+commit+' / 編集版'+version.id+'\n'+fs.readFileSync('scripts/review-summary.txt','utf8')+'\n通常表示と複製環境の比較。連絡先はマスク。スマートフォン幅は実機ではありません。')
  fs.writeFileSync(out+'/READY.txt',commit+' '+files.length+' PNG')
 }
}finally{server.close();db.close()}
