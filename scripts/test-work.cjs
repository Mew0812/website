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
  let requests=0,fail=false,slow=false
  const network={
    name:'test-media-network',
    configureServer(vite){
      vite.middlewares.use((req,res,next)=>{
        if(!req.url.split('?')[0].endsWith('/intro.mp4'))return next()
        requests++
        res.setHeader('Cache-Control','no-store')
        if(fail){res.statusCode=503;res.end();return}
        if(slow)setTimeout(next,1200)
        else next()
      })
    }
  }
  const server=await createServer({configFile:false,optimizeDeps:{entries:["index.html"]},plugins:[network],mode:'test',base:'/website/',server:{host:'127.0.0.1',port:0,hmr:false},
    define:{__PORTFOLIO__:JSON.stringify([work,...variants])}})
  await server.listen()
  const url=server.resolvedUrls.local[0]
  try{
    for(const engine of [chromium,webkit]){
      const fallback=process.env.LOCALAPPDATA+'/ms-playwright/webkit-2388/Playwright.exe'
      const browser=await engine.launch(engine===chromium?{channel:process.env.STUDIO_CHROMIUM||'chrome'}:
        fs.existsSync(engine.executablePath())?{}:{executablePath:fallback})
      try{
        const p=await browser.newPage({hasTouch:true})
        p.setDefaultTimeout(6000)
        const errors=[]
        p.on('pageerror',e=>errors.push(e.message))
        for(const width of [320,375,390,430,768,1024,1440,1920]){
          await p.setViewportSize({width,height:844})
          await p.goto(url,{timeout:60000})
          await p.locator('.category-card[data-theme="apps"]').click()
          await p.locator('.work-card a[href="#/apps/fitness"]').click()
          await p.locator('.detail-heading').waitFor()
          const before=requests
          await p.locator('.intro-start').waitFor()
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
          const start=p.locator('.intro-start')
          await start.locator('img').evaluate(img=>img.decode())
          assert.equal(requests,before)
          assert.equal(await video.getAttribute('src'),null)
          assert.equal(await p.title(),work.title+' | Playful Studio')
          if([390,1440].includes(width)){
            const playing=()=>p.waitForFunction(()=>document.querySelector('video').currentTime>0 && !document.querySelector('.intro-start'))
            fail=true
            await start.tap()
            await p.getByRole('button',{name:/再試行/}).waitFor().catch(async e=>{console.log(requests,await p.locator('.intro-player').innerHTML());throw e})
            fail=false
            slow=true
            await start.tap()
            await p.getByText('読み込み中…').waitFor()
            await playing()
            slow=false
            await video.evaluate(v=>v.pause())
            assert(await video.evaluate(v=>v.paused && v.playsInline))
            await video.evaluate(v=>{v.currentTime=v.duration-.25;return v.play()})
            await p.getByRole('button',{name:/もう一度再生/}).waitFor()
            await start.tap()
            await playing()
            await p.reload()
            await start.waitFor()
            assert.equal(await video.getAttribute('src'),null)
            console.log(engine.name(),width,'retry, slow, pause, ended, replay, reload OK')
          }
          await p.goBack()
          await p.locator('.page-banner').waitFor()
          console.log(engine.name(),width,'OK')
        }
        assert.deepEqual(errors,[])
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
