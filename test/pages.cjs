// Run the production build under a nested URL, with no app server.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { createServer } = require('node:http')
const { chromium } = require('playwright-core')
const prefix = '/test/pages/slay-the-singularity/'
const types = { '.html': 'text/html', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' }
const allowed = new Set(['index.html', ...fs.readdirSync('dist/assets').map((name) => 'assets/' + name)])
const failures = []
const server = createServer((req, res) => {
  const item = req.url.slice(prefix.length) || 'index.html'
  if (!req.url.startsWith(prefix) || !allowed.has(item)) {
    failures.push(req.url)
    res.writeHead(404)
    return res.end()
  }
  res.writeHead(200, { 'content-type': types[path.extname(item)] })
  res.end(fs.readFileSync(path.join('dist', item)))
})
;(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const root = 'http://127.0.0.1:' + server.address().port + prefix
  fs.mkdirSync('test-artifacts', { recursive: true })
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const pageFor = async (dpr) => {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: dpr,
        permissions: ['clipboard-read', 'clipboard-write'],
      })
      page.on('pageerror', (e) => failures.push(e.message))
      page.on('requestfailed', (req) => {
        if (req.failure()?.errorText !== 'net::ERR_ABORTED') failures.push(req.url())
      })
      page.on('console', (m) => {
        if (m.type() === 'error') failures.push(m.text().slice(0, 300))
      })
      page.setDefaultTimeout(15000)
      await page.goto(root)
      await page.evaluate(() => document.fonts.ready)
      return page
    }
    const p = await pageFor(1)
    const act = (name) =>
      p
        .locator('[data-a="' + name + '"]:not(:disabled)')
        .first()
        .click()
    const snap = async (name) => {
      await p.mouse.move(5, 330)
      await p.waitForTimeout(560)
      await p.screenshot({ path: 'test-artifacts/site-' + name + '.jpg', quality: 96 })
    }
    const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('sts.profile.v3')))
    const paste = () => p.evaluate(() => navigator.clipboard.readText())
    await p.evaluate(async () => {
      await Promise.all(
        Object.values(ART).map((src) => {
          const im = new Image()
          im.src = src
          return im.decode()
        }),
      )
      for (const name of ['Anton', 'Heavy'])
        if (!(await document.fonts.load('20px ' + name)).length) throw Error(name)
    })
    await snap('title')
    await act('new')
    await p.waitForFunction(() => document.querySelector('#stage').dataset.texture)
    for (const [width, height] of [
      [1024, 768],
      [1366, 768],
      [1920, 1080],
    ]) {
      await p.setViewportSize({ width, height })
      await p.waitForTimeout(180)
      const gap = await p.evaluate(
        () =>
          document.querySelector('.seedEditor').getBoundingClientRect().top -
          document.querySelector('.profile').getBoundingClientRect().bottom,
      )
      console.log('Seed clearance', width, gap)
      if (gap < 0) await snap('narrow' + width)
    }
    await p.setViewportSize({ width: 1440, height: 810 })
    await p.locator('#seedInput').fill('invalid')
    await act('start')
    assert.equal(await p.locator('#game').getAttribute('data-screen'), 'select')
    await p.locator('#seedInput').fill('c0ffee')
    await act('char:1')
    assert.equal(await p.locator('#seedInput').inputValue(), 'c0ffee')
    await snap('select')
    await act('start')
    await snap('map')
    const map = await state()
    assert.equal(map.run.seed, 0xc0ffee)
    assert.equal(map.collection.length, 8)
    await act('copySeed')
    assert.equal(await paste(), '00C0FFEE')
    await p.locator('.node.open').first().click()
    await p.waitForTimeout(1150)
    await p.keyboard.press('1')
    const battle = await state()
    assert.equal(battle.run.stats.cards, 1)
    await p.reload()
    await act('resume')
    assert.deepEqual(await state(), battle)
    await p.waitForTimeout(1050)
    await snap('battle')
    await act('settings')
    await snap('save')
    const pending = p.waitForEvent('download')
    await act('download')
    const item = await pending
    assert.equal(item.suggestedFilename(), 'slay-the-singularity-save.json')
    const exported = fs.readFileSync(await item.path())
    assert.deepEqual(JSON.parse(exported), battle)
    await act('copyCode')
    await p.waitForFunction(() => document.querySelector('.saveHint').textContent.includes('已复制'))
    const code = await paste()
    assert.match(code, /^H4sI/)
    console.log('Save JSON bytes / code chars', exported.length, code.length)
    await act('home')
    await act('history')
    await p.locator('#saveCode').fill('!bad!')
    await act('importCode')
    await p.waitForFunction(() => document.querySelector('.saveHint').textContent === '存档格式无效')
    const upload = (buffer) =>
      p.locator('#saveFile').setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer })
    await upload(Buffer.from('{"version":999}'))
    await p.waitForTimeout(150)
    assert.deepEqual(await state(), battle)
    await p.locator('#saveCode').fill(code)
    await act('importCode')
    await act('cancelImport')
    assert.deepEqual(await state(), battle)
    // A different local profile imports the original backup by file, then by code.
    for (const method of ['json', 'code']) {
      await p.evaluate(() => localStorage.clear())
      await p.reload()
      await act(method === 'json' ? 'settings' : 'history')
      if (method === 'json') await upload(exported)
      else {
        await p.locator('#saveCode').fill(code)
        await act('importCode')
      }
      await act('restore')
      await act('resume')
      assert.deepEqual(await state(), battle)
    }
    await p.evaluate(() => localStorage.setItem('sts.profile.v3', '{bad data'))
    await p.reload()
    assert.equal(await p.locator('#toast').textContent(), '存档格式无效')
    await act('new')
    await p.close()
    for (const ratio of [1.25, 2]) {
      const q = await pageFor(ratio)
      await q.locator('[data-a="new"]').click()
      await q.waitForFunction(() => document.querySelector('#stage').dataset.texture)
      for (const [width, height] of ratio === 2
        ? [
            [1280, 720],
            [1920, 1080],
          ]
        : [[1536, 864]]) {
        await q.setViewportSize({ width, height })
        await q.waitForFunction(() => {
          const c = document.querySelector('#stage')
          return c.width === Math.round(c.getBoundingClientRect().width * devicePixelRatio)
        })
        const dims = await q.evaluate(() =>
          ['stage', 'ash'].map((id) => {
            const c = document.getElementById(id),
              box = c.getBoundingClientRect()
            const gl = id === 'stage' && c.getContext('webgl2')
            return [
              c.width,
              c.height,
              Math.round(box.width * devicePixelRatio),
              Math.round(box.height * devicePixelRatio),
              c.dataset.texture,
              gl && gl.drawingBufferWidth,
              gl && gl.drawingBufferHeight,
            ]
          }),
        )
        for (const v of dims) assert.deepEqual(v.slice(0, 2), v.slice(2, 4))
        assert.equal(dims[0][4], '1440x2580')
        assert.deepEqual(dims[0].slice(0, 2), dims[0].slice(-2))
        console.log('HiDPI', ratio, dims[0].slice(0, 2))
        if (width === 1920) {
          await q.waitForTimeout(880)
          await q.screenshot({ path: 'test-artifacts/site-4k.jpg', quality: 96, timeout: 30000 })
        }
      }
      await q.close()
    }
    assert.deepEqual(failures, [])
    console.log('Static subpath, import/export, resume, clipboard and DPI OK')
  } finally {
    await browser.close()
  }
})()
  .catch((e) => {
    console.error(e, failures)
    process.exitCode = 1
  })
  .finally(() => server.close())
