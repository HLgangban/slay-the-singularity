const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const url = require('node:url')
const path = require('node:path')
;(async () => {
  const G = await import('../src/game.js')
  const { pool, info } = await import('../src/content.js')
  const dir = 'test-artifacts/'
  fs.mkdirSync(dir, { recursive: true })
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    args: ['--enable-unsafe-swiftshader'],
  })
  try {
    const p = await browser.newPage({ viewport: { width: 1440, height: 810 } })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e)
      console.log(e.stack?.slice(0, 400))
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.log(m.text().slice(0, 800))
      }
    })
    p.setDefaultTimeout(10000)
    const wait = (ms) => p.waitForTimeout(ms)
    const snap = async (name) => p.screenshot({ path: dir + 'art-' + name + '.jpg', quality: 95 })
    const act = async (key) =>
      p
        .locator('[data-a="' + key + '"]:not(:disabled)')
        .first()
        .evaluate((e) => e.click())
    const state = () => p.evaluate(() => JSON.parse(localStorage.getItem('sts.profile.v3')).run)
    await p.goto(url.pathToFileURL(path.resolve('dist-offline/Slay-the-Singularity.html')).href)
    await p.evaluate(() => document.fonts.ready)
    await snap('title')
    await act('book')
    for (const size of [
      [1440, 810],
      [1024, 768],
      [1280, 720],
    ]) {
      await p.setViewportSize({ width: size[0], height: size[1] })
      for (let h = 0; h < 6; h++) {
        await act('bookHero:' + h)
        if (h === 5 && size[0] === 1440) {
          await wait(350)
          await snap('curses')
        }
        for (const up of [false, true]) {
          await act('toggleUp')
          const audit = await p.locator('.collection .card').evaluateAll((els) =>
            els.map((card) => {
              const a = card.querySelector('.ctype'),
                t = card.querySelector('.ctext'),
                f = card.querySelector('.frame'),
                n = card.querySelector('.cname')
              return {
                id: card.dataset.art,
                name: n.innerText,
                cut: Math.max(0, a.offsetTop + a.offsetHeight - f.offsetHeight),
                overflow: Math.max(t.scrollWidth - t.clientWidth, n.scrollWidth - n.clientWidth),
              }
            }),
          )
          assert.equal(audit.length, pool(h).length)
          const problem = audit.filter((x) => x.cut > 2 || x.overflow > 1)
          assert.deepEqual(problem, [], 'No clipping at ' + size)
        }
      }
    }
    await act('close')
    await p.setViewportSize({ width: 1440, height: 810 })
    await act('new')
    for (let i = 0; i < 5; i++) {
      await act('char:' + i)
      await wait(650)
      await snap('actor' + i)
    }
    await act('start')
    await wait(650)
    await snap('map')
    const fresh = async (h, ids) => {
      const r = G.start(h, 47)
      G.enter(r, 2)
      r.b.hand = ids.map((id) => ({ id }))
      r.b.mobs[0].block = 8
      r.b.mobs[0].hp = r.b.mobs[0].max = 100
      r.relics.push(12, 13)
      await p.evaluate((r) => {
        localStorage.removeItem('sts.profile.v3')
        localStorage.setItem('sts2.save', JSON.stringify(r))
      }, r)
      await p.reload()
      await act('resume')
      await wait(1150)
      return r
    }
    for (let i = 0; i < 5; i++) {
      const power = pool(i).find((c) => c.fx.pass)
      await fresh(i, [127, power.id, 12 * i, 12 * i + 1, 12 * i + 3])
      await snap('battle' + i)
      await act('play:1')
      assert.equal((await state()).b.active[0].id, power.id)
      await act('powers')
      assert.equal(await p.locator('#modal .cname').innerText(), power.name)
      await act('close')
      await act('play:0')
      await wait(710)
      assert.equal((await state()).b.tickets, 1)
      if (i === 0) await snap('breach')
      if (i === 0) await p.keyboard.press('r')
      else await p.locator('.allout').click({ force: true })
      await wait(680)
      await snap('cut' + i)
      await wait(1050)
      assert.equal((await state()).stats.ultimates, 1)
      assert.equal((await state()).b.mobs[0].hp, 66)
      assert.equal((await state()).b.tickets, 0)
    }
    assert.equal(errors.length, 0)
    console.log('All five powers, breaches and cut-ins verified')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
