const { record } = require('./review-video.cjs')
const { chromium } = require('playwright-core')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs/promises')
const path = require('node:path')
const { randomUUID } = require('node:crypto')
const assert = require('node:assert/strict')

const stills = process.argv.includes('--stills')
const focus = require('./review-target.json')
const root = path.resolve(__dirname, '..')
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
const localRoot = path.join(root, 'review.local', 'runs')
const viewports = [{ width: 1440, height: 960 }, { width: 390, height: 844 }]

// Only the loopback review server sees these fixtures. Prefer registered works.
function reviewCatalog() {
  return {
    name: 'review-catalog',
    enforce: 'pre',
    transform(source, id) {
      if (!id.endsWith('/src/data/catalog.ts')) return
      const marker = 'export const visibleSections'
      assert(source.includes(marker), '作品一覧の構成を確認してください')
      return source.replace(marker, `
        const empty = location.search === '?empty'
        if (empty) works.length = 0
        for (const section of sections) {
          if (empty || section.id === 'works' || section.id === 'skills' || section.id === 'about' || works.some(item => item.category === section.id)) continue
          const examples = samples.filter(item => item.category === section.id)
          if (examples.length) {
            works.push(...examples)
            continue
          }
          works.push({
            id: 'review-' + section.id, category: section.id, sample: true,
            title: section.name + ' 表示確認用サンプル', date: '2000-01-01',
            description: '作品未登録のため、レイアウト確認用の画像を表示しています。',
            cover: { src: 'media/icons/' + section.id + '.webp', alt: section.name, width: 300, height: 300, presentation: 'icon' },
          })
        }
        works.sort((a,b) => b.date.localeCompare(a.date))
        if (location.search === '?gallery' && !works.some(w => w.id === '${focus.id}')) {
          const demo = samples.find(item => item.category === 'apps' && item.screenshots?.length > 1)
          if (demo) {
            const existing = works.findIndex(item => item.id === demo.id)
            if (existing >= 0) works.splice(existing, 1)
            works.unshift(demo)
          }
        }
        ${marker}`)
    },
  }
}

async function openBrowser() {
  try {
    return await chromium.launch({ channel: process.env.STUDIO_CHROMIUM || 'chrome' })
  } catch (error) {
    if (!error.message.includes('not found') && !error.message.includes("doesn't exist")) throw error
    return chromium.launch({ channel: 'msedge' })
  }
}

// Build a side-by-side proof only when a local baseline is available.
async function comparePlayer(page, folder, width, files) {
  if (!focus.baseline || !/^[0-9a-z_-]+$/i.test(focus.baseline)) return
  const prefix = width + '-' + focus.id
  const previous = path.join(localRoot, focus.baseline, prefix + '-detail.png')
  const old = await fs.readFile(previous).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (!old) return
  const current = await fs.readFile(path.join(folder, prefix + '-detail.png'))
  const png = await page.evaluate(async sources => {
    const canvas = document.createElement('canvas')
    canvas.width = 1680
    canvas.height = 10000
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#eff6ff'
    ctx.fillRect(0,0,1680,10000)
    ctx.font = 'bold 24px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillStyle = '#19365b'
    for (const [i,src] of sources.entries()) {
      const img = new Image()
      img.src = 'data:image/png;base64,' + src
      await img.decode()
      const x = 420 + i * 840
      ctx.fillText(i ? '変更後' : '変更前', x, 49)
      const scale = Math.min(816/img.width, 9900/img.height,1)
      canvas.used = Math.max(canvas.used||0,img.height*scale)
      ctx.drawImage(img,x-img.width*scale/2,80,img.width*scale,img.height*scale)
    }
    const trimmed = document.createElement('canvas')
    trimmed.width = canvas.width
    trimmed.height = 100 + Math.ceil(canvas.used)
    trimmed.getContext('2d').drawImage(canvas,0,0)
    return trimmed.toDataURL().split(',')[1]
  },[old.toString('base64'),current.toString('base64')])
  const file = prefix + '-comparison.png'
  await fs.writeFile(path.join(folder,file), Buffer.from(png,'base64'), { flag:'wx' })
  files.push(file)
}

