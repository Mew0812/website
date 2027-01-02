export const removed=(doc,key)=>!!(doc['bin:'+key]||doc['dead:'+key])
export function discard(ui,key,name,kind,preview='',parent){
 if(!key||removed(ui.doc,key))return
 const important=/^(work|category)\//.test(key)
 if(important&&!confirm('「'+name+'」全体をゴミ箱に移動しますか？ 所属作品や元ファイルは削除しません。'))return
 ui.change('bin:'+key,{parent,name:name.slice(0,100),kind,page:ui.$('site').contentWindow.location.hash||'#/',time:new Date().toISOString(),preview:preview.slice(0,180)})
}
export function recycle(ui){
 const {el,button,doc}=ui
 ui.open('ゴミ箱')
 const all=Object.keys(doc).filter(k=>k.startsWith('bin:'))
 if(!all.length){el('p','ゴミ箱は空です');return}
 const selected=new Set()
 function restore(keys){
  const next={...ui.doc}
  for(const k of keys){
   const parent=doc[k].parent
   if(parent&&next['bin:'+parent]&&confirm('親セクションも復元しますか？'))delete next['bin:'+parent]
   delete next[k]
  }
  ui.record(next,'ゴミ箱から復元');recycle(ui)
 }
 button('選択した項目を復元',()=>restore(selected))
 for(const k of all){
  const b=el('section',''),v=doc[k],line=el('label',v.name,b)
  const check=el('input','',line);check.type='checkbox'
  check.onchange=()=>check.checked?selected.add(k):selected.delete(k)
  el('p',v.kind+' ・ '+v.page+' ・ '+new Date(v.time).toLocaleString('ja-JP'),b)
  el('p',v.preview,b)
  button('復元',()=>restore([k]),b)
  button('完全削除',async()=>{
   if(!confirm('「'+v.name+'」を完全削除しますか？ 編集履歴や元に戻す操作では再表示できません。バックアップ、Git履歴、共有画像、生成元ファイルには残ります。'))return
   const key=k.slice(4),next={...ui.doc,['dead:'+key]:true}
   delete next[k]
   try{await ui.commitForm(ui.doc,next,'完全削除');recycle(ui)}catch(e){ui.toast(e.message)}
  },b).className='danger'
 }
}
