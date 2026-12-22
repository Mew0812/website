const {chromium,webkit}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {collect}=require('./catalog.mjs')
async function test(){
  const data=collect('fitness')
  const work=data.entries.find(w=>w.id==='fitness')
  if(work.publication==='draft'){
    assert(!fs.existsSync('dist/works/fitness'))
    for(const file of fs.readdirSync('dist/assets').filter(f=>f.endsWith('.js')))
      assert(!/apps\/fitness|My Fitness|前回の自分/.test(fs.readFileSync('dist/assets/'+file,'utf8')))
  }
  const {createServer}=await import('vite')
  const modes=['showcase','free','paid','ended']
  const variants=modes.map((kind,i)=>({...work,id:'check-'+kind,
    status:i===3?'公開終了':'完成',access:{kind:i===3?'paid':kind,price:'980円',links:[{url:'https://example.invalid/',label:'外部リンク'}]}}))
  const server=await createServer({configFile:false,mode:'test',base:'/website/',server:{host:'127.0.0.1',port:0,hmr:false},
    define:{__PORTFOLIO__:JSON.stringify([work,...variants])}})
  await server.listen()
  const url=server.resolvedUrls.local[0]
  try{
    for(const engine of [chromium,webkit]){
      const fallback=process.env.LOCALAPPDATA+'/ms-playwright/webkit-2388/Playwright.exe'
      const browser=await engine.launch(engine===chromium?{channel:'chrome'}:
        fs.existsSync(engine.executablePath())?{}:{executablePath:fallback})
      try{
        const p=await browser.newPage({hasTouch:true})
        p.setDefaultTimeout(6000)
        p.on('pageerror',e=>console.error(e.message))
        for(const width of [320,375,390,430,768,1024,1440]){
          await p.setViewportSize({width,height:844})
          await p.goto(url)
          await p.locator('.category-card[data-theme="apps"]').click()
          await p.locator('.work-card a[href="#/apps/fitness"]').click()
          await p.locator('.detail-heading').waitFor()
          await p.reload()
          await p.locator('.screenshots').waitFor()
          assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
          assert.equal(await p.locator('.detail-heading a').count(),0)
          const gallery=p.locator('.screenshots')
          await gallery.locator('.viewer > .gallery-controls button:last-child').tap()
          await gallery.locator('.zoom-image').tap()
          await p.locator('dialog[open] .lightbox-close').tap()
          const video=p.locator('video')
          assert(await video.evaluate(v=>v.paused && v.preload==='none'))
          if(width===390){
            const ok=await video.evaluate(async v=>{
              if(!v.canPlayType('video/mp4; codecs="avc1.42E01E"'))return false
              await v.play()
              return true
            })
            if(ok)await p.waitForFunction(()=>document.querySelector('video').currentTime>0)
            console.log(engine.name(),'mp4',ok)
          }
          await p.goBack()
          await p.locator('.page-banner').waitFor()
          console.log(engine.name(),width,'OK')
        }
        for(const kind of modes){
          await p.goto(url+'#/apps/check-'+kind)
          await p.waitForFunction(id=>location.hash.endsWith(id),kind)
          await p.waitForTimeout(450)
          assert.equal(await p.locator('.detail-heading a').count(),Number(['free','paid'].includes(kind)))
          assert.equal(await p.getByText('980円').count(),Number(kind==='paid'))
        }
      }finally{await browser.close()}
    }
  }finally{await server.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
