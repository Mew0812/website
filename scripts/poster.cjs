const { execFileSync } = require('node:child_process')

module.exports = function poster(source, destination, seconds) {
  const seek = seconds === undefined ? [] : ['-ss', String(seconds)]
  execFileSync('ffmpeg', ['-v','error','-n',...seek,'-i',source,'-frames:v','1',
    '-vf','scale=min(1200\\,iw):min(1266\\,ih):force_original_aspect_ratio=decrease',
    '-c:v','libwebp','-quality','94',destination])
  if (!require('node:fs').statSync(destination).size) throw Error('ポスター生成に失敗')
}
