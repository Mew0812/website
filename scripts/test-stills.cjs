const {chromium,webkit}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {entries}=require('./catalog.mjs').collect('macro-studio')
async function run(){
 const vite=await import('vite')
 const server=await vite.createServer({mode:'draft-macro-studio',base:'/website/',server:{host:'127.0.0.1',port:0,hmr:false}})
 await server.listen()
 const url=server.resolvedUrls.local[0]
 try{
  for(const engine of [chromium,webkit]){
   const browser=await engine.launch(engine===chromium?{channel:process.env.STUDIO_CHROMIUM||'chrome'}:fs.existsSync(engine.executablePath())?{}:{executablePath:process.env.LOCALAPPDATA+'/ms-playwright/webkit-2388/Playwright.exe'})
   try{
    for(const width of [390,320,375,430,768,1024,1280,1440,1920]){
     const p=await browser.newPage({viewport:{width,height:940},isMobile:width<768,hasTouch:true,reducedMotion:'reduce'})
     p.setDefaultTimeout(7000)
     const errors=[]
     p.on('pageerror',e=>errors.push(e.message))
     async function check(selector){
      await p.locator(selector).first().waitFor()
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('main h1,main p,main li,main h3,main summary')].every(n=>!n.clientWidth||n.scrollWidth<=n.clientWidth+2)))
     }
     await p.goto(url,{timeout:60000})
     await check('.work-card')
     const sorted=entries.slice().sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id))
     assert.deepEqual(await p.locator('.work-card h3').allTextContents(),sorted.slice(0,6).map(w=>w.title))
     await p.locator('.all-link').click()
     await check('#all')
     assert.equal(await p.locator('.work-card').count(),8)
     assert.equal(await p.locator('#all .work-grid').evaluate(n=>getComputedStyle(n).gridTemplateColumns.split(' ').length),width>=900?2:1)
     for(const w of sorted){
      await p.goto(url+'#/'+w.category)
      await check('.page-banner')
      assert.equal(await p.locator('.work-card').count(),4)
      await p.locator('.work-card a[href="#/'+w.category+'/'+w.id+'"]').click()
      await check('.screenshots')
      assert.equal(await p.locator('h1').textContent(),w.title)
      if(w.introVideo){
       await p.locator('.intro-start').click()
       await p.waitForFunction(()=>document.querySelector('video')?.currentTime>0)
       continue
      }
      assert.equal(await p.locator('video,.intro-player,.detail-heading a').count(),0)
      assert.equal(await p.locator('.detail-section h2').first().textContent(),'主な機能')
      if(w.category==='apps')assert.equal(await p.locator('.detail-section .release time').count(),w.history?.length??0)
      else {
      if(w.history.length>3)await p.locator('.detail-section summary').last().click()
      assert.equal(await p.locator('.release:visible').count(),w.history.length)
      }
      const zoom=p.locator('.screenshots .zoom-image')
      await zoom.evaluate(el=>{for(const type of ['touchstart','touchend']){const e=new Event(type,{bubbles:true});e.touches=[{clientX:300,clientY:10}];e.changedTouches=[{clientX:20,clientY:5}];el.dispatchEvent(e)}})
      await p.waitForFunction(()=>document.querySelector('.screenshots .gallery-controls span').textContent.startsWith('2 '))
      await zoom.click()
      await p.waitForFunction(()=>{const img=document.querySelector('dialog[open] img');return img?.complete&&img.naturalWidth>0})
      await p.locator('dialog[open] .gallery-controls button:last-child').click()
      await p.locator('dialog[open] .lightbox-close').click()
     }
     assert.deepEqual(errors,[])
     console.log(engine.name(),width,await p.evaluate(()=>Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd)),'ms OK')
     await p.close()
    }
   }finally{await browser.close()}
  }
 }finally{await server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
