import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'
import assert from 'node:assert/strict'

export async function finalReport(out){
 const run=(cmd,args)=>execFileSync(cmd,args,{encoding:'utf8',windowsHide:true}).trim()
 const commit=run('git',['rev-parse','--short=12','HEAD'])
 const editor=run(process.execPath,['editor/test.mjs','--review']).split(/\r?\n/).at(-1)
 assert(path.basename(editor).includes('_JST_editor_'))
 for(const file of fs.readdirSync(editor).filter(n=>/^\d\d-.*\.png$/.test(n)))fs.copyFileSync(path.join(editor,file),out+'/'+file)
 const ids=['apps','software','games','skills','works','about','art','movies']
 const rows=[]
 for(const style of ['old','A','B','C']){
  const parts=[]
  for(const [i,id] of ids.entries()){
   const file=style==='C'?'public/media/icons/'+id+'.webp':style==='old'&&id==='about'?'public/media/studio/about.webp':'editor/icons/'+style+'/'+id+'.webp'
   const info=await sharp(file).metadata()
   assert(!info.exif&&!info.xmp)
   if(style!=='old'){
    assert(info.hasAlpha)
    fs.copyFileSync(file,out+'/'+style+'-'+id+'.webp')
   }
   parts.push({input:await sharp(file).resize(204,204,{fit:'contain',background:'#0000'}).png().toBuffer(),left:224*i+10,top:10})
  }
  const input=await sharp({create:{width:1792,height:224,channels:3,background:'#f0f5fe'}}).composite(parts).png().toBuffer()
  fs.writeFileSync(out+'/icons-'+style+'.png',input)
  if(style!=='old')rows.push({input,left:0,top:224*rows.length})
 }
 await sharp({create:{width:1792,height:672,channels:3,background:'white'}}).composite(rows).png().toFile(out+'/compare-ABC.png')
 const assets=fs.readdirSync(out)
 assert.equal(assets.filter(f=>f.endsWith('.webp')).length,24)
 assert.equal(assets.filter(f=>/^\d\d-/.test(f)).length,15)
 for(const file of assets)assert((await sharp(out+'/'+file).metadata()).width>0)
 const summary=fs.readFileSync('scripts/review-summary.txt','utf8')
 const copy=fs.readFileSync('COPY-REVIEW.md','utf8')
 const report=['# 手動編集開始前の点検',commit+' ／ 静止画 '+assets.length+'点',summary,
 '比較画像は上からA・B・C案、左からアプリ、ソフトウェア、ゲーム、スキル、実績、プロフィール、イラスト、動画。仮採用はC案です。番号付きの画像は複製環境の操作です。',
 '## 検証結果','ChromiumとWebKitで320・375・390・430・768・1024・1280・1440・1920pxを検証。全8作品の詳細、画像、既存動画、カード位置、アイコン一括・個別選択、プロフィールと連絡先制御を確認。複製環境で手動の文章、意図的な空欄、画像、テーマ色、表示順を変更し、全8作品の更新候補作成後にサーバーを再起動。保存内容の一致を確認しました。保存失敗と複数タブの競合は模擬試験です。',
 '## 未確認事項','日本語IMEの変換確定とキャンセル、実機のiPhoneでのセーフエリア・動画・タップ、PC再起動後の起動は実機で確認してください。公開は保留中です。',copy].join('\n\n')
 assert(!/[@＠]|access_token|api[_-]?key|[A-Z]:\\Users/i.test(report))
 fs.writeFileSync(out+'/review.md',report)
 fs.writeFileSync(out+'/READY.txt',commit+' OK '+assets.length+' images')
}
