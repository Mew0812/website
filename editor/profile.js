import {discard} from './bin.js'
// No profile values are bundled with the site. Guides exist only in the editor.
const groups=[
 ['basic','基本情報',[
  ['name','活動名','クリックして活動名を入力'],
  ['line','ひとこと','自分を表す短い言葉を入力'],
  ['profile','自己紹介','自分自身について自由に入力']
 ]],
 ['activities','活動について',[
  ['activity','活動内容'],['start','制作を始めたきっかけ','制作を始めた理由や経緯を入力'],
  ['values','大切にしていること','制作時に意識していることを入力'],
  ['strength','得意なこと'],['goals','今後の目標','これから挑戦したいことを入力']
 ]],
 ['personal','自分について',[['hobby','趣味'],['likes','好きなこと'],['interest','最近興味のあること']]],
 ['job','お仕事について',[['availability','お仕事の受付状況'],['requests','対応可能なご依頼'],['hours','活動可能な時間帯'],['work','ご依頼について']]],
 ['contact','連絡先',[
  ['email','メールアドレス','連絡用メールアドレスを入力'],['github','GitHub'],['x','X（旧Twitter）'],
  ['instagram','Instagram'],['youtube','YouTube'],['other','その他の関連リンク']
 ]]
]
const populated=value=>!!value?.text?.replace(/[\s\u200b-\u200d\ufeff]/gu,'')
function items(doc,id,defaults){
 const prefix='extra:'+id+'/'
 return [...defaults,...Object.keys(doc).filter(k=>k.startsWith(prefix)).map(k=>[k.slice(prefix.length),doc[k]])]
}
function manage(ui,group){
 const [id,title,defaults]=group
 ui.open(title+'の項目')
 const label=ui.el('label','項目名')
 const input=ui.el('input','',label)
 input.placeholder='新しい項目の名前'
 input.maxLength=80
 const add=ui.button('追加して入力',()=>{
  const name=input.value.trim()
  if(!name)return input.focus()
  const key='n'+crypto.randomUUID()
  const prop='extra:'+id+'/'+key
  ui.labels.set(prop,'プロフィール項目を追加')
  ui.change(prop,name)
  ui.close()
  const target=ui.$('site').contentDocument.querySelector('[data-slot="'+key+'"] p')
  target?.scrollIntoView({block:'center'});target?.focus()
 })
 add.className='primary'
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229)add.click()}
 ui.el('p','見出しと本文はページ上で変更できます。削除した項目はここで復元できます。')
 for(const [key,name] of items(ui.doc,id,defaults)){
  const row=ui.el('section','')
  const k='about/'+key,removed='trash:'+k,hidden='hide:'+k
  ui.el('strong',ui.doc['text:'+k+'/label']?.text||name,row)
  const toggle=(prop,on,off)=>ui.button(ui.doc[prop]?off:on,()=>{
   ui.change(prop,ui.doc[prop]?null:true)
   manage(ui,group)
  },row)
  if(ui.doc['dead:'+k]){row.remove();continue}
  if(ui.doc[removed])toggle(removed,'削除','復元')
  else if(ui.doc['bin:'+k])toggle('bin:'+k,'削除','復元')
  else{
   toggle(hidden,'非表示','再表示')
   ui.button('削除',()=>{discard(ui,k,name,'プロフィール',ui.doc['text:'+k]?.text);manage(ui,group)},row)
  }
 }
 input.focus()
}

