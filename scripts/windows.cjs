const { execFileSync } = require('node:child_process')
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

function version(source,config) {
  const file = fs.readFileSync(path.join(source,config.versionFile),'utf8')
  if(config.stills)return file.match(/(?:<Version>|Block Studio )(\d+\.\d+\.\d+)/)?.[1]
  return file.match(/VERSION\s*=\s*["']([\d.]+)["']/)?.[1]
}

async function capture(source,out,config,work) {
  assert.equal(version(source,config),work.version,'掲載バージョンを確認してください')
  const driver = new Map([['macro','macro.py']]).get(config.driver)
  assert(driver,'専用の撮影ドライバーを登録してください')
  execFileSync(path.join(source,'.venv/Scripts/python.exe'),
    ['-IB',path.join(__dirname,'windows',driver),source,out,work.version,work.title],{timeout:420000,stdio:'inherit',windowsHide:true})
  execFileSync('ffmpeg',['-v','error','-n','-i',path.join(out,'frames.avi'),'-an','-c:v','libx264',
    '-pix_fmt','yuv420p','-crf','18','-movflags','+faststart',path.join(out,'intro.mp4')])
}

async function compose(dir,out,config) {
  const dest = name=>path.join(out,name+'.webp')
  for(const name of config.screens) {
    execFileSync('ffmpeg',['-v','error','-n','-i',path.join(out,name+'.png'),'-lossless','1',dest(name)])
  }
  if(!config.plate)require('./poster.cjs')(path.join(out,config.poster+'.png'),dest('poster'))
  const browser=await chromium.launch({channel:'chrome'})
  try {
    const page=await browser.newPage({viewport:{width:1600,height:1000},offline:true})
    const image=file=>'data:image/webp;base64,'+fs.readFileSync(file,'base64')
    async function output(key,markup) {
      await page.setContent('<style>body{margin:0}</style>'+markup)
      await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
      const input=await page.screenshot()
      execFileSync('ffmpeg',['-v','error','-n','-i','pipe:0','-quality','95',dest(key)],{input})
    }
    const keys=['A','B','C']
    for(const [i,key] of keys.entries()) {
      if(config.plate && key==='B'){
        const plate=image(path.join(dir,config.plate))
        const screen='data:image/png;base64,'+fs.readFileSync(path.join(out,config.monitor+'.png'),'base64')
        await output(key,'<style>body{background:url('+plate+') center/cover}img{position:absolute;left:296px;top:124px;width:1008px;border-radius:10px;filter:saturate(1.15)}</style><img src="'+screen+'">')
        continue
      }
      const bg=image(path.join(dir,'backdrops',key+'.webp'))
      const screen=image(dest(config.monitors[i]))
      await output(key,`<style>
        body{background:url(${bg}) center/cover;height:100vh}
        section{position:absolute;top:70px;left:215px;width:1170px;background:linear-gradient(125deg,#353e51,#10162a);
          border:4px solid #aeb8cc;box-shadow:0 29px 42px #11274940,0 5px 0 #7e91a7;border-radius:36px;padding:21px 21px 32px;box-sizing:border-box}
        img{display:block;width:100%;border-radius:13px}
        div,aside{position:absolute;left:50%;transform:translateX(-50%);background:linear-gradient(100deg,#adbccd,#fbfcff 49%,#a8b4c6)}
        div{top:735px;width:200px;height:105px;box-shadow:inset 0 50px 42px #21355855}
        aside{top:823px;width:418px;height:27px;border-radius:50%;box-shadow:0 6px 0 #899ab4,0 18px 24px #334b7c66}
      </style><aside></aside><div></div><section><img src="${screen}"></section>`)
    }
    if(config.plate){
      await page.setViewportSize({width:1600,height:900})
      const result=fs.readFileSync(path.join(out,'result.png'),'base64')
      await output('poster','<style>body{background:linear-gradient(130deg,#eeeaff,#b9a9ff);font:bold 67px Arial;color:#322566;padding:60px}img{position:absolute;width:960px;top:210px;left:56px;border:9px solid white;border-radius:24px;box-shadow:0 30px 60px #25155650}img+img{left:698px;top:358px;width:832px}b{position:absolute;right:130px;bottom:100px;clip-path:polygon(0 0,100% 55%,55% 60%,38% 100%);width:100px;height:120px;background:#6541e7}</style>'+JSON.parse(fs.readFileSync(path.join(dir,'work.json'))).title.replaceAll('<','&lt;')+'　操作デモ<img src="'+image(dest(config.poster))+'"><img src="data:image/png;base64,'+result+'"><b></b>')
    }
    await page.setViewportSize({width:1800,height:445})
    await output('comparison','<style>body{display:flex;background:#f5f9ff;font:bold 26px Arial;color:#173559;text-align:center}img{width:590px;display:block;margin:5px 5px 14px}</style>'+
      keys.map(k=>'<div><img src="'+image(dest(k))+'">'+k+'</div>').join(''))
  } finally { await browser.close() }
}
module.exports={capture,compose,version}
