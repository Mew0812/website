import { DatabaseSync } from 'node:sqlite'
import {createHash,randomUUID} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

export const fail=(code,message)=>{throw Object.assign(new Error(message),{code})}
const validKey=k=>typeof k==='string' && /^[a-z][\w:./-]{0,320}$/i.test(k) && !['prototype','constructor','__proto__'].includes(k)
const check=ok=>{if(!ok)fail(400,'保存形式を確認してください')}
const formats=['jpeg','png','webp','heif']
function validate(doc,library){
 check(doc && typeof doc==='object'&&!Array.isArray(doc))
 for(const [k,v] of Object.entries(doc)){
  check(validKey(k)&&v!=null)
  switch(k.split(':')[0]){
   case 'design':
    for(const [field,value] of Object.entries(v)){
     if(['color','icon','backgroundColor','accent','end'].includes(field))check(/^#[a-f0-9]{6}$/i.test(value))
     else if(field==='textAlign')check(['left','center','right'].includes(value))
     else if(field==='objectFit')check(['contain','cover'].includes(value))
     else{
      const range=({fontWeight:[300,900],fontSize:[12,36],lineHeight:[11,24],columns:[1,3],gap:[0,32],size:[15,100],smallsize:[15,100]})[field]||
       (['x','y','smallx','smally'].includes(field)?[0,100]:['padding','marginLeft','marginRight','marginTop','marginBottom','borderRadius','shadow'].includes(field)&&[0,40])
      check(range&&Number.isInteger(value)&&value>=range[0]&&value<=range[1])
     }
    }
    break
   case 'symbol':check(/^[a-zA-Z0-9-]{1,60}$/.test(v));break
   case 'block':
    check(/^block:n[0-9a-f-]{36}$/.test(k)&&validKey(v.path)&&(!v.after||validKey(v.after)))
    check('heading sub body list numbers picture gallery video link button line space card feature release section'.split(' ').includes(v.type))
    if(v.url)check(typeof v.url==='string'&&/^https?:[/][/]/i.test(v.url)&&URL.canParse(v.url))
    if(v.type==='release')check(/^\d{4}-\d{2}-\d{2}$/.test(v.date))
    break
   case 'bin':check(['name','page','kind','preview','time'].every(field=>typeof v[field]==='string'&&v[field].length<=600));break
   case 'dead':check(v===true);break
   case 'layout':{
    const [,part,raw]=k.split('/')
    const name=raw.replace(/^small(?=dx$|dy$|zoom$|tilt$)/,'')
    check(/^layout:[a-z0-9-]+\/[a-z]+\/[a-z]+$/.test(k))
    if(part==='bg'&&['from','to'].includes(name))check(typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v))
    else{
     const range=part==='bg'?name==='direction'&&[0,360]:['main','panel','object'].includes(part)&&({dx:[-80,80],dy:[-80,80],zoom:[25,200],tilt:[-45,45]})[name]
     check(range&&Number.isInteger(v)&&v>=range[0]&&v<=range[1])
    }
    break
   }
   case 'chip':case 'tint':check(/^#[0-9a-f]{6}$/i.test(v));break
   case 'links':check(Array.isArray(v)&&v.every(validKey));break
   case 'class':check(['個人開発','業務改善','自動化','制作実績','受注実績'].includes(v));break
   case 'extra':check(/^extra:(basic|activities|personal|job|contact)[/]n[0-9a-f-]{36}$/.test(k)&&typeof v==='string'&&!!v.trim()&&v.length<=80);break
   case 'share':check(/^share:(about|job)[/][a-z0-9-]+$/.test(k)&&v===true);break
   case 'add':check(/^add:(skills|works)\/n[0-9a-f-]{36}$/.test(k)&&v===true);break
   case 'trash':case 'always':case 'auto':
   case 'hide':check(v===true);break
   case 'order':check(Array.isArray(v)&&v.every(validKey)&&v.length===new Set(v).size);break
   case 'sort':check(['new','old','updated','manual'].includes(v));break
   case 'pic':
    check(library.has(v.src)&&typeof v.alt==='string'&&v.alt.length<=600)
    if(v.source)check(library.has(v.source))
    break
   case 'text':
    check(typeof v.text==='string'&&v.text.length<=30000&&Array.isArray(v.marks))
    for(const m of v.marks){
     check(Number.isInteger(m.a)&&Number.isInteger(m.b)&&m.a>=0&&m.b>m.a&&m.b<=v.text.length)
     check(['b','i','u','color','link','s','mark','size'].includes(m.kind))
     if(m.kind==='link')check(typeof m.value==='string'&&/^https?:\/\//i.test(m.value)&&URL.canParse(m.value))
     if(m.kind==='size')check(['0.85','1','1.15','1.35','1.6'].includes(m.value))
     if(m.kind==='color'||m.kind==='mark')check(/^#[a-f0-9]{6}$/i.test(m.value))
    }
    break
   default:check(false)
  }
 }
}
export async function storage(dir,catalog){
 const images=path.join(dir,'images'),backups=path.join(dir,'backups')
 for(const folder of [images,backups])fs.mkdirSync(folder,{recursive:true})
 const db=new DatabaseSync(path.join(dir,'studio.sqlite'))
 db.exec(`PRAGMA synchronous=FULL;
 CREATE TABLE IF NOT EXISTS versions(id INTEGER PRIMARY KEY,stamp TEXT,info TEXT,doc TEXT);
 CREATE TABLE IF NOT EXISTS assets(src TEXT PRIMARY KEY,name TEXT,stamp TEXT);`)
 const last=db.prepare('SELECT * FROM versions ORDER BY id DESC LIMIT 1')
 const add=db.prepare('INSERT INTO versions(stamp,info,doc) VALUES(?,?,?)')
 const stamp=()=>new Date().toISOString()
 if(!last.get())add.run(stamp(),JSON.stringify({label:'初期状態',page:'全体'}),'{}')
 const library=new Map()
 async function register(src,file,group,usage,name,date){
  const stat=fs.statSync(file)
  const {width,height}=await sharp(file).metadata()
  library.set(src,{file,src,group,usage,name:name||path.basename(file),date:date||stat.birthtime.toISOString(),size:stat.size,width,height})
 }
 for(const name of fs.readdirSync('public/media/studio').filter(x=>x.endsWith('.webp'))){
  const src='media/studio/'+name
  await register('/site/'+src,'public/'+src,name.startsWith('sky')?'メインビジュアル':name==='about.webp'?'プロフィール':'カテゴリー',name.startsWith('sky')?'ホーム':'共通')
 }
 for(const [dir,url] of [['editor/icons/old','/site/media/studio'],['public/media/icons','/site/media/icons'],['editor/icons/A','/icons/A'],['editor/icons/B','/icons/B']]){
  for(const name of fs.readdirSync(dir).filter(n=>n.endsWith('.webp'))){
   await register(url+'/'+name,dir+'/'+name,'カテゴリー','共通',dir.endsWith('old')?name:dir.split('/').pop()+'-'+name)
  }
 }
 for(const w of catalog){
  if(w.card)for(const part of ['main','panel','object']){
   const src=w.card[part]
   await register('/site/'+src,src,'カード',w.title)
   const previous=src.replace(/\.svg$/,'.webp')
   if(previous!==src&&fs.existsSync(previous))await register('/site/'+previous,previous,'カード',w.title+'（旧素材）')
  }
  const dir=path.dirname(w.cover.src)
  const candidates=fs.readdirSync(dir).filter(x=>/^[ABC]\.webp$/.test(x))
  for(const src of new Set([w.cover.src,...(w.screenshots||[]).map(s=>s.src),w.introVideo?.poster,...candidates.map(n=>dir.replaceAll('\\','/')+'/'+n)].filter(Boolean))){
   await register('/site/'+src,src,candidates.includes(path.basename(src))?'候補':src===w.introVideo?.poster?'ポスター':'スクリーンショット',w.title)
  }
 }
 for(const item of db.prepare('SELECT * FROM assets').all()){
  check(/^\/images\/[a-f0-9]{64}\.webp$/.test(item.src))
  await register(item.src,path.join(images,path.basename(item.src)),'登録画像','',item.name,item.stamp)
 }
 const list=()=>Array.from(library.values(),({file,...item})=>item)
 const current=()=>{const row=last.get();return {revision:row.id,doc:JSON.parse(row.doc)}}
 const history=()=>db.prepare('SELECT id,stamp,info FROM versions ORDER BY id DESC').all().map(r=>({...JSON.parse(r.info),id:r.id,stamp:r.stamp}))
 function save({revision,doc,page,label,group,backup,restore}){
  validate(doc,library)
  check([page,label,group].every(s=>typeof s==='string'&&s.length<=400))
  const old=last.get()
  if(revision!==old.id)fail(409,'別のタブで更新されました')
  const before=JSON.parse(old.doc)
  for(const key of Object.keys(doc))if(key.startsWith('dead:'))check(before[key]||before['bin:'+key.slice(5)])
  for(const key of Object.keys(before))if(key.startsWith('dead:')){doc[key]=true;delete doc['bin:'+key.slice(5)]}
  const json=JSON.stringify(doc)
  const keys=[...new Set([...Object.keys(doc),...Object.keys(before)])].filter(k=>JSON.stringify(doc[k])!==JSON.stringify(before[k]))
  const snapshot=(row,reason)=>{
   const file=path.join(backups,stamp().replaceAll(':','-')+'-'+randomUUID()+'.json')
   fs.writeFileSync(file+'.tmp',JSON.stringify({reason,revision:row.id,doc:JSON.parse(row.doc)}),{flag:'wx',flush:true})
   fs.renameSync(file+'.tmp',file)
  }
  db.exec('BEGIN IMMEDIATE')
  try{
   if(last.get().id!==revision)fail(409,'別のタブで更新されました')
   if(restore||backup||old.id%25===0)snapshot(backup?{id:old.id,doc:json}:old,restore?'復元直前':label)
   if(restore)add.run(stamp(),JSON.stringify({page,label:'復元直前',backup:true,keys:[]}),old.doc)
   add.run(stamp(),JSON.stringify({page,label,group,backup:!!backup,keys}),json)
   db.exec('COMMIT')
  }catch(e){db.exec('ROLLBACK');throw e}
  return current()
 }
 function keep(data,name){
  const key=createHash('sha256').update(data).digest('hex')+'.webp'
  const src='/images/'+key,file=path.join(images,key)
  if(!fs.existsSync(file)){
   const tmp=file+'.'+randomUUID()
   fs.writeFileSync(tmp,data,{flag:'wx',flush:true})
   fs.renameSync(tmp,file)
  }
  db.prepare('INSERT OR IGNORE INTO assets VALUES(?,?,?)').run(src,name,stamp())
  return {src,file}
 }
 async function pin(src){
  const item=library.get(src)
  if(!item)fail(400,'画像が見つかりません')
  if(src.startsWith('/images/'))return {src,library:list()}
  if(!src.endsWith('.webp'))return upload(fs.readFileSync(item.file),item.name)
  const copy=keep(fs.readFileSync(item.file),item.name)
  if(!library.has(copy.src))await register(copy.src,copy.file,'登録画像','',item.name)
  return {src:copy.src,library:list()}
 }
 async function upload(buffer,name){
  const input=sharp(buffer,{limitInputPixels:40000000,failOn:'warning'})
  let data
  try{
   const meta=await input.metadata()
   if(!formats.includes(meta.format)||meta.pages>1||meta.format==='heif'&&meta.compression!=='av1')throw Error()
   data=await input.rotate().resize(3000,3000,{fit:'inside',withoutEnlargement:true}).webp({quality:92}).toBuffer()
  }catch{fail(400,'読み込めません。4000万画素以内のPNG・JPEG・WebP・AVIFの静止画像を指定してください。HEICはJPEGに変換してください。')}
  const {src,file}=keep(data,name)
  if(!library.has(src))await register(src,file,'登録画像','',name)
  return {src,library:list()}
 }
 return {pin,library,list,current,save,history,upload,version:id=>{
  const row=db.prepare('SELECT doc FROM versions WHERE id=?').get(id)
  if(!row)fail(404,'履歴がありません')
  return JSON.parse(row.doc)
 },close:()=>db.close()}
}
