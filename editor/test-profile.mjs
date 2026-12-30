import {start} from './server.mjs'
import {chromium,webkit} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'

const id=process.env.STUDIO_TEST_ID=String(Date.now())
const finalCheck=process.argv.includes('--final')
const review=process.argv.includes('--review')
const out=review?'review.local/runs/'+new Date().toLocaleString('sv-SE',{timeZone:'Asia/Tokyo'}).replace(' ','_').replaceAll(':','-')+(finalCheck?'_JST_final_':'_JST_profile_')+id:'review.local/check-'+id
fs.mkdirSync(out,{recursive:true})
console.log(out)
let server=await start(true)
const errors=[]
const origin='http://127.0.0.1:4191/'
async function check(engine){
 const chrome=engine===chromium
 const b=await engine.launch(chrome?{channel:process.env.STUDIO_CHROMIUM||'chrome'}:fs.existsSync(engine.executablePath())?{}:{executablePath:process.env.LOCALAPPDATA+'/ms-playwright/webkit-2388/Playwright.exe'})
 try{
 const p=await b.newPage({reducedMotion:"reduce",viewport:{width:1440,height:940}})
 p.setDefaultTimeout(7000)
 p.on('pageerror',err=>{console.error(err.message);errors.push(err.message)})
 const f=p.frameLocator('iframe')
 const wait=(n=230)=>p.waitForTimeout(n)
 const go=async page=>{await p.evaluate(h=>document.querySelector('iframe').contentWindow.location.hash='#/'+h,page);await wait(210)}
 const shot=async(name,node=p)=>{
  if(!chrome||!review)return
  await wait(420)
  const style=await p.addStyleTag({content:'#start{visibility:hidden!important}'})
  await node.screenshot({path:out+'/'+name+'.png',animations:'disabled'})
  await style.evaluate(n=>n.remove())
 }
 const full=async name=>{
  if(!chrome||!review)return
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
 if(finalCheck){
  console.log(engine.name(),'home DOM ms',await f.locator('main').evaluate(n=>Math.round(n.ownerDocument.defaultView.performance.now())))
  const grid=f.locator('#categories')
  for(const style of ['A','B','old','C']){
   await p.click('#start');await p.click('#sections')
   await p.getByText((style==='old'?'旧アイコン':style)+'に統一',{exact:true}).click()
   if(style==='C')await shot('icon-picker')
   await p.click('#close');await p.click('#exit')
   await p.locator('#start').waitFor()
   await p.mouse.move(1,1)
   const urls=await grid.locator('img:visible').evaluateAll(async ns=>{await Promise.all(ns.map(n=>n.decode()));return ns.map(n=>n.src)})
   assert.equal(urls.length,6)
   assert(urls.every(x=>x.includes(({old:'/studio/',C:'/media/icons/'})[style]||'/icons/'+style+'/')))
   await shot('cards-'+style,grid)
  }
  await p.click('#start');await p.click('#sections')
  await p.locator('.icon-choices button').first().click()
  await p.click('#close')
  const src=()=>grid.locator('[data-theme=apps] img').getAttribute('src')
  assert.equal(await src(),'/icons/A/apps.webp')
  await p.click('#undo');assert.equal(await src(),'/site/media/icons/apps.webp')
  await p.click('#redo');assert.equal(await src(),'/icons/A/apps.webp')
  await p.click('#undo');await p.click('#exit');await p.locator('#start').waitFor()
  await f.locator('html').evaluate(n=>n.scrollTop=0)
 }
 const size=async width=>{await p.setViewportSize({width,height:width<768?844:940});await wait(80)}
 const rows=f.locator('.profile-row')
 const item=key=>f.locator('.profile-row[data-slot="'+key+'"] p')
 const saved=()=>p.waitForFunction(()=>document.querySelector('#status').textContent==='保存済み')
 const details=(await p.evaluate(()=>studio.entries.map(w=>w.category+'/'+w.id)))
 assert.equal(details.length,8)
 for(const page of ['', 'all','apps','software','games','skills','works',...details,'about']){
  await go(page)
  if(finalCheck&&page==='works'){
   await f.locator('.game-soon').waitFor()
   assert.equal(await f.locator('.story').count(),0)
  }
  const content=await f.locator('main').evaluate(n=>[n.innerText,n.ownerDocument.title,...Array.from(n.querySelectorAll('img'),i=>i.alt),n.ownerDocument.querySelector('meta[property="og:title"]')?.content].join(' '))
  assert(!/MyTodo|Myhabit|MyDiet|前の作品|次の作品|使用技術|使用したAI/i.test(content),page)
  if(page==='apps')for(const title of ['My Todo','My Habit','My Diet','My Fitness'])assert(content.includes(title))
  if(page.includes('/'))assert(await f.locator('.detail-heading').count())
  for(const width of [320,375,390,430,768,1024,1280,1440,1920]){
   await size(width)
   const issue=await f.locator('html').evaluate(n=>{
    if(n.scrollWidth>n.clientWidth+1)return 'overflow'
    const lines=new Map()
    for(const card of n.querySelectorAll('.work-card')){
     if(!card.offsetHeight)continue
     if(card.querySelector('time,.work-meta,.tag'))return 'metadata'
     if(card.classList.contains('visual-card')){
      const copy=card.querySelector('.work-copy p').getBoundingClientRect()
      const title=card.querySelector('h3').getBoundingClientRect()
      const icon=card.querySelector('[data-layer=object]').getBoundingClientRect()
      if(copy.bottom>icon.top+1||title.right>card.getBoundingClientRect().right+1)return card.dataset.product+' text overlap'
      if(card.closest('#all')&&getComputedStyle(card.parentElement).gridTemplateColumns.split(' ').length!==(innerWidth>=900?2:1))return 'column count'
      continue
     }
     const pos=['.work-cover','h3','.work-copy p'].map(s=>card.querySelector(s).getBoundingClientRect().top-card.getBoundingClientRect().top)
     pos.push(card.offsetHeight,card.querySelector('.work-cover').offsetHeight)
     const old=lines.get(card.offsetTop)
     if(old&&old.some((a,i)=>Math.abs(a-pos[i])>1))return [old,pos]
     lines.set(card.offsetTop,pos)
    }
   })
   assert(!issue,JSON.stringify({page,width,issue}))
   if(width===1440&&['','all','apps','software','skills','works','apps/todo','about'].includes(page))await full(page==='apps/todo'?'todo-pc':page==='about'?'profile-empty':page||'home-pc')
   if(finalCheck&&width===1440&&page==='games')await full('games')
   if(finalCheck&&width===390&&['works','software/macro-studio'].includes(page))await full(page.split('/').pop()+'-mobile')
   if(width===390&&!page)await full('home-mobile')
  }
 }
 assert.equal(await rows.count(),0)
 await size(1440)
 await p.click('#start')
 await item('name').waitFor()
 assert.equal(await rows.count(),21)
 assert((await item('name').evaluate(n=>getComputedStyle(n,'::before').content)).includes('クリックして活動名'))
 await shot('profile-edit')
 const manage=f.locator('#group-personal .profile-action')
 await manage.click()
 await shot('profile-add')
 await p.fill('[placeholder="新しい項目の名前"]','追加項目')
 await p.getByText('追加して入力',{exact:true}).click()
 const extra=f.locator('#group-personal .profile-row').last().locator('p')
 await extra.fill('レイアウト確認')
 await manage.click()
 const last=p.locator('#body section').last()
 await last.getByText('削除',{exact:true}).click()
 assert.equal(await rows.count(),21)
 await last.getByText('復元',{exact:true}).click()
 await p.click('#close')
 assert.equal(await extra.textContent(),'レイアウト確認')
 const renamed=f.locator('[data-slot=name] h3')
 await renamed.fill('見出し確認')
 await p.keyboard.press('Control+s');await saved()
 assert.equal(await renamed.textContent(),'見出し確認')
 await item('name').fill('表示テスト')
 await item('line').fill('   ')
 await item('profile').fill('改行の確認')
 await p.keyboard.press('Enter')
 await p.keyboard.insertText('2行目')
 await item('activity').fill('項目の表示確認')
 await p.keyboard.press('Control+Enter');await wait()
 await item('profile').evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}))
 await item('profile').hover();await wait()
 const handle=f.locator('#studio-tools button[title="プロフィール項目を移動"]')
 await handle.waitFor()
 const a=await handle.boundingBox(),z=await item('name').boundingBox()
 await p.mouse.move(a.x+8,a.y+8);await p.mouse.down()
 await p.mouse.move(z.x+30,z.y+3,{steps:16});await p.mouse.up()
 await wait()
 assert.equal(await rows.first().getAttribute('data-slot'),'profile')
 await p.click('#preview');await wait()
 assert.equal(await rows.count(),4)
 assert.equal(await item('profile').textContent(),'改行の確認\n2行目')
 await f.locator('html').evaluate(n=>n.scrollTop=0)
 await full('profile-example')
 await size(390);await full('profile-mobile')
 await saved()
 await p.goto('about:blank')
 await new Promise(resolve=>server.close(resolve))
 server=await start(true)
 await size(1440)
 await p.goto(origin+'?edit=profile#/about')
 await item('email').waitFor()
 assert.equal(await item('name').textContent(),'表示テスト')
 assert.equal(await rows.first().getAttribute('data-slot'),'profile')
 await item('email').fill('非公開試験')
 await p.click('#exit');await wait()
 assert.equal(await f.locator('#group-contact').count(),0)
 await p.click('#start')
 await f.locator('[data-slot=email] input').check()
 await p.click('#exit');await wait()
 assert.equal(await item('email').textContent(),'非公開試験')
 assert(!await p.evaluate(()=>JSON.stringify(studio.doc).includes('クリックして活動名')))
 await p.evaluate(()=>studio.record({},'終了'));await saved()
 console.log(engine.name(),'9 widths, cards, names, profile, add/restore, drag, restart, contact OK')
 }finally{await b.close()}
}
try{
 for(const engine of [chromium,webkit])await check(engine)
 assert.deepEqual(errors,[])
 for(const file of fs.readdirSync('dist/assets').filter(n=>n.endsWith('.js'))){
  assert(!/X-Session|api\/session|studio\.sqlite|[a-z]:[\\/]+users[\\/]|access_token|api[_-]?key|非公開試験|表示テスト|クリックして活動名|My Todo|Macro Studio/.test(fs.readFileSync('dist/assets/'+file,'utf8')))
 }
 if(review&&!finalCheck)await report()
}finally{await new Promise(resolve=>server.close(resolve))}
if(finalCheck&&review){
 const {finalReport}=await import('./final-report.mjs')
 await finalReport(out)
}

