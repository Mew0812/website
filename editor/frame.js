import {svg,decorateNodes,panel,picker} from './design.js'
import {blocks,choose,copy,paste,targetKey,cloneProfile} from './blocks.js'
import {removed,discard} from './bin.js'
import {enableDrag,settings as cardSettings} from './cards.js'
import {bind} from './fields.js'
const colors=/^#[0-9a-f]{6}$/i
function paint(n,value,editing){
 const d=n.ownerDocument,{text,marks}=value
 const edges=[...new Set([0,text.length,...marks.flatMap(m=>[m.a,m.b])])].sort((a,b)=>a-b)
 const parts=[]
 for(let i=1;i<edges.length;i++){
  const a=edges[i-1],b=edges[i]
  let child=d.createTextNode(text.slice(a,b))
  for(const m of marks.filter(m=>m.a<=a&&m.b>=b)){
   const tag=['b','i','u','s'].includes(m.kind)?m.kind:m.kind==='link'&&!editing&&!n.closest('a')?'a':'span'
   const t=d.createElement(tag)
   if(m.kind==='mark'&&colors.test(m.value))t.style.backgroundColor=m.value
   if(m.kind==='size')t.style.fontSize=m.value+'em'
   if(m.kind==='color'&&colors.test(m.value))t.style.color=m.value
   if(m.kind==='link'&&/^https?:\/\//i.test(m.value)){
    t.style.textDecoration='underline'
    if(tag==='a'){t.href=m.value;t.target='_blank';t.rel='noopener noreferrer'}
   }
   t.append(child);child=t
  }
  parts.push(child)
 }
 n.replaceChildren(...parts)
}
export function connect(win,ui){
 const d=win.document,style=d.createElement('link')
 style.rel='stylesheet';style.href='/frame.css';d.head.append(style)
 enableDrag(d,ui)
 const bar=d.createElement('div')
 bar.id='studio-tools';bar.hidden=true;d.body.append(bar)
 const format=ui.$('format')
 const nodes=new WeakMap(),bases=new WeakMap()
 let active,composing=false,selection,drag,queued=false,hover,timeout
 const base=(k,v,label)=>{
  if(!ui.originals.has(k))ui.originals.set(k,v)
  ui.labels.set(k,label)
 }
 function hide(n,key,label){
  if(!n)return
  const k='hide:'+key
  n.dataset.hide=k
  ui.labels.set(k,label)
  n.toggleAttribute('data-dim',!!ui.doc[k]&&ui.editing)
  n.toggleAttribute('data-gone',!!ui.doc[k]&&!ui.editing)
 }
 function field(n,key,label,multi=false){
  if(!n||!n.isConnected)return
  const k='text:'+key
  const original={text:n.textContent,marks:[]}
  base(k,original,label)
  n.dataset.field=k
  n.dataset.rich=multi?'yes':'no'
  if(!n.dataset.hide||n.dataset.hide.startsWith('hide:text:'))hide(n,k,label)
  if(ui.editing){
   n.contentEditable='plaintext-only'
   n.spellcheck=false
   n.setAttribute('aria-label',label)
   n.setAttribute('tabindex','0')
  }else{
   n.removeAttribute('contenteditable')
   n.removeAttribute('tabindex')
  }
  n.toggleAttribute('data-locked',ui.editing&&!!ui.doc[k])
  if(active?.n===n)return
  const value=ui.doc[k]||ui.originals.get(k)
  const sig=JSON.stringify([k,value,ui.editing])
  if(nodes.get(n)!==sig||n.textContent!==value.text){
   if(n.textContent!==value.text||value.marks.length||nodes.has(n))paint(n,value,ui.editing)
   nodes.set(n,sig)
  }
  n.toggleAttribute('data-custom',!!ui.doc[k])
 }
 function photo(n,key,label,src){
  if(!n)return
  const k='pic:'+key
  base(k,{src:src||n.getAttribute('src'),alt:n.alt},label)
  n.dataset.picture=k
  const value=ui.doc[k]||ui.originals.get(k)
  if(n.getAttribute('src')!==value.src)n.src=value.src
  n.alt=value.alt
  if(n.srcset&&!n.dataset.sources)n.dataset.sources=n.srcset
  if(ui.doc[k])n.removeAttribute('srcset')
  else if(n.dataset.sources&&!n.srcset)n.srcset=n.dataset.sources
  if(key.startsWith('shot/'))n.toggleAttribute('data-dim',ui.editing&&!!ui.doc['hide:'+key])
  if(key.startsWith('shot/'))ui.labels.set('hide:'+key,label+' '+key.split('/').pop())
  if(!key.startsWith('shot/')){
   const target=n.closest('.viewer:not(.card-hero),.hero-art')||n
   hide(target,k,label)
   n.dataset.imageHide=k
  }
 }
 function group(items,key,label){
  if(!items.length)return
  const k='order:'+key
  const ids=items.map(n=>n.dataset.slot)
  if(key==='manualJobs')ui.originals.set(k,ids)
  base(k,ids,label+'の順序')
  const group={items,key:k,label}
  let order=ui.doc[k]||ui.originals.get(k)
  if(key.startsWith('cards/')){
   const sort=ui.doc['sort:'+key.slice(6)]||'new'
   if(sort!=='manual'){
    const date=w=>sort==='updated'?w.updatedAt||w.date:w.date
    order=[...ui.entries].sort((a,b)=>date(a).localeCompare(date(b))*(sort==='old'?1:-1)||a.id.localeCompare(b.id)).map(w=>w.id)
   }
  }
  const rank=id=>order.includes(id)?order.indexOf(id):1e6
  const sorted=items.slice().sort((a,b)=>rank(a.dataset.slot)-rank(b.dataset.slot))
  if(!key.startsWith('shots/')&&sorted.some((n,i)=>n!==items[i])){
   const anchor=items.at(-1).nextSibling
   for(const item of sorted)items[0].parentNode.insertBefore(item,anchor)
  }
  group.items=sorted
  for(const n of items){n.dataset.group=k;bases.set(n,group)}
 }
 function draw(){
  if(!d.querySelector('main'))return
  bar.hidden=true;hover=null
  d.documentElement.classList.toggle('editing',ui.editing)
  d.documentElement.classList.toggle('hide-dim',!ui.showHidden)
  bind(d,ui,field,photo,group,hide)
  blocks(d,ui,field,photo,hide,group)
  decorateNodes(ui,d)
  deselect()
  for(const n of d.querySelectorAll('[data-hide]')){
   const key=n.dataset.hide.slice(5)
   n.toggleAttribute('data-bin',removed(ui.doc,key)||key.startsWith('category/')&&removed(ui.doc,key.split('/').slice(0,2).join('/')))
  }
  for(const n of d.querySelectorAll('.category-card,.site-nav a,.footer-inner nav a'))n.toggleAttribute('data-bin',removed(ui.doc,'category/'+n.hash.slice(2)))
  for(const n of d.querySelectorAll('.detail-section')) {
   const rows=[...n.querySelectorAll('.release,.software-features li,.software-notes>div')]
   n.toggleAttribute('data-empty-section',!!rows.length&&rows.every(r=>r.matches('[data-bin],[data-gone],.hide-dim [data-dim]')))
  }
  for(const el of d.querySelectorAll('.work-copy p,.detail-heading>p,.shot-caption')){
   if(ui.doc[el.dataset.field])continue
   const key=el.dataset.field?.slice(5).split('/')[0]
   const w=ui.entries.find(entry=>entry.id===key)
   const name=ui.doc['text:'+key+'/title']?.text
   if(w&&name&&el.textContent.includes(w.title))el.textContent=el.textContent.replaceAll(w.title,()=>name)
  }
  const title=d.querySelector('.detail-heading h1')
  if(title)d.title=title.textContent+' | Playful Studio'
  for(const n of d.querySelectorAll('.work-meta,.pills,.software-notes,.software-features')){
   n.toggleAttribute('data-gone',!ui.editing&&[...n.children].every(c=>c.hasAttribute('data-gone')))
  }
 }
 function schedule(){
  if(!queued){queued=true;win.requestAnimationFrame(()=>{queued=false;draw()})}
 }
 const observer=new win.MutationObserver(records=>{
  if(records.some(r=>r.type==='attributes'&&r.target.closest('.screenshots .zoom-image')||
    [...r.addedNodes].some(n=>n.nodeType===1&&n.matches('main,.studio,.viewer,.intro-start,.lightbox>div'))))schedule()
 })
 observer.observe(d.querySelector('#root'),{subtree:true,childList:true,attributes:true,attributeFilter:['src']})
 let mobile=win.innerWidth<=800
 win.addEventListener('resize',()=>{if(mobile!==(win.innerWidth<=800)){mobile=!mobile;schedule()}})
 win.addEventListener('hashchange',()=>{
  finish();ui.save();ui.close();history.replaceState(null,'','/'+win.location.hash);schedule()
 })
 d.addEventListener('touchstart',ui.returnTouch)
 function finish(){
  if(!active)return
  const n=active.n
  if(!composing)input()
  active=null;composing=false;format.hidden=true
  nodes.delete(n);n.blur();schedule()
 }
 function input(){
  if(!active||composing)return
  const {n,key,group}=active
  const value=ui.doc[key]||ui.originals.get(key)
  const text=n.textContent
  if(text===value.text)return
  let left=0,right=0
  while(left<Math.min(text.length,value.text.length)&&text[left]===value.text[left])left++
  while(right<Math.min(text.length,value.text.length)-left&&text.at(-1-right)===value.text.at(-1-right))right++
  const delta=text.length-value.text.length
  const adjust=i=>i<=left?i:i>=value.text.length-right?i+delta:left
  const marks=value.marks.map(m=>({...m,a:adjust(m.a),b:adjust(m.b)})).filter(m=>m.a<m.b)
  ui.change(key,{text,marks},group,true)
 }
 function revealCaret(){
  if(!active||composing)return
  const selection=win.getSelection()
  if(!selection?.isCollapsed||!selection.rangeCount)return
  const rect=selection.getRangeAt(0).getBoundingClientRect()
  const line=rect.height?rect:active.n.getBoundingClientRect()
  const dock=ui.$('dock')
  const bounds=dock.getBoundingClientRect()
  const top=dock.classList.contains('up')?bounds.bottom+14:85
  const bottom=dock.classList.contains('up')?win.innerHeight-16:bounds.top-16
  if(line.bottom>bottom||line.top<top)win.scrollBy({top:line.bottom>bottom?line.bottom-bottom:line.top-top,behavior:'instant'})
 }
 for(const event of ['input','focusin','compositionend','keyup'])d.addEventListener(event,()=>win.requestAnimationFrame(revealCaret))
 d.addEventListener('focusin',e=>{
  const n=e.target.closest('[data-field]')
  if(!ui.editing||!n)return
  if(active?.n===n)return
  const key=n.dataset.field
  active={n,key,old:ui.doc[key],group:crypto.randomUUID()}
  bar.hidden=true
 })
 d.addEventListener('focusout',e=>{if(active?.n===e.target&&!composing)finish()})
 d.addEventListener('compositionstart',()=>composing=true)
 d.addEventListener('compositionend',()=>{composing=false;input()})
 d.addEventListener('input',input)
 d.addEventListener('beforeinput',e=>{
  if(active&&['insertParagraph','insertLineBreak','insertFromDrop'].includes(e.inputType))e.preventDefault()
 })
 function insert(text){
  const sel=win.getSelection()
  if(!sel.rangeCount||!active?.n.contains(sel.anchorNode))return
  const r=sel.getRangeAt(0)
  r.deleteContents()
  const t=d.createTextNode(text);r.insertNode(t)
  // Keep the caret on a new last line even when the browser collapses a trailing newline.
  if(text.endsWith('\n')&&active.n.textContent.endsWith('\n')&&!active.n.lastElementChild?.matches('br'))active.n.append(d.createElement('br'))
  sel.collapse(t,t.length);input()
 }
 d.addEventListener('paste',e=>{
  if(!ui.editing)return
  const f=e.clipboardData.files[0]
  if(f&&hover?.dataset.picture){e.preventDefault();ui.image(hover.dataset.picture,f);return}
  if(!active)return
  e.preventDefault()
  insert(e.clipboardData.getData('text/plain').replace(/\r?\n/g,active.n.dataset.rich==='yes'?'\n':' '))
 })
 d.addEventListener('keydown',e=>{
  if(d.querySelector('.job-modal[open]')){
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s')e.preventDefault()
   return
  }
  if(composing||e.isComposing||e.keyCode===229)return
  if(e.key==='Escape'){drop({type:'cancel'});deselect()}
  if(active&&e.key==='Escape'){
   e.preventDefault()
   const {key,old,group,n}=active
   active=null;n.blur();nodes.delete(n);format.hidden=true
   ui.change(key,old,group);schedule();return
  }
  if(active&&e.key==='Enter'){
   e.preventDefault()
   if(active.n.dataset.rich==='yes'&&!e.ctrlKey&&!e.metaKey)insert(!e.shiftKey&&active.n.closest('.extra-body,.extra-section')?'\n\n':'\n')
   else finish()
   return
  }
  if(!active&&ui.editing&&!selected&&ui.clipboard&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='v'&&!e.target.closest('input,textarea,select')){
   e.preventDefault();paste(ui,d,null);return
  }
  if(!active&&selected&&ui.editing&&!e.target.closest('input,textarea,select')){
   const cmd=e.key==='Delete'?'ゴミ箱へ移動':(e.ctrlKey||e.metaKey)&&({d:'複製',c:'コピー',v:'貼り付け'})[e.key.toLowerCase()]
   if(cmd){const b=bar.querySelector('[title="'+cmd+'"]');if(b){e.preventDefault();b.click();return}}
  }
  ui.keys(e)
 },true)
 d.addEventListener('selectionchange',()=>{
  const sel=win.getSelection()
  if(!active||sel.isCollapsed||!sel.rangeCount||!active.n.contains(sel.anchorNode)||!active.n.contains(sel.focusNode)){
   format.hidden=true;return
  }
  const r=sel.getRangeAt(0),prefix=d.createRange()
  prefix.selectNodeContents(active.n);prefix.setEnd(r.startContainer,r.startOffset)
  const a=prefix.toString().length
  selection={...active,a,b:a+r.toString().length}
  const rect=r.getBoundingClientRect(),offset=ui.$('site').getBoundingClientRect()
  format.hidden=false
  format.style.left=Math.max(2,Math.min(innerWidth-format.offsetWidth-2,offset.left+rect.left))+'px'
  format.style.top=Math.max(3,rect.top-format.offsetHeight-6)+'px'
 })
 format.onmousedown=e=>e.preventDefault()
 format.onclick=e=>{
  const button=e.target.closest('button')
  if(!selection||!button)return
  const {key,a,b,n}=selection
  const kind=button.dataset.mark
  let value=button.value
  if(kind==='align'){
   const id='design:'+targetKey(n)
   finish();ui.change(id,{...ui.doc[id],textAlign:value});return
  }
  if(kind==='list'){
   if(n.dataset.rich!=='yes')return ui.toast('複数行の文章を選択してください')
   const text=n.textContent.slice(a,b).split('\n').map((line,i)=>(value==='ol'?(i+1)+'. ':'・')+line).join('\n')
   insert(text);finish();return
  }
  if(kind==='link'){
   value=prompt('リンク先（https:// または http://）','https://')
   if(!value||!/^https?:\/\//i.test(value)||!URL.canParse(value))return ui.toast('有効なURLを入力してください')
  }
  const prev=ui.doc[key]||ui.originals.get(key)
  const toggle=prev.marks.some(m=>m.kind===kind&&m.a<=a&&m.b>=b)&&['b','u','i','s','mark'].includes(kind)
  const marks=prev.marks.flatMap(m=>{
   if(m.b<=a||m.a>=b||kind!=='clear'&&m.kind!==(kind==='unlink'?'link':kind))return [m]
   return [...(m.a<a?[{...m,b:a}]:[]),...(m.b>b?[{...m,a:b}]:[])]
  })
  if(!toggle&&!['clear','unlink'].includes(kind))marks.push({kind,a,b,value})
  finish();ui.change(key,{text:prev.text,marks});paint(n,{text:prev.text,marks},true)
  win.getSelection().removeAllRanges();format.hidden=true
 }
 d.addEventListener('click',e=>{
  if(!ui.editing||bar.contains(e.target))return
  const icon=e.target.closest('.feature-number')
  if(icon){e.preventDefault();e.stopPropagation();picker(ui,icon.parentElement);return}
  const n=e.target.closest('[data-field],[data-picture]')
  if(e.altKey&&n?.closest('a')?.hash){
   e.preventDefault();e.stopPropagation();finish();win.location.hash=n.closest('a').hash;return
  }
  if(!n||n.closest('.shot-strip'))return
  e.preventDefault();e.stopPropagation()
  if(n.dataset.picture){
   if(n.closest('.shot-strip'))return
   ui.image(n.dataset.picture)
  }else if(n!==d.activeElement)n.focus()
 },true)
 for(const type of ['dragover','drop'])d.addEventListener(type,e=>{
  if(!ui.editing)return
  e.preventDefault()
  const k=e.target.closest('[data-picture]')?.dataset.picture
  if(k&&type==='drop'&&e.dataTransfer.files[0])ui.image(k,e.dataTransfer.files[0])
 })
 function move(n,to){
  const {items,key,label}=bases.get(n)
  const list=items.map(t=>t.dataset.slot)
  list.splice(to,0,list.splice(items.indexOf(n),1)[0])
  const next={...ui.doc,[key]:list}
  if(key.startsWith('order:cards/'))next['sort:'+key.slice(12)]='manual'
  ui.record(next,label+'の並び替え')
 }
 function menu(n){
  const {items,label}=bases.get(n),i=items.indexOf(n)
  ui.open(label+'を移動')
  for(const [title,j] of [['⇤ 先頭',0],['↑ 上へ',i-1],['← 左へ',i-1],['→ 右へ',i+1],['↓ 下へ',i+1],['⇥ 末尾',items.length-1]]){
   ui.button(title,()=>{move(n,j);ui.close()}).disabled=j===i||j<0||j>=items.length
  }
 }
 let selected
 const gap=d.createElement('button')
 gap.id='studio-add';gap.hidden=true;gap.textContent='＋';gap.title='この下に追加';d.body.append(gap)
 function deselect(){
  selected?.removeAttribute('data-selected');selected=null;bar.hidden=gap.hidden=true
 }
 ui.$('add').onclick=()=>choose(ui,d,selected)
 let typing
 d.addEventListener('pointerdown',e=>{typing=active?.n?.contains(e.target)},true)
 function select(e){
  if(!ui.editing||bar.contains(e.target)||gap.contains(e.target)||e.target.closest('dialog,input,textarea,.job-controls'))return
  if(e.type==='contextmenu'&&typing)return
  clearTimeout(timeout);deselect()
  const n=e.target.closest('[data-field],[data-picture],[data-hide],[data-group]')
  if(!n)return
  if(e.type==='contextmenu')e.preventDefault()
  selected=n;n.dataset.selected=''
  tools(n,e.type==='contextmenu'?e:true)
 }
 d.addEventListener('click',select,true)
 d.addEventListener('contextmenu',select)
 function tools(target,full=false){
  const item=target.closest('[data-group]')
  const editable=target.closest('[data-field],[data-picture],[data-hide]')
  const n=editable||item
  if(!n||drag||active&&!full||n.closest('dialog')||!n.isConnected){bar.hidden=true;return}
  if(n===hover&&!bar.hidden&&!full)return
  bar.classList.toggle("context",!!full?.type)
  bar.replaceChildren();bar.hidden=false;hover=n
  const add=(text,title,fn)=>{
   const b=d.createElement('button');b.textContent=text;b.title=title;b.setAttribute('aria-label',title)
   const name=({'複製':'clipboard','編集':'edit','デザイン':'controls','ゴミ箱へ移動':'close','コピー':'clipboard','アイコンを選択':'spark'})[title]
   if(name&&win.studioPaths?.[name])b.prepend(svg(d,win.studioPaths[name]))
   b.onclick=fn;bar.append(b);return b
  }
  bar.classList.toggle('compact',!full)
  if(item){
   const handle=add('⠿',bases.get(item).label+'を移動',()=>menu(item))
   handle.onpointerdown=e=>{
    e.preventDefault();handle.setPointerCapture(e.pointerId)
    drag={item,start:e.clientY,x:e.clientX}
   }
  }
  const visual=n.closest('.visual-card')
  if(visual)add('配置','カード調整',()=>cardSettings(ui,visual,n.closest('[data-layer]')?.dataset.layer))
  if(n.dataset.picture)add('✎ 画像','画像を変更',()=>ui.image(n.dataset.picture))
  const k=n.dataset.picture?.startsWith('pic:shot/')?'hide:'+n.dataset.picture.slice(4):n.dataset.imageHide?'hide:'+n.dataset.imageHide:n.dataset.hide
  function eye(key,title){
   if(!key)return
   const hidden=!!ui.doc[key]
   ui.labels.set(key,ui.labels.get(key)||title)
   add((hidden?'◌':'◉')+' '+title,title+(hidden?'を再表示':'を非表示'),()=>ui.change(key,hidden?null:true))
  }
  eye(k,'項目')
  const unit=n.dataset.picture?n:n.closest('[data-added],.software-features li,.release,.profile-row')||n
  const trashKey=unit.dataset.hide||k||item?.dataset.hide
  const duplicate=unit.matches('[data-added],.software-features li,.detail-section,.profile-row,[data-field],[data-picture]')
  if(full){
   if(n.dataset.picture)add('見た目','画像のデザイン',()=>panel(ui,n))
   if(unit!==n&&n.dataset.field&&!n.closest('#group-contact'))add('文章を複製','文章だけを複製',()=>paste(ui,d,n,{block:{type:n.matches('strong,h3')?'heading':'body'},values:{['text:BLOCK/'+(n.matches('strong,h3')?'title':'body')]:ui.doc[n.dataset.field]||ui.originals.get(n.dataset.field)}}))
   if(targetKey(unit)&&!n.dataset.picture)add('デザイン','デザイン調整',()=>panel(ui,unit))
   if(unit!==n&&targetKey(n))add('文字','文字のデザイン',()=>panel(ui,n))
   if(unit.querySelector(':scope > .feature-number'))add('アイコン','アイコンを選択',()=>picker(ui,unit))
   if(n.dataset.field)add('編集','文章を編集',()=>n.focus())
   if(duplicate){
    add('複製','複製',()=>unit.matches('.profile-row')?cloneProfile(ui,unit):paste(ui,d,unit,copy(ui,unit)))
    if(!unit.closest('#group-contact'))add('コピー','コピー',()=>{ui.clipboard=copy(ui,unit);ui.toast('コピーしました')})
   }
   if(ui.clipboard)add('貼付','貼り付け',()=>paste(ui,d,unit))
   add('＋','下に追加',()=>choose(ui,d,unit))
  }
  if(trashKey&&!/category\/(home|about|works)$/.test(trashKey))add('削除','ゴミ箱へ移動',()=>discard(ui,trashKey.slice(5),ui.labels.get(trashKey)||'項目',item?bases.get(item).label:'項目',unit.textContent,unit.parentElement.closest('[data-hide]')?.dataset.hide.slice(5)))
  if(item&&item.dataset.hide!==k)eye(item.dataset.hide,bases.get(item).label.includes('セクション')?'セクション':bases.get(item).label.slice(0,5))
  const outer=item?.parentElement.closest('[data-group]')
  if(outer)add('↕','親セクションを移動',()=>menu(outer))
  const link=n.closest('a')
  if(link&&link.hash)add('↗','ページを開く',()=>win.location.hash=link.hash)
  if(ui.doc[n.dataset.picture||n.dataset.field])add('🔒','自動生成データと比較',()=>ui.overrides())
  const album=n.parentElement.closest('[data-added]')
  if(full&&n.dataset.picture&&album)add('枠を削除','画像枠全体をゴミ箱へ',()=>discard(ui,targetKey(album),'画像枠','画像',n.alt))
  if(full&&item!==unit&&item?.matches('.work-card,.category-card')&&item.dataset.hide&&!/category[/](home|about|works)$/.test(item.dataset.hide)){
   add('全体を削除','カード全体をゴミ箱へ',()=>discard(ui,targetKey(item),ui.labels.get(item.dataset.hide),'カード',item.textContent))
  }
  if(full&&item?.matches('.detail-section')&&item!==unit){
   add('節の設定','セクションのデザイン',()=>panel(ui,item))
   add('節を複製','セクションの文章を複製',()=>paste(ui,d,item,copy(ui,item)))
   add('節を削除','セクションをゴミ箱へ',()=>discard(ui,targetKey(item),item.querySelector('h2').textContent,'セクション',item.innerText))
  }
  if(!full&&!item)bar.hidden=true
  const r=n.getBoundingClientRect()
  const host=n.closest('[data-added],.detail-section,.home-section,.software-features li')||n
  const edge=host.getBoundingClientRect()
  gap.hidden=false;gap.style.left=Math.max(0,Math.min(win.innerWidth-34,edge.left+edge.width/2-16))+'px'
  gap.style.top=edge.bottom-14+'px';gap.onclick=()=>choose(ui,d,host)
  bar.style.top=Math.max(0,r.top>42?r.top-bar.offsetHeight+2:r.bottom)+'px'
  bar.style.left=Math.max(0,Math.min(full.clientX??r.left,win.innerWidth-bar.offsetWidth))+'px'
  bar.style.top=Math.max(0,Math.min(full.clientY??parseFloat(bar.style.top),win.innerHeight-bar.offsetHeight-6))+'px'
 }
 d.addEventListener('pointerover',e=>{
  if(!ui.editing||drag)return
  clearTimeout(timeout)
  if(bar.contains(e.target)||e.target===gap||selected&&!bar.hidden)return
  timeout=setTimeout(()=>tools(e.target),85)
 })
 win.addEventListener('scroll',()=>{if(!drag)bar.hidden=gap.hidden=true;format.hidden=true})
 d.addEventListener('pointermove',e=>{
  if(!drag||Math.hypot(e.clientY-drag.start,e.clientX-drag.x)<5)return
  const {item}=drag,{items}=bases.get(item)
  item.dataset.grab=''
  drag.velocity=e.clientY<60?-12:e.clientY>win.innerHeight-60?12:0
  if(drag.velocity&&!drag.frame){
   const current=drag
   const tick=()=>{
    if(current!==drag||!current.velocity){current.frame=null;return}
    win.scrollBy({top:current.velocity,behavior:'instant'})
    current.frame=win.requestAnimationFrame(tick)
   }
   tick()
  }
  const next=items.find(n=>{const r=n.getBoundingClientRect();return e.clientY>=r.top&&e.clientY<=r.bottom&&e.clientX>=r.left&&e.clientX<=r.right})
  if(!next||next===drag.target)return
  clearGuide()
  drag.target=next
  if(next===item)return
  const delta=items.indexOf(next)-items.indexOf(item)
  next.dataset[delta<0?'before':'after']=''
  if(!win.matchMedia('(prefers-reduced-motion:reduce)').matches&&!d.querySelector('[data-motion=false]')){
   next.dataset.moving=''
   next.style.translate=delta<0?'0 6px':'0 -6px'
  }
 })
 function clearGuide(){
  for(const n of d.querySelectorAll('[data-before],[data-after]')){
   delete n.dataset.before;delete n.dataset.after;delete n.dataset.moving;n.style.translate=''
  }
 }
 function drop(e){
  if(!drag)return
  const {item,target}=drag
  clearGuide();delete item.dataset.grab;drag=null
  if(target&&target!==item&&e.type==='pointerup'){
   bar.hidden=true;bar.replaceChildren()
   move(item,bases.get(item).items.indexOf(target))
  }
 }
 d.addEventListener('pointerup',drop);d.addEventListener('pointercancel',drop)
 draw()
 return {draw,finish,get composing(){return composing}}
}
