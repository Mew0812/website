import {removed} from './bin.js'
const types={heading:'見出し',sub:'小見出し',body:'文章',list:'箇条書き',numbers:'番号付きリスト',picture:'画像',gallery:'画像ギャラリー',video:'動画',link:'リンク',button:'ボタン',line:'区切り線',space:'余白',card:'アイコン付きカード',feature:'機能カード',release:'更新履歴',section:'自由記入セクション'}
const page=d=>d.location.hash.slice(2).split('?')[0]||'home'
const slug=()=> 'n'+crypto.randomUUID()
export const targetKey=n=>n?.dataset.hide?.slice(5)||n?.dataset.picture||n?.dataset.field
const anchor=n=>n?.closest('.detail-section,.home-section,.profile-group,.orders,.page-banner,.hero,.work-intro,.work-grid,.story,[data-added]')
const anchorKey=n=>n?.dataset.added||n?.dataset.slot||n?.id||n?.classList[0]||''
const safe=url=>typeof url==='string'&&/^https?:\/\//i.test(url)&&URL.canParse(url)
function insert(ui,d,at,block,values={}){
 const id=slug(),doc={...ui.doc}
 const path=page(d)
 const host=anchor(at)
 const after=ui.doc['block:'+host?.dataset.added]?.after??anchorKey(host)
 doc['block:'+id]={...block,path,after,inline:block.type==='feature'&&!!d.querySelector('.detail-section[data-slot=features] ul')}
 for(const [key,value] of Object.entries(values))doc[key.replace('BLOCK',id)]=structuredClone(value)
 if(block.type==='feature'&&doc['block:'+id].inline){
  const visible=d.querySelector('.detail-section[data-slot=features]')
  if(visible?.matches('[data-bin]'))doc['block:'+id].inline=false
 }
 if(doc['block:'+id].inline){
  const group=at?.closest('li')?.dataset.group
  if(group){
   const order=[...d.querySelectorAll('.software-features>li')].map(n=>n.dataset.slot)
   order.splice(order.indexOf(at.closest('li').dataset.slot)+1,0,id)
   doc[group]=order
  }
 }
 ui.close()
 ui.record(doc,types[block.type]+'を追加')
 requestAnimationFrame(()=>d.querySelector('[data-added="'+id+'"]')?.scrollIntoView({block:'center'}))
 return id
}
export function choose(ui,d,at){
 const {button,el}=ui
 ui.open('項目を追加')
 el('p','現在のページに追加します。変更はローカルに自動保存されます。')
 const grid=el('div','');grid.className='block-options'
 for(const [type,name] of Object.entries(types)){
  if(type==='release'&&!page(d).includes('/'))continue
  button(name,()=>{
   const block={type}
   if(type==='video'){
    ui.open('紹介動画を選択')
    for(const w of ui.entries){
     const src=w.introVideo?.src
     if(typeof src==='string'&&src.endsWith('.mp4'))button(w.title,()=>insert(ui,d,at,{type,url:new URL('/site/'+src,d.location.href).href}))
    }
    button('同じサイトの動画URLから追加',()=>{
     const url=prompt('このサイトで使われている MP4 のURL')
     if(!safe(url)||new URL(url).origin!==d.location.origin||!url.endsWith('.mp4'))return ui.toast('このサイトのMP4を指定してください')
     insert(ui,d,at,{type,url})
    })
    return
   }
   if(['link','button'].includes(type)){
    const url=prompt('リンク先のURL','https://')
    if(!safe(url))return ui.toast('利用可能なURLを入力してください')
    block.url=url
   }
   if(type==='release')block.date=new Date().toLocaleDateString('sv-SE')
   const id=insert(ui,d,at,block)
   if(['picture','gallery'].includes(type))ui.image('pic:'+id+'/0')
  },grid)
 }
 if(ui.clipboard)button('コピーした項目を貼り付け',()=>paste(ui,d,at))
}
export function copy(ui,n){
 const item=n.dataset.picture?null:n.closest('[data-added]')
 if(item){
  const id=item.dataset.added
  const values={}
  for(const [key,v] of Object.entries(ui.doc))if(key.startsWith('text:'+id+'/')||key.startsWith('pic:'+id+'/')||key==='order:album/'+id||key==='symbol:'+id||key==='design:'+id)values[key.replace(id,'BLOCK')]=v
  return {block:ui.doc['block:'+id],values:structuredClone(values)}
 }
 const li=n.closest('.software-features li')
 const section=n.matches('.detail-section,.profile-row,.software-notes>div')
 const type=li?'feature':section?'section':n.dataset.picture?'picture':n.matches('h1,h2,h3')?'heading':'body'
 const values={}
 const design=ui.doc['design:'+targetKey(n)]
 if(design)values['design:BLOCK']=structuredClone(design)
 const take=(node,name)=>{
  if(node)values['text:BLOCK/'+name]=structuredClone(ui.doc[node.dataset.field]||{text:node.textContent,marks:[]})
 }
 if(li){
  take(li.querySelector('strong'),'title')
  take(li.querySelector('summary span,:scope>div'),'body')
  take(li.querySelector('p'),'note')
  values['symbol:BLOCK']=ui.doc['symbol:'+targetKey(li)]||li.querySelector('.feature-number')?.dataset.icon||'checklist'
 }else if(n.matches('.profile-row')){
  take(n.querySelector('h3'),'title')
  take(n.querySelector('p'),'body')
 }else if(section){
  take(n.querySelector('h2,h3,strong'),'title')
  values['text:BLOCK/body']={text:[...n.querySelectorAll('p,li,.software-notes>div')].filter(t=>!t.closest('[data-bin]')).map(t=>t.innerText).join('\n'),marks:[]}
 }else if(type==='picture')values['pic:BLOCK/0']=structuredClone(ui.doc[n.dataset.picture]||ui.originals.get(n.dataset.picture))
 else take(n,type==='heading'?'title':'body')
 return {block:{type},values}
}
export function cloneProfile(ui,row){
 const id=slug(),section=row.closest('.profile-group').id.slice(6)
 const from=row.dataset.slot,doc={...ui.doc}
 doc['extra:'+section+'/'+id]=row.querySelector('h3').textContent.trim().slice(0,80)||'複製'
 for(const prefix of ['text:','design:','design:text:']){
  for(const suffix of ['','/label']){
   const key=prefix+'about/'+from+suffix
   if(doc[key])doc[prefix+'about/'+id+suffix]=structuredClone(doc[key])
  }
 }
 if(doc['hide:about/'+from])doc['hide:about/'+id]=true
 ui.record(doc,'プロフィール項目を複製')
}
export function paste(ui,d,n,data=ui.clipboard){
 if(data)return insert(ui,d,n,data.block,data.values)
}
export function blocks(d,ui,field,photo,hide,group){
 const path=page(d),doc=ui.doc,main=d.querySelector('main')
 if(!main)return
 const roots=new Map([...main.querySelectorAll('[data-added]')].map(n=>[n.dataset.added,n]))
 for(const [id,n] of roots)if(!doc['block:'+id]||removed(doc,id)||doc['block:'+id].path!==path)n.remove()
 const groups=new Map()
 for(const [key,b] of Object.entries(doc)){
  if(!key.startsWith('block:')||b.path!==path)continue
  const id=key.slice(6)
  if(removed(doc,id))continue
  const {type}=b
  const list=b.inline&&main.querySelector('.detail-section[data-slot=features] ul')
  const near=[...main.querySelectorAll('.detail-section,.home-section,.profile-group,.orders,.page-banner,.hero,.work-intro,.work-grid,.story,[data-added]')].find(n=>anchorKey(n)===b.after)
  let n=roots.get(id)
  if(!n){
   n=d.createElement(list?'li':'div')
   n.dataset.added=n.dataset.slot=id
   n.className='extra-block extra-'+type
   if(list)list.append(n)
   else if(near){const last=groups.get('added/'+path+'/'+b.after)?.at(-1);(last||near).after(n)}
   else main.append(n)
  }
  if(!list){
   const scope='added/'+path+'/'+b.after
   if(!groups.has(scope))groups.set(scope,[])
   groups.get(scope).push(n)
  }
  hide(n,id,types[type])
  const node=(tag,cls,text='')=>{
   let child=n.querySelector(':scope > .'+cls)
   if(!child){child=d.createElement(tag);child.className=cls;child.textContent=text;n.append(child)}
   return child
  }
  if(['card','feature'].includes(type))node('span','feature-number')
  if(['card','feature','section','heading','sub','release'].includes(type))field(node(type==='heading'?'h2':'h3','added-title',types[type]),id+'/title','見出し')
  if(['body','list','numbers','card','feature','section','release'].includes(type)){
   const body=node('p','added-body','ここに文章を入力')
   field(body,id+'/body','本文',true)
   if(['list','numbers'].includes(type)&&!ui.editing){
    const items=node(type==='list'?'ul':'ol','added-list')
    items.replaceChildren(...body.textContent.split('\n').map(text=>{const li=d.createElement('li');li.textContent=text;return li}))
    body.hidden=true;items.hidden=false
   }else{body.hidden=false;const ul=n.querySelector('.added-list');if(ul)ul.hidden=true}
  }
  if(doc['text:'+id+'/note'])field(node('p','added-note'),id+'/note','詳しい説明',true)
  if(type==='release')field(node('time','added-date',b.date.replaceAll('-','.')),id+'/date','日付')
  if(['link','button'].includes(type)&&safe(b.url)){
   const a=node('a','added-link','リンクを開く');a.href=b.url
   if(type==='button')a.classList.add('button','primary')
   field(a,id+'/body','リンク名')
  }
  if(type==='video'&&safe(b.url)&&new URL(b.url).origin===d.location.origin){
   const v=node('video','added-video');v.controls=true;v.preload='none';if(v.src!==b.url)v.src=b.url
  }
  if(['picture','gallery'].includes(type)){
   const order=doc['order:album/'+id]||[]
   const index=k=>order.indexOf(k.split('/').pop())
   const keys=Object.keys(doc).filter(k=>k.startsWith('pic:'+id+'/')&&!removed(doc,k)&&(ui.editing||!doc['hide:'+k]))
    .sort((a,b)=>(index(a)<0?Infinity:index(a))-(index(b)<0?Infinity:index(b)))
   const sig=JSON.stringify([keys,keys.map(k=>doc[k]),ui.editing])
   if(sig!==n.signature){
    n.replaceChildren();n.signature=sig
    if(!ui.editing&&keys.length){
     const gallery=d.createElement('job-gallery')
     gallery.images=keys.map(k=>({...doc[k],src:new URL(doc[k].src,d.location.href).href}))
     n.append(gallery)
    }else if(ui.editing){
     for(const k of keys){const img=d.createElement('img');img.dataset.slot=k.split('/').pop();n.append(img)}
     if(!keys.length||type==='gallery')node('button','add-photo','＋ 画像を追加').onclick=()=>ui.image('pic:'+id+'/'+(keys.length?slug():'0'))
    }
   }
   if(ui.editing){
    const images=[...n.querySelectorAll(':scope > img')]
    for(const img of images){
     const k=id+'/'+img.dataset.slot
     photo(img,k,'画像',doc['pic:'+k].src)
    }
    group(images,'album/'+id,'画像')
   }
   n.hidden=!ui.editing&&!keys.length
  }
 }
 for(const [key,nodes] of groups)group(nodes.sort((a,b)=>a.compareDocumentPosition(b)&4?-1:1),key,'追加項目')
 const features=main.querySelector('.detail-section[data-slot=features] ul')
 if(features?.querySelector('[data-added]'))group([...features.children],path.split('/').pop()+'/features','主な機能')
}
