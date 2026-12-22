import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'

const root=path.resolve(import.meta.dirname,'..','works')
function read(id){
  assert(/^[a-z0-9-]+$/.test(id))
  const dir=path.join(root,id)
  const work=JSON.parse(fs.readFileSync(path.join(dir,'work.json'),'utf8'))
  assert(work.id===id && ['draft','published'].includes(work.publication))
  return work
}

function collect(draftId){
  const assets=new Map()
  const entries=[]
  for(const id of fs.readdirSync(root)){
    if(!fs.existsSync(path.join(root,id,'work.json')))continue
    const w=read(id)
    if(w.publication!=='published' && id!==draftId)continue
    assert(w.title && w.description && /^\d{4}-\d{2}-\d{2}$/.test(w.date) && w.cover && w.access)
    assert(['showcase','free','paid'].includes(w.access.kind))
    if(w.access.kind!=='showcase')assert(w.access.links?.length)
    if(w.access.kind==='paid')assert(w.access.price)
    assert(/^[a-z0-9-]+$/.test(w.edition))
    const asset=name=>{
      assert(/^[a-zA-Z0-9_-]+\.(webp|png|jpe?g|mp4)$/.test(name),name)
      const file='works/'+id+'/'+w.edition+'/'+name
      const src=path.join(root,id,w.edition,name)
      assert(fs.statSync(src).size>0)
      assets.set(file,src)
      return file
    }
    for(const image of [w.cover,...w.screenshots||[]]){
      image.src=asset(image.src)
      if(image.src2x)image.src2x=asset(image.src2x)
    }
    for(const v of [w.introVideo,w.video]){
      if(v?.kind==='mp4'){
        v.src=asset(v.src)
        if(v.poster)v.poster=asset(v.poster)
      }
    }
    for(const a of w.access.links||[])assert(a.label && new URL(a.url).protocol==='https:')
    delete w.edition
    entries.push(w)
  }
  return {entries,assets}
}

function portfolio(draftId){
  const {entries,assets}=collect(draftId)
  return {
    name:'portfolio',
    config:()=>({define:{__PORTFOLIO__:JSON.stringify(entries)}}),
    generateBundle(){
      for(const [fileName,src] of assets)this.emitFile({type:'asset',fileName,source:fs.readFileSync(src)})
    },
  }
}
export {read,collect,portfolio}
