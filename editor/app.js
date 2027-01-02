import {removed,recycle} from './bin.js'
import {configure,stories} from './sections.js'
import {api} from './api.js'
import {connect} from './frame.js'
import {pictures} from './images.js'

const $=id=>document.getElementById(id)
const site=$('site'), panel=$('panel'), body=$('body')
const initial=await api('session')
let {revision,doc,library,entries}=initial
let mode='view',frame,timer,saving,conflict=false,dirty=false,meta={},notice,activeGroup
const undo=[],redo=[],originals=new Map(),labels=new Map()
const showKey='show-hidden-'+location.port
const keepDead=next=>{
 for(const k in doc)if(k.startsWith('dead:')){next[k]=true;delete next['bin:'+k.slice(5)]}
 return next
}
const namespace=()=>site.contentWindow.location.hash.slice(2)||'ホーム'
function el(tag,text,parent=body){
 const n=document.createElement(tag)
 n.textContent=text
 parent.append(n)
 return n
}
function button(text,fn,parent){const b=el('button',text,parent);b.onclick=fn;return b}
function open(title){
 body.onpaste=body.ondrop=body.ondragover=null
 $('heading').textContent=title
 body.replaceChildren()
 panel.hidden=false
 panel.scrollTop=0
}
function close(){panel.hidden=true;body.onpaste=body.ondrop=body.ondragover=null;body.replaceChildren()}
function toast(text){
 clearTimeout(notice)
 $('toast').textContent=text;$('toast').hidden=false
 notice=setTimeout(()=>$('toast').hidden=true,3600)
}
function status(text){
 delete $('status').dataset.auto
 $('status').textContent=text
 $('status').className=/失敗|未保存/.test(text)?'warn':''
 $('undo').disabled=!undo.length
 $('redo').disabled=!redo.length
}
function updateMode(next){
 frame?.finish()
 close()
 const changed=(mode==='edit')!==(next==='edit')
 mode=next
 $('return-edit').hidden=mode!=='preview'
 $('start').hidden=mode!=='view'
 $('dock').hidden=mode!=='edit'
 $('format').hidden=true
 if(next==='view')resize(0)
 if(changed&&Object.keys(doc).some(k=>k.startsWith('hide:shot/')))reloadGallery()
 else frame?.draw()
}
function reloadGallery(){
 const y=site.contentWindow.scrollY
 site.addEventListener('load',()=>setTimeout(()=>site.contentWindow.scrollTo(0,y),80),{once:true})
 site.contentWindow.location.reload()
}
function refresh(old){
 if(!frame)return
 const gallery=Object.keys({...old,...doc}).some(k=>/^((bin|dead):(shot|skills|works)[/]|add:|trash:(?!about[/])|hide:works[/]|class:|links:|order:shots\/|hide:shot\/)/.test(k)&&JSON.stringify(old[k])!==JSON.stringify(doc[k]))
 if(gallery)reloadGallery();else frame.draw()
}
function record(next,label,group=crypto.randomUUID(),quiet=false,restore=false,page=namespace()){
 keepDead(next)
 const old=doc
 if(JSON.stringify(old)===JSON.stringify(next))return
 if(activeGroup!==group){undo.push(old);if(undo.length>150)undo.shift()}
 activeGroup=group
 redo.length=0
 doc=next
 queue({label,group,page,restore})
 if(!quiet)refresh(old)
}
function change(key,value,group,quiet=false){
 const next={...doc}
 if(value==null)delete next[key];else next[key]=value
 record(next,labels.get(key)||key,group,quiet)
}
// A separate rescue copy per active tab. SQLite remains the source of truth.
const rescuePrefix='playful:pending:',rescueKey=rescuePrefix+crypto.randomUUID()
const lock=key=>navigator.locks?.request(key,()=>new Promise(resolve=>window.addEventListener('pagehide',resolve,{once:true})))
lock(rescueKey)
function checkpoint(){
 try{
  if(dirty)localStorage.setItem(rescueKey,JSON.stringify({revision,doc,time:Date.now()}))
  else localStorage.removeItem(rescueKey)
 }catch{toast('ブラウザの一時退避ができません。保存状態を確認してください')}
}
async function recover(){
 if(!navigator.locks)return
 const keys=Object.keys(localStorage).filter(k=>k.startsWith(rescuePrefix)&&k!==rescueKey)
 for(const k of keys){
  await navigator.locks.request(k,{ifAvailable:true},async available=>{
   if(!available)return
   const pending=JSON.parse(localStorage.getItem(k)||'null')
   if(!pending||pending.revision!==revision||dirty)return
   if(JSON.stringify(pending.doc)===JSON.stringify(doc)){localStorage.removeItem(k);return}
   if(confirm(new Date(pending.time).toLocaleString('ja-JP')+' の未保存の編集を復旧して保存しますか？')){
    record(pending.doc,'未保存内容を復旧')
    if(await save())localStorage.removeItem(k)
   }
  })
 }
}
function queue(info){
 meta=info;dirty=true;checkpoint()
 status('未保存');clearTimeout(timer)
 timer=setTimeout(async()=>{if(await save()&&!dirty)$('status').dataset.auto='true'},950)
}
async function save(){
 clearTimeout(timer)
 if(saving){await saving;return dirty&&!conflict?save():!dirty}
 if(!dirty)return true
 if(conflict){toast('別のタブで更新されました。設定の「競合を確認」を開いてください。');return false}
 const sent=doc,info=meta
 status('保存中…')
 saving=(async()=>{
  try{
   const result=await api('save',{revision,doc:sent,...info})
   revision=result.revision
   dirty=sent!==doc||meta!==info
   checkpoint()
   status(dirty?'未保存':'保存済み')
   if(dirty)timer=setTimeout(save,200)
   return true
  }catch(e){
   if(e.status===403){
    try{const session=await api('session');if(session.revision!==revision)e.status=409}catch{}
   }
   conflict=e.status===409
   status('保存に失敗しました')
   if(!conflict)timer=setTimeout(save,4500)
   toast(conflict?'別のタブと競合しました。設定で確認できます。':'保存できません。編集内容を保持し、再試行します。')
   return false
  }finally{saving=null}
 })()
 return saving
}
function step(back){
 frame.finish()
 const stack=back?undo:redo
 if(!stack.length)return
 const old=doc
 ;(back?redo:undo).push(old)
 doc=keepDead(stack.pop());activeGroup=null
 queue({label:back?'元に戻す':'やり直す',page:namespace(),group:crypto.randomUUID()})
 refresh(old)
}
function summary(key,value,parent){
 if(value==null)value=originals.get(key)
 if(key.startsWith('pic:')&&value?.src){
  const img=el('img','',parent);img.src=value.src;img.alt=value.alt||''
 }else el('p',value?.text??(value===true?(key.startsWith('share:')?'表示':'非表示'):Array.isArray(value)?value.join(' → '):typeof value==='object'&&value?JSON.stringify(value):value??'自動生成の状態'),parent)
}
async function restore(next,label){
 if(!await save())return
 record(next,label,undefined,false,true)
 if(await save()){close();toast('復元しました。復元直前の状態も履歴に残っています。')}
}
function confirmRestore(next,label){
 open('復元の確認')
 el('p',label+'\n変更前に現在の内容をバックアップします。')
 button('復元する',()=>restore(next,label)).className='primary'
 button('キャンセル',close)
}
async function historyPanel(){
 frame.finish()
 if(!await save())return
 const rows=await api('history')
 open('編集履歴とバックアップ')
 button('自動生成時に戻す',()=>confirmRestore({},'全体を初期状態へ'))
 let count=0
 function more(){
  const end=Math.min(count+30,rows.length)
  for(;count<end;count++){
   const row=rows[count],box=el('section','')
   el('strong',new Date(row.stamp).toLocaleString('ja-JP')+'　'+row.page,box)
   el('p',(row.backup?'◆ ':'')+row.label,box)
   button('変更を見る・復元',async()=>{
    const next=await api('version',{id:row.id})
    const before=row.id>1?await api('version',{id:row.id-1}):{}
    open('履歴の詳細')
    el('p',row.page+'　'+new Date(row.stamp).toLocaleString('ja-JP'))
    button('この日時に戻す',()=>confirmRestore(next,'全体を指定日時へ'))
    const keys=new Set(rows.filter(r=>r.page===row.page).flatMap(r=>r.keys||[]))
    const patch=(source,keys)=>{
     const copy={...doc}
     for(const key of keys)if(key in source)copy[key]=source[key];else delete copy[key]
     return copy
    }
    if(keys.size)button('このページを戻す',()=>confirmRestore(patch(next,keys),row.page+' の編集項目を復元'))
    for(const k of row.keys||[]){
     const block=el('section','')
     el('strong',labels.get(k)||k,block)
     el('h3','変更前',block);summary(k,before[k],block)
     el('h3','変更後',block);summary(k,next[k],block)
     button('変更前に戻す',()=>confirmRestore(patch(before,[k]),'項目を変更前に戻す'),block)
     button('変更後を採用',()=>confirmRestore(patch(next,[k]),'項目を復元'),block)
    }
    button('履歴一覧へ',historyPanel)
   },box)
  }
  if(count<rows.length)button('さらに表示',e=>{e.target.remove();more()})
 }
 more()
}
function overrides(hidden){
 open(hidden?'非表示の項目':'手動編集の保護')
 const keys=Object.keys(doc).filter(k=>!k.startsWith('bin:')&&!k.startsWith('dead:')&&hidden===k.startsWith('hide:')&&!removed(doc,k.slice(5)))
 if(!keys.length)el('p','該当する項目はありません。')
 for(const k of keys){
  const box=el('section','')
  el('strong',labels.get(k)||k,box)
  if(!hidden){
   el('h3','手動編集',box);summary(k,doc[k],box)
   el('h3','現在の自動生成データ',box);summary(k,undefined,box)
   button('手動を維持',close,box)
  }
  button(hidden?'再表示':'保護を解除して元データを採用',()=>{
   const next={...doc};delete next[k]
   if(hidden){change(k,null);overrides(true)}
   else confirmRestore(next,'この項目の保護を解除')
  },box)
 }
}
function settings(){
 open('編集設定')
 el('p','リンクは Alt＋クリックで移動。プレビューからは Esc または2本指タップで戻れます。')
 button('バーを上下に移動',()=>{$('dock').classList.toggle('up');close()})
 button('手動編集の保護・比較',()=>overrides(false))
 button('画像ライブラリ',()=>pictures(ui))
 button('手動バックアップ',async()=>{
  if(!await save())return
  queue({page:namespace(),label:'手動バックアップ',backup:true,group:crypto.randomUUID()})
  if(await save())toast('バックアップを履歴に保存しました')
 })
 if(conflict)button('競合を確認',async()=>{
  const other=await api('session')
  open('競合を確認')
  el('p','別のタブで保存されています。採用する内容を選んでください。')
  for(const k of Object.keys({...doc,...other.doc})){
   if(JSON.stringify(doc[k])===JSON.stringify(other.doc[k]))continue
   const box=el('section','');el('strong',labels.get(k)||k,box)
   el('h3','この画面',box);summary(k,doc[k],box)
   el('h3','保存先',box);summary(k,other.doc[k],box)
  }
  button('保存先を読み直す',()=>{if(confirm('この画面の未保存分を破棄しますか？')){dirty=false;location.reload()}})
  button('保存先を退避してこの画面を採用',async()=>{
   if(!confirm('他のタブの状態をバックアップして全体を上書きしますか？'))return
   revision=other.revision;conflict=false
   queue({...meta,restore:true});if(await save())close()
  })
 })
 el('h3','作品の並び順')
 for(const group of ['home','apps','software']){
  el('p',({home:'新着作品',apps:'アプリ',software:'ソフトウェア'})[group])
  const select=el('select','')
  for(const [key,name] of Object.entries({new:'制作日が新しい順',old:'制作日が古い順',updated:'更新日が新しい順',manual:'手動順'})){
   el('option',name,select).value=key
  }
  select.value=doc['sort:'+group]||'new'
  select.onchange=()=>change('sort:'+group,select.value)
 }
 el('h3','ローカル専用')
 button('保存してサーバーを終了',async()=>{
  if(!confirm('他のタブも終了します。保存済みですか？')||!await save())return
  await api('stop')
  document.body.textContent='編集環境を終了しました。このタブを閉じてください。'
 })
}
function resize(width){
 if(width<0)width=Math.round(Number(prompt('画面幅を入力（320～2560）','390')))
 site.style.width=width?Math.max(320,Math.min(width,2560))+'px':'100%'
 if(!width)$('width').value='0'
}
function keys(e){
 if(e.isComposing||e.keyCode===229||frame?.composing)return
 if(mode==='preview'&&e.key==='Escape'){updateMode('edit');return}
 if(mode!=='edit')return
 if(e.key==='Escape'&&!panel.hidden){close();return}
 if(!(e.ctrlKey||e.metaKey))return
 const key=e.key.toLowerCase()
 if(!['z','y','s'].includes(key))return
 if(e.target.matches('input,textarea,select')&&key!=='s')return
 e.preventDefault()
 if(key==='s'){frame.finish();save()}else step(key==='z'&&!e.shiftKey)
}
// Modal edits are a single revision. Do not queue an automatic retry after cancellation.
async function commitForm(base,next,label){
 if(!await save()||doc!==base)throw Error('保存内容が変わりました。入力内容を控えて再確認してください。')
 if(JSON.stringify(doc)===JSON.stringify(next))return
 const group=crypto.randomUUID()
 const result=await api('save',{revision,doc:next,label,group,page:namespace()})
 revision=result.revision
 undo.push(base);redo.length=0;activeGroup=null
 doc=next
 status('保存済み')
 refresh(base)
}
const ui=window.studio={
 commitForm,removed:id=>removed(doc,'work/'+id)||removed(doc,'category/'+entries.find(w=>w.id===id)?.category),
 get showHidden(){return localStorage.getItem(showKey)!=='off'},
 overrides:()=>overrides(false),$,el,open,close,button,toast,save,keys,entries,originals,labels,change,record,
 get doc(){return doc},get editing(){return mode==='edit'},
 get library(){return library},set library(value){library=value},
 image:(...args)=>pictures(ui,...args),
 returnTouch:e=>{if(mode==='preview'&&e.touches.length===2)updateMode('edit')},
 defaults:initial.stories,stories:()=>stories(ui),
 prepare(works){
  for(const w of works){
   if(!w.screenshots)continue
   const order=doc['order:shots/'+w.id]||[]
   const key=i=>i.src.split('/').pop()
   const rank=i=>order.includes(key(i))?order.indexOf(key(i)):1e6
   w.screenshots=w.screenshots.filter(i=>!removed(doc,'shot/'+w.id+'/'+key(i))&&(ui.editing&&ui.showHidden||!doc['hide:shot/'+w.id+'/'+key(i)])).sort((a,b)=>rank(a)-rank(b))
  }
  return works
 }
}
for(const b of document.querySelectorAll("[data-mark=color]"))b.style.color=b.value
let firstLoad=true
site.onload=()=>{frame=connect(site.contentWindow,ui);if(firstLoad){firstLoad=false;recover()}}
$('return-edit').onclick=()=>updateMode('edit')
site.src='/site/'+location.hash
window.addEventListener('hashchange',()=>{if(site.contentWindow.location.hash!==location.hash)site.contentWindow.location.hash=location.hash})
$('start').onclick=()=>updateMode('edit')
$('fold').onclick=()=>{$('fold').textContent=$('dock').classList.toggle('small')?'展開':'収納'}
$('width').onchange=e=>resize(+e.target.value)
$('preview').onclick=()=>{updateMode('preview');save();site.focus()}
$('exit').onclick=async()=>{frame.finish();if(await save())updateMode('view')}
$('undo').onclick=()=>step(true)
$('redo').onclick=()=>step(false)
$('save').onclick=()=>{frame.finish();save()}
$('history').onclick=historyPanel
$('sections').onclick=()=>configure(ui)
$('settings').onclick=settings
$('trash').onclick=()=>recycle(ui)
$('show-hidden').checked=ui.showHidden
$('show-hidden').onchange=e=>{
 localStorage.setItem(showKey,e.target.checked?'on':'off')
 if(Object.keys(doc).some(k=>k.startsWith('hide:shot/')))reloadGallery();else frame.draw()
}
$('hidden').onclick=()=>overrides(true)
$('close').onclick=close
document.addEventListener('paste',e=>{if(!panel.hidden&&body.onpaste&&!body.contains(e.target))body.onpaste(e)})
document.addEventListener('keydown',keys)
document.addEventListener('touchstart',ui.returnTouch)
window.addEventListener('beforeunload',e=>{if(dirty||saving){e.preventDefault();e.returnValue=''}})
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()})
window.addEventListener('unhandledrejection',e=>toast('処理に失敗しました。'+e.reason.message))
status('保存済み')
if(location.search==='?edit=profile'&&location.hash==='#/about')updateMode('edit')
