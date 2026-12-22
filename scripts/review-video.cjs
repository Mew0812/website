const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const assert = require('node:assert/strict')
const { execFile } = require('node:child_process')
const run = require('node:util').promisify(execFile)
const wait = require('node:timers/promises').setTimeout

async function scroll(page, target, duration) {
  await page.evaluate(({ target, duration }) => new Promise(resolve => {
    const start = scrollY
    const distance = Math.min(target, document.documentElement.scrollHeight - innerHeight) - start
    const time = performance.now()
    function move(now) {
      const progress = Math.min(1, Math.max(0, (now - time) / duration))
      window.scrollTo(0, start + distance * (1 - Math.cos(progress * Math.PI)) / 2)
      if (progress < 1) requestAnimationFrame(move)
      else resolve()
    }
    requestAnimationFrame(move)
  }), { target, duration })
}

async function center(page, locator, duration) {
  const target = await locator.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.top + scrollY + rect.height / 2 - innerHeight * .54
  })
  await scroll(page, Math.max(0, target), duration)
}

async function swipe(page, locator) {
  const box = await locator.boundingBox()
  const session = await page.context().newCDPSession(page)
  try {
    for (let i = 0; i <= 16; i++) {
      await session.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: box.x + box.width * (.85 - .7 * i / 16), y: box.y + box.height / 2 }],
      })
      await wait(20)
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  } finally {
    await session.detach()
  }
}

async function home(page, mobile) {
  if (mobile) {
    await wait(2400)
    await scroll(page, 1000000, 5300)
    await wait(800)
    await scroll(page, 340, 2600)
    const menu = page.locator('.menu-switch')
    await menu.tap()
    await page.locator('.site-nav').waitFor()
    await wait(1250)
    await menu.tap()
    await wait(700)
    await page.locator('.category-card').first().tap()
    await page.locator('.page-banner').waitFor()
    await wait(2650)
  } else {
    await wait(1700)
    for (const [x, y] of [[420, 330], [1170, 465], [670, 300]]) {
      await page.mouse.move(x, y, { steps: 60 })
      await wait(550)
    }
    const card = page.locator('.category-card').first()
    await center(page, card, 2100)
    await card.hover()
    await wait(1100)
    await page.locator('.work-card').first().hover()
    await wait(1100)
    await scroll(page, 1000000, 3700)
    await wait(1500)
  }
}

async function detail(page, mobile, focus) {
  const card = page.locator(focus.id ? '.work-card a[href="#/' + focus.category + '/' + focus.id + '"]' : '.work-card[data-theme="apps"] a').first()
  await center(page, card, 2100)
  await wait(900)
  const offset = await page.evaluate(() => scrollY)
  await card.click()
  await page.locator('.detail-heading').waitFor()
  await wait(1800)
  const gallery = page.locator('.screenshots')
  await center(page, gallery, 2000)
  await wait(950)
  if (mobile) await swipe(page, gallery.locator('.zoom-image'))
  else await gallery.getByRole('button', { name: '次の画像' }).click()
  await gallery.locator('.viewer > .gallery-controls span').filter({ hasText: /^2 \// }).waitFor()
  await wait(1200)
  await gallery.locator('.zoom-image').click()
  const dialog = page.locator('dialog[open]')
  await dialog.waitFor()
  await wait(1600)
  await dialog.getByRole('button', { name: '前の画像' }).click()
  await wait(1100)
  await dialog.getByRole('button', { name: '閉じる' }).click()
  const player = page.locator('.intro-player video')
  if (await player.count()) {
    await center(page, player, 1400)
    await page.locator('.intro-start').click()
    await wait(4300)
    assert(await player.evaluate(video => video.currentTime > 1))
  }
  await scroll(page, 0, 1800)
  await wait(800)
  await page.locator('.back-list').click()
  await card.waitFor()
  await wait(1500)
  assert(Math.abs(await page.evaluate(() => scrollY) - offset) < 8, 'scroll restoration')
}

async function record(browser, url, viewport, scene, folder, focus) {
  const mobile = viewport.width === 390
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'studio-video-'))
  const name = 'video-' + viewport.width + '-' + scene
  let context
  try {
    context = await browser.newContext({
      viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: 'no-preference',
      serviceWorkers: 'block', recordVideo: { dir: temp, size: viewport },
    })
    await context.route('**/*', route => {
      if (new URL(route.request().url()).origin === new URL(url).origin) return route.continue()
      return route.abort()
    })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(5000)
    const video = page.video()
    await page.goto(url + (scene === 'detail' ? '?gallery#/' : '#/'))
    await page.locator('[data-motion="true"] .hero').waitFor()
    await page.evaluate(() => document.fonts.ready)
    if (scene === 'home') await home(page, mobile)
    else await detail(page, mobile, focus)
    assert.deepEqual(errors, [])
    await context.close()
    context = null
    const source = await video.path()
    const mp4 = path.join(temp, name + '.mp4')
    try {
      await run('ffmpeg', ['-v', 'error', '-i', source, '-an', '-c:v', 'libx264',
        '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4],
        { windowsHide: true, timeout: 90000 })
      await fs.copyFile(mp4, path.join(folder, name + '.mp4'))
      return name + '.mp4'
    } catch {
      await fs.copyFile(source, path.join(folder, name + '.webm'))
      return name + '.webm'
    }
  } finally {
    await context?.close()
    await fs.rm(temp, { recursive: true, force: true })
  }
}

module.exports = { record }
