import { start } from './server.mjs'
import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'

for(const engine of [chromium,webkit]){
 const id=process.env.STUDIO_TEST_ID=String(Date.now())
 let server=await start(true,4196)
 const origin='http://127.0.0.1:4196/#/works'
 const browser=await engine.launch(engine===chromium?{channel:process.env.STUDIO_CHROMIUM||'msedge'}:
  fs.existsSync(engine.executablePath())?{}:{executablePath:process.env.LOCALAPPDATA+'/ms-playwright/webkit-2388/Playwright.exe'})
 try{
  const p=await browser.newPage({viewport:{width:1440,height:960}})
  p.setDefaultTimeout(10000)
  p.on('pageerror',e=>console.error(e))
  const f=p.frameLocator('#site'), cards=f.locator('.job'), form=p.locator('.job-form')
  const add=()=>f.getByText('＋ 実績を追加',{exact:true}).click()
  const save=async()=>{
   await form.locator('.primary').click()
   await form.waitFor({state:'detached'})
   await p.waitForFunction(()=>document.querySelector('#status').textContent==='保存済み')
  }
  await p.goto(origin)
  await f.locator('.orders').waitFor()
  assert.equal(await cards.count(),0)
  await p.click('#start')
  await add()
  await form.getByText('キャンセル').click()
  await add()
  await form.locator('[name=title]').fill('検証専用')
  await save()
  await p.click('#exit');await p.locator('#start').waitFor()
  assert.equal(await cards.count(),0)
  await p.click('#start')
  await cards.first().getByText('表示する',{exact:true}).click()
  await p.click('#exit');await p.locator('#start').waitFor()
  assert.equal(await cards.first().innerText(),'検証専用')
  await p.click('#start')
  await cards.first().getByText('複製',{exact:true}).click()
  assert(!await form.locator('[type=checkbox]').isChecked())
  await form.locator('[name=title]').fill('画像付き')
  await form.locator('[name=received]').fill('2026-01-05')
  await form.locator('[type=file]').setInputFiles(['public/media/icons/apps.webp','public/media/icons/works.webp'])
  await form.locator('img').nth(1).waitFor()
  const second=await form.locator('img').last().getAttribute('src')
  await form.getByText('↑').last().click()
  await form.locator('[type=checkbox]').check()
  await save()
  assert.equal(await cards.first().locator('img').first().getAttribute('src'),second)
  assert.match(await cards.first().innerText(),/2026,01,05/)
  await cards.first().getByText('編集',{exact:true}).click()
  await form.getByText('削除',{exact:true}).last().click()
  await form.locator('[name=action]').fill('作業内容'.repeat(90))
  await save()
  assert.equal(await cards.locator('img').count(),1)
  await add()
  await form.locator('[name=title]').fill('長い実績名'.repeat(16))
  await form.locator('[name=delivered]').fill('2026-12-10')
  await form.locator('[type=checkbox]').check()
  await save()
  assert.equal(await cards.count(),3)
  const title=cards.first().locator('h2')
  await title.fill('直接編集')
  await title.press('Control+Enter')
  await cards.first().getByText('下へ').click()
  await p.click('#save')
  await p.waitForFunction(()=>document.querySelector('#status').textContent==='保存済み')
  await p.click('#settings')
  await p.getByText('手動バックアップ',{exact:true}).click()
  await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('バックアップを履歴'))
  const snapshot=await p.evaluate(()=>studio.doc)
  await p.goto('about:blank')
  await new Promise(resolve=>server.close(resolve))
  server=await start(true,4196)
  await p.goto(origin)
  await cards.first().waitFor()
  assert.deepEqual(await p.evaluate(()=>studio.doc),snapshot)
  assert.equal(await cards.nth(1).locator('h2').innerText(),'直接編集')
  await p.evaluate(()=>{
   const next=structuredClone(studio.doc)
   for(let i=0;i<9;i++){
    const id='job/n'+i
    next['order:jobs'].push('n'+i)
    next['share:'+id]=true
    next['text:'+id+'/title']={text:'試験専用'.repeat(30),marks:[]}
   }
   studio.record(next,'件数の検証')
  })
  assert.equal(await cards.count(),12)
  for(const width of [320,375,390,430,768,1024,1280,1440,1920]){
   await p.setViewportSize({width,height:900})
   assert(await f.locator('html').evaluate(n=>n.scrollWidth<=n.clientWidth+1),String(width))
  }
  const dir='review.local/test-editor-'+id+'/backups'
  const backup=JSON.parse(fs.readFileSync(dir+'/'+fs.readdirSync(dir).at(-1)))
  await p.evaluate(data=>studio.record(data,'復元テスト'),backup.doc)
  assert.equal(await cards.count(),3)
  assert(await cards.locator('img').evaluate(async n=>{await n.decode();return n.naturalWidth>0}))
  console.log(engine.name(),'0/1/3/12, photos, visibility, copy, inline, reorder, restart, backup OK')
 }finally{await browser.close();server.close()}
}
