import {appReview,ids} from './app-review.mjs'
import {start} from './server.mjs'
import {chromium,webkit} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'

const id=process.env.STUDIO_TEST_ID=String(Date.now())
const apps=process.argv.includes('--apps')
const review=apps||process.argv.includes('--review')
const out=review?'review.local/runs/'+new Date().toLocaleString('sv-SE',{timeZone:'Asia/Tokyo'}).replace(' ','_').replaceAll(':','-')+(apps?'_JST_apps_':'_JST_sections_')+id:'review.local/check-'+id
fs.mkdirSync(out,{recursive:true})
console.log(out)
const server=await start(true)
const errors=[]
const catalog=JSON.parse(fs.readFileSync('editor/stories.json'))
const origin='http://127.0.0.1:4191/'
async function check(engine){
 const chrome=engine===chromium
 const b=await engine.launch(chrome?{channel:process.env.STUDIO_CHROMIUM||'chrome'}:fs.existsSync(engine.executablePath())?{}:{executablePath:process.env.LOCALAPPDATA+'/ms-playwright/webkit-2388/Playwright.exe'})
 try{
 const p=await b.newPage({viewport:{width:1440,height:940}})
 p.setDefaultTimeout(7000)
 p.on('pageerror',err=>{console.error(err.message);errors.push(err.message)})
 const f=p.frameLocator('iframe')
 const wait=(n=230)=>p.waitForTimeout(n)
 const go=async page=>{await p.evaluate(h=>document.querySelector('iframe').contentWindow.location.hash='#/'+h,page);await wait(350)}
 const count=async n=>assert.equal(await f.locator('.category-card:visible').count(),n)
 const shot=async(name,node=p)=>{
  if(!chrome||apps&&['after-top','menu','header','category-edit','theme','icons','skills-edit','works-edit','all-categories'].includes(name))return
  await wait(420)
  const style=await p.addStyleTag({content:'#start{visibility:hidden!important}'})
  await node.screenshot({path:out+'/'+name+'.png',animations:'disabled'})
  await style.evaluate(n=>n.remove())
 }
 const full=async name=>{
  if(!chrome)return
  await p.evaluate(()=>{document.querySelector('#start').style.visibility='hidden'})
  const viewport=p.viewportSize()
  await p.setViewportSize({width:viewport.width,height:await f.locator('body').evaluate(n=>n.scrollHeight)})
  await wait(650)
  await f.locator('img:visible').evaluateAll(ns=>Promise.all(ns.map(n=>n.decode())))
  await shot(name)
  await p.setViewportSize(viewport)
  await p.evaluate(()=>{document.querySelector('#start').style.visibility=''})
 }
 await p.goto(origin)
 await f.locator('.category-card[data-gone]').first().waitFor({state:'attached'})
 await count(6)
 await wait(900)
 await shot('after-top')
 await full('home-pc')
 if(apps&&chrome){
  const n=f.locator('#categories')
  await n.evaluate(el=>el.querySelectorAll('img').forEach(i=>i.style.setProperty('filter','none','important')))
  await shot('icons-before',n)
  await n.evaluate(el=>el.querySelectorAll('img').forEach(i=>i.style.removeProperty('filter')))
 }
 await shot('after-cat',f.locator('#categories'))
 assert.equal(await f.locator('#category-title').innerText(),'カテゴリー')
 await f.locator('.motion-switch').click()
 assert.equal(await f.locator('.studio').getAttribute('data-motion'),'false')
 await f.locator('.work-menu summary').click()
 await shot('header')
 await f.locator('.work-menu a[href="#/software"]').click()
 await f.locator('.page-banner[data-theme=software]').waitFor()
 await go('')
 await p.setViewportSize({width:390,height:844})
 await f.locator('.hero').waitFor()
 await full('home-mobile')
 await f.locator('.menu-switch').click()
 await f.locator('.work-menu summary').click()
 await shot('menu')
 await f.locator('.menu-switch').click()
 await p.setViewportSize({width:1440,height:940})
 for(const [page,total] of [['skills',11],['works',0],['games',0]]){
  await go(page)
  assert.equal(await f.locator('.story').count(),total)
  await full(page)
  if(page==='works')assert.equal(await f.locator('.orders h1').innerText(),'受注実績')
  if(total){
   await f.locator('.story-link[data-work="macro-studio"]').first().click()
   await f.locator('.detail-heading').waitFor()
   await go(page)
  }
 }
 if(apps){
  for(const [page,total] of [['all',8],['apps',4],['software',4]]){
   await go(page)
   assert.equal(await f.locator('.work-card').count(),total)
   await full(page)
  }
  for(const id of ids){
   await go('apps/'+id)
   await f.locator('.detail-heading').waitFor()
   assert.equal(await f.locator('video,.intro-player,.detail-heading a').count(),0)
   await full(id+'-pc')
   await p.setViewportSize({width:390,height:844})
   await wait()
   await full(id+'-mobile')
   await p.setViewportSize({width:1440,height:940})
  }
 }
 for(const page of ['skills','works','games','']){
  await go(page)
  for(const width of [1920,1440,1280,1024,768,430,390,375,320]){
   await p.setViewportSize({width,height:900});await wait(55)
   assert(await f.locator('html').evaluate(n=>n.scrollWidth<=innerWidth+1),engine.name()+width+page)
   if(!page)for(let i=3;i<=8;i++){
    await p.evaluate(n=>{
     const next={'auto:games':true}
     if(n===3)next['hide:category/software']=true
     if(n<=4)next['hide:category/skills']=true
     for(const id of ['games','art','movies'].slice(0,Math.max(0,n-5)))next['always:'+id]=true
     studio.record(next,'表示数の確認')
    },i)
    await count(i)
    assert(await f.locator('.category-card:visible').evaluateAll(nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1&&n.getBoundingClientRect().right<=innerWidth+1)))
   }
  }
 }
 await p.setViewportSize({width:1440,height:940})
 await shot('all-categories',f.locator('#categories'))
 await p.evaluate(()=>studio.record({},'初期状態'))
 await p.click('#start')
 await count(8)
 const icon=f.locator('.category-card[data-theme=games] img')
 await icon.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}))
 await icon.hover()
 await wait()
 const handle=f.locator('#studio-tools button[title="カテゴリーを移動"]')
 const from=await handle.boundingBox()
 const to=await f.locator('.category-card').first().boundingBox()
 assert(from&&to)
 await p.mouse.move(from.x+8,from.y+8)
 await p.mouse.down()
 await p.mouse.move(to.x+80,to.y+80,{steps:16})
 await p.mouse.up()
 await p.waitForFunction(()=>studio.doc['order:categories']?.[0]==='games')
 await p.click('#undo')
 await p.click('#sections')
 const select=p.locator('#body select')
 await select.first().selectOption('games')
 await shot('category-edit')
 await select.nth(1).selectOption('auto');await select.nth(1).selectOption('always')
 await p.locator('.swatch').nth(5).click()
 assert.equal(await f.locator('[data-theme=games]').first().evaluate(n=>n.style.getPropertyValue('--chip')),'#e7d9ff')
 await shot('theme')
 await p.click('#close')
 await icon.click()
 await p.getByText('画像ライブラリ・候補',{exact:true}).click()
 await select.first().selectOption({label:'カテゴリー'})
 await shot('icons')
 await p.locator('.tiles img[alt="skills.webp"]').click()
 await p.getByText('この画像を使う',{exact:true}).click()
 await p.getByText('変更を反映',{exact:true}).click()
 await p.waitForFunction(()=>!!studio.doc['pic:category/games'])
 await p.click('#exit');await p.locator('#start').waitFor()
 await count(6)
 await p.click('#start')
 for(const page of ['skills','works']){
  await go(page)
  if(page==='works'){
   await f.locator('#jobs button').first().click()
   await f.locator('[name=title]').fill('複製環境の項目')
   await f.locator('.job-form .primary').click()
   const job=f.locator('.job')
   await job.getByText('表示する',{exact:true}).click()
   await job.getByText('非表示にする').click()
   p.once('dialog',dialog=>dialog.accept())
   await job.getByText('削除',{exact:true}).click()
   await job.waitFor({state:'detached'})
   await p.click('#undo')
   await job.waitFor()
   assert.equal(await job.locator('h2').innerText(),'複製環境の項目')
   continue
  }
  await f.locator('.story h2').first().click()
  await p.click('#sections')
  await shot(page+'-edit')
  const size=await f.locator('.story').count()
  await p.locator('#body .primary').click()
  await f.locator('.story').nth(size).waitFor()
  const heading=f.locator('.story h2').last()
  await f.locator('.story').nth(size).locator('h2[data-field]').waitFor()
  await heading.click()
  await heading.fill('複製環境の項目')
  await heading.press('Control+Enter')
  await p.waitForFunction(k=>studio.doc[k]?.text==='複製環境の項目',await heading.getAttribute('data-field'))
  await p.click('#sections')
  await p.getByRole('button',{name:'削除',exact:true}).last().click()
  await f.locator('.story').nth(size).waitFor({state:'detached'})
  await p.click('#sections')
  await p.getByRole('button',{name:'復元',exact:true}).last().click()
  await f.locator('.story').nth(size).waitFor()
  await f.locator('.story').nth(size).locator('h2[data-field]').waitFor()
  assert.equal(await heading.textContent(),'複製環境の項目')
 }
 await p.evaluate(()=>studio.record({},'試験の終了'))
 await p.waitForFunction(()=>document.querySelector('#status').textContent==='保存済み')
 console.log(engine.name(),'9 widths, 3-8 cards, menus, links, colors, icons, add/delete/restore OK')
 }finally{await b.close()}
}
try{
 for(const engine of [chromium,webkit])await check(engine)
 assert.deepEqual(errors,[])
 for(const file of fs.readdirSync('dist/assets').filter(n=>n.endsWith('.js'))){
  const js=fs.readFileSync('dist/assets/'+file,'utf8')
  for(const item of catalog.filter(s=>s.publication==='draft'))assert(!js.includes(item.intro))
  assert(!/studio.sqlite|My ?Todo|My ?[Hh]abit|My ?Diet|My Fitness|Macro Studio|Video Studio|Block Studio|Model Studio/.test(js))
 }
 if(review){
  if(apps)await appReview(out,catalog,execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim())
  else {
  for(const name of ['games','skills','works'])fs.copyFileSync('public/media/icons/'+name+'.webp',out+'/'+name+'.webp')
  for(const part of ['cat','top']){
   const images=await Promise.all(['review.local/old-'+part+'.png',out+'/after-'+part+'.png'].map(src=>sharp(src).resize(1100).png().toBuffer({resolveWithObject:true})))
   await sharp({create:{width:2200,height:Math.max(...images.map(i=>i.info.height)),channels:3,background:'white'}}).composite(images.map((i,j)=>({input:i.data,top:0,left:j*1100}))).png().toFile(out+'/compare-'+part+'.png')
  }
  const commit=execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim()
  const copy=catalog.map(s=>'### '+s.title+'\n\n'+[s.classification,s.period,s.intro,s.action,s.result,s.tools].filter(Boolean).join('\n\n')).join('\n\n')
  fs.writeFileSync(out+'/review.md','# カテゴリーと編集の確認\n\n'+commit+'\n\n'+fs.readFileSync('scripts/review-summary.txt','utf8')+'\n\n比較画像は左が変更前、右が変更後です。\n\n## 掲載候補（下書き）\n\n'+copy)
  fs.writeFileSync(out+'/READY.txt',commit+' OK')
  }
 }
}finally{server.close()}
