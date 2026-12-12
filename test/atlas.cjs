/* Render a reference sheet from the exact same card definitions as the game. */
const { chromium } = require('playwright-core')
const path = require('node:path'),
  url = require('node:url')
;(async () => {
  const { heroes, pool } = await import('../src/content.js')
  const { cardArt } = await import('../src/views.js')
  const { icon } = await import('../src/assets/icons.js')
  const b = await chromium.launch({
    headless: true,
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  })
  try {
    const p = await b.newPage({
      viewport: { width: 1536, height: 1364 },
      deviceScaleFactor: process.env.PREVIEW ? 0.72 : 2,
    })
    await p.goto(url.pathToFileURL(path.resolve('dist-offline/Slay-the-Singularity.html')).href)
    const types = {
      attack: ['sword', '攻击', '#ff3952'],
      skill: ['shield', '技能', '#96a5ff'],
      power: ['star', '能力', '#ffce5b'],
      curse: ['down', '诅咒', '#c575ff'],
    }
    const body = [...heroes, { name: 'COMMON', school: '通用与诅咒', color: '#eceef4' }]
      .map((h, k) => {
        const deck = pool(k)
        const cells = deck
          .map((c) => {
            const [glyph, name, color] = types[c.type]
            return `<div class="cell" style="--edge:${color}"><div class="cimage" style="${cardArt(c)}"></div><aside>${c.type === 'curse' ? '×' : c.cost}</aside><label>${icon(glyph)}${c.name}</label></div>`
          })
          .join('')
        return `<section style="--h:${h.color}"><h2>${h.name} <span>${h.school}</span><i>${String(deck.length).padStart(2, '0')} CARDS</i></h2>${cells}</section>`
      })
      .join('')
    const html = `<div class="headline">SLAY THE SINGULARITY <span>弑神奇点</span><b>全卡图鉴 ／ 134</b></div><article>${body}</article><address><h2>FIELD GUIDE <span>读牌指南</span></h2><div>${Object.values(
      types,
    )
      .map(([glyph, name, color]) => `<label style="--edge:${color}">${icon(glyph)} ${name}</label>`)
      .join(
        '',
      )}</div><p>左上角为基础能量费用，× 表示无法打出。<br>能力牌留场生效，副本费用为 0。<br>进入游戏的卡牌图鉴，可查看升级效果。</p><b>BREACH !</b><p>击破格挡或叠满 3 层破防，按 R 发动总攻击。<br>每名敌人限一次，机会可留至本场战斗结束。</p></address>`
    await p.evaluate((html) => {
      const css = document.createElement('style')
      css.innerText = `
 main#game{width:1536px;height:1364px;padding:26px 30px;position:relative; background:#080911;color:#f5f3ec;font-family:Heavy}
 .headline{display:flex;align-items:center;gap:18px;font:43px/1 Anton;transform:skewX(-12deg);text-shadow:2px 2px #ee1240;margin:0 7px 25px}
 .headline span{font:23px Heavy;background:var(--red);padding:2px 13px;letter-spacing:3px}
 .headline b{font:24px Heavy;margin-left:auto;letter-spacing:2px;text-shadow:none}
 article{display:grid;grid-template-columns:repeat(3,1fr);gap:24px 22px}
 section{display:grid;grid-template-columns:repeat(5,1fr);align-content:start;gap:7px 5px;text-align:center;position:relative}
 section h2,address h2{background:#1b1c26;color:var(--h);grid-column:1/-1;font:25px/40px Anton;letter-spacing:1px;text-align:left;padding:0 12px;transform:skewX(-10deg);margin:0 4px 4px;border-left:8px solid var(--h);text-transform:uppercase}
 h2 span{font:16px Heavy;margin-left:10px;vertical-align:3px;letter-spacing:.1em;color:white}
 h2 i{float:right;color:var(--h);font:18px/40px Anton}
 .cell{position:relative}
 .cell .cimage{height:73px}
 .cell aside{font:16px/23px Anton;position:absolute;top:-1px;left:0;min-width:22px;clip-path:var(--chop);background:var(--edge);color:#05060b}
 label{display:flex;align-items:center;justify-content:center;gap:3px;white-space:nowrap;background:#171822;color:#f7f6ef;font:13.7px/27px Heavy}
 label svg{color:var(--edge);width:1em;stroke-width:2.5}
 address{position:absolute;right:35px;width:470px;bottom:34px;font-style:normal}
 address h2{--h:var(--red)}
 address div{display:flex;gap:14px;margin:16px 4px 4px}
 address label{font-size:16px;padding:4px 14px;gap:8px;transform:skewX(-8deg);background:var(--edge);color:#060611}
 address label svg{color:inherit}
 address p{font:15px/1.68 Heavy;color:#dedde3;margin:11px 5px}
 address b{display:inline-block;font:34px Anton;color:var(--red);margin-left:6px;transform:skew(-14deg) rotate(-4deg)}
 `
      document.head.append(css)
      document.querySelector('#game').innerHTML = html
    }, html)
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(800)
    require('node:fs').mkdirSync('test-artifacts', { recursive: true })
    await p.screenshot({
      path: process.env.PREVIEW ? 'test-artifacts/preview.jpg' : 'test-artifacts/atlas.jpg',
      quality: 96,
    })
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
