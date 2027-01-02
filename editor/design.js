const categories={
 基本操作:'clipboard:コピー search:検索 close:閉じる chevron:矢印 star:星 spark:光',
 ファイル:'folder:フォルダ software:ソフト',編集:'edit:鉛筆 branch:分岐 debug:検証',チェック:'checklist:リスト',
 時間:'clock:時計',カレンダー:'calendar:予定',グラフ:'chart:統計 calculator:計算',セキュリティ:'shield:盾 unlock:鍵',ゲーム:'games:ゲーム',
 '音楽・動画':'film:映像 movies:動画 play:再生',画像:'art:イラスト cube:立体',通信:'phone:スマホ broadcast:電波 globe:世界',設定:'controls:調整',その他:'skills:スキル about:人物 works:実績 apps:アプリ'
}
const icons=Object.entries(categories).flatMap(([group,list])=>list.split(' ').map(item=>[group,...item.split(':')]))
export function svg(d,path){
 const make=name=>d.createElementNS('http://www.w3.org/2000/svg',name)
 const s=make('svg'),p=make('path')
 for(const [name,value] of Object.entries({viewBox:'0 0 24 24',width:24,height:24,fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'}))s.setAttribute(name,value)
 p.setAttribute('d',path);s.append(p);return s
}
const key=n=>n.dataset.added||n.dataset.picture||n.dataset.hide?.slice(5)||n.dataset.field
export function picker(ui,n){
 const paths=n.ownerDocument.defaultView.studioPaths
 const k='symbol:'+key(n),icon=n.querySelector('.feature-number')
 if(!icon||!paths)return
 ui.open('アイコンを選択')
 const q=ui.el('input','');q.placeholder='検索（時計、予定、チェック…）'
 const filter=ui.el('select','')
 for(const label of ['すべて',...Object.keys(categories)])ui.el('option',label,filter)
 ui.labels.set(k,'アイコン')
 ui.button('元のアイコンに戻す',()=>{ui.change(k,null);render()})
 const grid=ui.el('div','');grid.className='symbol-options'
 function render(){
  grid.replaceChildren()
  for(const [group,id,title] of icons){
   if(!paths[id]||filter.selectedIndex&&group!==filter.value||!(group+title+id).includes(q.value.trim()))continue
   const btn=ui.button(title,()=>{ui.change(k,id);render()},grid)
   btn.prepend(svg(document,paths[id]))
   btn.setAttribute('aria-pressed',String(id===(ui.doc[k]||icon.dataset.icon)))
  }
 }
 q.oninput=filter.onchange=render;render()
}
const saved=new WeakMap()
function apply(n,props){
 for(const [name,value] of Object.entries(saved.get(n)||{}))n.style[name]=value
 const orig={}
 for(const [name,value] of Object.entries(props)){orig[name]=n.style[name];n.style[name]=value}
 saved.set(n,orig)
}
export function decorateNodes(ui,d){
 const paths=d.defaultView.studioPaths||{}
 for(const n of d.querySelectorAll('[data-hide],[data-picture],[data-added]')){
  const id=key(n)
  const icon=n.querySelector(':scope > .feature-number')
  if(icon){
   const current=icon.querySelector('path')?.getAttribute('d')
   icon.dataset.icon??=Object.keys(paths).find(k=>paths[k]===current)||'checklist'
   const path=paths[ui.doc['symbol:'+id]||icon.dataset.icon]
   if(path&&current!==path)icon.replaceChildren(svg(d,path))
  }
  const v=ui.doc['design:'+id]||{},props={}
  for(const [k,val] of Object.entries(v)){
   if(['backgroundColor','color','textAlign','fontWeight','objectFit'].includes(k))props[k]=val
   if(['marginLeft','marginRight','marginTop','marginBottom','padding','borderRadius','gap','fontSize'].includes(k))props[k]=val+'px'
  }
  if(v.marginLeft||v.marginRight)props.maxWidth='calc(100% - '+((v.marginLeft||0)+(v.marginRight||0))+'px)'
  if(v.end)props.backgroundImage='linear-gradient(130deg,'+(v.backgroundColor||'#ffffff')+','+v.end+')'
  if(v.shadow!=null)props.boxShadow=v.shadow?'0 6px '+v.shadow+'px #26375930':'none'
  if(v.lineHeight)props.lineHeight=v.lineHeight/10
  if(v.accent)props.border='2px solid '+v.accent
  if(icon&&(v.icon||saved.has(icon)))apply(icon,v.icon?{color:v.icon}:{})
  if(n.dataset.picture){
   const read=k=>d.defaultView.innerWidth<=800?v['small'+k]??v[k]:v[k]
   if(read('size'))props.width=read('size')+'%'
   if(read('x')!=null||read('y')!=null)props.objectPosition=(read('x')??50)+'% '+(read('y')??50)+'%'
  }
  if(v.columns&&n.querySelector(':scope > ul'))apply(n.querySelector(':scope > ul'),{display:'grid',gridTemplateColumns:'repeat('+Math.min(v.columns,d.defaultView.innerWidth<620?1:3)+',minmax(0,1fr))',gap:(v.gap??12)+'px'})
  else if(saved.has(n.querySelector(':scope > ul')))apply(n.querySelector(':scope > ul'),{})
  if(Object.keys(props).length||saved.has(n))apply(n,props)
 }
}
export function panel(ui,n){
 const k='design:'+key(n),{el,button}=ui
 ui.labels.set(k,'デザイン調整')
 ui.open('デザイン調整')
 const v=ui.doc[k]||{}
 const set=(name,value,g)=>ui.change(k,{...ui.doc[k],[name]:value},g)
 button('すべて初期値へ',()=>{ui.change(k,null);panel(ui,n)})
 function row(label,name){
  const line=el('div','');line.className='design-control'
  el('strong',label,line)
  button('戻す',()=>{const next={...ui.doc[k]};delete next[name];ui.change(k,Object.keys(next).length?next:null);panel(ui,n)},line)
  return line
 }
 function range(label,name,min,max,value){
  const line=row(label,name),input=el('input','',line),out=el('output','',line)
  input.type='range';input.min=min;input.max=max;input.value=v[name]??value;out.textContent=input.value
  let group
  input.oninput=()=>{out.textContent=input.value;set(name,+input.value,group??=crypto.randomUUID())}
  input.onchange=()=>group=null
 }
 function palette(label,name,base='#ffffff'){
  const line=row(label,name),color=el('input','',line),code=el('input','',line)
  color.type='color';code.value=color.value=v[name]||base
  const update=value=>{
   if(!/^#[0-9a-f]{6}$/i.test(value))return ui.toast('例 #aabbcc')
   code.value=color.value=value;set(name,value)
  }
  color.oninput=()=>update(color.value);code.onchange=()=>update(code.value)
  const colors=el('div','',line)
  ;['#d5eaff','#c6f8ec','#ffdfbe','#ffdbef','#e4daff','#fff2b9','#ffffff'].forEach((value,i)=>{
   const b=button('',()=>update(value),colors)
   b.title=['ブルー','ミント','オレンジ','ピンク','パープル','イエロー','ホワイト'][i]
   b.style.background=value
  })
 }
 function options(label,name,map){
  const line=row(label,name)
  for(const [title,value] of Object.entries(map))button(title,()=>set(name,value),line)
 }
 if(n.dataset.picture){
  options('画像の収め方','objectFit',{全体:'contain',枠いっぱい:'cover'})
  for(const prefix of ['','small']){
   el('h3',prefix?'スマートフォン':'共通')
   range('幅（%）',prefix+'size',15,100,100)
   range('左右の焦点',prefix+'x',0,100,50);range('上下の焦点',prefix+'y',0,100,50)
  }
 }else{
  if(n.querySelector(':scope > .feature-number')){
   button('アイコンを選択',()=>picker(ui,n));palette('アイコン色','icon','#335599')
  }
  options('文字揃え','textAlign',{左:'left',中央:'center',右:'right'})
  range('文字サイズ','fontSize',12,36,16)
  range('太さ','fontWeight',300,900,500)
  range('行間（10＝1倍）','lineHeight',11,24,16)
  palette('文字色','color','#223355')
  palette('アクセント','accent')
  if(n.querySelector(':scope > ul'))range('列数','columns',1,3,2)
  range('項目間隔','gap',0,32,12)
 }
 palette('背景色','backgroundColor');palette('グラデーション終点','end')
 for(const [name,label] of Object.entries({padding:'内側余白',marginTop:'上余白',marginBottom:'下余白',marginLeft:'左余白',marginRight:'右余白',borderRadius:'角丸',shadow:'影'}))range(label,name,0,40,0)
}
