const path=require('node:path')
const fs=require('node:fs')
const sharp=require('sharp')
const image=file=>'data:image/webp;base64,'+fs.readFileSync(file).toString('base64')

module.exports=async function compose(browser,id,out,{screens,second}){
 const p=await browser.newPage({viewport:{width:1600,height:1000}})
 const bg=image(path.join(__dirname,id+'.webp'))
 const shots=[screens[0],screens[second]].map(name=>image(path.join(out,name+'.webp')))
 const phone=(i,style)=>'<div style="'+style+'"><img src="'+shots[i]+'"></div>'
 const layouts={
  A:phone(0,'left:323px;top:50px;transform:rotate(-6deg)')+phone(1,'right:323px;top:50px;transform:rotate(6deg)'),
  B:phone(0,'left:582px;top:36px;transform:scale(1.025)'),
  C:phone(0,'left:572px;top:93px;transform:perspective(2200px) rotateY(-19deg) rotateX(18deg) rotateZ(14deg) scale(1.26)')
 }
 const tiles=[]
 for(const [name,layout] of Object.entries(layouts)){
  await p.setContent('<style>body{margin:0;background:center/cover url('+bg+');height:100vh;overflow:hidden}div{position:absolute;border-radius:67px;padding:15px;background:linear-gradient(130deg,#fff,#a6a6b9 18%,#fbfbff 30%,#dedfec 68%,white);box-shadow:inset 0 0 0 3px #fff9,inset -6px -3px 6px #706e8866,0 5px #adaabe,0 10px #918da4,0 17px 18px #45345330,14px 44px 56px #483c7245}img{display:block;width:404px;height:auto;border-radius:53px;box-shadow:0 0 0 5px #222130}div:after{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(122deg,#fff2,transparent 25%,transparent 75%,#fff1);pointer-events:none}</style>'+layout)
  await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
  const file=path.join(out,name+'.webp')
  await sharp(await p.screenshot()).webp({quality:95}).toFile(file)
  tiles.push({input:await sharp(file).resize(640).png().toBuffer(),left:tiles.length*640,top:0})
 }
 await sharp({create:{width:1920,height:400,channels:3,background:'white'}}).composite(tiles).webp({quality:93}).toFile(path.join(out,'comparison.webp'))
 await p.close()
}