async function report(){
 const before=process.env.STUDIO_BEFORE_DIR||'review.local/runs/2026-12-29_23-37-08_JST_apps_1798555028890'
 for(const key of ['all','todo-pc']){
  const images=await Promise.all([before,out].map(dir=>sharp(dir+'/'+key+'.png').resize(1100).png().toBuffer({resolveWithObject:true})))
  await sharp({create:{width:2200,height:Math.max(...images.map(i=>i.info.height)),channels:3,background:'white'}})
   .composite(images.map((i,j)=>({input:i.data,top:0,left:j*1100}))).png().toFile(out+'/compare-'+key+'.png')
 }
 const commit=execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim()
 const count=fs.readdirSync(out).filter(n=>n.endsWith('.png')).length
 assert.equal(count,15)
 const summary=fs.readFileSync('scripts/review-summary.txt','utf8')
 fs.writeFileSync(out+'/review.md','# 作品カードとプロフィールの確認\n\n'+commit+' ／ 静止画 '+count+'枚。比較は左が変更前、右が変更後。\n\n'+summary+'\n## 動作検証\n\nChromium・WebKit の320、375、390、430、768、1024、1440、1920pxでホーム、一覧、8作品の詳細、ゲーム、スキル、実績、プロフィールを確認。カード位置と横幅、編集での追加・削除・復元・改行・並び替え、自動保存と再起動、連絡先の掲載切替、本番出力への混入チェックに合格。\n\n## 未確認事項\n\n入力例はテスト専用。実機の日本語IMEとiPhone Safariは未確認です。本番公開は保留中です。')
 fs.writeFileSync(out+'/READY.txt',commit+' OK '+count+' PNG')
}
