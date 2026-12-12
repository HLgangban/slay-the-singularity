// One small WebGL surface follows the hovered card. It is never rendered while idle.
import { WebGLRenderer, Scene, OrthographicCamera, Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from 'three'
let renderer,
  plane,
  scene,
  camera,
  host,
  unsupported = false
function create() {
  const canvas = document.createElement('canvas')
  canvas.className = 'foil'
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false })
  if (!gl) {
    unsupported = true
    return
  }
  renderer = new WebGLRenderer({ canvas, context: gl, alpha: true, premultipliedAlpha: false })
  renderer.setSize(192, 280, false)
  scene = new Scene()
  camera = new OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const mat = new ShaderMaterial({
    uniforms: { pointer: { value: new Vector2(0.5, 0.5) }, clock: { value: 0 } },
    vertexShader: `varying vec2 st;
   void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader: `varying vec2 st;
   uniform vec2 pointer;
   uniform float clock;
   void main(){
    vec2 p=st*vec2(.69,1.);
    vec2 dir=pointer-.5;
    float phase=dot(p,vec2(.78,.44))+dot(dir,vec2(.7,.44))+.085*sin(clock*2.);
    vec3 spectrum=vec3(.76,.8,.9)*(.55+.4*cos(phase*13.));
    float band=pow(max(0.,cos(phase*7.6-3.5)),6.);
    float shine=pow(max(0.,cos(phase*7.6-3.35)),58.);
    float brushed=.82+.18*sin(955.*p.y+4.*sin(80.*p.x));
    float field=smoothstep(.45,.60,st.y);
    float edge=1.-smoothstep(.0,.048,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
    float grain=fract(sin(dot(floor(p*112.),vec2(14.73,71.15)))*8437.);
    float glint=step(.955,grain)*pow(max(0.,sin(2.*clock+85.*grain)),12.);
    vec3 color=spectrum*band*brushed+vec3(.32*shine+glint*band);
    gl_FragColor=vec4(color*(.18+.29*field+.7*edge),1.);
   }`,
  })
  plane = new Mesh(new PlaneGeometry(2, 2), mat)
  scene.add(plane)
}
function loop(t) {
  if (!host?.isConnected || !host.matches(':hover')) {
    renderer.domElement.remove()
    host = null
    return
  }
  plane.material.uniforms.clock.value = t * 0.001
  renderer.render(scene, camera)
  requestAnimationFrame(loop)
}
export function foil(el, x, y) {
  if (unsupported) return
  if (!renderer) create()
  if (!renderer) return
  plane.material.uniforms.pointer.value.set(x, 1 - y)
  if (el === host) return
  if (!host) requestAnimationFrame(loop)
  host = el
  const box = el.getBoundingClientRect()
  const dpr = window.devicePixelRatio || 1
  renderer.setSize(Math.ceil(box.width * dpr), Math.ceil(box.height * dpr), false)
  el.querySelector('.frame').append(renderer.domElement)
}
