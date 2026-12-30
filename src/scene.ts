import * as THREE from 'three'
import { reach } from './extras'
import type { Look } from './look'
import { People, SUN, type Person } from './people'

const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector<HTMLCanvasElement>('#stage')!, antialias: true, preserveDrawingBuffer: true })
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
renderer.toneMapping = THREE.NeutralToneMapping

const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 500), low = new THREE.Color('#f8e4c2')
const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { low: { value: low }, high: { value: new THREE.Color('#5f9fd0') } },
  vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'varying vec3 d;uniform vec3 low,high;void main(){float y=max(0.,normalize(d).y),n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);gl_FragColor=vec4(mix(low,high,1.-exp(-y*5.5))+(n-.5)*.008,1.);\n#include <colorspace_fragment>\n}',
}))
scene.fog = new THREE.Fog(low, 60, 420)
const light = new THREE.Scene().add(sky.clone(), new THREE.Mesh(new THREE.CircleGeometry(280, 32).rotateX(-Math.PI / 2).translate(0, -2, 0), new THREE.MeshBasicMaterial({ color: '#a9a883' })))
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(light, 0, 0.1, 1000).texture; scene.environmentIntensity = 0.85

const sun = new THREE.DirectionalLight('#ffe9c6', 2.9); sun.position.copy(SUN.value).multiplyScalar(20); sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.02; sun.shadow.bias = -0.0004; sun.shadow.radius = 3
Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 40 })

const painted = (m: THREE.Material, code: string) => {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vG;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n2(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`).replace('#include <color_fragment>', code)
  }
  return m
}
const profile = [[0, 0], [2.2, 0], [3.2, -0.05], [4, -0.2], [4.8, -0.48], [5.6, -0.8]].map(([x, y]) => new THREE.Vector2(x, y)).reverse()
const island = new THREE.Mesh(new THREE.LatheGeometry(profile, 72), painted(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.55 }), `float r=length(vG.xz)+.5*n2(vG.xz*1.6),g=n2(vG.xz*2.3)*.5+n2(vG.xz*vec2(31.,17.))*.3+n2(vG.xz*70.)*.2;
diffuseColor.rgb=mix(mix(vec3(.13,.25,.07),vec3(.36,.47,.15),g),vec3(.70,.55,.35)*(.8+.35*g),smoothstep(3.5,4.1,r));`))
island.receiveShadow = true
const sea = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(-Math.PI / 2).translate(0, -0.55, 0), painted(new THREE.MeshBasicMaterial(), `float d=length(vG.xz),w=n2(vG.xz*vec2(.8,3.))*.6+n2(vG.xz*vec2(2.7,8.))*.4;
diffuseColor.rgb=mix(vec3(.14,.60,.58),vec3(.05,.27,.40),smoothstep(5.,17.,d))*(.72+.5*w);diffuseColor.rgb=mix(vec3(.93,.95,.9),diffuseColor.rgb,smoothstep(5.05,5.45,d+.35*n2(vG.xz*3.)));`))
scene.add(sky, sun, island, sea)

let people: People | null = null, person: Person, far = { top: 0, side: 0 }, changed = -9
export function wear(look: Look, now: number) {
  if (people) { scene.remove(people.group); people.dispose() }
  far = reach(look.extras)
  person = { look, x: 0, z: 0, turn: look.item === 'guitar' ? 0.95 : 0.12, size: 1, phase: 0, walk: 0, wave: 0, hop: 0 }
  people = new People([person]); scene.add(people.group); changed = now
}

function frame(t: number, width: number, height: number, ratio: number) {
  renderer.setPixelRatio(ratio); renderer.setSize(width, height, false)
  camera.aspect = width / height; camera.updateProjectionMatrix()
  const tan = Math.tan(Math.PI / 12), card = height / width > 1.6, away = Math.max((card ? (person.look.item === 'umbrella' ? 3.95 : 3.45) : 2.55) / 2 / tan, 1.9 / 2 / tan / camera.aspect)
  const zoom = Math.max(1, headTop() / 1.96, (far.top + 0.1) / (card ? 1.6 : 1.96), (far.side + 0.12) / (tan * camera.aspect * away))
  camera.position.set(0.25, 1.35 * Math.sqrt(zoom), away * zoom); camera.lookAt(0, (card ? 0.74 : 0.98) * zoom, 0); camera.updateMatrixWorld()
  people?.update(t, camera); renderer.render(scene, camera)
}

const headTop = () => Math.max(far.top + 0.1, person.look.item === 'umbrella' ? 1.95 : ({ bun: 1.84, curly: 1.76 } as Record<string, number>)[person.look.hair] ?? 1.68)
const view = document.querySelector<HTMLElement>('#view')!, still = matchMedia('(prefers-reduced-motion: reduce)')
/** Returns the top of the head in page pixels, for the name tag. */
export function draw(t: number) {
  const age = t - changed
  person.hop = !still.matches && age < 0.6 ? age / 0.6 : 0
  person.wave = still.matches ? 0 : THREE.MathUtils.smoothstep(Math.sin(t * 0.8), 0.6, 0.85)
  frame(still.matches ? 1 : t, view.clientWidth, view.clientHeight, Math.min(devicePixelRatio, 2))
  const p = new THREE.Vector3(0, headTop(), 0).project(camera)
  return [(p.x * 0.5 + 0.5) * view.clientWidth, (0.5 - p.y * 0.5) * view.clientHeight]
}
export function picture(width: number, height: number) {
  person.hop = 0; person.wave = 1; frame(1, width, height, 1)
  const p = new THREE.Vector3(0, headTop(), 0).project(camera)
  return { canvas: renderer.domElement, head: (0.5 - p.y * 0.5) * height }
}
