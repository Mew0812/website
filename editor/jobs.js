import {api} from './api.js'
import {displayDate} from './date.js'

const fields={
 title:'実績タイトル',received:'受注日',delivered:'納品日',client:'依頼元',type:'業務カテゴリー',
 request:'依頼内容',action:'対応内容',result:'成果',tools:'使用したツール',url:'参考URL'
}
const choices={
 client:['クラウドワークス','ランサーズ','ココナラ','直接依頼','その他'],
 type:['ソフトウェア開発','アプリ開発','Webサイト制作','業務効率化','作業自動化','データ入力','データ整理','データ分析','画像制作','動画制作','その他']
}
const paragraphs=['request','action','result','tools']
const ids=doc=>doc['order:jobs']||[]
const value=(doc,id,key)=>doc['text:job/'+id+'/'+key]?.text||''
const pictures=(doc,id)=>(doc['order:job/'+id]||[]).map(key=>doc['pic:job/'+id+'/'+key]).filter(Boolean)
const allowed=url=>/^https?:\/\//i.test(url)&&URL.canParse(url)
const uid=()=> 'n'+crypto.randomUUID()
function sorted(doc){
 const all=ids(doc)
 const manual=doc['order:manualJobs']
 if(manual)return [...new Set([...manual,...all])].filter(id=>all.includes(id))
 const date=id=>value(doc,id,'delivered')||value(doc,id,'received')
 return [...all].sort((a,b)=>date(b).localeCompare(date(a)))
}

function form(ui,id,duplicate=false){
 const {el,button,doc}=ui
 const fresh=!id||duplicate
 const target=fresh?uid():id
 const key='job/'+target
 ui.open(fresh?'実績を追加':'実績を編集')
 const box=el('form','')
 box.className='job-form'
 const inputs={}
 for(const [name,label] of Object.entries(fields)){
  const line=el('label',label+(name==='title'?'（必須）':''),box)
  const input=inputs[name]=el(paragraphs.includes(name)?'textarea':'input','',line)
  input.name=name
  if(['received','delivered'].includes(name))input.type='date'
  if(name==='url')input.type='url'
  if(name==='title')input.required=true
  input.value=value(doc,id,name)
  input.maxLength=30000
  if(choices[name]){
   const list=el('datalist','',line)
   list.id='job-'+name
   input.setAttribute('list',list.id)
   input.placeholder='候補から選択または自由入力'
   for(const v of new Set([...choices[name],...ids(doc).map(i=>value(doc,i,name)).filter(Boolean)]))el('option','',list).value=v
  }
 }
 const pics=pictures(doc,id)
 const file=el('input','',el('label','参考画像（複数選択可）',box))
 file.type='file';file.multiple=true;file.accept='image/*'
 const gallery=el('div','',box)
 const render=()=>{
  gallery.replaceChildren()
  pics.forEach((pic,i)=>{
   const row=el('div','',gallery)
   el('img','',row).src=pic.src
   for(const [label,delta] of [['↑',-1],['↓',1],['削除',0]]){
    const b=button(label,()=>{
     pics.splice(i,1)
     if(delta)pics.splice(i+delta,0,pic)
     render()
    },row)
    b.type='button';b.disabled=!pics[i+delta]
   }
  })
 }
 render()
 const visible=el('input','',el('label',' 閲覧画面に表示する ',box))
 visible.type='checkbox';visible.checked=!fresh&&!!doc['share:'+key]
 el('small','依頼元・画像・リンクに公開許可のない情報が含まれていないか確認してください。',box)
 const footer=el('div','',box)
 const save=el('button','保存',footer)
 save.className='primary'
 button('キャンセル',ui.close,footer).type='button'
 file.onchange=async()=>{
  save.disabled=file.disabled=true
  try{
   for(const item of file.files){
    const result=await api('image',item)
    ui.library=result.library
    pics.push({src:result.src,alt:'参考画像'})
    render()
   }
  }catch(e){ui.toast(e.message)}
  finally{file.value='';save.disabled=file.disabled=false}
 }
 box.onsubmit=e=>{
  e.preventDefault()
  if(save.disabled)return
  if(!inputs.title.value.trim())return ui.toast('実績タイトルを入力してください')
  if(inputs.url.value&&!allowed(inputs.url.value))return ui.toast('http または https のURLを入力してください')
  if(ui.doc!==doc)return ui.toast('編集中に変更がありました。閉じて再度開いてください')
  const next={...doc}
  if(fresh){
   next['order:jobs']=[...ids(doc),target]
   if(doc['order:manualJobs'])next['order:manualJobs']=[...sorted(doc),target]
  }
  for(const [name,input] of Object.entries(inputs)){
   const text=input.value.trim()
   const prop='text:'+key+'/'+name
   if(text)next[prop]=text===value(doc,id,name)?doc['text:job/'+id+'/'+name]:{text,marks:[]}
   else delete next[prop]
  }
  for(const k of doc['order:'+key]||[])delete next['pic:'+key+'/'+k]
  next['order:'+key]=pics.map(pic=>{
   const imageId=uid()
   next['pic:'+key+'/'+imageId]=pic
   return imageId
  })
  if(visible.checked)next['share:'+key]=true
  else delete next['share:'+key]
  ui.record(next,fresh?'受注実績の追加':'受注実績の編集')
  ui.close();ui.save()
 }
 inputs.title.focus()
}

