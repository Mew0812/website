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

const symbols={
 basic:'M8 5H4v16h16V5h-4M8 3h8v5H8zM8 12h8M8 16h5',
 work:'M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h4',
 result:'M7 3h10v6a5 5 0 0 1-10 0zM7 5H3q0 7 5 7M17 5h4q0 7-5 7M12 14v6M7 21h10',
 media:'M3 4h18v16H3zM3 17l6-6 5 5 3-3 4 4M15 8h1',
 eye:'M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 upload:'M3 5h10M3 5v15h18v-8M3 17l6-6 5 5 3-3 4 4M18 2v7M14.5 5.5h7'
}
function icon(parent,name){
 const d=parent.ownerDocument,ns='http://www.w3.org/2000/svg'
 const svg=d.createElementNS(ns,'svg'),path=d.createElementNS(ns,'path')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
 path.setAttribute('d',symbols[name]);svg.append(path);parent.prepend(svg)
}

function form(ui,id,duplicate=false){
 const {el,doc}=ui
 const d=ui.$('site').contentDocument,win=d.defaultView
 const fresh=!id||duplicate,target=fresh?uid():id,key='job/'+target
 const pics=pictures(doc,id),inputs={},groups={}
 const dialog=el('dialog','',d.body)
 dialog.className='job-modal'
 const box=el('form','',dialog)
 box.className='job-form';box.noValidate=true
 const btn=(parent,label,action)=>{
  const button=el('button',label,parent)
  button.type='button';button.onclick=action
  return button
 }
 const header=el('header','',box)
 const title=el('h2',fresh?'実績を追加':'実績を編集',header)
 title.id='job-heading';dialog.setAttribute('aria-labelledby',title.id)
 const close=btn(header,'×',cancel)
 close.setAttribute('aria-label','閉じる')
 const scroll=el('div','',box)
 scroll.className='job-scroll'
 function group(name,label,opened=false){
  const part=groups[name]=el('details','',scroll)
  part.open=opened
  const head=el('summary',label,part)
  icon(head,name)
  el('small','',head)
  part.ontoggle=()=>{if(part.open)grow()}
  return part
 }
 const basic=group('basic','基本情報',true),work=group('work','仕事内容',true)
 const result=group('result','成果'),media=group('media','添付資料')
 let dates
 for(const [name,label] of Object.entries(fields)){
  if(name==='received')dates=el('div','',basic),dates.className='job-dates'
  const section=({title:basic,received:dates,delivered:dates,client:basic,type:work,request:work,action:work,result,tools:result})[name]
  if(section)inputField(section,name,label)
 }
 function inputField(parent,name,label){
  const line=el('label',label,parent)
  if(name==='title')el('small','必須',line)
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
 function grow(){
  for(const t of scroll.querySelectorAll('textarea'))if(t.offsetWidth){
   t.style.height='auto'
   t.style.height=(t.scrollHeight+3)+'px'
  }
 }
 const drop=btn(media,'画像を追加',()=>file.click())
 drop.className='job-drop';icon(drop,'upload')
 const file=el('input','',media)
 file.type='file';file.multiple=true;file.accept='image/*';file.hidden=true
 const count=el('strong','',media),gallery=el('div','',media)
 gallery.className='job-thumbs'
 inputField(media,'url',fields.url)
 const bottom=el('div','',box)
 bottom.className='job-bottom'
 const visibility=el('label','公開設定',bottom)
 icon(visibility,'eye')
 const visible=el('input','',visibility)
 visible.type='checkbox';visible.setAttribute('role','switch')
 visible.checked=!fresh&&!!doc['share:'+key]
 const state=el('strong','',visibility)
 el('small','依頼元・画像・リンクに公開許可のない情報が含まれていないか確認してください。',bottom)
 const error=el('output','',bottom)
 error.setAttribute('role','alert')
 const actions=el('footer','',bottom)
 const discard=btn(actions,'キャンセル',cancel)
 const preview=btn(actions,'プレビュー',()=>{
  const draft=collect()
  draft['order:jobs']=[target]
  draft['share:'+key]=true
  if(!inputs.title.value.trim())draft['text:'+key+'/title']={text:'タイトル未入力',marks:[]}
  popup('保存前のプレビュー',pane=>{
   jobs(d,{doc:draft,editing:false,library:ui.library},(n,k)=>{n.textContent=draft['text:'+k]?.text||''},pane)
  })
 })
 const save=btn(actions,'保存',submit)
 save.className='primary'
 let busy=false,composing=false,drag=-1
 function lock(on){
  busy=on
  scroll.inert=on
  for(const b of [save,discard,preview,visible,close,file])b.disabled=on
 }
 function popup(label,render){
  const pane=el('dialog','',d.body)
  pane.className='job-preview';pane.setAttribute('aria-label',label)
  const top=el('header','',pane)
  el('strong',label,top)
  btn(top,'閉じる',()=>pane.close())
  render(el('div','',pane))
  const y=scroll.scrollTop
  pane.onclose=()=>{pane.remove();scroll.scrollTop=y}
  pane.showModal()
 }
 function refresh(){
  state.textContent=visible.checked?'表示する':'非表示'
  for(const section of Object.values(groups)){
   const filled=[...section.querySelectorAll('input:not([type=file]),textarea')].some(n=>n.value.trim())||section===media&&pics.length
   section.querySelector('summary small').textContent=filled?'入力済み':''
  }
 }
 function move(i,j){
  if(i<0||j<0||j>=pics.length)return
  pics.splice(j,0,pics.splice(i,1)[0])
  render()
 }
 function render(){
  gallery.replaceChildren()
  count.textContent='参考画像　'+pics.length+'枚'
  pics.forEach((pic,i)=>{
   const row=el('div','',gallery)
   const thumb=btn(row,'',()=>popup('参考画像 '+(i+1),area=>{el('img','',area).src=pic.src}))
   thumb.setAttribute('aria-label','画像'+(i+1)+'を拡大')
   el('img','',thumb).src=pic.src
   el('span',i===0?'先頭':String(i+1),thumb)
   row.draggable=true
   row.ondragstart=e=>{drag=i;e.dataTransfer.setData('text/plain',String(i))}
   row.ondragend=()=>drag=-1
   row.ondragover=e=>e.preventDefault()
   row.ondrop=e=>{e.preventDefault();move(drag,i);drag=-1}
   btn(row,'←',()=>move(i,i-1)).disabled=i===0
   btn(row,'→',()=>move(i,i+1)).disabled=i===pics.length-1
   btn(row,'削除',()=>{pics.splice(i,1);render()})
  })
  refresh()
 }
 async function upload(files){
  if(busy)return
  lock(true);error.textContent='画像を取り込み中…'
  const errors=[]
  try{
   for(const item of Array.from(files)){
    try{
     if(item.size>16*1024*1024)throw Error('1枚16MB以下の画像を選択してください')
     const res=await api('image',item)
     ui.library=res.library
     pics.push({src:res.src,alt:'参考画像'})
    }catch(e){errors.push(e.message)}
   }
   render()
  }finally{file.value='';lock(false);error.textContent=errors.join('、')}
 }
 file.onchange=()=>upload(file.files)
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('dropping')}
 drop.ondragleave=()=>drop.classList.remove('dropping')
 drop.ondrop=e=>{e.preventDefault();drop.ondragleave();upload(e.dataTransfer.files)}
 box.ondrop=e=>{if(e.dataTransfer.files.length)e.preventDefault()}
 function collect(){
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
  return next
 }
 const snapshot=()=>JSON.stringify([Object.values(inputs).map(n=>n.value),pics.map(p=>p.src),visible.checked])
 const original=snapshot()
 function warn(e){if(snapshot()!==original||busy){e.preventDefault();e.returnValue=''}}
 function cancel(){
  if(!busy&&(original===snapshot()||confirm('保存していない変更を破棄しますか？')))dialog.close()
 }
 function invalid(input,message){
  input.closest('details').open=true
  input.focus();input.scrollIntoView({block:'center'})
  error.textContent=message
 }
 async function submit(){
  if(busy||composing)return
  if(!inputs.title.value.trim())return invalid(inputs.title,'実績タイトルを入力してください')
  if(inputs.url.value&&!allowed(inputs.url.value))return invalid(inputs.url,'http または https のURLを入力してください')
  lock(true);save.textContent='保存中';error.textContent=''
  try{
   if(snapshot()!==original||fresh)await ui.commitForm(doc,collect(),fresh?'受注実績の追加':'受注実績の編集')
   dialog.close()
   ui.toast('実績を保存しました')
  }catch(e){error.textContent='保存できませんでした。'+e.message}
  finally{lock(false);save.textContent='保存'}
 }
 box.oninput=e=>{refresh();if(e.target.matches('textarea'))grow()}
 box.oncompositionstart=()=>composing=true
 box.oncompositionend=()=>composing=false
 box.onsubmit=e=>e.preventDefault()
 dialog.oncancel=e=>{e.preventDefault();cancel()}
 const y=win.scrollY
 const dock=ui.$('dock')
 const viewport=window.visualViewport
 function fit(){
  const height=Math.min(viewport?.height||win.innerHeight,win.innerHeight)
  dialog.style.setProperty('--vh',height+'px')
  dialog.style.top=(viewport?.offsetTop||0)+'px'
  grow()
  if(dialog.contains(d.activeElement))d.activeElement.scrollIntoView({block:'nearest'})
 }
 dialog.onclose=()=>{
  dialog.remove()
  dock.hidden=!ui.editing
  window.removeEventListener('beforeunload',warn)
  viewport?.removeEventListener('resize',fit)
  win.scrollTo({top:y,behavior:'instant'})
 }
 dock.hidden=true
 window.addEventListener('beforeunload',warn)
 viewport?.addEventListener('resize',fit)
 render();dialog.showModal();fit()
}

export function jobs(d,ui,field,root=d.getElementById('jobs')){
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
   const gallery=d.createElement('job-gallery')
   gallery.images=pics.map((pic,index)=>{
    const meta=ui.library.find(item=>item.src===pic.src)
    return {src:new URL(pic.src,d.location.href).href,alt:(pic.alt||'参考画像')+' '+(index+1),width:meta?.width,height:meta?.height}
   })
   card.append(gallery)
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
