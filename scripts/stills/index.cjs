const fs=require('node:fs')
const path=require('node:path')
const {execFileSync:run}=require('node:child_process')
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const names=['湖畔の朝','夕暮れの海','森の滝','花の丘','朝焼けの山','南の海','天の川','紅葉の森','風の丘']
const ff=(...args)=>run('ffmpeg',['-v','error','-n',...args],{windowsHide:true})
const url=file=>'data:image/webp;base64,'+fs.readFileSync(file,'base64')
async function mobile(browser,out,src){
  const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'})
  p.setDefaultTimeout(5500)
  const items=names.map((name,i)=>({name:name+'.mp4',id:String(i),duration:192000+i*32000,count:i+1,coverage:.4,watched:78000,position:40000,availability:0,favorite:i%2===0,lastWatched:1798000000000-i*86400000}))
  await p.route('**/*',r=>{
    const u=new URL(r.request().url()),k=u.pathname
    if(u.origin!=='https://demo.invalid')return r.abort()
    if(['/','/app.js','/style.css','/history.js','/icon.png'].includes(k))
      return r.fulfill({path:path.join(src,'src/Mobile/Web',k==='/'?'index.html':k)})
    if(k==='/api/folders')return r.fulfill({json:[]})
    if(k==='/api/status')return r.fulfill({json:{}})
    if(k==='/api/library')return r.fulfill({json:{items:items.filter(x=>u.searchParams.get('mode')!=='favorites'||x.favorite),more:false}})
    const m=k.match(/^\/api\/files\/(\d)\/thumbnail$/)
    return m?r.fulfill({path:path.join(out,m[1]+'.jpg')}):r.abort()
  })
  await p.goto('https://demo.invalid/')
  for(const mode of ['library','favorites','history']){
    await p.locator('[data-mode="'+mode+'"]').click()
    await p.getByText('湖畔の朝.mp4',{exact:true}).first().waitFor()
    await p.waitForTimeout(350)
    await p.evaluate(()=>Promise.all([...document.images].filter(i=>i.clientWidth).map(i=>i.decode())))
    await p.screenshot({path:path.join(out,mode+'.png')})
  }
}
async function capture(src,out,c,work){
  assert.equal(require('../windows.cjs').version(src,c),work.version)
  fs.writeFileSync(path.join(out,'names.txt'),names.join('\n'))
  if(c.driver!=='block')for(let i=0;i<9;i++)
    ff('-i',path.join(__dirname,'nature.jpg'),'-vf','crop=iw/3-6:ih/3-6:iw*'+(i%3)+'/3+3:ih*'+Math.floor(i/3)+'/3+3','-q:v','2',path.join(out,i+'.jpg'))
  run('powershell.exe',['-NoProfile','-ExecutionPolicy','RemoteSigned','-File',path.join(__dirname,'render.ps1'),c.driver,out],{windowsHide:true,stdio:'inherit',timeout:100000})
  const browser=await chromium.launch({channel:'chrome'})
  try{
    if(c.driver==='video')await mobile(browser,out,src)
    const file=k=>path.join(out,k+'.webp')
    for(const key of c.screens)ff('-i',path.join(out,key+'.png'),'-lossless','1',file(key))
    const p=await browser.newPage({offline:true,viewport:{width:1600,height:1000}})
    async function output(key,markup){
      await p.setContent('<style>body{margin:0}</style>'+markup)
      await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
      const png=path.join(out,key+'-design.png')
      await p.screenshot({path:png})
      ff('-i',png,'-c:v','libwebp','-quality','95',file(key))
    }
    const art=url(path.join(__dirname,'art.webp'))
    for(const [i,k] of ['A','B','C'].entries()){
      const phone=c.driver==='video'
      const width=[1100,900,990][i]
      await output(k,`<style>
      body{background:url(${art}) center ${c.band*50}%/100% 300%;height:100vh;perspective:2600px}
      section{position:absolute;width:${width}px;left:${(1600-width)/2-(phone?46:0)}px;top:${[56,150,105][i]}px;transform:rotateY(${[0,0,-24][i]}deg) rotateZ(${i===2?-4:0}deg)}
      img{display:block;width:100%;border-radius:15px}
      main,aside{padding:19px;background:linear-gradient(135deg,#38394a,#0a1220 50%,#34354b);border-radius:33px;box-shadow:0 0 0 5px #d8e0ee,0 7px 0 7px #909bad,0 28px 45px #23355755}
      div{margin:auto;width:19%;height:118px;background:linear-gradient(#59617a88,transparent),linear-gradient(90deg,#92a3bf,#fff,#a5b2cb)}
      footer{margin:-8px auto;width:43%;height:30px;background:linear-gradient(100deg,#afbdd7,#fff,#b2bdd3);border-radius:50%;box-shadow:0 8px 0 #929eb9,0 18px 24px #27355066}
      aside{position:absolute;width:218px;right:32px;bottom:69px;padding:10px;border-radius:38px;transform:rotate(5deg)}aside img{border-radius:29px}
      </style><section><main><img src="${url(file(c.monitors[i]))}"></main><div></div><footer></footer></section>${phone?'<aside><img src="'+url(file('library'))+'"></aside>':''}`)
    }
    await p.setViewportSize({width:1800,height:426})
    await output('comparison','<style>body{display:flex;background:#f4f7ff;color:#242b55;text-align:center;font:bold 26px Arial}img{width:590px;display:block;margin:5px}</style>'+['A','B','C'].map(k=>'<div><img src="'+url(file(k))+'">'+k+'</div>').join(''))
  }finally{await browser.close()}
}
module.exports={capture}
