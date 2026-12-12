const { chromium } = require('playwright-core'),
  path = require('path'),
  url = require('url'),
  assert = require('node:assert/strict')
;(async () => {
  const G = await import('../src/game.js')
  require('node:fs').mkdirSync('test-artifacts', { recursive: true })
  const browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  const errors = []
  try {
    const p = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    p.on('pageerror', (e) => {
      errors.push(e)
      console.log(e.stack?.slice(0, 1000))
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.log(m.text().slice(0, 1200))
      }
    })
    p.setDefaultTimeout(6000)
    const wait = (ms) => p.waitForTimeout(ms)
    const shot = async (name) => {
      await wait(420)
      await p.screenshot({ path: 'test-artifacts/qa-' + name + '.jpg', quality: 94, timeout: 15000 })
    }
    const act = async (a) => {
      await p
        .locator('[data-a="' + a + '"]:not(:disabled)')
        .first()
        .click()
      await p.mouse.move(0, 300)
    }
    const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('sts.profile.v3')).run)
    const uri = url.pathToFileURL(path.resolve('dist-offline/Slay-the-Singularity.html')).href
    const setup = async (r) => {
      await p.evaluate((v) => {
        localStorage.removeItem('sts.profile.v3')
        localStorage.setItem('sts2.save', JSON.stringify(v))
      }, r)
      await p.reload()
      await act('resume')
      await wait(750)
    }
    await p.goto(uri)
    await p.evaluate(() => document.fonts.ready)
    await shot('home')
    let r = G.start(1, 17)
    {
      const x = r.map[2].findIndex((n) => n.type === 'shop')
      r.path = [x, x]
      G.enter(r, x)
    }
    r.gold = 300
    await setup(r)
    await shot('shop')
    await act('buyRelic')
    await act('buy:0')
    await act('buyPot')
    await act('remove')
    await act('askRemove:1')
    await act('applyRemove:1')
    let shop = await st()
    assert.equal(shop.deck.length, 10)
    assert.equal(shop.potions.length, 2)
    assert.equal(shop.relics.length, 2)
    await act('leave')
    r = G.start(4, 38)
    G.enter(r, 2)
    r.b.mobs.push({ ...r.b.mobs[0], id: 0, name: '巡塔魔眼' })
    r.b.hand = [51, 50, 54, 48, 49].map((id) => ({ id }))
    r.hp -= 25
    await setup(r)
    await shot('pair')
    await act('pot:0')
    await act('drink')
    assert.equal((await st()).hp, r.hp + 20)
    await act('play:0')
    await shot('copy')
    await act('duplicate:1')
    assert.ok((await st()).b.hand.at(-1).free)
    await act('play:0')
    await act('target:1')
    await shot('queue')
    await act('end')
    await wait(2500)
    assert.equal((await st()).b.queue.length, 0)
    r = G.start(0, 19)
    G.enter(r, 0)
    r.b.hand = [0, 1, 2, 3, 4].map((id) => ({ id }))
    await setup(r)
    await p.locator('[data-hand="3"]').hover()
    await shot('foil')
    await act('play:3')
    await act('play:1')
    await act('shift')
    assert.equal((await st()).b.pro, true)
    await shot('pet')
    await act('play:0')
    await act('settings')
    await act('home')
    await act('resume')
    await p.reload()
    await act('resume')
    await wait(800)
    await shot('restored')
    r = G.start(2, 17)
    {
      const x = r.map[2].findIndex((n) => n.type === 'elite')
      r.path = [x, x]
      G.enter(r, x)
    }
    r.b.mobs[0].id = 3
    r.b.mobs[0].name = '重装工蜂'
    r.hp = 1
    await setup(r)
    await shot('elite')
    await act('end')
    await wait(1500)
    await shot('lost')
    assert.equal(await p.locator('#game').getAttribute('data-screen'), 'lost')
    console.log('QA done, errors', errors.length)
    assert.equal(errors.length, 0)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
