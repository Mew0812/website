// Exercise the published build in a disposable local copy, never the source catalog.
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
fs.mkdirSync('review.local',{recursive:true})
const cwd = fs.mkdtempSync(path.resolve('review.local/release-'))
for (const file of ['src','index.html','vite.config.ts','package.json','public','scripts','works']) {
  fs.cpSync(file,path.join(cwd,file),{recursive:true})
}
const filename = path.join(cwd,'works/fitness/work.json')
const work = JSON.parse(fs.readFileSync(filename))
work.publication='published'
const {collect} = require(path.join(cwd,'scripts/catalog.mjs'))
for (const patch of [{title:'Fitness'},{description:'Fitness'},{description:'test@example.org'},
  {cover:{...work.cover,src:'B.webp'}},{cover:{...work.cover,src:'C.webp'}},{introVideo:{...work.introVideo,poster:null}}]) {
  fs.writeFileSync(filename,JSON.stringify({...work,...patch}))
  assert.throws(()=>collect())
}
fs.writeFileSync(filename,JSON.stringify(work))
const software=path.join(cwd,'works/macro-studio/work.json')
const draft=JSON.parse(fs.readFileSync(software))
if(draft.publication==='draft')assert(!collect().entries.some(w=>w.id===draft.id))
for(const src of ['A.webp','C.webp','comparison.webp']){
  fs.writeFileSync(software,JSON.stringify({...draft,publication:'published',cover:{...draft.cover,src}}))
  assert.throws(()=>collect(),/確認専用/)
}
fs.writeFileSync(software,JSON.stringify({...draft,publication:'published'}))
for(const id of ['video-studio','model-studio','block-studio','todo','habit','diet']){
  const file=path.join(cwd,'works',id,'work.json')
  const item=JSON.parse(fs.readFileSync(file))
  assert(!collect().entries.some(w=>w.id===id))
  fs.writeFileSync(file,JSON.stringify({...item,publication:'published'}))
  const files=[...collect().assets.keys()].filter(f=>f.startsWith('works/'+id+'/'))
  assert.equal(files.length,item.screenshots.length+1+3+Number(files.some(f=>f.endsWith("/card/small.webp"))))
  assert(!files.some(f=>/poster|comparison|mp4/.test(f)))
}
const run=args=>execFileSync(process.execPath,args,{cwd,stdio:'inherit'})
run([path.resolve('node_modules/vite/bin/vite.js'),'build'])
run(['scripts/inspect.cjs'])
assert(!fs.existsSync(path.join(cwd,'dist/works/fitness/take/B.webp')))
assert(!fs.existsSync(path.join(cwd,'dist/works/fitness/take/C.webp')))
console.log('Local release simulation OK')
