import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as G from '../src/game.js'
import { cards, info } from '../src/content.js'
function fight(h, seed = 9) {
  const r = G.start(h, seed)
  G.enter(r, 0)
  return r
}
function next(r) {
  G.end(r)
  while (r.b?.phase === 'enemy') G.step(r)
}
test('every base card and upgrade can be resolved', () => {
  for (const c of cards)
    for (const up of [true, false]) {
      const r = fight(c.owner % 5)
      if (c.fx.loop) r.b.last = { id: 0 }
      r.b.hand.unshift({ id: c.id, up })
      if (c.fx.curse) {
        assert.ok(G.playable(r, 0))
        continue
      }
      assert.equal(G.play(r, 0, 0, 1), '', c.name)
      next(r)
      assert.ok(Number.isFinite(r.hp))
      if (r.b) assert.ok(r.b.mobs.every((m) => Number.isFinite(m.hp)))
    }
})
test('flash cycle, free shift and pet', () => {
  const r = fight(0),
    b = r.b
  b.hand = [2, 3, 0].map((id) => ({ id }))
  G.play(r, 0)
  assert.equal(b.hand.length, 4)
  G.play(r, 0)
  assert.ok(G.shift(r))
  G.play(r, 0)
  assert.equal(b.mobs[0].hp, 18)
  assert.ok(!b.pro)
  next(r)
  assert.equal(b.mobs[0].hp, 14)
  assert.equal(r.hp, 62)
})
test('token chain doubles next attack and refunds one energy', () => {
  const r = fight(1),
    b = r.b
  b.hand = [16, 12].map((id) => ({ id }))
  G.play(r, 0)
  assert.equal(b.token, 3)
  G.play(r, 0)
  assert.equal(b.energy, 2)
  assert.equal(b.mobs[0].hp, 24)
})
test('alignment shield, counter and cleanse', () => {
  const r = fight(2),
    b = r.b
  b.hand = [{ id: 25 }]
  G.play(r, 0)
  next(r)
  assert.equal(r.hp, r.max)
  assert.equal(b.mobs[0].hp, 37)
})
test('pay, crit and bleed', () => {
  const r = fight(3),
    b = r.b
  b.hand = [39, 40].map((id) => ({ id }))
  G.play(r, 0)
  G.play(r, 0)
  assert.equal(b.mobs[0].hp, 22)
  next(r)
  assert.equal(b.mobs[0].hp, 18)
})
test('queued cards self-resolve across JSON saves', () => {
  let r = fight(4)
  r.b.hand = [{ id: 50 }]
  G.play(r, 0)
  assert.equal(r.b.mobs[0].hp, 40)
  G.end(r)
  r = JSON.parse(JSON.stringify(r))
  G.step(r)
  G.step(r)
  assert.equal(r.b.mobs[0].hp, 22)
})
test('routes, events, shop, rewards, and victory with a simple automatic player', () => {
  for (let h = 0; h < 5; h++) {
    let wins = 0
    for (let seed = 1; seed <= 40; seed++) {
      let r = G.start(h, seed)
      for (let i = 0; i < 600 && !['won', 'lost'].includes(r.screen); i++) {
        if (r.screen === 'map') {
          let choices = G.allowed(r)
          const score = (x) =>
            ['rest', 'shop', 'event', 'fight', 'elite', 'boss'].indexOf(r.map[r.path.length][x].type)
          G.enter(r, choices.sort((a, b) => score(a) - score(b))[0])
        } else if (r.screen === 'battle') {
          const b = r.b
          if (r.hp < r.max - 22 && r.potions.length) {
            G.potion(r, 0)
            continue
          }
          if (b.tickets) {
            G.allOut(r)
            continue
          }
          G.shift(r)
          const moves = b.hand.map((c, i) => ({ i, ...info(c) })).filter((c) => !G.playable(r, c.i))
          const score = (c) =>
            c.fx.pet || c.fx.law
              ? 80
              : c.fx.token || c.fx.pay || c.fx.drop
                ? 50
                : c.attack
                  ? 20 + (c.fx.d || 0)
                  : c.fx.b || 5
          let m = moves.sort((a, b) => score(b) - score(a))[0]
          if (!m || b.played > 22) next(r)
          else
            G.play(
              r,
              m.i,
              b.mobs.findIndex((e) => e.hp),
              m.i ? 0 : 1,
            )
        } else if (r.screen === 'reward') G.resolve(r, 'card', 0)
        else if (r.screen === 'shop') {
          G.resolve(r, 'relic')
          G.resolve(r, 'card', 0)
          G.leave(r)
        } else if (r.screen === 'event') {
          G.resolve(r, 'option', 1)
          G.leave(r)
        } else if (r.screen === 'rest') {
          if (r.hp < r.max - 10) G.resolve(r, 'rest')
          else
            G.resolve(
              r,
              'up',
              r.deck.findIndex((c) => !c.up),
            )
          G.leave(r)
        }
      }
      assert.ok(['won', 'lost'].includes(r.screen))
      if (r.screen === 'won') wins++
    }
    console.log(h, 'wins', wins, '/ 40')
    assert.ok(wins > 0)
  }
})

