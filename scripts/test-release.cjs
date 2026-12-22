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
const run=args=>execFileSync(process.execPath,args,{cwd,stdio:'inherit'})
run([path.resolve('node_modules/vite/bin/vite.js'),'build'])
run(['scripts/inspect.cjs'])
assert(!fs.existsSync(path.join(cwd,'dist/works/fitness/take/B.webp')))
assert(!fs.existsSync(path.join(cwd,'dist/works/fitness/take/C.webp')))
console.log('Local release simulation OK')
