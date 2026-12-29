import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'
import {collect} from '../scripts/catalog.mjs'

export const ids=['todo','habit','diet']
export async function appReview(out,catalog,commit){
 const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
 const {entries}=collect('macro-studio')
 const previous=JSON.parse(execFileSync('git',['show','99d8ed8:editor/stories.json'],{encoding:'utf8'}))
 const text=['# アプリとカテゴリーのレビュー',commit,fs.readFileSync('scripts/review-summary.txt','utf8'),
 '## 作品紹介と採用案','比較は左からA・B・C、全体比較は上からタスク・習慣・食事です。撮影画面の内容はすべて架空です。']
 const rows=[]
 for(const id of ids){
  const w=entries.find(w=>w.id===id)
  assert(w.publication==='draft'&&w.access.kind==='showcase'&&!w.introVideo)
  const meta=read('works/'+id+'/work.json')
  const dir=path.dirname(w.cover.src)
  const choice=meta.cover.src[0]
  text.push('### '+w.title+'　採用候補 '+choice+'案',[w.date,w.version,w.devices].filter(Boolean).join('　'),w.tagline,w.summary,w.description,...w.features,w.purpose,w.highlights,w.tools.join('・'),...(w.history||[]).map(h=>h.date+' '+h.text),...w.screenshots.map(i=>path.basename(i.src)+'　'+i.alt))
  for(const file of ['A.webp','B.webp','C.webp','comparison.webp',...meta.screenshots.map(i=>i.src)]){
   const src=path.join(dir,file)
   const info=await sharp(src).metadata()
   assert(!info.exif&&!info.xmp&&info.width>900)
   fs.copyFileSync(src,path.join(out,id+'-'+(file===meta.cover.src?'selected-':'')+file))
  }
  rows.push({input:fs.readFileSync(path.join(dir,'comparison.webp')),left:0,top:400*rows.length})
 }
 await sharp({create:{width:1920,height:1200,channels:3,background:'white'}}).composite(rows).webp({quality:95}).toFile(out+'/nine-designs.webp')
 const before=await sharp(out+'/icons-before.png').metadata()
 await sharp({create:{width:before.width,height:before.height*2,channels:3,background:'white'}}).composite(['icons-before','after-cat'].map((n,i)=>({input:out+'/'+n+'.png',left:0,top:before.height*i}))).png().toFile(out+'/compare-icons.png')
 text.push('## スキルと実績の確認','アイコン比較は上が補正前、下が補正後です。')
 for(const item of catalog.filter(item=>item.page!=='works')){
  const old=previous.find(s=>s.page===item.page&&s.id===item.id)
  text.push('### '+item.title)
  if(item.page==='works'&&old&&(old.action!==item.action||old.result!==item.result))text.push('変更前　'+old.action+old.result)
  text.push([item.classification,item.period,item.intro,item.action,item.result,item.tools].filter(Boolean).join('　'))
 }
 const report=text.join('\n\n')
 assert(!/[@＠]|access_token|api[_-]?key|C:\\Users|https?:\/\//i.test(report))
 for(const key of ['home-pc','home-mobile','skills','works','games','apps','software','all',...ids.flatMap(id=>[id+'-pc',id+'-mobile'])])assert(fs.statSync(out+'/'+key+'.png').size>1000)
 fs.writeFileSync(out+'/review.md',report)
 fs.writeFileSync(out+'/READY.txt',commit+' OK')
}