export function jobs(d,ui,field){
 const root=d.getElementById('jobs')
 if(!root)return
 const {doc,editing}=ui
 if(root.contains(d.activeElement)&&d.activeElement.isContentEditable)return
 const signature=JSON.stringify([editing,doc])
 if(root.rendered===signature)return
 root.rendered=signature
 root.replaceChildren()
 const node=(parent,tag,text='',cls='')=>{
  const el=d.createElement(tag)
  el.className=cls;el.textContent=text;parent.append(el)
  return el
 }
 const button=(parent,label,action)=>{node(parent,'button',label).onclick=action}
 if(editing){
  button(root,'＋ 実績を追加',()=>form(ui))
  if(doc['order:manualJobs'])button(root,'日付順に戻す',()=>ui.change('order:manualJobs',null))
  node(root,'p','表示する前に、依頼元や画像の公開許可をご確認ください。')
 }
 const order=sorted(doc)
 order.forEach((id,i)=>{
  const key='job/'+id
  const read=name=>value(doc,id,name)
  const shown=doc['share:'+key]
  if(!editing&&(!shown||!read('title').trim()))return
  const card=node(root,'article','','job')
  const inline=(tag,name)=>{
   const n=node(card,tag)
   n.dataset.guide=fields[name]
   field(n,key+'/'+name,fields[name],name!=='title')
  }
  if(editing)node(card,'small',shown?'表示中':'非表示')
  inline('h2','title')
  const facts=node(card,'div','','facts')
  for(const name of ['received','delivered','client','type']){
   const v=read(name)
   if(!v)continue
   if(choices[name])node(facts,'span',fields[name]+'　'+v)
   else node(facts,'time',fields[name]+'　'+displayDate(v)).dateTime=v
  }
  for(const name of paragraphs)if(read(name).trim()){
   node(card,'h3',fields[name])
   inline('p',name)
  }
  const pics=pictures(doc,id)
  if(pics.length){
   const list=node(card,'div','','job-images')
   for(const pic of pics){
    const img=node(list,'img')
    img.alt=pic.alt;img.loading='lazy';img.src=pic.src
   }
  }
  if(allowed(read('url'))){
   const link=node(card,'a','参考サイトを見る')
   link.href=read('url');link.target='_blank';link.rel='noopener noreferrer'
  }
  if(!editing)return
  const bar=node(card,'div','','job-controls')
  button(bar,'編集',()=>form(ui,id))
  button(bar,'複製',()=>form(ui,id,true))
  button(bar,shown?'非表示にする':'表示する',()=>{
   if(!shown&&!read('title').trim())return ui.toast('実績タイトルを入力してください')
   ui.change('share:'+key,shown?null:true)
  })
  for(const delta of [-1,1])if(order[i+delta])button(bar,delta===1?'下へ':'上へ',()=>{
   const next=[...order]
   next.splice(i,1);next.splice(i+delta,0,id)
   ui.change('order:manualJobs',next)
  })
  button(bar,'削除',()=>{
   if(!confirm('この実績を削除しますか？ 履歴から復元できます。'))return
   const next={...doc,'order:jobs':ids(doc).filter(v=>v!==id)}
   if(doc['order:manualJobs'])next['order:manualJobs']=order.filter(v=>v!==id)
   for(const k of Object.keys(next))if(k.endsWith(':'+key)||k.includes(':'+key+'/'))delete next[k]
   ui.record(next,'受注実績の削除')
  })
 })
}
