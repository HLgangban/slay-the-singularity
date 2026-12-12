const paths = {
  copy: 'M9 8h12v13H9z M5 16H3V3h12v2',
  export: 'M12 2v13 M6 10l6 6 6-6 M3 15v6h18v-6',
  import: 'M12 16V3 M6 9l6-6 6 6 M3 15v6h18v-6',
  sword: 'M17 8l-4-4 1-1 6-1-1 6-11 11-3-3L17 4 M4 12l8 8 M7 17l-5 5 M2 19l3 3',
  fight: 'M4 3l4 1 12 13-3 3L4 7z M3 18L17 4l4-1-1 4L6 21 M3 14l7 7m4 0 7-7 M4 20l-2 2m18-2 2 2',
  book: 'M12 6Q8 2 2 4v15q6-2 10 2 4-4 10-2V4q-6-2-10 2v15 M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
  deck: 'M7 3h12l2 2v15H7z M4 6L2 21l11 1 M14 7l3 5-3 4-3-4z',
  history: 'M3 6v5h5 M3 11a9 9 0 1 1 2 7 M12 6v6l4 2',
  gear: 'M9 5l1-3h4l1 3 2 1 3-1 2 4-2 2v2l2 2-2 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2-4 2-2v-2L2 9l2-4 3 1z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  sound: 'M2 9h5l6-5v16l-6-5H2z M16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M2 9h5l6-5v16l-6-5H2z M17 9l6 6m-6 0 6-6',
  full: 'M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6',
  back: 'M11 5l-8 7 8 7m-7-7h17',
  right: 'M4 12h16m-6-6 7 6-7 6',
  close: 'M5 5l14 14M5 19 19 5',
  heart: 'M12 21L3 12C-2 5 7-1 12 6 17-1 26 5 21 12Z',
  shield: 'M12 2l9 4-1 8q-2 5-8 8-6-3-8-8L3 6z M12 5v14',
  elite: 'M4 9L1 3l6 3 5-3 5 3 6-3-3 7v5l-4 2v4H8v-4l-4-2z M7 10l3 2-2 1z M17 10l-3 2 2 1z M12 17v4',
  boss: 'M4 18L1 6l6 5 5-9 5 9 6-5-3 12z M5 21h14 M12 10l2 3-2 2-2-2z',
  event: 'M12 1L2 12l10 11 10-11Z M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17v.1',
  rest: 'M3 22l17-4 M4 18l17 4 M9 16Q3 14 8 7l1 3q4-4 2-9 8 4 5 10l3-3q2 6-4 8 M12 16l1-3',
  shop: 'M7 8L5 3l4 1 3-2 3 2 4-1-3 5 M7 8h10c9 10 5 14-5 14S-2 18 7 8z M12 11l3 4-3 4-3-4z',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17m6-14v17',
  flask: 'M8 2h8 M10 2v7l-7 10 2 3h14l2-3-7-10V2 M7 14h10',
  bolt: 'M14 1L4 14h7l-1 9 10-13h-7z',
  star: 'M12 1L14.5 9.5 23 12l-8.5 2.5L12 23l-2.5-8.5L1 12l8.5-2.5z',
  drop: 'M12 2C8 8 5 11 5 15a7 7 0 0 0 14 0q0-4-7-13z',
  up: 'M4 13l8-8 8 8 M4 20l8-8 8 8',
  down: 'M4 4l8 8 8-8 M4 11l8 8 8-8',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 4 3q-1 .5-1 2 M12 17v.1',
  play: 'M5 3l15 9-15 9z',
}
export function icon(name) {
  return `<svg class="ico ${name === 'back' ? 'arrow-back' : name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name] || paths.star}"/></svg>`
}
export const seal = '<span class="seal">///</span>'
const glyphs = [
  'M12 1l3 8 8 3-8 3-3 8-3-8-8-3 8-3z M17 2l4 4',
  'M7 3h9l5 7-4 9-9 2-6-7z M7 3l8 6v7L4 14 M21 10l-10 6-5-4 10-9',
  'M12 1v5m0 12v5M1 12h5m12 0h5M4 4l4 4m8 8 4 4M4 20l4-4m8-8 4-4 M12 8l4 4-4 4-4-4z',
  'M2 3l6 2 4 5 4-5 6-2-3 8-2-2-3 3 5 7 3-1-3 4-7-7-7 7-3-4 3 1 5-7-3-3-2 2z',
  'M2 10h20l-4 9H6z M8 22h8 M5 10Q8 0 13 7q5-2 6 3 M18 6l4-4M6 14l4 2',
  'M3 22l12-14M6 17l-1-8 9-6 7-1-2 9-6 3 3 1-5 3z',
  'M12 2L2 6l3 11 7 5 7-5 3-11z M12 2v20M2 6l10 7 10-7',
  'M2 9l5-5 5 3 5-3 5 5-10 13z M4 12h5l2-3 2 6 2-3h5',
  'M12 6a8 8 0 1 0 .01 0M9 2h6M12 6V2m5 13-5-2V9',
  'M4 3h16v18H4z M7 3v18M9 12l5-4 4 4-4 4z',
  'M8 5l-6 7 6 7m8-14 6 7-6 7M15 2L9 22',
  'M9 5a4 4 0 1 1-4-3z M7 9l11 12 4-4-3-3-2 2-3-4 5-6',
  'M10 3a8 8 0 1 0 .1 0 M15 16l7 6M12 5l-4 6h5l-3 5',
  'M2 7h18v12H2zM20 11h2v4h-2 M13 4l-5 10h4l-2 7',
  'M3 6h18M9 3h6M6 7l1 14h10l1-14 M10 10v7m4-7v7',
  'M8 2h8v4H8z M9 6L4 13l2 8h12l2-8-5-7 M12 10v8M8 14h8',
  'M9 2h6v5l6 9-5 6H8l-5-6 6-9zM14 9l-5 6h5l-3 5',
  'M8 4h8v4l4 4-1 9H5L4 12l4-4z M10 16l3-5 2 6-3 2z',
  'M4 6l8-4 8 4v12l-8 4-8-4z M16 9H9v6h7',
]
export function loot(n, tip = '') {
  const t = tip ? 'data-tip="' + tip + '"' : ''
  if (n < 5)
    return (
      '<i class="loot face f' +
      n +
      '" ' +
      t +
      ' style="--portrait:var(--' +
      ['Gemini', 'GPT', 'Claude', 'Grok', 'DeepSeek'][n] +
      ')"></i>'
    )
  return (
    '<i class="loot g' +
    n +
    '" ' +
    t +
    '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.15" stroke-linejoin="miter"><path d="' +
    glyphs[n - 5] +
    '"/></svg></i>'
  )
}
export function radar(values) {
  const points = (n) =>
    values.map((v, i) => {
      let t = i * Math.PI * 0.4
      return [140 + Math.sin(t) * (n || v) * 16, 106 - Math.cos(t) * (n || v) * 16]
    })
  return `<svg viewBox="0 0 280 210" class="radar" stroke="#efeef266" fill="none">${[1, 2, 3, 4, 5].map((n) => `<polygon points="${points(n).join(' ')}"/>`).join('')}${points(
    5,
  )
    .map((p) => `<path d="M140 106L${p}"/>`)
    .join(
      '',
    )}<polygon points="${points().join(' ')}" stroke="var(--accent)" stroke-width="2" fill="var(--accent)" fill-opacity=".25"/>${points()
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#ffffff"/>`)
    .join('')}${points(6.55)
    .map(
      ([x, y], i) =>
        `<text x="${x}" y="${y + 12}" fill="#ffffff" font-size="14" stroke="none" text-anchor="middle">${['攻击', '防御', '连击', '爆发', '控制'][i]}</text>`,
    )
    .join('')}</svg>`
}
