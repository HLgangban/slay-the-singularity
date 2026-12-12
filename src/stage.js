import * as T from 'three'
import { heroes } from './content.js'
const { sin, cos, PI, abs, max, min } = Math
const view = document.querySelector('#game'),
  canvas = document.querySelector('#stage')
const ash = document.querySelector('#ash'),
  a = ash.getContext('2d')
const mouse = new T.Vector2(),
  look = new T.Vector2(),
  cache = [],
  models = []
let renderer,
  scene,
  camera,
  temple,
  hero,
  mode = '',
  char = 0,
  aspect = 1,
  last = 0,
  pixelRatio = 1,
  enabled = true
let shake = 0,
  action = '',
  age = 1,
  fx = []
const eyes = [
  [[674, 464], [787, 420], 50, 34],
  [[643, 402], [757, 369], 44, 29],
  [[683, 277], [785, 241], 39, 24],
  [[779, 589], [889, 549], 44, 32],
  [[643, 386], [768, 347], 48, 35],
]
const unit = (v) => min(1, max(0, v))
const noise = () => Math.random() * 2 - 1
const ashList = Array.from({ length: 46 }, () => [
  Math.random(),
  Math.random(),
  0.4 + Math.random() ** 3 * 2,
  noise() * 3,
])
let w = 0,
  h = 0
