const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright-core')

module.exports=async function compose(dir,out){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await browser.newPage({viewport:{width:1600,height:1000},offline:true})
    const read=(name,type='png')=>'data:image/'+type+';base64,'+fs.readFileSync(name,'base64')
    const screen=name=>read(path.join(out,name+'.png'))
    async function webp(data,name,width){
      const url=await p.evaluate(async({data,width})=>{
        const image=new Image()
        image.src=data
        await image.decode()
        const c=document.createElement('canvas')
        c.width=width||image.width
        c.height=Math.round(image.height*c.width/image.width)
        c.getContext('2d').drawImage(image,0,0,c.width,c.height)
        return c.toDataURL('image/webp',0.94)
      },{data,width})
      fs.writeFileSync(path.join(out,name+'.webp'),Buffer.from(url.split(',')[1],'base64'),{flag:'wx'})
    }
    for(const f of fs.readdirSync(out).filter(f=>f.endsWith('.png')))await webp(read(path.join(out,f)),path.parse(f).name)
    require('./poster.cjs')(path.join(out,'entry.png'),path.join(out,'poster.webp'))
    for(const [key,angle,secondary] of [['A',-9,'select'],['B',6,'chart'],['C',-5,'recent']]){
      const bg=read(path.join(dir,'backdrops',key+'.webp'),'webp')
      await p.setContent(`<style>
        body{margin:0;background:url(${bg}) center/cover;height:100vh;perspective:3500px}
        div{position:absolute;padding:12px;border-radius:60px;background:#141923;
        border:5px solid #bec9d6;box-shadow:inset 1px 1px 4px #fff9,0 4px 0 #818e9e,0 9px 0 #59697a,4px 17px 12px #1c31482b,22px 52px 60px #21345445}
        img{display:block;border-radius:44px;width:372px}
        div:first-child{left:810px;top:125px;transform:rotate(12deg) rotateY(-12deg) scale(.9)}
        div:last-child{left:425px;top:66px;transform:rotate(${angle}deg) rotateY(9deg)}
      </style><div><img src="${screen(secondary)}"></div><div><img src="${screen('entry')}"></div>`)
      await p.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
      await webp('data:image/png;base64,'+(await p.screenshot()).toString('base64'),key)
    }
  }finally{await browser.close()}
}
