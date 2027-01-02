import http from 'node:http'
import {createHash,randomBytes} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {build} from 'vite'
import {collect} from '../scripts/catalog.mjs'
import {storage,fail} from './storage.mjs'

const types={'.svg':'image/svg+xml','.css':'text/css','.html':'text/html','.js':'text/javascript','.webp':'image/webp','.woff2':'font/woff2','.png':'image/png','.mp4':'video/mp4','.jpg':'image/jpeg'}
const bytes=async(req,max)=>{
 const parts=[]
 let count=0
 for await(const chunk of req){
  if((count+=chunk.length)>max)fail(413,'ファイルが大きすぎます')
  parts.push(chunk)
 }
 return Buffer.concat(parts)
}
export async function start(test=false,testPort=4191){
 const port=test?testPort:4192,host='127.0.0.1:'+port,origin='http://'+host
 const token=randomBytes(32).toString('hex')
 const dir=path.resolve(test?'review.local/test-editor-'+(process.env.STUDIO_TEST_ID?.match(/^\d+$/)?.[0]||'manual'):'.studio.local')
 const {entries,assets}=collect('macro-studio')
 const identity=JSON.parse(fs.readFileSync(path.join(import.meta.dirname,'identity.json'),'utf8'))
 const stable=s=>createHash('sha256').update(s).digest('hex').slice(0,20)
 for(const w of entries){
  const old=identity[w.id]
  w.featureKeys=w.features?.map((text,i)=>{
   const name=text.split('｜')[0],index=old?.features?.indexOf(name)??-1
   return w.featureIds?.[i]??(index>=0?'i'+index:'f'+stable(name))
  })
  w.historyKeys=w.history?.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(h=>h.id||old?.history?.find(v=>v.date===h.date&&v.text===h.text)?.key||'h'+stable(h.date+h.text))
 }
 const stories=JSON.parse(fs.readFileSync(path.join(import.meta.dirname,'stories.json'),'utf8')).filter(item=>item.page!=='works')
 const store=await storage(dir,entries)
 const files=new Map()
 for(const name of ['index.html','bin.js','blocks.js','design.js','ui.css','app.js','frame.js','sections.js','profile.js','cards.js','fields.js','images.js','api.js','frame.css']){
  files.set('/'+name,fs.readFileSync(path.join(import.meta.dirname,name)))
 }
 files.set('/jobs.js',fs.readFileSync(path.join(import.meta.dirname,'jobs.js')))
 files.set('/date.js',fs.readFileSync('src/date.js'))
 const result=await build({configFile:false,base:'/site/',publicDir:false,logLevel:'error',
  build:{write:false},define:{'import.meta.env.VITE_INLINE_EDITOR':'true',__PORTFOLIO__:JSON.stringify(entries),'import.meta.env.VITE_INCLUDE_SAMPLES':'false'},
  plugins:[{name:'inline-gallery',enforce:'pre',transform(code,id){
   if(id.endsWith('/components/Icon.tsx'))return code.replace('export function FeatureIcon',';(window as any).studioPaths=paths; export function FeatureIcon')
   if(id.endsWith('/src/components/ImageViewer.tsx'))return code.replace('{thumbnails && multiple && <div className="shot-strip">','{!compact && multiple && <div data-extra={!thumbnails} className="shot-strip">')
   if(id.endsWith('/src/data/catalog.ts'))return code
    .replace(/export const stories: Story\[\] = .*/, 'export const stories: Story[] = (window.parent as any).studio.stories()')
    .replace(/visibleSections = sections\.filter\([\s\S]*?\n\)/,'visibleSections = sections')
    .replace('...__PORTFOLIO__','...(window.parent as any).studio.prepare(__PORTFOLIO__)')
  }}]})
 for(const item of result.output)files.set('/site/'+item.fileName,Buffer.from(item.code??item.source))
 const server=http.createServer(async(req,res)=>{
  const send=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json;charset=utf-8'});res.end(JSON.stringify(data))}
  try{
   const url=req.url
   res.setHeader('Cache-Control','no-store')
   res.setHeader('X-Content-Type-Options','nosniff')
   res.setHeader('Referrer-Policy','no-referrer')
   res.setHeader('Cross-Origin-Resource-Policy','same-origin')
   res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors "+(url.startsWith('/site/')?"'self'":"'none'"))
   if(req.headers.host!==host||req.headers.origin&&req.headers.origin!==origin||!['same-origin','none',undefined].includes(req.headers['sec-fetch-site']))fail(403,'接続元を確認してください')
   if(url==='/health'&&req.method==='GET')return send(200,{name:'Playful Studio Local Editor'})
   if(url.startsWith('/api/')){
    if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-studio']!=='local')fail(403,'接続を拒否しました')
    if(url==='/api/session')return send(200,{token,...store.current(),library:store.list(),entries,stories,test})
    if(req.headers['x-session']!==token)fail(403,'サーバーに再接続してください')
    if(url==='/api/image'){
     const name=decodeURIComponent(req.headers['x-name']||'image').split(/[\\/]/).pop().slice(0,100)
     return send(200,await store.upload(await bytes(req,16*1024*1024),name))
    }
    if(req.headers['content-type']!=='application/json')fail(400,'形式が不正です')
    const data=JSON.parse((await bytes(req,4*1024*1024)).toString())
    if(url==='/api/pin')return send(200,await store.pin(data.src))
    if(url==='/api/save')return send(200,store.save(data))
    if(url==='/api/history')return send(200,store.history())
    if(url==='/api/version'&&Number.isSafeInteger(data.id))return send(200,store.version(data.id))
    if(url==='/api/stop'){
     send(200,{ok:true});server.close();server.closeAllConnections();return
    }
    fail(404,'対象がありません')
   }
   if(req.method!=='GET')fail(405,'非対応の操作です')
   if(url==='/favicon.ico'){res.writeHead(204);return res.end()}
   const key=url==='/'||url==='/?edit=profile'?'/index.html':url==='/site/'?'/site/index.html':url
   const file=store.library.get(key)?.file||(key.startsWith('/site/')?assets.get(key.slice(6)):null)
   const body=files.get(key)
   if(!body&&!file)fail(404,'対象がありません')
   const size=body?.length??fs.statSync(file).size
   const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
   const start=range?Number(range[1]):0,end=range?.[2]?Math.min(+range[2],size-1):size-1
   if(start>end)fail(416,'範囲外')
   res.setHeader('Content-Type',(types[path.extname(key)]||'application/octet-stream'))
   res.setHeader('Accept-Ranges','bytes')
   if(range)res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)
   res.writeHead(range?206:200,{'Content-Length':end-start+1})
   if(body)res.end(body.subarray(start,end+1))
   else fs.createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
  }catch(e){send(typeof e.code==='number'?e.code:400,{error:typeof e.code==='number'?e.message:'保存内容またはディスクの状態を確認してください'})}
 })
 server.on('close',()=>store.close())
 await new Promise((ok,no)=>server.once('error',no).listen(port,'127.0.0.1',ok))
 console.log(origin)
 return server
}
if(process.argv[1]===import.meta.filename)await start(process.argv.includes('--test'))
