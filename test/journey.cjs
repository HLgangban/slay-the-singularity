const { chromium } = require('playwright-core'),
  path = require('path'),
  url = require('url'),
  assert = require('node:assert/strict')
;(async () => {
  const { info } = await import('../src/content.js')
  require('node:fs').mkdirSync('test-artifacts', { recursive: true })
  const browser = await chromium.launch({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  let errors = []
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const log = (m) => console.log(String(m).slice(0, 500))
    p.on('pageerror', (e) => {
      errors.push(e)
      log(e.stack)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        log(m.text())
      }
    })
    p.setDefaultTimeout(5000)
    const wait = (ms) => p.waitForTimeout(ms)
    let shots = new Set()
    const shot = async (name) => {
      if (shots.has(name)) return
      shots.add(name)
      await wait(400)
      await p.screenshot({ path: 'test-artifacts/j-' + name + '.jpg', quality: 92, timeout: 15000 })
    }
    const act = async (a) => {
      await p
        .locator('[data-a="' + a + '"]:not(:disabled)')
        .first()
        .evaluate((el) => el.click())
    }
    const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('sts.profile.v3')).run)
    await p.goto(url.pathToFileURL(path.resolve('dist-offline/Slay-the-Singularity.html')).href)
    await p.evaluate(() => document.fonts.ready)
    await p.setViewportSize({ width: 1200, height: 900 })
    await shot('43')
    await p.setViewportSize({ width: 1280, height: 720 })
    await act('book')
    await act('bookHero:4')
    await act('toggleUp')
    await shot('book')
    await act('close')
    await act('settings')
    await act('fast')
    await shot('prefs')
    await act('close')
    await act('new')
    await act('char:2')
    await shot('claude')
    await act('char:3')
    await shot('grok')
    await p.locator('#seedInput').fill('0000004D')
    await act('start')
    await act('node:1')
    await wait(950)
    let r = await st()
    let i = r.b.hand.findIndex((c) => info(c).attack)
    assert.ok(i !== -1)
    const from = await p.locator('[data-hand="' + i + '"]').boundingBox(),
      to = await p.locator('.sprite').boundingBox()
    await p.mouse.move(from.x + from.width / 2, from.y + from.height * 0.55)
    await wait(300)
    await p.mouse.down()
    await p.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 10 })
    await shot('drag')
    await p.mouse.up()
    await p.mouse.move(0, 400)
    await wait(350)
    assert.equal((await st()).stats.cards, 1)
    for (const a of ['pile:discard', 'pile:draw', 'pile:exhaust', 'log', 'map', 'help']) {
      await act(a)
      await act('close')
    }
    let prev = '',
      done = false
    for (let count = 0; count < 350; count++) {
      await p.waitForFunction(() => !document.getElementById('ui').inert)
      const state = await p.locator('#game').getAttribute('data-screen')
      r = await st()
      if (state === 'battle' && !r?.b) {
        await wait(260)
        continue
      }
      if (prev !== state) {
        log(state + ' floor ' + r?.path.length + ' hp ' + r?.hp)
        prev = state
      }
      if (['won', 'lost'].includes(state)) {
        await shot(state)
        done = true
        break
      }
      if (state === 'battle') {
        const b = r.b
        if (b.phase === 'enemy') {
          await wait(165)
          continue
        }
        if (b.tickets) {
          await act('ultimate')
          await shot('cutin')
          await wait(1100)
          continue
        }
        if (r.hp < r.max - 22 && r.potions.length) {
          await act('pot:0')
          await act('drink')
          continue
        }
        await shot('enemy' + b.mobs[0].id)
        if (b.mobs.length > 1) await shot('pair')
        let moves = b.hand
          .map((c, i) => ({ i, ...info(c) }))
          .filter((c) => !c.fx.curse && !c.fx.copy && c.cost <= b.energy && !(c.fx.pay >= r.hp))
        const score = (c) => (c.fx.pay || c.fx.drop ? 50 : c.attack ? 20 + (c.fx.d || 0) : c.fx.b || 5)
        let m = moves.sort((a, b) => score(b) - score(a))[0]
        if (!m || b.played > 22) await act('end')
        else {
          await act('play:' + m.i)
          if (m.target && b.mobs.filter((e) => e.hp).length > 1)
            await act('target:' + b.mobs.findIndex((e) => e.hp))
        }
      } else if (state === 'map') {
        const choices = await p
          .locator('.node.open')
          .evaluateAll((els) => els.map((el) => [el.dataset.a, el.classList[1]]))
        let ranked = ['rest', 'shop', 'event', 'fight', 'elite', 'boss']
        if (!shots.has('enemy4') && !shots.has('enemy3') && r.path.length >= 4 && r.hp >= 48)
          ranked = ['elite', ...ranked]
        const score = (x) => ranked.indexOf(x[1])
        await act(choices.sort((a, b) => score(a) - score(b))[0][0])
      } else if (state === 'reward') {
        await shot('rewards')
        await act('gain:0')
      } else if (state === 'shop') {
        await shot('shop')
        if (r.gold >= 105) await act('buyRelic')
        else await act('buy:0')
        await act('leave')
      } else if (state === 'event') {
        await shot('event')
        if (r.event === 2) {
          await act('up')
          await act('applyUp:' + r.deck.findIndex((c) => !c.up))
        } else await act('option:1')
      } else if (state === 'rest') {
        await shot('camp')
        if (r.hp < r.max - 10) await act('rest')
        else {
          await act('up')
          await shot('forge')
          await act('applyUp:' + r.deck.findIndex((c) => !c.up))
        }
      }
    }
    assert.ok(done)
    await act('home')
    await act('history')
    await shot('record')
    assert.equal(errors.length, 0)
    console.log('Completed journey')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