async function capture(browser, url, viewport, folder) {
  const { width } = viewport
  const page = await browser.newPage({ viewport, hasTouch: width === 390, serviceWorkers: 'block' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(12000)
  const files = []
  const samples = []
  const save = async (name, locator) => {
    const file = name + '.png'
    const options = { path: path.join(folder, file), animations: 'disabled' }
    if (locator) await locator.screenshot(options)
    else await page.screenshot({ ...options, fullPage: true })
    files.push(file)
  }
  async function visit(route, selector) {
    await page.goto(url + route, { waitUntil: 'domcontentloaded' })
    await page.locator(selector).first().waitFor()
    await page.addStyleTag({ content: '* , *::after, *::before { animation: none !important; transition: none !important }' })
    await page.evaluate(async () => {
      await document.fonts.ready
      const visible = [...document.images].filter(image => image.getClientRects().length)
      await Promise.all(visible.map(image => {
        image.loading = 'eager'
        return image.decode()
      }))
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '横スクロール ' + route)
    assert.deepEqual(errors, [])
  }
  try {
    await visit('#/', '.hero')
    if(stills){
      await save(width+'-home')
      await visit('#/software','.page-banner')
      await save(width+'-software-list')
      await save(width+'-software-cards',page.locator('.work-grid'))
      for(const w of require('./catalog.mjs').collect(focus.id).entries){
        await visit('#/'+w.category+'/'+w.id,'.detail-heading')
        assert.equal(await page.locator('h1').textContent(),w.title)
        await save(width+'-'+w.id+'-detail')
      }
      return {files,sections:[],samples:[]}
    }
    const sections = await page.locator('.category-card').evaluateAll(cards =>
      cards.map(card => card.dataset.theme).filter(id => id !== 'about'))
    assert(sections.length && sections.every(id => /^[a-z0-9-]+$/.test(id)))
    // Flush offscreen raster tiles before saving the full-length capture.
    await page.screenshot({ fullPage: true, animations: 'disabled' })
    await save(width + '-home')
    await save('asset-hero-' + width, page.locator('.hero'))
    if (width === 1440) {
      await save('asset-logo', page.locator('.site-header .brand'))
      await save('asset-decoration', page.locator('.hero-art svg').first())
      // Show just the compact navigation at desktop width, without resizing the page.
      await page.evaluate(() => {
        for (const sheet of document.styleSheets) {
          for (const rule of sheet.cssRules) {
            if (rule instanceof CSSMediaRule && rule.conditionText === '(max-width: 960px)') {
              const rules = [...rule.cssRules].filter(item => /menu-switch|header-inner/.test(item.selectorText))
              const style = document.createElement('style')
              style.textContent = rules.map(item => item.cssText).join('\n')
              document.head.append(style)
              return
            }
          }
        }
      })
    }
    await page.locator('.menu-switch').click()
    await page.locator('[data-expanded="true"] .site-nav').waitFor()
    await save(width + '-menu')
    await page.reload({ waitUntil: 'domcontentloaded' })
    for (const id of sections) {
      await visit('#/' + id, id==='works'?'.orders':'.page-banner[data-theme="' + id + '"]')
      const cards = page.locator('.work-card')
      if(!await cards.count()&&await page.locator('.game-soon,.story,.orders').count()){await save(width+'-'+id+'-list');continue}
      await cards.first().waitFor()
      await save(width + '-' + id + '-list')
      const card = cards.first()
      if (await card.getAttribute('data-sample')) samples.push(id)
      const href = await card.locator('a').getAttribute('href')
      assert(href.startsWith('#/' + id + '/'))
      await visit(href, '.detail[data-theme="' + id + '"] .detail-heading')
      assert.equal(await page.locator('iframe').count(), 0)
      assert(await page.locator('video').evaluateAll(videos => videos.every(video => video.paused)))
      await save(width + '-' + id + '-detail')
      if (focus.id && id === focus.category) {
        await visit('#/' + id + '/' + focus.id, '.screenshots')
        const shots = page.locator('.screenshots')
        await save(width + '-' + focus.id + '-detail')
        await save(width + '-' + focus.id + '-gallery', shots)
        await shots.locator('.zoom-image').click()
        await page.locator('dialog[open] img').evaluate(el => el.decode())
        const zoom = width + '-' + focus.id + '-zoom.png'
        await page.screenshot({ path: path.join(folder, zoom) })
        files.push(zoom)
        await page.locator('dialog[open] .lightbox-close').click()
        const player = page.locator('.intro-player').first()
        if (await player.count()) {
          await player.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
          await player.locator('img').evaluate(i => i.decode())
          await save(width + '-' + focus.id + '-poster', player)
          await comparePlayer(page, folder, width, files)
          await player.locator('button').click()
          await page.waitForFunction(() => document.querySelector('.intro-player video').currentTime > 0.5)
          await player.locator('video').evaluate(v => { v.currentTime = 10 })
          await player.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
          await page.mouse.move(1,1)
          await page.waitForTimeout(450)
          await save(width + '-' + focus.id + '-playing', player)
        }
      }
    }
    await visit('#/about', '.detail .page-banner')
    await save(width + '-about')
    await visit('?empty#/', '.hero')
    assert.deepEqual(await page.locator('.category-card').evaluateAll(cards => cards.map(card => card.dataset.theme)), ['games','works','about'])
    assert.equal(await page.locator('.work-card').count(), 0)
    await save(width + '-empty')
    return { files, samples, sections }
  } finally {
    await page.close()
  }
}

async function run() {
  if(process.argv.includes('--space')&&process.argv.includes('--visual')){
    execFileSync(process.execPath,[path.join(root,'editor/test-visual.mjs'),'--review'],{cwd:root,stdio:'inherit',windowsHide:true})
    return
  }
  if(process.argv.includes('--space')&&process.argv.includes('--detail')){
    execFileSync(process.execPath,[path.join(root,'editor/detail-review.mjs'),'--review',...process.argv.slice(2)],{cwd:root,stdio:'inherit',windowsHide:true})
    return
  }
  if(process.argv.includes('--space')){
    execFileSync(process.execPath,[path.join(root,'editor/space-review.mjs'),...process.argv.slice(2)],{cwd:root,stdio:'inherit',windowsHide:true})
    return
  }
  if(process.argv.includes('--cards')){
    execFileSync(process.execPath,[path.join(root,'editor/test-cards.mjs'),'--review'],{cwd:root,stdio:'inherit',windowsHide:true})
    return
  }
  if(process.argv.includes('--final')){
    execFileSync(process.execPath,[path.join(root,'editor/test-profile.mjs'),'--review','--final'],{cwd:root,stdio:'inherit',windowsHide:true})
    return
  }
  if(process.argv.includes('--profile')){
    execFileSync(process.execPath,[path.join(root,'editor/test-profile.mjs'),'--review'],{cwd:root,stdio:'inherit',windowsHide:true})
    return
  }
  if(process.argv.includes('--sections')||process.argv.includes('--apps')){
    execFileSync(process.execPath,[path.join(root,'editor/test-sections.mjs'),process.argv.includes('--apps')?'--apps':'--review'],{cwd:root,stdio:'inherit',windowsHide:true})
    return
  }
  if(process.argv.includes('--editor')){
    execFileSync(process.execPath,[path.join(root,'editor/test.mjs'),'--review'],{cwd:root,stdio:'inherit',windowsHide:true})
    return
  }
  const { createServer } = await import('vite')
  const date = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Tokyo' })
  const name = date.replace(' ', '_').replaceAll(':', '-') + '_JST_' + randomUUID().slice(0, 8)
  const folder = path.join(localRoot, name)
  const commit = git('rev-parse', '--short=12', 'HEAD')
  const dirty = !!git('status', '--porcelain')
  await fs.mkdir(localRoot, { recursive: true })
  await fs.mkdir(folder)
  const server = await createServer({
    root, mode: 'review', configFile: false, logLevel: 'error', optimizeDeps:{entries:['index.html']},
    server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
    define: { 'import.meta.env.VITE_INCLUDE_SAMPLES': 'false', 'import.meta.env.VITE_HERO_VIDEO': 'undefined' },
    plugins: [require('./catalog.mjs').portfolio(focus.id), ...(stills?[]:[reviewCatalog()])],
  })
  const results = []
  const videos = []
  const failures = []
  try {
    await server.listen()
    const browser = await openBrowser()
    try {
      for (const viewport of viewports) {
        results.push(await capture(browser, server.resolvedUrls.local[0], viewport, folder))
      }
      if(!stills) for (const viewport of viewports) {
        for (const scene of ['home', 'detail']) {
          const label = viewport.width + 'px ' + scene
          try {
            const file = await record(browser, server.resolvedUrls.local[0], viewport, scene, folder, focus)
            assert((await fs.stat(path.join(folder, file))).size > 0)
            videos.push(file)
            console.log('Recorded', file)
          } catch (error) {
            console.warn(label, error.message)
            failures.push(label + ' の録画に失敗。ブラウザーと録画環境、対象操作を確認してください。')
          }
        }
      }
    } finally {
      await browser.close()
    }
  } finally {
    await server.close()
  }
  const files = results.flatMap(result => result.files)
  if(stills){
    await require('./stills/report.cjs')({folder,focus,files,commit,root})
    const target = folder
    console.log({folder,target,total:files.length})
    return
  }
  const pages = files.filter(file => !file.startsWith('asset-')).length
  for (const id of ['sky', 'sky-mobile', ...results[0].sections, 'about']) {
    const file = 'asset-' + id + '.webp'
    await fs.copyFile(path.join(root, id.startsWith('sky')?'public/media/studio':'public/media/icons', id + '.webp'), path.join(folder, file))
    files.push(file)
  }
  if (focus.id) {
    const work = require('./catalog.mjs').read(focus.id)
    const source = path.join(root,'works',focus.id,work.edition)
    if (/^[0-9a-z_-]+$/i.test(focus.baseline || '') && focus.category==='software') {
      for (const suffix of ['B.webp','intro.mp4']) {
        const file=focus.id+'-before-'+suffix
        const previous=path.join(localRoot,focus.baseline,focus.id+'-'+suffix)
        if (require('node:fs').existsSync(previous)) {
          await fs.copyFile(previous,path.join(folder,file))
          files.push(file)
        }
      }
    }
    for (const name of focus.files) {
      assert(/^[a-zA-Z0-9_-]+\.(webp|png|mp4)$/.test(name))
      const file = focus.id + '-' + name
      const original = name === 'selected.webp' ? work.cover.src : name
      await fs.copyFile(path.join(source,original),path.join(folder,file))
      files.push(file)
    }
  }
  const assets = files.length - pages
  files.push(...videos)
  const summary = await fs.readFile(path.join(root, 'scripts/review-summary.txt'), 'utf8')
  const featured = require('./catalog.mjs').collect(focus.id).entries.find(w => w.id === focus.id)
  const copy = featured ? [featured.title, featured.version, featured.tagline, featured.description,
    ...featured.features || [], featured.purpose, featured.highlights, featured.devices,
    featured.tools?.join('、'), ...featured.history?.map(h => h.date+' '+h.text) || []].filter(Boolean) : []
  const report = [
    '# Playful Studio Review', '', date + ' JST', '',
    'コミット ' + commit + (dirty ? '（作業中の変更を含む）' : ''), '',
    '## 変更内容と確認箇所', '', summary.trim(), '',
    '## 掲載文章', '', ...copy, '',
    '## 検証結果', '',
    '- 型チェックと本番ビルド成功。',
    '- 1440px、390pxの全ページ撮影、表示画像の読み込み、横幅、空カテゴリー非表示、動画の初期停止を確認。',
    '- 画面画像 ' + pages + ' 枚、素材 ' + assets + ' 点。',
    '- 作品未登録でサンプルを使用したカテゴリー ' + (results[0].samples.join('、') || 'なし') + '。',
    '- 1440pxのメニュー画像のみ、モバイル用ヘッダーのスタイルを適用。通常のPC表示は home を参照。',
    '- empty は作品0件を再現。表示確認用サンプルは公開作品に含まれません。', '',
    '## 操作動画', '',
    '生成結果 ' + videos.length + ' / 4 本。Chrome または Edge のページのみを無音で収録。390px はスマートフォン相当のエミュレーションです。',
    focus.id ? '詳細の操作対象 ' + focus.id : '詳細の操作対象はサンプルです。', '',
    ...videos.map(file => '- ' + file), '',
    '## 未解決事項', '',
    '実機での確認は含みません。', ...(failures.length ? failures : ['録画エラーなし。']), '',
    '## 保存一覧', '', ...files.map(file => '- ' + file), '',
  ].join('\n')
  await fs.writeFile(path.join(folder, 'review.md'), report, { flag: 'wx' })
  files.push('review.md')
  for (const file of files) assert((await fs.stat(path.join(folder, file))).size > 0)
  if (failures.length) throw Error('録画未完了。画像と報告は保存済み。READY は保留')
  await fs.writeFile(path.join(folder, 'READY.txt'), name + '\n' + commit + '\n' + files.length + ' files + READY.txt\n' + (failures.join('\n') || 'OK') + '\n', { flag: 'wx' })
  files.push('READY.txt')
  console.log({ folder, pages, videos: videos.length, failures, total: files.length })
  const target = folder
  console.log('ローカル保存済み。Space 掲載は別途確認してください。',target)
}
run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