function resize() {
  const rect = view.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  w = rect.width
  h = rect.height
  pixelRatio = window.devicePixelRatio || 1
  const pw = Math.round(w * pixelRatio),
    ph = Math.round(h * pixelRatio)
  aspect = w / h
  if (ash.width !== pw || ash.height !== ph) {
    ash.width = pw
    ash.height = ph
    a.imageSmoothingQuality = 'high'
  }
  a.setTransform(pw / w, 0, 0, ph / h, 0, 0)
  if (renderer) {
    // Three floors CSS size × DPR. Round to the closest physical pixel first.
    if (canvas.width !== pw || canvas.height !== ph || renderer.getPixelRatio() !== pixelRatio)
      renderer.setDrawingBufferSize((pw + 1e-6) / pixelRatio, (ph + 1e-6) / pixelRatio, pixelRatio)
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    if (temple) temple.scale.x = aspect / (16 / 9)
  }
}
new ResizeObserver(resize).observe(view)
window.addEventListener('pointermove', (e) => {
  const box = view.getBoundingClientRect()
  mouse.set(((e.clientX - box.left) / w) * 2 - 1, 1 - ((e.clientY - box.top) / h) * 2)
})
function motes(t, dt) {
  a.clearRect(0, 0, w, h)
  if (!enabled) return
  const title = mode === 'home'
  for (const p of ashList) {
    p[1] -= dt * 0.025 * p[2]
    p[0] += dt * (0.006 * sin(t + p[3]) + 0.012 * p[2])
    if (p[1] < 0) {
      p[1] = 1
      p[0] = Math.random()
    }
    if (p[0] > 1) p[0] = 0
    const x = w * p[0],
      y = h * p[1],
      r = p[2] * h * 0.0011
    a.globalAlpha = (title ? 0.83 : 0.55) * (0.6 + 0.4 * sin(t * 2 + p[3])) * min(1, 6 * p[1])
    a.fillStyle = p[2] > 1 ? (title ? '#fe163c' : heroes[char].color) : '#faf8f4'
    a.beginPath()
    a.moveTo(x - 4 * r, y + 3 * r)
    a.lineTo(x + r, y - r)
    a.lineTo(x + 5 * r, y - 2 * r)
    a.fill()
  }
  a.globalAlpha = 1
}
// Generate a material opacity mask from the neutral background of the reference JPG.
// Components bounded by line art are kept if white shading belongs to the costume.
async function surface(i) {
  const img = new Image()
  img.src = ART[heroes[i].name]
  await img.decode()
  const c = document.createElement('canvas'),
    W = (c.width = img.naturalWidth),
    H = (c.height = img.naturalHeight)
  const ctx = c.getContext('2d', { willReadFrequently: true })
  // Work on source pixels one-to-one, never rasterize a small portrait to stretch later.
  ctx.drawImage(img, 0, 0)
  const pic = ctx.getImageData(0, 0, W, H),
    d = pic.data,
    n = W * H
  const bg = new Uint8Array(n),
    q = new Int32Array(n)
  for (let j = 0; j < n; j++) {
    const k = j * 4,
      lo = min(d[k], d[k + 1], d[k + 2]),
      hi = max(d[k], d[k + 1], d[k + 2])
    if (lo > 239 && hi - lo < 9) bg[j] = 1
  }
  function flood(j) {
    let l = 1,
      pure = 0,
      edge = false,
      dark = 0,
      soft = 0
    q[0] = j
    bg[j] = 2
    function add(x) {
      if (bg[x] === 1) {
        bg[x] = 2
        q[l++] = x
      } else if (!bg[x]) {
        if (d[x * 4 + 1] < 200) dark++
        else soft++
      }
    }
    for (let k = 0; k < l; k++) {
      const x = q[k]
      if (x < W || x >= n - W || x % W === 0 || x % W === W - 1) edge = true
      if (d[x * 4] + d[x * 4 + 1] + d[x * 4 + 2] > 762) pure++
      if (x >= W) add(x - W)
      if (x < n - W) add(x + W)
      if (x % W) add(x - 1)
      if (x % W !== W - 1) add(x + 1)
    }
    if (
      edge ||
      (l > 15 && pure / l > (i === 1 ? 0.52 : 0.29) && (dark > soft * 0.55 || (i !== 1 && l > 140)))
    )
      for (let k = 0; k < l; k++) d[q[k] * 4 + 3] = 0
  }
  for (let j = 0; j < n; j++) if (bg[j] === 1) flood(j)
  for (let j = 0; j < n; j++)
    if (d[j * 4 + 3] && (!d[j * 4 - 1] || !d[j * 4 + 7] || !d[(j - W) * 4 + 3] || !d[(j + W) * 4 + 3])) {
      const u = d[j * 4 + 1]
      d[j * 4 + 3] = min(255, max(0, (205 - u) * 2.1))
    }
  ctx.putImageData(pic, 0, 0)
  return c
}
function createRig(i, map) {
  const geo = new T.PlaneGeometry(1.44, 2.58, 72, 129)
  const pos = geo.attributes.position,
    idx = [],
    weights = [],
    bones = []
  // Pelvis → spine → neck → ears. Hair and arms inherit chest motion. Lower cloth stays rooted.
  function bone(parent, x, y) {
    const b = new T.Bone()
    b.position.set(x, y, 0)
    bones.push(b)
    if (parent !== null) bones[parent].add(b)
  }
  bone(null, 0, -0.45)
  bone(0, 0, 0.73)
  bone(1, 0, 0.46)
  bone(2, -0.12, 0.25)
  bone(2, 0.12, 0.25)
  bone(1, -0.2, 0.25)
  bone(1, 0.2, 0.25)
  bone(1, -0.16, 0.07)
  bone(1, 0.16, 0.07)
  bone(0, -0.24, 0)
  bone(0, 0.24, 0)
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      y = pos.getY(j),
      u = abs(x),
      r = x > 0 ? 1 : 0
    let influence = []
    const head = unit((y - 0.54) * 5),
      base = unit((y + 0.65) * 1.65)
    const hair = unit((u - 0.22) * 4) * unit((0.94 - y) * 2.8) * unit((y + 0.6) * 3)
    const ears = unit((y - 0.97) * 5) * unit((u - 0.035) * 8)
    const arm = unit((u - 0.18) * 6) * unit((y + 0.18) * 4) * unit((0.87 - y) * 3)
    const wing = i === 1 && y < 0.65 ? unit((u - 0.35) * 4.5) * unit((y + 0.22) * 4) : 0
    const hem = unit((-y - 0.25) * 2) * unit((u - 0.08) * 3)
    if (i === 3 && ((x < -0.205 && y > -0.35) || abs(x + 0.356 + 0.074 * y) < 0.072)) influence = [[7, 1]]
    else
      influence = [
        [0, 1 - base],
        [1, base * (1 - head)],
        [2, head],
        [3 + r, ears * 2],
        [5 + r, hair * (i === 0 ? 2.3 : 1) + wing * 5],
        [7 + r, arm * (1 - wing)],
        [9 + r, hem * 2],
      ]
    influence.sort((a, b) => b[1] - a[1])
    influence = influence.slice(0, 4)
    while (influence.length < 4) influence.push([0, 0])
    const sum = influence.reduce((n, v) => n + v[1], 0)
    for (const k of influence) {
      idx.push(k[0])
      weights.push(k[1] / sum)
    }
    pos.setZ(j, 0.05 * cos(x * 3) * cos(y * 1.3) - 0.12 * hair)
  }
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(idx, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const tex = new T.CanvasTexture(map)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = min(8, renderer.capabilities.getMaxAnisotropy())
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.025, depthWrite: false })
  const eye = eyes[i],
    white = { value: 0 },
    blink = { value: 0 },
    gaze = { value: new T.Vector2() }
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, {
      blink,
      white,
      gaze,
      eyeA: { value: new T.Vector2(...eye[0]) },
      eyeB: { value: new T.Vector2(...eye[1]) },
      radius: { value: new T.Vector2(eye[2], eye[3]) },
    })
    sh.fragmentShader =
      'uniform float blink,white;uniform vec2 gaze,eyeA,eyeB,radius;\n' +
      sh.fragmentShader.replace(
        '#include <map_fragment>',
        `
   vec2 size=vec2(1440.,2580.);
   vec2 p=vec2(vMapUv.x,1.-vMapUv.y)*size;
   vec2 center=distance(p,eyeA)<distance(p,eyeB)?eyeA:eyeB;
   vec2 dp=p-center;
   vec2 v=vec2(dp.x-.28*dp.y,dp.y+.28*dp.x)/radius;
   float k=1.-smoothstep(.35,1.,length(v));
   vec2 uv=vMapUv-gaze*vec2(5.,4.)*k/size;
   vec4 col=texture2D(map,uv,-.38);
   float lid=1.-smoothstep(.87,1.22,length(v));
   float line=1.-smoothstep(.04,.15,abs(v.y-.20+.24*v.x*v.x));
   vec3 skin=texture2D(map,vec2(center.x/1440.,1.-(center.y+radius.y*1.08)/2580.)).rgb;
   col.rgb=mix(col.rgb,mix(skin,vec3(.05,.009,.017),line),blink*lid);
   col.rgb=max(vec3(0.),col.rgb*1.10-.012);
   col.rgb=mix(col.rgb, floor(col.rgb*7.+.5)/7.,.25);
   // A die-cut ink contour follows the actual animated mesh, including hair and wing gaps.
   if(col.a<.96){
      vec2 radiusUV=vec2(18.,18.)/size;
      float outer=0.,inner=0.;
      for(int i=0;i<8;i++){
         float a=float(i)*.785398;
         vec2 stepUV=vec2(cos(a),sin(a))*radiusUV;
         outer=max(outer,textureLod(map,uv+stepUV,2.7).a);
         inner=max(inner,textureLod(map,uv+stepUV*.33,2.).a);
      }
      vec3 lineInk=mix(vec3(.93,.92,.87),vec3(.004,.004,.010),smoothstep(.20,.65,inner));
      col.rgb=mix(lineInk,col.rgb,smoothstep(.25,.96,col.a));
      col.a=max(col.a,smoothstep(.20,.70,max(outer,inner)));
   }
   col.rgb=mix(col.rgb,vec3(1.),white);
   diffuseColor*=col;
  `,
      )
  }
  const obj = new T.SkinnedMesh(geo, mat)
  obj.add(bones[0])
  obj.bind(new T.Skeleton(bones))
  obj.renderOrder = 4
  obj.frustumCulled = false
  scene.add(obj)
  // Share the skinned pose and alpha mask. Each afterimage has an independent offset and opacity.
  const trails = [0, 1, 2].map((j) => {
    const ink = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, alphaTest: 0.04 })
    ink.userData.distance = { value: 0 }
    ink.onBeforeCompile = (s) => {
      s.uniforms.distanceX = ink.userData.distance
      s.vertexShader =
        'uniform float distanceX;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n gl_Position.x-=distanceX * gl_Position.w;',
        )
      s.uniforms.ink = { value: new T.Color(heroes[i].color) }
      s.fragmentShader =
        'uniform vec3 ink;\n' +
        s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb=ink;')
    }
    const trail = new T.SkinnedMesh(geo, ink)
    trail.bind(obj.skeleton, obj.bindMatrix)

    trail.frustumCulled = false
    trail.renderOrder = 3 - j
    obj.add(trail)
    trail.visible = false
    return trail
  })
  const spring = [0, 0, 0, 0]
  function animate(t, dt, select) {
    const [root, torso, head, earL, earR, hairL, hairR, armL, armR, hemL, hemR] = bones
    const breath = sin(t * 2.1),
      sway = sin(t * 1.52),
      s = select ? 2.75 : 1.76
    const pulse = age < 0.54 ? sin(PI * Math.sqrt(age / 0.54)) : 0
    const signature = [1.24, 1.08, 0.91, 1.52, 1.15][i]
    const attack = action === 'attack' || action === 'burst' ? pulse : action === 'guard' ? pulse * 0.56 : 0,
      hit = action === 'hit' ? pulse : 0,
      block = action === 'guard' ? pulse : 0
    obj.scale.setScalar(s * (1 + 0.025 * attack))
    obj.position.set(
      (select ? 0 : -0.25) * 10 * aspect + attack * signature * (action === 'burst' ? 1.5 : 1) - hit * 0.28,
      select ? 0.36 : 0.93 + [0.24, 0.37, 0.05, 0.1, 0.19][i] * attack,
      0,
    )
    obj.rotation.y = look.x * 0.072 - attack * 0.19 + hit * 0.15
    root.rotation.z = sway * 0.009 - attack * 0.13 * signature + hit * 0.089 + block * 0.028
    torso.scale.y = 1 + breath * 0.009
    torso.position.y = 0.73 + breath * 0.008
    torso.rotation.z = 0.012 * sin(1.8 * t) - attack * 0.045
    head.rotation.y = 0.1 * look.x
    head.rotation.x = -0.087 * look.y
    head.rotation.z = 0.025 * sin(1.62 * t) + 0.019 * look.x + hit * 0.055
    gaze.value.copy(look)
    const phase = (t + i * 0.74) % 4.37
    blink.value = max(hit, unit(1 - abs(phase - 0.19) / 0.098), unit(1 - abs((t % 11.21) - 0.45) / 0.085))
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1,
        offset = j * 2
      const target =
        0.065 * sin(t * 1.82 + j) +
        0.16 * attack -
        0.12 * hit +
        0.039 * look.x +
        (i === 1 ? 0.115 * side * sin(t * 2.4) : 0)
      const vel = (spring[offset + 1] + (target - spring[offset]) * dt * 65) * Math.exp(-6 * dt)
      spring[offset + 1] = vel
      spring[offset] += vel * dt
      const hair = j ? hairR : hairL,
        arm = j ? armR : armL,
        ear = j ? earR : earL
      hair.rotation.z = spring[offset]
      hair.rotation.y = sin(t * 1.5 + j) * 0.13
      if (i === 1) hair.rotation.x = 0.29 * sin(t * 2.4) + 0.38 * attack
      ear.rotation.z =
        side *
        (0.03 * sin(t * 2.4 + j) + 0.22 * Math.pow(max(0, sin(t * 2 + j * 0.21)), 20) * (i === 0 ? 1 : 0.23))
      arm.rotation.z = side * (0.023 * breath + 0.12 * block) + attack * (i === 3 ? -0.32 : j ? 0.25 : -0.12)
      ;(j ? hemR : hemL).rotation.z = 0.042 * sin(1.7 * t + j) + 0.05 * attack
    }
    white.value = enabled && action === 'hit' && age < 0.101 ? 1 : 0
    if (hit && enabled) obj.position.x += Math.sin(age * 127) * hit * 0.24
    trails.forEach((o, j) => {
      o.visible = enabled && attack > 0.075
      o.material.userData.distance.value = (j + 1) * attack * 0.037
      o.material.opacity = attack * (0.68 - j * 0.18)
    })
  }
  return { obj, animate }
}
function world() {
  renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  camera = new T.PerspectiveCamera(53.13, 16 / 9, 0.1, 75)
  camera.position.z = 10
  scene = new T.Scene()
  temple = new T.Group()
  scene.add(temple)
  const light = new T.DirectionalLight(0xffffff, 2)
  light.position.set(-2, 6, 3)
  scene.add(light, new T.AmbientLight(0xa4adff, 1.25))
  // Projection matched far wall and floor form a folding stage with correct parallax.
  const texture = new T.TextureLoader().load(ART.stage)
  texture.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshBasicMaterial({ map: texture, color: 0x9eacbd, side: T.DoubleSide })
  const accent = { value: new T.Color(heroes[char].color) }
  temple.userData.accent = accent
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.accent = accent
    shader.fragmentShader =
      'uniform vec3 accent;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
   #include <map_fragment>
   float d=length((vMapUv-vec2(.49,.53))*vec2(1.13,1.));
   vec3 orig=diffuseColor.rgb;
   float signal=max(0.,orig.r-max(orig.g,orig.b)*1.5);
   diffuseColor.rgb=mix(orig,accent*signal*.82,smoothstep(.05,.18,signal))*(1.-.72*smoothstep(.3,.72,d));
   `,
      )
  }
  const g = new T.PlaneGeometry(1, 1, 24, 50),
    p = g.attributes.position
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      y = p.getY(j),
      depth = y < -0.16 ? (0.16 * 24) / -y : 24
    p.setXYZ(j, x * depth * 1.85, y * depth * 1.05, 10 - depth)
  }
  temple.add(new T.Mesh(g, mat))
  const basalt = new T.MeshStandardMaterial({ color: 0x10151c, roughness: 0.64, metalness: 0.32 })
  const rim = new T.MeshBasicMaterial({ color: 0xc1c6d4 })
  const red = new T.MeshBasicMaterial({ color: 0xff183a })
  temple.userData.rune = red
  for (let i = 0; i < 10; i++) {
    const stone = new T.Group(),
      side = i % 2 ? -1 : 1,
      depth = 13 + i * 0.8
    stone.position.set(
      side * depth * (i < 4 ? 0.76 : 0.17 + (i - 4) * 0.092),
      noise() * 2.7 + 0.65,
      10 - depth,
    )
    stone.rotation.z = noise() * 0.4
    stone.rotation.y = 0.5
    const size = 0.18 + Math.random() * 0.16
    stone.add(new T.Mesh(new T.BoxGeometry(size, size * 4, size), basalt))
    for (const sign of [-1, 1]) {
      const band = new T.Mesh(new T.BoxGeometry(size * 1.07, 0.043, size * 1.07), rim)
      band.position.y = sign * size * 1.67
      stone.add(band)
    }
    for (const j of [-1, 0, 1]) {
      const rune = new T.Mesh(new T.RingGeometry(size * 0.2, size * 0.24, 4), red)
      rune.position.set(0, j * size * 0.6, size * 0.51)
      stone.add(rune)
    }
    stone.userData = { base: stone.position.y, k: i, drift: true }
    temple.add(stone)
  }
  const smoke = document.createElement('canvas')
  smoke.width = smoke.height = 128
  const c = smoke.getContext('2d'),
    grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, '#fff')
  grad.addColorStop(1, '#ffffff00')
  c.fillStyle = grad
  c.fillRect(0, 0, 128, 128)
  const mist = new T.SpriteMaterial({
    map: new T.CanvasTexture(smoke),
    opacity: 0.16,
    color: 0x738499,
    depthWrite: false,
  })
  for (let k = 0; k < 13; k++) {
    const cloud = new T.Sprite(mist)
    cloud.scale.set(6, 1.35, 1)
    cloud.position.set(noise() * 10, -1.85 + noise() * 0.5, -3 + noise() * 2)
    cloud.userData = { k, cloud: true, base: cloud.position.x }
    temple.add(cloud)
  }
  resize()
}
export function setEffects(on) {
  enabled = on
}
let fallback = false,
  initial = false
export async function showStage(next, i) {
  mode = next
  char = i
  for (const f of fx) {
    scene.remove(f.obj)
    f.obj.material.dispose()
    f.obj.geometry.dispose()
  }
  fx = []
  age = 1
  shake = 0
  action = ''
  const active = ['select', 'battle'].includes(mode)
  canvas.style.display = active ? 'block' : 'none'
  if (hero) hero.obj.visible = false
  if (!active) return
  if (!initial) {
    initial = true
    try {
      world()
    } catch (err) {
      fallback = true
      console.warn('WebGL fallback', err)
    }
  }
  if (temple) {
    temple.visible = next === 'battle'
    temple.userData.accent.value.set(heroes[i].color)
    temple.userData.rune.color.set(heroes[i].color)
  }
  if (!cache[i]) cache[i] = surface(i)
  const img = await cache[i]
  if (char !== i || mode !== next) return
  canvas.dataset.texture = img.width + 'x' + img.height
  if (fallback) {
    hero = { obj: {}, img }
    return
  }
  hero = models[i] ??= createRig(i, img)
  hero.obj.visible = true
}
export function react(kind, x = 0.72, heavy = false) {
  age = 0
  action = kind
  if (!enabled || !renderer || mode !== 'battle') return
  shake = kind === 'guard' ? 0.025 : heavy ? 0.22 : 0.11
  const color = kind === 'guard' ? 0xf9f9fe : kind === 'hit' ? 0xfa1738 : heroes[char].color
  for (let i = 0; i < 3; i++) {
    const obj = new T.Mesh(
      new T.TorusGeometry(1, 0.025 + i * 0.016, 4, kind === 'guard' ? 6 : 12),
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    obj.position.set((x - 0.5) * 9 * aspect, 0.95, 1)
    obj.rotation.set(noise() * 0.85, noise() * 0.95, 0.4)
    scene.add(obj)
    fx.push({ obj, life: -i * 0.075, heavy })
  }
}
let freezeUntil = 0
export function stopFrame() {
  if (enabled) freezeUntil = performance.now() + 112
}
function frame(ms) {
  requestAnimationFrame(frame)
  if (document.hidden || ms < freezeUntil) return
  if (pixelRatio !== (window.devicePixelRatio || 1)) resize()
  const dt = min(0.05, (ms - last) * 0.001),
    t = ms * 0.001
  last = ms
  age += dt
  motes(t, dt)
  if (!['select', 'battle'].includes(mode)) return
  const selecting = mode === 'select'
  if (fallback && hero?.img) {
    const height = h * (selecting ? 0.71 : 0.454),
      width = (height * 1.44) / 2.58
    a.drawImage(
      hero.img,
      w * (selecting ? 0.5 : 0.25) - width / 2,
      h * (selecting ? 0.47 : 0.41) - height / 2 + h * 0.004 * sin(t * 2),
      width,
      height,
    )
    return
  }
  if (!renderer) return
  look.lerp(mouse, 1 - Math.exp(-dt * 5))
  if (hero?.obj.visible) hero.animate(t, dt, selecting)
  for (const obj of temple.children) {
    const { base, k, drift, cloud } = obj.userData
    if (drift) {
      obj.position.y = base + 0.32 * sin(t * 1.3 + k)
      obj.rotation.y = 0.7 * sin(t * 0.58 + k)
    }
    if (cloud) obj.position.x = base + 2 * sin(0.38 * t + k)
  }
  camera.position.x = noise() * shake + look.x * 0.068
  camera.position.y = noise() * shake + look.y * 0.036
  shake *= Math.exp(-dt * 9)
  fx = fx.filter((f) => {
    f.life += dt
    if (f.life > 0.55) {
      scene.remove(f.obj)
      f.obj.geometry.dispose()
      f.obj.material.dispose()
      return false
    }
    f.obj.material.opacity = f.life < 0 ? 0 : 1 - f.life / 0.55
    f.obj.scale.setScalar(0.06 + Math.sqrt(max(f.life, 0)) * (f.heavy ? 4 : 2.2))
    return true
  })
  renderer.render(scene, camera)
}
requestAnimationFrame(frame)
