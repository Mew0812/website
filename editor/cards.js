const parts={main:'メイン画面',panel:'飛び出し画像',object:'立体装飾'}
const sliders={dx:['左右',-80,80,0,'%'],dy:['上下',-80,80,0,'%'],zoom:['大きさ',25,200,100,'%'],tilt:['傾き',-45,45,0,'deg']}
const prop=(id,part,name)=>'layout:'+id+'/'+part+'/'+name

export function bindCard(card,w,ui,photo){
 const {id}=w
 for(const [name,initial] of [['from',w.card.start],['to',w.card.end],['direction',128]]){
  const k=prop(id,'bg',name)
  ui.originals.set(k,initial)
  ui.labels.set(k,w.title+' '+({from:'背景色',to:'背景の終点',direction:'グラデーション角度'})[name])
  card.style.setProperty('--'+name,(ui.doc[k]??initial)+(name==='direction'?'deg':''))
 }
 for(const layer of card.querySelectorAll('[data-layer]')){
  const part=layer.dataset.layer
  const img=layer.querySelector('img')
  const key=id+'/card/'+part
  photo(img,key,w.title+' '+parts[part],'/site/'+w.card[part])
  layer.hidden=!!ui.doc['hide:pic:'+key]&&!ui.editing
  layer.toggleAttribute('data-dim',!!ui.doc['hide:pic:'+key]&&ui.editing)
  for(const [name,[label,,,unit]] of Object.entries(sliders)){
   const k=prop(id,part,name)
   const base=name==='tilt'?parseFloat(getComputedStyle(layer).getPropertyValue('--angle')):sliders[name][3]
   ui.originals.set(k,base)
   ui.labels.set(k,w.title+' '+parts[part]+' '+label)
   layer.style.setProperty('--'+name,ui.doc[k]==null?'':name==='zoom'?String(ui.doc[k]/100):ui.doc[k]+unit)
  }
 }
}

export function settings(ui,card,part='main'){
 const id=card.dataset.product
 const {button,el,change}=ui
 ui.open('カード調整 ・ '+card.querySelector('h3').textContent)
 for(const [key,name] of Object.entries(parts)){
  const b=button(name,()=>settings(ui,card,key))
  if(key===part)b.className='primary'
 }
 const key=id+'/card/'+part
 const hide='hide:pic:'+key
 el('p','画像はカード上でドラッグして移動できます。')
 button('画像を変更',()=>ui.image('pic:'+key))
 button(ui.doc[hide]?'再表示':'非表示',()=>{change(hide,ui.doc[hide]?null:true);settings(ui,card,part)})
 function input(k,label,type,min,max,unit=''){
  const row=el('label',label)
  row.className='layer-control'
  const n=el('input','',row)
  n.type=type;n.min=min;n.max=max;n.value=ui.doc[k]??ui.originals.get(k)
  const output=el('output',n.value+unit,row)
  let group
  n.oninput=()=>{group??=crypto.randomUUID();change(k,type==='color'?n.value:+n.value,group);output.textContent=n.value+unit}
  n.onchange=()=>{group=null}
 }
 for(const [name,[label,min,max,,unit]] of Object.entries(sliders))input(prop(id,part,name),label,'range',min,max,unit)
 el('h3','背景グラデーション')
 input(prop(id,'bg','from'),'開始色','color',0,0)
 input(prop(id,'bg','to'),'終了色','color',0,0)
 input(prop(id,'bg','direction'),'角度','range',0,360,'°')
 button('配置と背景を初期値に戻す',()=>{
  const next={...ui.doc}
  for(const k of Object.keys(next))if(k.startsWith('layout:'+id+'/'))delete next[k]
  ui.record(next,'配置と背景を戻す');settings(ui,card,part)
 })
}

export function enableDrag(d,ui){
 let suppress
 d.addEventListener('pointerdown',e=>{
  const layer=e.target.closest('[data-layer]')
  if(!layer||!ui.editing||!e.isPrimary||e.button!==0||e.altKey)return
  e.preventDefault()
  suppress=null
  const card=layer.closest('.visual-card')
  const x=prop(card.dataset.product,layer.dataset.layer,'dx'),y=prop(card.dataset.product,layer.dataset.layer,'dy')
  const left=ui.doc[x]??0,top=ui.doc[y]??0
  const clamp=n=>Math.max(-80,Math.min(80,Math.round(n)))
  const move=evt=>{
   const a=evt.clientX-e.clientX,b=evt.clientY-e.clientY
   if(!suppress&&Math.hypot(a,b)<5)return
   suppress=layer
   if(!layer.hasPointerCapture(e.pointerId))layer.setPointerCapture(e.pointerId)
   layer.style.setProperty('--dx',clamp(left+100*a/card.clientWidth)+'%')
   layer.style.setProperty('--dy',clamp(top+100*b/card.clientHeight)+'%')
  }
  const end=evt=>{
   d.removeEventListener('pointermove',move)
   d.removeEventListener('pointerup',end);d.removeEventListener('pointercancel',end)
   if(!suppress)return
   if(evt.type==='pointerup')ui.record({...ui.doc,[x]:parseFloat(layer.style.getPropertyValue('--dx')),[y]:parseFloat(layer.style.getPropertyValue('--dy'))},'カードの画像を移動')
   else {layer.style.setProperty('--dx',left+'%');layer.style.setProperty('--dy',top+'%')}
   setTimeout(()=>suppress=null,250)
  }
  d.addEventListener('pointermove',move);d.addEventListener('pointerup',end);d.addEventListener('pointercancel',end)
 })
 d.addEventListener('click',e=>{if(suppress&&suppress.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();suppress=null}},true)
}
