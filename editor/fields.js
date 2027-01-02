import {jobs} from './jobs.js'
import {bindCard} from './cards.js'
import {profile} from './profile.js'
import {decorate} from './sections.js'
// Bind displayed content to stable editorial keys. Original text stays in the site bundle.
export function bind(d,ui,field,photo,group,hide){
 const one=(s,p=d)=>p.querySelector(s)
 const all=(s,p=d)=>[...p.querySelectorAll(s)]
 const route=d.location.hash.slice(2).split('/')
 const [page,id]=route
 const work=ui.entries.find(w=>w.id===id)
 const text=(s,key,label,multi=false,p=d)=>field(one(s,p),key,label,multi)
 function mixed(n,key,label){
  if(!n)return
  let part=one(':scope > [data-part]',n)
  if(!part){
   const t=[...n.childNodes].find(c=>c.nodeType===3&&c.textContent.trim())
   if(!t)return
   part=d.createElement('span')
   part.dataset.part='true';part.textContent=t.textContent.trim()
   t.replaceWith(part)
  }
  field(part,key,label)
 }
 const ordered=(nodes,key,name,ids)=>{
  for(const [i,n] of nodes.entries()){
   n.dataset.slot??=ids?.(n)||'i'+i
   hide(n,key+'/'+n.dataset.slot,name+' '+(i+1))
  }
  group(nodes,key,name)
 }
 for(const a of all('.brand'))mixed(a,'brand','サイト名')
 text('.footer-inner small','copyright','著作権表記')
 mixed(one('.back-top'),'topButton','トップへ戻る')
 for(const a of all('.site-nav a,.footer-inner nav a,.breadcrumbs a:not(.back-list)')){
  const category=a.hash.slice(2)||'home'
  field(a,'category/'+category+'/title','ナビ '+category)
  hide(a,'category/'+category,'ナビ '+category)
 }
 text('.back-list','backList','一覧に戻る')
 mixed(one('.hero-copy .eyebrow'),'hero/title','メインタイトル')
 const hero=one('.hero')
 if(hero){
  text('#home-title span:first-child','hero/line1','キャッチコピー 1')
  mixed(one('#home-title span:last-child'),'hero/line2','キャッチコピー 2')
  text('#home-title em','hero/accent','キャッチコピー 強調')
  text('.hero-intro','hero/body','紹介文',true)
  mixed(one('.hero-copy .button'),'hero/button','メインボタン')
  hide(one('#home-title'),'catch','キャッチコピー')
  const img=one('.hero-art img'),mobile=d.defaultView.innerWidth<=800
  const source=one('source',hero)
  if(!source.dataset.original)source.dataset.original=source.getAttribute('srcset')
  source.srcset=ui.doc['pic:sky-mobile']?.src||source.dataset.original
  photo(img,mobile?'sky-mobile':'sky','メインビジュアル',mobile?'/site/media/studio/sky-mobile.webp':'/site/media/studio/sky.webp')
  for(const n of all('.home-section')){
   mixed(one('h2',n),'heading/'+n.id,'見出し '+n.id)
   text('.section-heading p','label/'+n.id,'見出しの説明',false,n)
  }
  ordered(all('main > section'),'sections/home','ホームのセクション',n=>n.id||'hero')
 }
 const cats=all('.category-card')
 for(const n of cats){
  const k=n.dataset.theme
  text('.category-title','category/'+k+'/title','カテゴリー名',false,n)
  text('.category-label','category/'+k+'/label','カテゴリーの説明',false,n)
  hide(n,'category/'+k,'カテゴリー '+k)
  n.dataset.slot=k
 }
 group(cats,'categories','カテゴリー')
 for(const n of all('.studio-icon')){
  if(n.closest('.profile'))continue
  const k=n.closest('[data-theme]')?.dataset.theme
  photo(n,k==='about'?'profile':'category/'+k,k==='about'?'プロフィールのカテゴリー画像':'カテゴリー画像','/site/media/icons/'+k+'.webp')
 }
 const banner=one('.page-banner')
 if(banner&&page!=='about'){
  text('.eyebrow','category/'+page+'/label','カテゴリーの見出し',false,banner)
  text('h1','category/'+page+'/title','ページ名',false,banner)
  if(banner.matches('.game-soon'))text('.button','category/'+page+'/return','ホームへ戻る',false,banner)
  text('h2','category/'+page+'/message','準備中の見出し',false,banner)
  text('p:last-of-type','category/'+page+(page==='works'&&banner.matches('.game-soon')?'/pending':'/intro'),'ページの紹介',true,banner)
 }
 if(page==='about'&&one('.profile')){
  text('.profile h1','category/about/title','プロフィール見出し')
  profile(d,ui,field,photo,group,hide)
 }
 mixed(one('#all-title'),'heading/all','全作品の見出し')
 text('.all-link','allButton','全作品のボタン')
 for(const container of all('.work-grid,.masonry,.related-visual')){
  const cards=all(':scope > .work-card',container)
  for(const n of cards){
   const k=one('a',n).hash.split('/').pop()
   n.dataset.slot=k
   const w=ui.entries.find(w=>w.id===k)
   text('h3',k+'/title',w.title+' 作品名',false,n)
   text('.work-copy p',k+'/short',w.title+' 一覧用紹介文',true,n)
   text('.tag','category/'+w.category+'/title','カテゴリー名',false,n)
   hide(n,'work/'+k,w.title+' カード')
   if(ui.doc['hide:category/'+w.category])hide(n,'category/'+w.category,'カテゴリー '+w.category)
   if(w.card)bindCard(n,w,ui,photo)
   else photo(one('img',n),k+'/cover',w.title+' サムネイル')
  }
  if(!container.matches('.related-visual'))group(cards,'cards/'+(work?'related/'+id:page&&page!=='home'?page:'home'),'作品')
  for(const card of cards)if(ui.removed(card.dataset.slot))card.setAttribute('data-gone','')
  if(container.closest('#latest')){
   const visible=all(':scope > .work-card:not([data-gone])',container)
   const displayed=visible.filter(c=>ui.showHidden||!c.hasAttribute('data-dim'))
   for(const card of displayed.slice(6))card.setAttribute('data-gone','')
   container.closest('#latest').toggleAttribute('data-gone',!displayed.length)
  }
 }
 for(const n of all('.empty p,.empty h1,.empty a'))field(n,'empty/'+n.tagName,'案内文',true)
 jobs(d,ui,field)
 group(all('.job[data-slot]'),'manualJobs','受注実績')
 decorate(d,ui,field,photo,group,hide)
 if(!work)return
 const detail=one('main .detail')||one('main.detail')
 if(detail)detail.toggleAttribute('data-gone',ui.removed(id)||(!ui.editing||!ui.showHidden)&&(!!ui.doc['hide:work/'+id]||!!ui.doc['hide:category/'+page]))
 const head=one('.detail-heading')
 for(const [i,n] of all('.detail-heading time').entries())field(n,id+'/time'+i,'日付')
 text('h1',id+'/title',work.title+' 作品名',false,head)
 text('.tagline',id+'/tagline','キャッチコピー')
 text('.detail-heading > p',id+'/intro','概要',true)
 text('.work-meta:first-child .tag','category/'+page+'/title','カテゴリー',false,head)
 hide(one('.work-meta > time',head),id+'/date','制作日')
 hide(one('.work-meta time',head)?.parentElement.querySelector('span:has(time)'),id+'/update','更新日')
 for(const item of all('.work-meta:nth-last-of-type(1) span:not(.sample)',head)){
  const k=item.classList.contains('tag')?'status':(item.dataset.field?.endsWith('/version')||item.textContent.startsWith('バージョン '))?'version':'devices'
  field(item,id+'/'+k,({version:'バージョン',devices:'対応環境',status:'開発状況'})[k])
  hide(item,id+'/'+k,({version:'バージョン',devices:'対応環境',status:'開発状況'})[k])
 }
 for(const n of all('.work-intro .detail-art'))bindCard(n,work,ui,photo)
 for(const n of all('.work-intro .viewer:not(.card-hero) img'))photo(n,id+'/cover',work.title+' サムネイル')
 photo(one('.intro-start img'),id+'/poster','動画ポスター')
 const sections=all('.detail > .detail-section')
 for(const n of sections){
  const h=one('h2',n)
  n.dataset.slot??=one('.screenshots',n)?'screens':one('.work-grid',n)?'related':one('.player',n)?'video':
   ({'主な機能':'features','ゲームの特徴':'features','遊び方':'instructions','開発のきっかけ':'purpose','制作目的':'purpose','工夫した点':'ideas','更新履歴':'history'})[h.textContent]||'tools'
  const k=id+'/'+n.dataset.slot
  field(h,'common/'+page+'/'+n.dataset.slot,'共通見出し '+h.textContent)
  const items=all(':scope > ul > li,:scope > .software-notes > div',n)
  if(n.dataset.slot==='features')items.forEach((item,i)=>item.dataset.slot??=work.featureKeys?.[i]||'i'+i)
  ordered(items,k,h.textContent)
  for(const item of items){
   if(item.dataset.added)continue
   const name=k+'/'+item.dataset.slot
   if(!item.children.length||item.dataset.field)field(item,name,h.textContent,true)
   else{
    const legacy=item.dataset.legacy
    text('strong',legacy==='title'?name:name+'/title','項目名',false,item)
    text(':scope > div,summary span',legacy==='body'?name:name+'/body','説明文',true,item)
    text('p',name+'/note','詳しい説明',true,item)
   }
  }
  if(n.dataset.slot==='history'){
   const records=all('.release,:scope > p',n)
   records.forEach((r,i)=>{
    const key=k+'/'+(one('strong',r)?.textContent||work.historyKeys?.[i]||one('time',r)?.dateTime+'-'+i)
    if(one('p',r))text('p',key,'更新内容',true,r)
    else mixed(r,key,'更新内容')
    hide(r,key,'更新履歴 '+(i+1))
   })
   text('summary','common/historyButton','履歴ボタン',false,n)
  }else text(':scope > p',k+'/body',h.textContent,true,n)
 }
 ordered(sections,'sections/'+id,'詳細セクション',n=>n.dataset.slot)
 const gallery=one('.screenshots')
 if(gallery){
  const shots=ui.prepare(structuredClone([work]))[0].screenshots
  const index=Number(one('.gallery-controls span',gallery)?.textContent.split('/')[0]||1)-1
  const file=shots[index]?.src.split('/').pop()
  const key='shot/'+id+'/'+file
  const caption=one('.shot-caption',gallery)
  if(caption&&file)field(caption,key+'/caption','画像の説明',true)
  for(const img of all('.zoom-image img,dialog img',gallery))photo(img,key,'スクリーンショット','/site/'+shots[index].src)
  if(file&&!one('.shot-caption',gallery)){
   const cap=d.createElement('p')
   cap.className='shot-caption'
   cap.textContent=shots[index].alt.replace(/^[^｜]+｜/,'')
   one('.zoom-image',gallery).after(cap)
   field(cap,key+'/caption','画像の説明',true)
  }
  const strip=all('.shot-strip button',gallery)
  for(const [i,b] of strip.entries()){
   b.dataset.slot=shots[i].src.split('/').pop()
   b.toggleAttribute('data-dim',ui.editing&&!!ui.doc['hide:shot/'+id+'/'+b.dataset.slot])
   photo(one('img',b),'shot/'+id+'/'+b.dataset.slot,'スクリーンショット')
  }
  group(strip,'shots/'+id,'画像')
 }
}
