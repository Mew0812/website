import {start} from './server.mjs'
import {chromium,webkit} from 'playwright-core'
import fs from 'node:fs'
import assert from 'node:assert/strict'
for(const engine of process.argv.includes('--both')?[chromium,webkit]:[chromium]){
 process.env.STUDIO_TEST_ID=String(Date.now())
 const s=await start(true,4197)
 const b=await engine.launch(engine===chromium?{channel:'msedge'}:fs.existsSync(engine.executablePath())?{}:{executablePath:process.env.LOCALAPPDATA+'/ms-playwright/webkit-2388/Playwright.exe'})
 try{
 const p=await b.newPage({viewport:{width:1440,height:920},reducedMotion:'reduce'})
 p.setDefaultTimeout(5000)
 p.on('pageerror',e=>console.error(e))
 p.on('dialog',d=>d.accept())
 const f=p.frameLocator('#site'),row=f.locator('.software-features li').nth(2)
 await p.goto('http://127.0.0.1:4197/#/apps/todo')
 await p.click('#start')
 await row.waitFor()
 const remove=async()=>{
  await row.hover();await f.locator('#studio-tools [title="ゴミ箱へ移動"]').click()
  await row.waitFor({state:'hidden'})
  await p.click('#trash')
 }
 await remove()
 await p.getByRole('button',{name:'復元',exact:true}).click()
 await p.click('#close')
 await row.waitFor()
 await remove()
 await p.getByText('完全削除',{exact:true}).click()
 await p.waitForFunction(()=>studio.doc['dead:todo/features/i2'])
 await p.reload()
 await f.locator('.software-features').waitFor()
 await row.waitFor({state:'hidden'})
 console.log(engine.name(),'trash restore purge OK')
 }finally{await b.close();s.close()}
}
