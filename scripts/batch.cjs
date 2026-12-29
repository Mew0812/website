const {spawnSync}=require('node:child_process')
const [action,...ids]=process.argv.slice(2)
if(!['capture','update','validate'].includes(action)||!ids.length)throw Error('batch <capture|update|validate> ID ...')
for(const id of new Set(ids)){
  const result=spawnSync(process.execPath,[require.resolve('./work.cjs'),action,id],{stdio:'inherit',windowsHide:true})
  if(result.status!==0){console.error(id,'失敗');process.exitCode=1}
}
