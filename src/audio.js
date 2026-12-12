let ctx,
  master,
  volume = 0.55
export function volumeTo(v) {
  volume = v
  if (master) master.gain.setTargetAtTime(v * 0.42, ctx.currentTime, 0.02)
}
export function wake() {
  if (!window.AudioContext) return
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.connect(ctx.destination)
    volumeTo(volume)
  }
  if (ctx.state === 'suspended') ctx.resume()
}
function note(freq, to, dur, gain, type = 'sine', delay = 0) {
  const t = ctx.currentTime + delay,
    o = ctx.createOscillator(),
    g = ctx.createGain()
  o.type = type
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g)
  g.connect(master)
  o.start(t)
  o.stop(t + dur + 0.02)
}
function noise(len, amp, cutoff) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate),
    s = buf.getChannelData(0)
  for (let i = 0; i < s.length; i++) s[i] = (Math.random() * 2 - 1) * (1 - i / s.length) ** 3 * amp
  const src = ctx.createBufferSource(),
    f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = cutoff
  src.buffer = buf
  src.connect(f)
  f.connect(master)
  src.start()
}
export function sound(key) {
  if (!ctx || !volume) return
  switch (key) {
    case 'hover':
      note(760, 1180, 0.075, 0.12)
      break
    case 'draw':
      noise(0.15, 0.55, 3400)
      note(360, 640, 0.17, 0.15, 'triangle')
      break
    case 'attack':
      noise(0.26, 1.4, 2400)
      note(320, 54, 0.36, 0.75, 'triangle')
      break
    case 'hit':
      noise(0.4, 1.7, 560)
      note(140, 32, 0.48, 0.86)
      break
    case 'shatter':
      noise(0.23, 0.9, 6000)
      ;[1220, 1830, 2340, 3160].forEach((v, i) => note(v, v * 0.83, 0.31, 0.18, 'sine', i * 0.03))
      break
    case 'cut':
      noise(0.37, 1.3, 4100)
      ;[146, 220, 293, 440, 587, 880].forEach((hz, i) =>
        note(hz, hz * 1.08, 0.39, 0.31, 'triangle', i * 0.057),
      )
      note(85, 36, 0.83, 0.85)
      break
    case 'burst':
      noise(0.64, 1.6, 1400)
      note(245, 29, 0.74, 0.85, 'sawtooth')
      note(64, 23, 0.93, 0.95)
      break
    case 'guard':
      note(342, 684, 0.4, 0.26)
      note(1026, 1010, 0.61, 0.14)
      break
    case 'turn':
    case 'win':
      ;(key === 'turn' ? [294, 440, 588] : [330, 494, 659, 784, 988]).forEach((v, i) =>
        note(v, v, 0.82, 0.34, 'triangle', i * 0.1),
      )
      break
    default:
      note(340, 208, 0.22, 0.42, 'triangle')
      note(770, 720, 0.29, 0.1)
  }
}