function emailCopy(d,row){
 const body=row.querySelector('p')
 const email=body.textContent.trim()
 if(!email||row.querySelector('.email-copy'))return
 const button=d.createElement('button')
 button.type='button'
 button.className='email-copy'
 const hint=d.createElement('small')
 hint.setAttribute('role','alert')
 const status=d.createElement('span')
 status.setAttribute('role','status')
 button.append(status)
 row.append(button,hint)
 let timer,attempt=0
 const show=(text,done=false)=>{
  button.classList.toggle('copied',done)
  status.textContent=text
 }
 show('コピー')
 button.onclick=async()=>{
  const current=++attempt
  clearTimeout(timer)
  hint.textContent=''
  show('コピー')
  try{
   await d.defaultView.navigator.clipboard.writeText(body.textContent.trim())
   if(current!==attempt)return
   show('完了',true)
   timer=setTimeout(()=>show('コピー'),2000)
  }catch{
   if(current!==attempt)return
   const range=d.createRange()
   range.selectNodeContents(body)
   const selection=d.getSelection()
   selection.removeAllRanges()
   selection.addRange(range)
   hint.textContent='手動でコピーしてください'
  }
 }
}

export function profile(d,ui,field,photo,group,hide){
 const basic=d.querySelector('#profile-basic'),rest=d.querySelector('#profile-groups')
 if(!basic||!rest)return
 const {doc,editing}=ui
 const avatar=d.querySelector('.profile .studio-icon')
 photo(avatar,'about/avatar','プロフィール画像','/site/media/studio/about.webp')
 const node=(parent,tag,cls,text='')=>{
  const n=d.createElement(tag)
  n.className=cls;n.textContent=text;parent.append(n)
  return n
 }
 for(const definition of groups){
  const [id,title,defaults]=definition
  const contacts=id==='contact'
  const rows=items(doc,id,defaults).filter(([key])=>{
   const k='about/'+key
   return !doc['dead:'+k]&&!doc['bin:'+k]&&!doc['trash:'+k]&&(editing||(populated(doc['text:'+k])&&!doc['hide:'+k]&&!doc['hide:text:'+k]&&(!contacts||doc['share:'+k])))
  })
  let box=d.getElementById('group-'+id)
  if(!rows.length&&!editing){box?.remove();continue}
  if(!box){
   box=node(id==='basic'?basic:rest,'section','profile-group')
   box.id='group-'+id
  }
  const sig=JSON.stringify([editing,rows])
  if(box.dataset.layout!==sig){
   box.dataset.layout=sig
   box.replaceChildren()
   if(id!=='basic'||editing)node(box,'h2','',title)
   if(editing){
    const button=node(box,'button','profile-action','＋ 項目を追加・管理')
    button.onclick=()=>manage(ui,definition)
    if(contacts)node(box,'small','privacy','初期設定は非公開です。掲載を選んだ項目だけ閲覧画面に表示します。サイトの公開は別途承認が必要です。')
   }
   const list=node(box,'div','profile-list')
   for(const [key,name,guide] of rows){
    const row=node(list,'div','profile-row')
    row.dataset.slot=key
    const heading=node(row,'h3','',name)
    const body=node(row,'p','')
    if(editing){
     heading.dataset.guide='項目名を入力'
     body.dataset.guide=guide||name+'を入力'
     if(contacts){
      const share='share:about/'+key
      const label=node(row,'label','contact-choice')
      const check=node(label,'input','')
      check.type='checkbox'
      check.onchange=()=>ui.change(share,check.checked?true:null)
      label.append('この項目を掲載する')
     }
    }
   }
  }
  const heading=box.querySelector('h2')
  if(heading)field(heading,'about/group/'+id,title+'の見出し')
  const children=[...box.querySelectorAll('.profile-row')]
  for(const row of children){
   const key=row.dataset.slot,k='about/'+key
   const name=rows.find(item=>item[0]===key)[1]
   ui.labels.set('trash:'+k,name+'を削除')
   ui.labels.set('share:'+k,name+'の掲載設定')
   hide(row,k,name)
   field(row.querySelector('h3'),k+'/label',name+'の項目名')
   field(row.querySelector('p'),k,name,true)
   if(!editing&&key==='email')emailCopy(d,row)
   const checkbox=row.querySelector('input')
   if(checkbox)checkbox.checked=!!doc['share:'+k]
  }
  ui.originals.set('order:profile/'+id,items(doc,id,defaults).map(([key])=>key))
  group(children,'profile/'+id,'プロフィール項目')
 }
}
