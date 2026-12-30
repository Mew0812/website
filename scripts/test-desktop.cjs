const { chromium,webkit } = require('playwright-core')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { collect } = require('./catalog.mjs')
const focus = require('./review-target.json')
const {entries} = collect(focus.id)
const work = entries.find(w=>w.id===focus.id)

async function run(){
  let fail=false
  const network={name:'desktop-media',configureServer(vite){
    vite.middlewares.use((req,res,next)=>{
      if(fail && req.url.split('?')[0].endsWith('/intro.mp4')){
        res.writeHead(503,{'Cache-Control':'no-store'})
        res.end()
      }else next()
    })
  }}
  const server=await (await import('vite')).createServer({
    plugins:[network],base:'/website/',mode:'draft-'+focus.id,server:{host:'127.0.0.1',port:0,hmr:false}
  })
  await server.listen()
  const url=server.resolvedUrls.local[0]
  try {
    for(const engine of [webkit,chromium]){
      const fallback=process.env.LOCALAPPDATA+'/ms-playwright/webkit-2388/Playwright.exe'
      const browser=await engine.launch(engine===chromium?{channel:process.env.STUDIO_CHROMIUM||'chrome'}:
        fs.existsSync(engine.executablePath())?{}:{executablePath:fallback})
      try{
        for(const width of [390,320,375,430,768,1024,1280,1440,1920]){
          const p=await browser.newPage({viewport:{width,height:width<768?844:1080},isMobile:width<768,hasTouch:true})
          p.setDefaultTimeout(7500)
          const errors=[]
          p.on('pageerror',e=>errors.push(e.message))
          async function layout(selector){
            await p.locator(selector).first().waitFor()
            assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),selector)
          }
          const link='.work-card a[href="#/'+work.category+'/'+work.id+'"]'
          await p.goto(url,{timeout:60000})
          await layout(link)
          assert.equal(await p.locator('.category-card').count(),new Set(['games','works',...entries.map(w=>w.category)]).size+1)
          await p.locator('.category-card[data-theme="software"]').tap()
          await layout('.page-banner')
          await p.locator(link).tap()
          await layout('.intro-start')
          await p.reload()
          await layout('.screenshots')
          assert.equal(await p.locator('h1').textContent(),work.title)
          assert.equal(await p.locator('.detail-heading a').count(),0)
          assert.equal(await p.locator('.release:visible').count(),3)
          await p.locator('summary').last().tap()
          assert.equal(await p.locator('.release:visible').count(),work.history.length)
          await p.locator('.software-features summary').first().tap()
          await layout('.software-features details[open] p')
          assert(await p.evaluate(()=>Array.from(document.querySelectorAll('summary, .release, h1')).every(e=>e.scrollWidth<=e.clientWidth+1)))
          assert(await p.locator('.intro-player video').evaluate(v=>!v.currentSrc))
          if(width>820)await p.locator('.shot-strip button').first().tap()
          const gallery=p.locator('.screenshots')
          await gallery.locator('.viewer > .gallery-controls button:last-child').tap()
          await gallery.locator('.zoom-image').tap()
          await p.locator('dialog[open] .size-toggle').press('ArrowRight')
          assert.match(await p.locator('dialog[open] .gallery-controls span').textContent(),/^3 /)
          await p.locator('dialog[open] .size-toggle').tap()
          assert(await p.locator('.actual-size').evaluate(el=>el.scrollWidth>=el.clientWidth))
          await p.locator('dialog[open] .lightbox-close').tap()
          if(width===390){
            fail=true
            await p.locator('.intro-start').tap()
            await p.locator('.intro-start').filter({hasText:'再試行'}).waitFor()
            fail=false
          }
          await p.locator('.intro-start').tap()
          await p.waitForFunction(()=>document.querySelector('video').currentTime>0)
          if(width===390){
            await p.locator('.expand-video').tap()
            await p.waitForFunction(()=>document.fullscreenElement || document.querySelector('.intro-player[data-expanded="true"]') || document.querySelector('video').webkitDisplayingFullscreen)
            if(await p.evaluate(()=>!!document.fullscreenElement)){
              await p.evaluate(()=>document.exitFullscreen())
              console.log(engine.name(),'native fullscreen')
            }else if(await p.locator('.intro-player[data-expanded="true"]').count()){
              assert(await p.locator('.intro-player').evaluate(v=>v.clientWidth===innerWidth && v.clientHeight>=innerHeight-1))
              await p.locator('.expand-video').tap()
              console.log(engine.name(),'viewport fullscreen')
            }else await p.locator('video').evaluate(v=>v.webkitExitFullscreen())
          }
          await p.locator('.breadcrumbs a[href="#/"]').click()
          await layout('.hero')
          await p.locator('.category-card[data-theme="apps"]').tap()
          await layout('.page-banner[data-theme="apps"]')
          await p.locator('.work-card a[href="#/apps/fitness"]').tap()
          await layout('.detail-heading')
          assert.equal(await p.locator('h1').textContent(),'My Fitness')
          assert.deepEqual(errors,[])
          await p.close()
          console.log(engine.name(),width,'OK')
        }
      }finally{await browser.close()}
    }
  }finally{await server.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
