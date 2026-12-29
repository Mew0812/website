const fs=require('node:fs/promises')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const catalog=require('../catalog.mjs')
module.exports=async function({folder,focus,files,commit,root}){
 const summary=await fs.readFile(path.join(root,'scripts/review-summary.txt'),'utf8')
 const report=['# Playful Studio 作品レビュー',path.basename(folder),'確認コミット '+commit,summary]
 const sheets=[]
 for(const item of catalog.collect(focus.id).entries){
   const w=catalog.read(item.id)
   if(w.introVideo||w.category!=='software')continue
   const dir=path.join(root,'works',w.id,w.edition)
   const config=JSON.parse(await fs.readFile(path.join(root,'works',w.id,'review.json')))
   assert(config.checkedMedia,'素材の確認が必要です')
   const hash=require('node:crypto').createHash('sha256').update(w.title)
   for(const image of [w.cover,...w.screenshots])hash.update(image.src).update(await fs.readFile(path.join(dir,image.src)))
   assert.equal(hash.digest('hex'),config.checkedMedia)
   for(const name of ['A.webp','B.webp','C.webp','comparison.webp','selected.webp',...w.screenshots.map(s=>s.src)]){
     assert(/^[a-zA-Z0-9_-]+\.webp$/.test(name))
     const file=w.id+'-'+name
     await fs.copyFile(path.join(dir,name==='selected.webp'?w.cover.src:name),path.join(folder,file))
     files.push(file)
     if(name==='comparison.webp')sheets.push(path.join(folder,file))
   }
   report.push('## '+item.title+' '+w.version+'　'+w.status,'仮採用 '+w.cover.src+'　'+w.devices,
     item.tagline,item.description,'### 主な機能',...item.features.map(x=>'- '+x),
     '### 制作目的と工夫',item.purpose,item.highlights,'### 使用技術',...item.tools,
     '### 更新履歴',...item.history.map(x=>x.date+'　'+x.text),'### 画面',...w.screenshots.map(x=>x.src+'　'+x.alt))
 }
 if(sheets.length>1){
  const file='all-candidates.png'
  execFileSync('ffmpeg',['-v','error','-n',...sheets.flatMap(f=>['-i',f]),'-filter_complex','vstack=inputs='+sheets.length,path.join(folder,file)],{windowsHide:true})
  files.push(file)
 }
 report.push('比較画像の行順は上から '+sheets.map(s=>path.basename(s).replace('-comparison.webp','')).join('、')+'。列は左からA、B、C。','## ファイル',...files)
 const body=report.join('\n\n')
 assert(!/users[\\/]|[\w.]+@[\w.]+|bearer |api[_-]?key|[a-z]:[\\]/i.test(body))
 await fs.writeFile(path.join(folder,'review.md'),body,{flag:'wx'})
 files.push('review.md')
 for(const file of files)assert((await fs.stat(path.join(folder,file))).size>0)
 await fs.writeFile(path.join(folder,'READY.txt'),[path.basename(folder),commit,files.length+' files + READY.txt','OK'].join('\n'),{flag:'wx'})
 files.push('READY.txt')
}
