const { chromium } = require('playwright-core')
const { collect } = require('./catalog.mjs')
const assert = require('node:assert/strict')
const fs = require('node:fs')

async function checkPage(page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all([...document.images].map(img => {
      img.loading = 'eager'
      return img.decode()
    }))
    if (document.documentElement.scrollWidth > innerWidth) throw Error('横スクロール')
    for (const node of document.querySelectorAll('main h1, main h2, main h3, main p, main li, main .button')) {
      if (node.clientWidth && (node.scrollWidth > node.clientWidth + 2 || node.scrollHeight > node.clientHeight + 2)) {
        throw Error('文字の見切れ ' + node.tagName + ' ' + node.clientWidth + '/' + node.scrollWidth + ' ' + node.clientHeight + '/' + node.scrollHeight)
      }
    }
  })
}

async function inspect(id) {
  const { entries, assets } = collect(id)
  if (!id) {
    const files = fs.existsSync('dist/works') ? fs.readdirSync('dist/works', { recursive:true, withFileTypes:true }) : []
    const actual = files.filter(f => f.isFile()).map(f =>
      require('node:path').join(f.parentPath, f.name).replaceAll('\\','/').slice(5))
    assert.deepEqual(actual.sort(), [...assets.keys()].sort(), '公開素材が登録内容と異なります')
  }
  if (!entries.length) return
  const vite = await import('vite')
  const server = id
    ? await vite.createServer({mode:'draft-'+id,base:'/website/',server:{host:'127.0.0.1',port:0,hmr:false}})
    : await vite.preview({base:'/website/',preview:{host:'127.0.0.1',port:0}})
  let browser
  try {
    if (id) await server.listen()
    const url = server.resolvedUrls.local[0]
    browser = await chromium.launch({channel:process.env.STUDIO_CHROMIUM||'chrome'})
    const p = await browser.newPage()
    p.setDefaultTimeout(12000)
    const errors = []
    p.on('pageerror',e => errors.push(e.message))
    for (const work of entries) {
      const route = '#/'+work.category+'/'+work.id
      for (const width of [390,1440]) {
        await p.setViewportSize({width,height:844})
        await p.goto(url)
        await p.locator('.category-card[data-theme="'+work.category+'"]').click()
        await p.locator('.page-banner[data-theme="'+work.category+'"]').waitFor()
        const card = p.locator('.work-card a[href="'+route+'"]')
        await card.waitFor()
        assert.equal(await card.locator('h3').textContent(),work.title)
        await checkPage(p)
        await card.click()
        await p.locator('.detail-heading').waitFor()
        assert.equal(await p.locator('h1').textContent(),work.title)
        assert.equal(await p.title(),work.title+' | Playful Studio')
        assert.equal(await p.locator('meta[property="og:title"]').getAttribute('content'),await p.title())
        await checkPage(p)
        for (let i=1; i<(work.screenshots?.length||0); i++) {
          await p.locator('.screenshots .viewer > .gallery-controls button:last-child').click()
          await checkPage(p)
        }
        for (const v of await p.locator('main video').all()) {
          assert(await v.evaluate(el=>el.paused))
          if (await v.evaluate(el=>!!el.closest('.intro-player'))) await p.locator('.intro-start').click()
          else await v.evaluate(el=>el.play())
          await p.waitForFunction(el => el.currentTime > 0 || !!el.error, await v.elementHandle(), {timeout:12000})
          assert(await v.evaluate(el=>el.currentTime>0 && !el.error),work.id+' 動画の再生に失敗')
        }
        assert.deepEqual(errors,[])
      }
      for (const link of work.status==='公開終了' ? [] : work.access.links||[]) {
        const response = await fetch(link.url,{method:'HEAD',signal:AbortSignal.timeout(10000)})
        assert(response.ok,work.id+' リンク確認失敗 '+response.status)
      }
      console.log('表示・素材・リンク確認 OK',work.id)
    }
  } finally {
    await browser?.close()
    if (id) await server.close()
    else server.httpServer.close()
  }
}
module.exports = inspect
if (require.main===module) inspect().catch(e=>{console.error(e);process.exitCode=1})
