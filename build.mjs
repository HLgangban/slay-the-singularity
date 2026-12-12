// Both targets bundle the same JS and use identical asset names. The Pages
// target leaves images and fonts as relative URLs for lazy loading and caching.
import { build } from 'esbuild'
import { modCards } from './src/mods.js'
import { readFileSync as read, writeFileSync as write, mkdirSync, readdirSync, copyFileSync } from 'node:fs'
import { createServer } from 'node:http'

const offline = process.argv.includes('--offline')
const dev = process.argv.includes('--serve')
const out = offline ? 'dist-offline' : 'dist'
const files = new Map()
const mime = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
}
function resource(name, path) {
  const type = mime[name.split('.').pop()]
  if (!type || !/^[\w.-]+$/.test(name)) throw Error('Unsupported asset ' + name)
  if (offline) return 'data:' + type + ';base64,' + read(path).toString('base64')
  files.set('/assets/' + name, { type, path })
  return './assets/' + name
}
async function page() {
  const assets = {}
  for (const file of readdirSync('public/assets').sort()) {
    const id = file.split('.')[0]
    if (Object.hasOwn(assets, id)) throw Error('Duplicate asset ' + id)
    assets[id] = resource(file, 'public/assets/' + file)
  }
  for (const card of modCards)
    if (!Object.hasOwn(assets, card.image)) throw Error('Missing art: ' + card.image)
  const fonts = [
    ['Anton', 'anton', 'latin', 400],
    ['Heavy', 'noto-sans-sc', 'chinese-simplified', 900],
  ]
  const face = fonts
    .map(([family, n, group, weight]) => {
      const file = n + '-' + group + '-' + weight + '-normal.woff2'
      const url = resource(file, 'node_modules/@fontsource/' + n + '/files/' + file)
      return `@font-face{font-family:${family};src:url('${url}') format('woff2');font-display:swap}`
    })
    .join('\n')
  const js = (
    await build({
      entryPoints: ['src/main.js'],
      bundle: true,
      write: false,
      minify: !dev,
      format: 'iife',
      target: 'es2022',
    })
  ).outputFiles[0].text
  const notices = read('NOTICE.txt', 'utf8').replaceAll('--', '—')
  return `<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>弑神奇点 · SLAY THE SINGULARITY</title>
<meta name="description" content="五位 AI 娘，134 种卡牌，十层算力深渊。与朋友分享种子，挑战同一座塔。">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fa1239' d='M12 0L15 9L24 12L15 15L12 24L9 15L0 12L9 9Z'/%3E%3C/svg%3E">
<style>${face}\n${read('src/ui.css', 'utf8')}</style></head>
<body><main id="game"><div id="bg"></div><div id="shade"></div><canvas id="stage"></canvas><canvas id="ash"></canvas><div id="ui"></div><div id="modal"></div><div id="effects"></div><div id="tip"></div><div id="toast" role="status"></div></main>
<div id="portrait">请横屏游玩<br><small>SLAY THE SINGULARITY</small></div>
<script>const ART=${JSON.stringify(assets)};\n${js.replaceAll('</script', '<\\/script')}</script>
<!--\n${notices}\n--></body></html>`
}
if (dev) {
  // Serve only the declared assets. Rebuild the entry on each browser reload.
  const port = Number(process.env.PORT || 4173)
  createServer(async (req, res) => {
    try {
      const route = req.url.split('?')[0]
      if (route === '/' || route === '/index.html') {
        const html = await page()
        res.writeHead(200, { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' })
        res.end(html)
      } else if (files.has(route)) {
        const { type, path } = files.get(route)
        res.writeHead(200, { 'content-type': type })
        res.end(read(path))
      } else {
        res.writeHead(404)
        res.end()
      }
    } catch (e) {
      console.error(e)
      res.writeHead(500)
      res.end('Build failed')
    }
  }).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port + '/'))
} else {
  const html = await page()
  mkdirSync(out, { recursive: true })
  if (!offline) {
    mkdirSync(out + '/assets', { recursive: true })
    for (const [url, asset] of files) copyFileSync(asset.path, out + url)
    write(out + '/.nojekyll', '')
  }
  const entry = out + (offline ? '/Slay-the-Singularity.html' : '/index.html')
  write(entry, html)
  console.log('Built ' + entry + ' (' + files.size + ' external resources)')
}
