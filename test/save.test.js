import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  fresh,
  discover,
  loadProfile,
  parseJSON,
  encodeCode,
  decodeCode,
  KEY,
  LIMIT,
  INVALID,
} from '../src/save.js'
import { info } from '../src/content.js'
import * as G from '../src/game.js'
import { gzipSync } from 'node:zlib'
const roundTrip = (profile) => parseJSON(JSON.stringify(profile))
const copy = (x) => JSON.parse(JSON.stringify(x))
const active = () => {
  const p = fresh()
  p.run = G.start(0, 0)
  G.enter(p.run, 1)
  discover(p, p.run)
  return p
}
test('hex seeds, including 0 and FFFFFFFF, generate equivalent maps and combat', () => {
  for (const seed of ['0', '001A2b', '0xFe', 'FFFFFFFF']) {
    const a = G.start(3, G.parseSeed(seed)),
      b = G.start(3, G.parseSeed(G.formatSeed(a.seed)))
    assert.deepEqual(a.map, b.map)
    for (const r of [a, b]) {
      G.enter(r, 2)
      r.b.hand = [{ id: 38 }, { id: 36 }, { id: 37 }]
      G.play(r, 0)
      G.end(r)
      G.step(r)
      G.step(r)
    }
    assert.deepEqual(a.b, b.b)
    assert.equal(a.rng, b.rng)
  }
  assert.equal(G.parseSeed(' '), undefined)
  for (const bad of ['-1', 'gg', '123456789', '1 a']) assert.throws(() => G.parseSeed(bad))
})
test('gzip + Base64, archived runs, collection and settings survive both import forms', async () => {
  const p = active()
  p.history.push({
    h: 3,
    result: 'won',
    date: Date.now(),
    seed: 4294967295,
    floor: 10,
    stats: p.run.stats,
    hard: true,
  })
  p.settings.mute = true
  p.collection.push(133)
  const code = await encodeCode(p)
  assert.match(code, /^[A-Za-z0-9+/]+=*$/)
  assert.ok(code.length < JSON.stringify(p).length)
  assert.deepEqual(await decodeCode(code), copy(p))
  assert.deepEqual(roundTrip(p), copy(p))
})
test('version 2 migration loads a run once, newer saves take priority', () => {
  const p = active(),
    map = new Map([['sts2.save', JSON.stringify(p.run)]])
  const storage = { getItem: (k) => map.get(k) ?? null }
  assert.deepEqual(loadProfile(storage).profile, copy(p))
  assert.deepEqual(parseJSON(JSON.stringify(p.run)), copy(p))
  map.set(KEY, JSON.stringify(fresh()))
  assert.equal(loadProfile(storage).profile.run, null)
  map.set(KEY, '!')
  assert.equal(loadProfile(storage).invalid, true)
})
test('reject bad versions, broken graphs, injected text, invalid IDs, corrupt codes and oversized payloads', async () => {
  const p = active()
  for (const change of [
    (o) => (o.version = 1),
    (o) => (o.run.map[0][0].type = 'event'),
    (o) => (o.run.rng = -1),
    (o) => (o.run.hp = 0),
    (o) => (o.run.deck[1].id = 10000),
    (o) => (o.run.path = [8]),
    (o) => o.run.relics.push(-1),
    (o) => o.history.push({}),
    (o) => (o.run.b.mobs[0].name = '<img>'),
    (o) => o.run.log.push('<i>'),
    (o) => (o.run.b.phase = 'idle'),
    (o) => (o.run.b.mobs = null),
    (o) => (o.run.b.hand[0].up = 'bad'),
    (o) => o.collection.push(-1),
    (o) => (o.run.b.powers.unknown = 99),
    (o) => o.run.b.queue.push({ target: 8, c: { id: 0 } }),
    (o) => (o.run.b.active = [{ id: 93 }]),
    (o) => (o.run.b.turn = -1),
    (o) => (o.settings.sound = 10),
  ]) {
    const bad = copy(p)
    change(bad)

    assert.throws(() => parseJSON(JSON.stringify(bad)), { message: INVALID })
  }
  for (const bad of ['{', 'null', '{"version":4}', '["x"]', '{"__proto__":{}}'])
    assert.throws(() => parseJSON(bad), { message: INVALID })
  for (const bad of [
    '#',
    'notbase64',
    (await encodeCode(p)).slice(0, -7),
    gzipSync('x'.repeat(LIMIT + 1)).toString('base64'),
  ])
    await assert.rejects(decodeCode(bad), { message: INVALID })
})
test('mid-enemy saves resume at the exact actor without resetting RNG, shield, queued spells or tickets', () => {
  const p = active(),
    r = p.run
  r.b.hand = [{ id: 127 }, { id: 1 }]
  G.play(r, 0)
  G.play(r, 0)
  G.end(r)
  G.step(r)
  const q = roundTrip(p)
  assert.deepEqual(q.run.b, copy(r.b))
  G.step(r)
  G.step(q.run)
  assert.deepEqual(copy(q.run), copy(r))
})
test('restore after every action on seeded runs through all room types, including purchases and upgrades', () => {
  const seen = new Set()
  for (let seed = 1; seed <= 25; seed++) {
    let p = fresh()
    p.run = G.start(seed % 5, seed, seed % 7 === 0)
    for (let step = 0; step < 500 && p.run && !['lost', 'won'].includes(p.run.screen); step++) {
      const r = p.run,
        b = r.b
      discover(p, r)
      const saved = roundTrip(p)
      assert.deepEqual(saved, copy(p))
      seen.add(r.screen)
      if (r.screen === 'map') {
        const a = G.allowed(r)
        G.enter(r, a[(seed + step) % a.length])
      } else if (r.screen === 'battle') {
        if (b.phase === 'enemy') G.step(r)
        else if (b.tickets) G.allOut(r)
        else {
          const i = b.hand.findIndex((c, i) => !G.playable(r, i) && !info(c).fx.copy)
          if (i >= 0 && b.played < 15)
            G.play(
              r,
              i,
              b.mobs.findIndex((m) => m.hp),
            )
          else G.end(r)
        }
      } else if (r.screen === 'shop') {
        if (r.shop.cards[0] && r.gold >= G.cost(r.shop.cards[0])) {
          G.resolve(r, 'card', 0)
          seen.add('buy')
        } else G.leave(r)
      } else if (r.screen === 'reward') G.resolve(r, 'card', 0)
      else if (r.screen === 'rest') {
        G.resolve(
          r,
          'up',
          r.deck.findIndex((c) => !c.up && !info(c).fx.curse),
        )
        seen.add('upgrade')
      } else {
        G.resolve(r, 'option', 0)
        G.leave(r)
      }
    }
  }
  for (const key of ['map', 'battle', 'shop', 'reward', 'event', 'rest', 'buy', 'upgrade'])
    assert.ok(seen.has(key), key)
})
