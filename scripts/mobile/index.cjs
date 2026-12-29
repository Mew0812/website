const fs=require('node:fs')
const path=require('node:path')
const {webkit}=require('playwright-core')
const {build}=require('esbuild')
const sharp=require('sharp')
const assert=require('node:assert/strict')

async function capture(source,out,config,work){
 const id=work.id
 const mod={todo:'data/storage',habit:'storage',diet:'model'}[id]
 assert.equal(JSON.parse(fs.readFileSync(path.join(source,'public/manifest.webmanifest'))).short_name,config.manifestName)
 const seed=fs.readFileSync(path.join(__dirname,'seed.js'),'utf8')
 const bundle=await build({stdin:{contents:seed+'\nimport * as store from "./src/'+mod+'"; if(!sessionStorage.mock){await '+id+'(store);sessionStorage.mock=1}; await import("./src/main.tsx")',resolveDir:source},conditions:['style'],bundle:true,jsx:'automatic',format:'esm',write:false,outdir:'memory',define:{'import.meta.env':JSON.stringify({BASE_URL:'/',PROD:false}),'process.env.NODE_ENV':'"production"'}})
 const files=new Map(bundle.outputFiles.map(f=>['/'+path.basename(f.path),Buffer.from(f.contents)]))
 if(id==='diet'){
  const local=require('node:module').createRequire(path.join(source,'package.json'))
  const {compile}=local('@tailwindcss/node')
  const compiler=await compile(fs.readFileSync(path.join(source,'src/style.css'),'utf8'),{base:path.join(source,'src'),onDependency:()=>{}})
  const scanner=new (local('@tailwindcss/oxide').Scanner)({sources:[{base:path.join(source,'src'),pattern:'**/*.tsx',negated:false}]})
  files.set('/stdin.css',compiler.build(scanner.scan()))
 }
 const origin='http://127.0.0.1:4279'
 const b=await webkit.launch(fs.existsSync(webkit.executablePath())?{}:{executablePath:process.env.LOCALAPPDATA+'/ms-playwright/webkit-2388/Playwright.exe'})
 try{
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true,timezoneId:'Asia/Tokyo',locale:'ja-JP',serviceWorkers:'block'})
  const blocked=[]
  await ctx.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(u.origin!==origin){blocked.push(u.origin);return route.abort()}
   if(u.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; font-src &apos;self&apos;; connect-src &apos;none&apos;; script-src &apos;self&apos;; style-src &apos;self&apos; &apos;unsafe-inline&apos;; img-src &apos;self&apos; data: blob:"><link rel="stylesheet" href="/stdin.css"><div id="root"></div><script type="module" src="/stdin.js"></script></html>'})
   if(files.has(u.pathname))return route.fulfill({body:files.get(u.pathname),contentType:u.pathname.endsWith('.css')?'text/css':'application/javascript'})
   if(/^\/(icon-\d+|apple-touch-icon)\.png$/.test(u.pathname))return route.fulfill({path:path.join(source,'public',u.pathname.slice(1))})
   return route.abort()
  })
  const p=await ctx.newPage();
  p.setDefaultTimeout(7000)
  p.on('pageerror',e=>console.log(e.message.slice(0,140)))
  await p.clock.setFixedTime(new Date('2026-12-23T03:00:00Z'))
  await p.goto(origin,{waitUntil:'domcontentloaded',timeout:10000})
  const settle=async()=>{await p.waitForTimeout(550);await p.evaluate(()=>document.fonts.ready)}
  const dump=async()=>console.log(id,(await p.locator('body').innerText()).slice(0,220),await p.locator('button').evaluateAll(ns=>ns.map(n=>n.ariaLabel||n.title||n.innerText).slice(0,25).join('|')))
  const click=async name=>{await p.getByRole('button',{name,exact:!name.startsWith('処理済み')}).first().click();await settle()}
  const text=async name=>{await p.getByText(name,{exact:true}).first().click();await settle()}
  await p.locator('button').first().waitFor();await settle()
  for(const [i,steps] of config.steps.entries()){
   if(i){await p.reload({waitUntil:'domcontentloaded'});await p.locator('button').first().waitFor();await settle()}
   for(const name of steps)try{await (name.startsWith(':')?text(name.slice(1)):click(name))}catch(e){await dump();throw e}
   if(id==='habit'&&config.screens[i]==='screen4'){
    await p.getByRole('button',{name:'＋ 習慣を追加'}).evaluate(n=>n.scrollIntoView({block:'start',behavior:'instant'}))
    await settle()
   }
   assert.equal(blocked.length,0)
   const copy=await p.locator('body').innerText()
   assert(copy.length>8&&!/[@＠]|access_token|api[_-]?key|C:\\Users/i.test(copy))
   const file=path.join(out,config.screens[i])
   await p.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{}))))
   await p.screenshot({path:file+'.png',animations:'disabled'})
   await sharp(file+'.png').resize(975).webp({quality:92}).toFile(file+'.webp')
  }
  if(!config.keepCover)await require('./compose.cjs')(b,id,out,config)
 }finally{await b.close()}
}
module.exports=capture
