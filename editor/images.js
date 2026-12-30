import {api} from './api.js'

export function pictures(ui,key,file){
 const {el,button,open,$,close,doc,originals,toast}=ui
 const body=$('body')
 const original=originals.get(key),current=doc[key]||original
 const label=ui.labels.get(key)||'画像'
 const usage=new Map()
 function track(k,src,page){
  const actual=doc[k]?.src||src
  if(doc[k]?.selected&&doc[k].selected!==actual){if(!usage.has(doc[k].selected))usage.set(doc[k].selected,new Set());usage.get(doc[k].selected).add(page)}
  if(!usage.has(actual))usage.set(actual,new Set())
  usage.get(actual).add(page)
 }
 for(const w of ui.entries){
  if(w.card)for(const part of ['main','panel','object'])track('pic:'+w.id+'/card/'+part,'/site/'+w.card[part],w.title+' カード')
  track('pic:'+w.id+'/cover','/site/'+w.cover.src,'Home・一覧・'+w.title)
  for(const s of w.screenshots||[])track('pic:shot/'+w.id+'/'+s.src.split('/').pop(),'/site/'+s.src,w.title)
  if(w.introVideo)track('pic:'+w.id+'/poster','/site/'+w.introVideo.poster,w.title)
 }
 for(const a of ui.library.filter(a=>a.src.startsWith('/site/media/studio/'))){
  const name=a.name.split('.')[0]
  if(name==='hero')continue
  if(name==='about')track('pic:about/avatar',a.src,'プロフィール')
  const source=name.startsWith('sky')?a.src:'/site/media/icons/'+name+'.webp'
  track('pic:'+(name.startsWith('sky')?name:name==='about'?'profile':'category/'+name),source,name.startsWith('sky')?'ホーム':'カテゴリー・プロフィール')
 }
 const picker=()=> {
  const input=el('input','')
  input.type='file';input.accept='image/png,image/jpeg,image/webp,image/avif'
  input.onchange=()=>input.files[0]&&upload(input.files[0])
  el('p','画像をドロップ、または Ctrl＋V で貼り付け。最大16 MB。')
  body.ondragover=e=>e.preventDefault()
  body.ondrop=e=>{e.preventDefault();if(e.dataTransfer.files[0])upload(e.dataTransfer.files[0])}
  body.onpaste=e=>{if(e.clipboardData.files[0]){e.preventDefault();upload(e.clipboardData.files[0])}}
 }
 async function upload(f){
  if(f.size>16777216)return toast('16 MB以下の画像を選んでください')
  try{
   const result=await api('image',f)
   ui.library=result.library
   if(key)crop(result.src)
   else library()
  }catch(e){toast(e.message)}
 }
 function library(){
  open('画像ライブラリ')
  if(key)button('← 画像の調整',()=>crop(current.source||current.src))
  picker()
  const filter=el('select','')
  filter.setAttribute('aria-label','画像の分類')
  for(const name of ['すべて','使用中','未使用','メインビジュアル','背景','サムネイル','スクリーンショット','プロフィール','カテゴリー','候補','ポスター','登録画像'])el('option',name,filter)
  const sort=el('select','')
  for(const name of ['新しい順','古い順'])el('option',name,sort)
  const search=el('input','');search.placeholder='ファイル名・作品名を検索'
  const grid=el('div','');grid.className='tiles'
  function show(){
   grid.replaceChildren()
   const group=filter.value
   const items=ui.library.filter(a=>{
    if(!(a.name+' '+a.usage).toLowerCase().includes(search.value.toLowerCase()))return false
    const used=usage.has(a.src)
    switch(group){
     case 'すべて':return true
     case '使用中':return used
     case '未使用':return !used
     case 'サムネイル':return a.group==='候補'||[...usage.get(a.src)||[]].some(p=>p.includes('一覧'))
     case '背景':return a.group==='メインビジュアル'
     default:return a.group===group
    }
   }).sort((a,b)=>a.date.localeCompare(b.date)*(sort.selectedIndex?1:-1))
   for(const a of items){
    const b=button('',()=>{
     open(a.name)
     const img=el('img','');img.src=a.src;img.className='big'
     el('p',a.usage+'　'+a.width+' × '+a.height+'　'+Math.ceil(a.size/1024)+' KB\n登録日 '+a.date.slice(0,10)+'\n使用先 '+([...usage.get(a.src)||[]].join('、')||'未使用'))
     if(key)button('この画像を使う',()=>crop(a.src)).className='primary'
     button('一覧へ戻る',library)
    },grid)
    const img=el('img','',b);img.loading='lazy';img.src=a.src;img.alt=a.name
    el('span',(a.usage||a.group)+'　'+a.name+'\n'+a.width+'×'+a.height+'　'+Math.ceil(a.size/1024)+' KB',b)
   }
  }
  filter.onchange=sort.onchange=search.oninput=show;show()
 }
 async function crop(src){
  open('画像の変更・トリミング')
  button('画像ライブラリ・候補',library).className='primary'
  button('元の画像に戻す',()=>{
   if(confirm('自動生成時の画像と説明に戻しますか？')){ui.change(key,null);close()}
  })
  picker()
  const img=new Image();img.src=src
  const canvas=el('canvas','')
  await img.decode()
  if(!canvas.isConnected)return
  const dim=ui.library.find(a=>a.src===original.src)
  const originalRatio=dim?dim.width/dim.height:img.width/img.height
  const srcRatio=img.width/img.height
  const ratio=el('select','')
  for(const name of ['画像全体','掲載枠に合わせる','横長 16:9','正方形','縦長 3:4'])el('option',name,ratio)
  const settings=current.source===src?current.crop:null
  ratio.selectedIndex=settings?.ratio??(src===current.src||Math.abs(originalRatio-srcRatio)<.01?0:1)
  function slider(name,min,max,value){
   const line=el('label',name)
   const input=el('input','',line)
   Object.assign(input,{type:'range',min,max,value})
   input.oninput=draw
   return input
  }
  const zoom=slider('拡大率',100,400,settings?.zoom||100)
  const x=slider('左右',0,100,settings?.x??50)
  const y=slider('上下',0,100,settings?.y??50)
  let rotation=settings?.rotation||0
  button('↶ 左90°',()=>{rotation=(rotation+270)%360;draw()})
  button('↷ 右90°',()=>{rotation=(rotation+90)%360;draw()})
  const alt=el('input','',el('label','代替テキスト'));alt.value=current.alt;alt.maxLength=600
  function draw(){
   const swap=rotation%180!==0
   const w=swap?img.height:img.width,h=swap?img.width:img.height
   const aspect=[w/h,originalRatio,16/9,1,.75][ratio.selectedIndex]||w/h
   const scale=Math.max(1,w/(h*aspect))*zoom.value/100
   canvas.width=Math.max(1,Math.round(w/scale))
   canvas.height=Math.max(1,Math.round(canvas.width/aspect))
   const ctx=canvas.getContext('2d')
   ctx.translate(w/2-(w-canvas.width)*x.value/100,h/2-(h-canvas.height)*y.value/100)
   ctx.rotate(rotation*Math.PI/180)
   ctx.drawImage(img,-img.width/2,-img.height/2)
  }
  ratio.onchange=draw;draw()
  button('変更を反映',async e=>{
   e.target.disabled=true
   try{
    const pinned=await api('pin',{src})
    ui.library=pinned.library
    let result=pinned.src
    if(rotation||ratio.selectedIndex||+zoom.value!==100){
     const blob=await new Promise(r=>canvas.toBlob(r,'image/png'))
     const res=await api('image',new File([blob],'切り抜き.png'))
     ui.library=res.library;result=res.src
    }
    ui.change(key,{src:result,alt:alt.value,source:pinned.src,selected:src,crop:{rotation,ratio:ratio.selectedIndex,zoom:+zoom.value,x:+x.value,y:+y.value}})
    close()
   }finally{e.target.disabled=false}
  }).className='primary'
  button('キャンセル',close)
 }
 if(file)upload(file)
 else if(key)crop(current.source||current.src)
 else library()
}
