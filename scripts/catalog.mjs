import { createHash } from 'node:crypto'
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
  const preview=new Set()
  if(draftId){
    assert(/^[a-z0-9-]+$/.test(draftId))
    preview.add(draftId)
    const config=path.join(root,draftId,'review.json')
    if(fs.existsSync(config))for(const id of JSON.parse(fs.readFileSync(config,'utf8')).companions||[])preview.add(id)
  }
  const assets=new Map()
  const entries=[]
  for(const id of fs.readdirSync(root)){
    if(!fs.existsSync(path.join(root,id,'work.json')))continue
    const w=read(id)
    if(w.publication!=='published' && !preview.has(id))continue
    assert(w.title && w.description && /^\d{4}-\d{2}-\d{2}$/.test(w.date) && w.cover && w.access)
    assert(['showcase','free','paid'].includes(w.access.kind))
    if(w.access.kind!=='showcase')assert(w.access.links?.length)
    if(w.access.kind==='paid')assert(w.access.price)
    assert(/^[a-z0-9-]+$/.test(w.edition))
    const policyPath=path.join(root,id,'review.json')
    const policy=fs.existsSync(policyPath)?JSON.parse(fs.readFileSync(policyPath,'utf8')):{}
    if(policy.lockedCover)assert.equal(w.cover.src,policy.lockedCover,id+' 正式採用済みサムネイルの変更を検出')
    assert(w.title===w.title.trim() && !/[{}]/.test(w.title), id+' 正式名称を確認')
    const copy=[w.tagline,w.summary,w.description,w.purpose,w.highlights,...w.features||[],...w.history?.map(h=>h.text)||[],
      w.cover.alt,...w.screenshots?.map(i=>i.alt)||[]].join('\n').replaceAll('{title}','')
    for(const alias of [w.title,...policy.aliases||[]]){
      assert(!copy.toLowerCase().includes(alias.toLowerCase()),id+' 名称は {title} を使用してください')
    }
    const sensitive=/[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:users[\\/]|\/home\/)|(?:api[_-]?key|password|access_token|bearer |supabase\.co|eyJ[\w-]{24})|0[789]0-?\d{4}-?\d{4}/i
    assert(!sensitive.test(JSON.stringify(w)),id+' 個人情報・認証情報の疑い')
    const expand=text=>text?.replaceAll('{title}',()=>w.title)
    for(const field of ['description','summary','tagline','purpose','highlights'])w[field]=expand(w[field])
    w.features=w.features?.map(expand)
    for(const h of w.history||[])h.text=expand(h.text)
    const digest=createHash('sha256').update(w.title)
    const asset=name=>{
      assert(/^[a-zA-Z0-9_-]+\.(webp|png|jpe?g|mp4)$/.test(name),name)
      assert(!policy.reviewOnly?.includes(name),id+' 確認専用の素材です '+name)
      const file='works/'+id+'/'+w.edition+'/'+name
      const src=path.join(root,id,w.edition,name)
      assert(fs.statSync(src).size>0)
      digest.update(name).update(fs.readFileSync(src))
      assets.set(file,src)
      return file
    }
    for(const image of [w.cover,...w.screenshots||[]]){
      image.alt=(image.alt.includes('{title}')?'':w.title+'｜')+image.alt.replaceAll('{title}',()=>w.title)
      image.src=asset(image.src)
      if(image.src2x)image.src2x=asset(image.src2x)
    }
    if(w.introVideo?.kind==='mp4')assert(w.introVideo.poster,id+' 紹介動画ポスターが必要です')
    for(const v of [w.introVideo,w.video]){
      if(v?.kind==='mp4'){
        v.src=asset(v.src)
        if(v.poster)v.poster=asset(v.poster)
      }
    }
    for(const a of w.access.links||[])assert(a.label && new URL(a.url).protocol==='https:')
    const fingerprint=digest.digest('hex')
    if(policy.checkedMedia!==fingerprint){
      const issue=id+' 名称・個人情報・実データの目視確認が必要です '+fingerprint
      if(w.publication==='published')throw Error(issue)
      console.warn(issue)
    }
    const config=path.join(root,id,'card.json')
    if(fs.existsSync(config)){
      const {start,end,copy,checked,mainWidth}=JSON.parse(fs.readFileSync(config,'utf8'))
      assert([start,end].every(c=>/^#[a-f0-9]{6}$/i.test(c))&&typeof copy==='string'&&!sensitive.test(copy))
      const hash=createHash('sha256')
      const card={start,end,copy}
      for(const layer of ['main','panel','object']){
        const name=layer+(fs.existsSync(path.join(root,id,'card',layer+'.svg'))?'.svg':'.webp')
        const file='works/'+id+'/card/'+name
        const src=path.join(root,id,'card',name)
        hash.update(fs.readFileSync(src))
        assets.set(file,src)
        card[layer]=file
      }
      if(mainWidth){
        assert(Number.isInteger(mainWidth)&&mainWidth>540)
        const src=path.join(root,id,'card','small.webp')
        card.small='works/'+id+'/card/small.webp'
        card.mainWidth=mainWidth
        hash.update(fs.readFileSync(src))
        assets.set(card.small,src)
      }
      assert.equal(hash.digest('hex'),checked,id+' カード素材の再確認が必要です')
      w.card=card
    }
    delete w.edition
    entries.push(w)
  }
  return {entries,assets}
}

export function publishedStories(){
  const file=path.resolve('editor/stories.json')
  if(!fs.existsSync(file))return []
  return JSON.parse(fs.readFileSync(file,'utf8')).filter(s=>s.page!=='works'&&s.publication==='published')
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
