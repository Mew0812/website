import {discard,removed} from './bin.js'
const names={apps:'アプリ',software:'ソフトウェア',games:'ゲーム',art:'イラスト',movies:'動画',skills:'スキル',works:'実績',about:'プロフィール'}
const shades=['#d4eaff','#ffdfc4','#ffdaea','#ffd8cc','#d6e4ff','#e7d9ff','#f9edb1','#cdf0e0']
const groups=['個人開発','業務改善','自動化','制作実績','受注実績']
export function stories(ui,includeDeleted=false){
 const data=ui.doc
 const items=ui.defaults.filter(item=>item.page!=='works')
 for(const key of Object.keys(data).filter(k=>k.startsWith('add:'))){
  const [,page,id]=key.split(/[:/]/)
  items.push({page,id,title:'新しい'+names[page],intro:'ここに説明を入力',action:'内容を入力',tools:'使用した技術',icon:page,links:[],
   ...(page==='works'?{period:'制作時期',classification:'個人開発',result:'成果を入力'}:{})})
 }
 return items.filter(s=>includeDeleted||(!removed(data,s.page+'/'+s.id)&&!data['trash:'+s.page+'/'+s.id]&&(s.page!=='works'||!data['hide:works/'+s.id]))).map(s=>{
  const key=s.page+'/'+s.id
  return {...s,classification:data['class:'+key]||s.classification,links:data['links:'+key]||s.links}
 })
}
export function configure(ui){
 const {el,button,change,labels}=ui
 ui.open('カテゴリーと掲載内容')
 function select(parent,values,current,onchange){
  const n=el('select','',parent)
  for(const [id,name] of Object.entries(values))el('option',name,n).value=id
  n.value=current;n.onchange=()=>onchange(n.value)
  return n
 }
 const page=ui.$('site').contentWindow.location.hash.slice(2).split('/')[0]
 const pick=select(ui.$('body'),names,names[page]?page:'apps',render)
 const area=el('div','')
 function render(id){
  const doc=ui.doc
  area.replaceChildren()
  const key='category/'+id
  const name=names[id]
  const flag='hide:'+key,force='always:'+id
  labels.set(force,name+' 常に表示')
  if(id==='works')el('p','実績は常に表示されます。ページ上で受注実績を追加できます。',area)
  else select(area,{auto:'自動表示',always:'常に表示',off:'非表示'},doc[flag]?'off':doc[force]||['about','games'].includes(id)&&!doc['auto:'+id]?'always':'auto',v=>{
   const next={...ui.doc}
   delete next[flag];delete next[force]
   delete next['auto:'+id]
   if(v==='off')next[flag]=true
   if(v==='always')next[force]=true
   if(v==='auto'&&['about','games'].includes(id))next['auto:'+id]=true
   ui.record(next,name+' 表示設定')
  })
  button('ページを開いて編集',()=>{ui.close();ui.$('site').contentWindow.location.hash='#/'+id},area)
  const styles={A:'/icons/A',B:'/icons/B',C:'/site/media/icons',old:'/site/media/studio'}
  const prop=k=>k==='about'?'pic:profile':'pic:category/'+k
  const icon=(style,k)=>({src:styles[style]+'/'+k+'.webp',alt:''})
  el('h3','アイコンデザイン',area)
  if(!ui.originals.has(prop(id)))ui.originals.set(prop(id),icon('C',id))
  const choices=el('div','',area)
  choices.className='icon-choices'
  for(const style of Object.keys(styles)){
   const value=icon(style,id)
   const b=button(style==='old'?'旧アイコン':style,()=>{change(prop(id),value);render(id)},choices)
   b.setAttribute('aria-pressed',(doc[prop(id)]?.src??icon('C',id).src)===value.src)
   const img=el('img','',b);img.src=value.src;img.alt=''
  }
  button('自分で画像を指定',()=>ui.image(prop(id)),area)
  el('h3','全カテゴリーをまとめて変更',area)
  for(const style of Object.keys(styles)){
   button(style==='old'?'旧アイコンに統一':style+'に統一',()=>{
    const next={...ui.doc}
    for(const k of Object.keys(names))next[prop(k)]=icon(style,k)
    ui.record(next,'カテゴリーアイコン一括変更')
    render(id)
   },area)
  }
  for(const [part,title] of [['chip','テーマカラー'],['tint','背景グラデーション']]){
   const k=part+':'+id
   labels.set(k,name+' '+title)
   el('h3',title,area)
   const input=el('input','',area)
   input.type='color';input.value=doc[k]||(part==='chip'?shades[Object.keys(names).indexOf(id)]:'#ffffff')
   const group=crypto.randomUUID()
   input.oninput=()=>change(k,input.value,group)
   for(const color of shades){
    const b=button('',()=>{input.value=color;change(k,color)},area)
    b.className='swatch';b.style.background=color;b.title=title+' '+color
   }
   button('標準に戻す',()=>change(k,null),area)
  }
  el('p','名称・説明・画像はページ上でクリックして変更できます。順番はホームのカードをドラッグしてください。',area)
  if(id==='works'&&!stories(ui,true).some(s=>s.page===id))return
  if(!['skills','works'].includes(id))return
  const add=button(name+'を追加',()=>{
   const k='add:'+id+'/n'+crypto.randomUUID()
   labels.set(k,name+'の追加')
   const frame=ui.$('site')
   frame.addEventListener('load',()=>{
    const win=frame.contentWindow
    if(win.location.hash!=='#/'+id)win.location.hash='#/'+id
    setTimeout(()=>win.document.querySelector('.story[data-slot="'+k.split('/')[1]+'"]')?.scrollIntoView({block:'center'}),220)
   },{once:true})
   change(k,true);ui.close()
  },area)
  add.className='primary'
  if(id==='works')add.remove()
  for(const item of stories(ui,true).filter(s=>s.page===id)){
   const box=el('section','',area),k=id+'/'+item.id
   const title=doc['text:'+k+'/title']?.text??item.title
   el('strong',title,box)
   for(const prefix of ['trash','class','links','hide'])labels.set(prefix+':'+k,title+' '+({trash:'削除',class:'分類',links:'関連作品',hide:'非表示'})[prefix])
   function toggle(prefix,on,off){
    const prop=prefix+':'+k
    button(doc[prop]?off:on,()=>{change(prop,doc[prop]?null:true);ui.close()},box)
   }
   if(doc['dead:'+k]){box.remove();continue}
   if(doc['trash:'+k]){toggle('trash','削除','復元');continue}
   if(doc['bin:'+k]){toggle('bin','削除','復元');continue}
   button('削除',()=>{discard(ui,k,title,names[id],title);ui.close()},box)
   toggle('hide','非表示','再表示')
   if(id==='works')select(box,Object.fromEntries(groups.map(g=>[g,g])),item.classification,v=>change('class:'+k,v))
   const details=el('details','',box)
   el('summary','関連作品を選択',details)
   for(const w of [...ui.entries,{id:'studio',title:'Playful Studio'}]){
    const line=el('label','',details),check=el('input','',line)
    check.type='checkbox';check.checked=item.links.includes(w.id)
    line.append(ui.doc['text:'+w.id+'/title']?.text??w.title)
    check.onchange=()=>change('links:'+k,[...details.querySelectorAll('input:checked')].map(n=>n.value))
    check.value=w.id
   }
  }
 }
 render(pick.value)
}
export function decorate(d,ui,field,photo,group,hide){
 const doc=ui.doc
 const all=s=>[...d.querySelectorAll(s)]
 const page=d.location.hash.slice(2).split('/')[0]
 const entries=stories(ui)
 const visible=id=>id==='works'||!doc['hide:category/'+id]&&(id==='about'||(id==='games'&&!doc['auto:games'])||doc['always:'+id]||
  ui.entries.some(w=>w.category===id&&!ui.removed(w.id)&&!doc['hide:work/'+w.id])||entries.some(s=>s.page===id&&!doc['hide:'+id+'/'+s.id]))
 for(const n of all('[data-theme]')){
  for(const part of ['chip','tint'])n.style.setProperty('--'+part,doc[part+':'+n.dataset.theme]||'')
 }
 for(const n of all('.category-card,.site-nav a,.footer-inner nav a')){
  const id=n.hash.slice(2)
  if(!names[id])continue
  n.toggleAttribute('data-gone',!ui.editing&&!visible(id))
  n.toggleAttribute('data-dim',ui.editing&&!visible(id))
 }
 for(const container of all('.work-menu>div,.footer-inner nav')){
  const order=doc['order:categories']||Object.keys(names)
  for(const link of container.querySelectorAll('a')){
   const rank=order.indexOf(link.hash.slice(2))
   link.style.order=rank<0?order.length:rank
  }
 }
 const menu=d.querySelector('.work-menu')
 if(menu)menu.toggleAttribute('data-gone',!ui.editing&&!menu.querySelector('a:not([data-gone])'))
 const cards=all('.story')
 for(const n of cards){
  const key=page+'/'+n.dataset.slot
  hide(n,key,n.querySelector('h2').textContent)
  for(const part of n.querySelectorAll('[data-copy]'))field(part,key+'/'+part.dataset.copy,names[page]+' 本文',true)
  photo(n.querySelector('.story-icon'),key+'/image',names[page]+' 画像')
 }
 group(cards,'stories/'+page,names[page])
 for(const a of all('.story-link')){
  const id=a.dataset.work,w=ui.entries.find(w=>w.id===id)
  if(a.classList.contains('related-visual')){
   a.toggleAttribute('data-gone',!!w&&(ui.removed(id)||!visible(w.category)||!!doc['hide:work/'+id]))
   continue
  }
  const k=id==='studio'?'brand':id+'/title'
  const display=(selector,key,fallback)=>{
   const n=a.querySelector(selector)
   const value=doc['text:'+key]?.text??fallback
   if(n.textContent!==value)n.textContent=value
  }
  display('strong',k,w?.title??'Playful Studio')
  display('p',w?id+'/short':'hero/body',w?w.summary??w.description:'AIと一緒に、さまざまな創作に挑戦する場所。')
  const tag=a.querySelector('.tag')
  tag.dataset.defaultName??=tag.textContent
  if(w)display('.tag','category/'+w.category+'/title',tag.dataset.defaultName)
  const image=a.querySelector('img')
  const src=doc[id==='studio'?'pic:sky':'pic:'+id+'/cover']?.src||'/site/'+(w?.cover.src||'media/studio/sky.webp')
  if(image.getAttribute('src')!==src)image.src=src
  a.toggleAttribute('data-gone',!!w&&(ui.removed(id)||!visible(w.category)||!!doc['hide:work/'+id]))
 }
}