test('unplayed exhaust cards return to the draw cycle', () => {
  const r = fight(0),
    b = r.b
  b.hand = [3, 4].map((id) => ({ id }))
  G.end(r)
  assert.equal(b.discard.length, 2)
  assert.equal(b.exhaust.length, 0)
})
test('copies, intent reading and busy retargeting', () => {
  const r = fight(4),
    b = r.b
  b.hand = [51, 50, 54].map((id) => ({ id }))
  G.play(r, 0, 0, 1)
  assert.equal(info(b.hand.at(-1)).cost, 0)
  G.play(r, 1)
  assert.equal(b.block, 4)
  assert.equal(b.mobs[0].hp, 32)
  G.play(r, 1)
  b.mobs.push({ ...b.mobs[0] })
  b.mobs[0].hp = 0
  next(r)
  assert.equal(b.mobs[1].hp, 14)
  assert.equal(b.queue.length, 0)
})
test('a defeat ends the run and nightmare strengthens enemies', () => {
  const r = G.start(3, 42, true)
  G.enter(r, 0)
  assert.equal(r.b.mobs[0].hp, 50)
  for (let i = 0; i < 20 && r.b; i++) next(r)
  assert.equal(r.screen, 'lost')
})

test('134 named illustrations have unique sample rectangles, including 25 per heroine', async () => {
  const { pool } = await import('../src/content.js')
  const { cardArt } = await import('../src/views.js')
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map((h) => pool(h).filter((c) => !c.image).length),
    [25, 25, 25, 25, 25, 9],
  )
  assert.equal(new Set(cards.map((c) => c.name)).size, cards.length)
  assert.equal(new Set(cards.map(cardArt)).size, cards.length)
  for (const c of cards)
    for (const up of [false, true]) {
      const a = info({ ...c, up })
      assert.equal(a.fx.pass, c.fx.pass)
      assert.equal(a.fx.curse, c.fx.curse)
      assert.equal(a.art, c.art)
    }
})
const hand = (...ids) => ids.map((id) => ({ id }))
test('shield break skips intent once, survives save, pierces in an area, and never charges energy', () => {
  let r = fight(1)
  r.relics.push(12, 13)
  r.hp -= 10
  const e = r.b.mobs[0]
  e.block = 8
  r.b.hand = hand(12, 12)
  G.play(r, 0)
  assert.equal(e.hp, 40)
  assert.equal(r.b.tickets, 1)
  assert.deepEqual([r.b.hand.length, r.b.energy, G.intent(e).d], [2, 3, 0])
  r = JSON.parse(JSON.stringify(r))
  next(r)
  assert.equal(r.hp, r.max - 10)
  const b = r.b
  assert.equal(b.mobs[0].down, false)
  b.mobs.push({ ...b.mobs[0], block: 17, broken: false })
  assert.equal(G.allOut(r), '')
  assert.deepEqual(
    b.mobs.map((x) => x.hp),
    [6, 6],
  )
  assert.equal(b.mobs[1].block, 17)
  assert.equal(b.energy, 3)
  assert.equal(r.hp, r.max - 6)
  assert.ok(G.allOut(r))
  assert.equal(r.stats.ultimates, 1)
  b.mobs[0].block = 8
  b.hand = hand(12)
  G.play(r, 0)
  assert.equal(b.tickets, 0)
})
test('three separate attacks or one breakpoint, once per living target', () => {
  const r = fight(1),
    b = r.b
  b.mobs.push({ ...b.mobs[0] })
  b.hand = hand(12, 12, 12, 127)
  b.energy = 4
  G.play(r, 0)
  G.play(r, 0)
  assert.equal(b.mobs[0].fracture, 2)
  assert.equal(b.tickets, 0)
  G.play(r, 0)
  G.play(r, 0, 1)
  assert.equal(b.tickets, 2)
  assert.equal(r.stats.breaches, 2)
  G.allOut(r)
  assert.equal(b.tickets, 1)
  G.allOut(r)
  assert.equal(r.screen, 'reward')
})
test('hallucination, lock and retained OOM, then purge with recycling', () => {
  let r = fight(1)
  r.relics.push(14)
  r.b.hand = []
  r.b.draw = hand(128, 133, 132, 131, 12)
  next(r)
  assert.notEqual(info(r.b.hand[0]).cost, 1)
  assert.equal(r.b.energy, 2)
  const hp = r.hp
  G.end(r)
  assert.equal(r.hp, hp - 2)
  assert.deepEqual(r.b.hand, hand(132))
  assert.ok(r.b.discard.every((c) => c.polluted == null))
  r = JSON.parse(JSON.stringify(r))
  r.b.draw = hand(12, 131, 12, 12, 128)
  while (r.b.phase === 'enemy') G.step(r)
  const b = r.b
  assert.equal(b.hand.length, 6)
  G.play(r, 1)
  assert.deepEqual(
    b.exhaust.map((c) => c.id),
    [132, 131, 128],
  )
  assert.equal(b.block, 8)
  assert.ok(b.hand.every((c) => c.polluted == null))
})
test('interceptor and recycling apply once per qualifying curse', () => {
  const r = fight(1),
    b = r.b
  r.relics.push(10, 14)
  b.hand = hand(130, 130)
  G.play(r, 0)
  assert.equal(b.block, 4)
  assert.equal(b.energy, 6)
  G.play(r, 0)
  assert.equal(b.block, 4)
  assert.equal(b.energy, 8)
  assert.deepEqual(b.hand, hand(132))
})
test('open source and loop make temporary zero cost copies, power is persistent', () => {
  let r = fight(1)
  r.relics.push(11, 14)
  r.b.hand = hand(125)
  G.play(r, 0)
  assert.equal(r.b.block, 3)
  assert.equal(r.b.hand.length, 1)
  assert.equal(r.b.active.length, 1)
  next(r)
  r = JSON.parse(JSON.stringify(r))
  const b = r.b
  b.hand = hand(12, 126)
  assert.ok(G.playable(r, 1))
  G.play(r, 0)
  G.play(r, 0)
  assert.equal(b.hand.filter((c) => c.free && info(c).cost === 0 && c.id === 12).length, 2)
  assert.equal(b.block, 3)
  G.play(r, 0)
  assert.equal(b.block, 7)
  assert.equal(b.energy, 2)
  G.end(r)
  assert.equal(b.exhaust.filter((c) => c.free).length, 2)
})
test('all three new event branches and their tradeoffs', () => {
  for (let i = 0; i < 3; i++)
    for (const branch of [0, 1]) {
      const r = G.start(0, 88)
      r.map[0][0].type = 'event'
      G.enter(r, 0)
      r.event = 4 + i
      G.resolve(r, 'option', branch)
      assert.equal(r.screen, 'map')
      assert.deepEqual(
        r.deck.slice(10).map((c) => c.id),
        branch ? [[128], [127], [129]][i] : [[125, 131], [126, 132], [133]][i],
      )
      assert.equal(r.relics.length, i === 2 && !branch ? 2 : 1)
      assert.equal(r.gold, i === 1 && !branch ? 175 : 85)
    }
})
test('each new power registers and resolves under its intended key', () => {
  for (const c of cards.filter((c) => c.fx.pass))
    for (const up of [true, false]) {
      const r = fight(c.owner % 5),
        b = r.b
      b.hand = [{ id: c.id, up }]
      G.play(r, 0)
      next(r)
      assert.equal(b.powers[c.fx.pass], c.fx.value[+up])
      assert.equal(b.active[0].id, c.id)
    }
})
