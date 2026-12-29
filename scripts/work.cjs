const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {read,collect}=require('./catalog.mjs')
const [action,id,edition]=process.argv.slice(2)
assert(id && /^[a-z0-9-]+$/.test(id),'作品IDを指定してください')
const dir=path.resolve('works',id)
const config=path.join(dir,'work.json')
const write=(file,data)=>fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n',{flag:'wx'})

function validate(){
  const {entries,assets}=collect(id)
  const temp=path.join('review.local',id+'-'+process.pid+'.ts')
  fs.mkdirSync('review.local',{recursive:true})
  fs.writeFileSync(temp,"import type { Work } from '../src/types'\nconst entries: Work[]="+JSON.stringify(entries),{flag:'wx'})
  try{
    execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'--strict','--noEmit','--skipLibCheck','--target','es2022',temp],{stdio:'inherit'})
  }finally{fs.unlinkSync(temp)}
  console.log('OK',id,assets.size,'assets')
}

async function main(){
  if(action==='add'){
    if(fs.existsSync(config))return console.log('既存作品を保持',id)
    fs.mkdirSync(dir,{recursive:true})
    write(config,{id,title:id,category:'apps',publication:'draft',access:{kind:'showcase'},status:'開発中',edition:'v1',date:'',description:'',cover:{src:'cover.webp',width:1600,height:1000,alt:'{title}の紹介画像'}})
    return
  }
  const work=read(id)
  if(action==='validate'){
    validate()
    return require('./inspect.cjs')(id)
  }
  if(action==='poster'){
    assert(work.introVideo?.kind==='mp4')
    const out=path.resolve('review.local',id,'poster-'+Date.now()+'.webp')
    fs.mkdirSync(path.dirname(out),{recursive:true})
    require('./poster.cjs')(path.join(dir,work.edition,work.introVideo.src),out,Number(edition||1))
    return console.log(out)
  }
  if(action==='preview'){
    validate()
    const server=await (await import('vite')).createServer({mode:'draft-'+id,base:'/website/',server:{host:'127.0.0.1',port:4188,strictPort:true,watch:{ignored:['**/review.local/**']}}})
    await server.listen()
    return console.log(server.resolvedUrls.local[0]+'#/'+work.category+'/'+id)
  }
  const settings=JSON.parse(fs.readFileSync(path.join(dir,'capture.json'),'utf8'))
  const desktop=settings.adapter==='windows' ? require('./windows.cjs') : null
  const source=path.resolve('..',settings.source)
  const git=(...args)=>execFileSync('git',['-C',source,...args],{encoding:'utf8'}).trim()
  const revision=action==='adopt'?undefined:git('rev-parse','--short','HEAD')
  if(action==='update'){
    const pkg=desktop?{name:work.title,dependencies:{}}:JSON.parse(fs.readFileSync(path.join(source,'package.json'),'utf8'))
    const releases=desktop ? git('log','--format=%as %s').split('\n').filter(line=>/\b\d+\.\d+\.\d+\b/.test(line)).slice(0,30) : undefined
    const info={revision,releases,version:desktop?.version(source,settings),first:git('log','--reverse','--format=%as').split('\n')[0],last:git('log','-1','--format=%as'),
      name:work.title,dependencies:Object.keys(pkg.dependencies),changes:git('log','--oneline',settings.revision+'..HEAD'),status:git('status','--short')}
    const file=path.join('review.local',id+'-'+revision+(desktop||settings.adapter==='mobile'?'-'+Date.now():'')+'-source.json')
    fs.mkdirSync('review.local',{recursive:true})
    if(!fs.existsSync(file))write(file,info)
    return console.log(info)
  }
  const root=path.resolve('review.local',id)
  const review=path.join(dir,'review.json')
  const lock=fs.existsSync(review)&&JSON.parse(fs.readFileSync(review)).lockedCover
  if(lock)assert.equal(work.cover.src,lock,'正式採用済みのサムネイルを確認してください')
  if(action==='capture'){
    const adapter=settings.adapter==='mobile'?require('./mobile/index.cjs'):settings.stills?require("./stills/index.cjs").capture:desktop?.capture ?? {fitness:require('./fitness.cjs')}[settings.adapter]
    assert(adapter,'撮影アダプターが必要です')
    const tag='v'+Date.now()
    const out=path.join(root,tag)
    fs.mkdirSync(out,{recursive:true})
    const before=git('status','--porcelain')
    await adapter(source,out,{...settings,keepCover:!!lock},work)
    if(lock)for(const name of ['A','B','C','comparison']){
      const file=name+'.webp'
      fs.copyFileSync(path.join(dir,work.edition,file),path.join(out,file),fs.constants.COPYFILE_EXCL)
    }
    assert.equal(git('status','--porcelain'),before)
    assert.equal(git('rev-parse','--short','HEAD'),revision)
    if(!settings.stills)await (desktop?.compose ?? require('./compose.cjs'))(dir,out,settings)
    write(path.join(out,'candidate.json'),{...work,edition:tag})
    console.log('候補',out,revision)
    return
  }
  if(action==='adopt'){
    assert(edition && /^v\d+$/.test(edition))
    const from=path.join(root,edition),to=path.join(dir,edition)
    const names=[...settings.screens,...(desktop||settings.adapter==='mobile'?['comparison']:[]),'A','B','C',...(settings.stills?[]:['poster'])].map(n=>n+'.webp').concat(settings.stills?[]:['intro.mp4'])
    if(lock)assert(fs.readFileSync(path.join(from,lock)).equals(fs.readFileSync(path.join(dir,work.edition,lock))))
    for(const name of names)assert(fs.statSync(path.join(from,name)).size>0)
    if(fs.existsSync(to))return console.log('既存の素材を保持',edition)
    fs.mkdirSync(to)
    for(const name of names)fs.copyFileSync(path.join(from,name),path.join(to,name),fs.constants.COPYFILE_EXCL)
    return console.log('確認後に work.json の edition を変更してください',edition)
  }
  throw Error('unknown command')
}
main().catch(error=>{console.error(error);process.exitCode=1})
