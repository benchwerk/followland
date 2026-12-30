import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** Joint each vertex hangs on. The shader in people.ts knows the same numbers. */
export const B = { body: 0, head: 1, armL: 2, armR: 3, legL: 4, legR: 5, item: 6, footL: 7, footR: 8, eye: 9, skirt: 10 }
/** Which of the person's own colors a vertex takes. */
export const T = { fixed: 0, skin: 1, cloth: 2, hair: 3 }

let detail = 1
export function withDetail<R>(d: number, make: () => R): R { detail = d; try { return make() } finally { detail = 1 } }
export const q = (n: number, min = 4) => Math.max(min, Math.round(n * detail))
export const torus = (r: number, t: number, a: number, b: number) => new THREE.TorusGeometry(r, t, q(a), q(b, 10))
export const rod = (a: number, b: number, h: number, n: number) => new THREE.CylinderGeometry(a, b, h, q(n))

type Opt = {
  bone?: number; tint?: number; color?: string | number; gloss?: number
  at?: [number, number, number]; turn?: [number, number, number]; size?: [number, number, number]
  /** Darkens where parts touch: gets the final position, returns 0 to 1. */
  shade?: (x: number, y: number, z: number) => number
}

/** Collects simple shapes into one geometry, so a whole outfit is one draw. */
export class Shape {
  private parts: THREE.BufferGeometry[] = []
  add(g: THREE.BufferGeometry, o: Opt = {}) {
    if (o.size) g.scale(...o.size)
    if (o.turn) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.turn)))
    if (o.at) g.translate(...o.at)
    const p = g.attributes.position, n = p.count, c = new THREE.Color(o.color ?? '#ffffff')
    const old = g.attributes.color as THREE.BufferAttribute | undefined
    const color = new Float32Array(n * 3), info = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const s = o.shade ? o.shade(p.getX(i), p.getY(i), p.getZ(i)) : 1
      color[i * 3] = c.r * s * (old ? old.getX(i) : 1)
      color[i * 3 + 1] = c.g * s * (old ? old.getY(i) : 1)
      color[i * 3 + 2] = c.b * s * (old ? old.getZ(i) : 1)
      info.set([o.bone ?? 0, o.tint ?? 0, o.gloss ?? 0], i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(color, 3))
    g.setAttribute('info', new THREE.BufferAttribute(info, 3))
    g.deleteAttribute('uv')
    this.parts.push(g)
    return this
  }
  build() {
    const g = mergeGeometries(this.parts)
    if (!g) throw new Error('shapes do not fit together')
    return g
  }
}

export const ball = (r: number, w = 20, h = 14) => new THREE.SphereGeometry(r, q(w, 5), q(h, 4))
/** Turned shape from [radius, height] points, smoothed. */
export function lathe(points: [number, number][], seg = 28, steps = 24) {
  const c = new THREE.CatmullRomCurve3(points.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal')
  return new THREE.LatheGeometry(c.getPoints(q(steps, 8)).map((v) => new THREE.Vector2(Math.max(0.0001, v.x), v.y)), q(seg, 8))
}
export function tube(points: [number, number, number][], r: number, seg = 16, sides = 8) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)))
  return new THREE.TubeGeometry(c, q(seg, 4), r, q(sides, 4))
}
/** Box with round edges, by pushing a fine box onto a rounded core. */
export function block(w: number, h: number, d: number, r: number, segs = 5) {
  const seg = q(segs, 2), g = new THREE.BoxGeometry(w, h, d, seg, seg, seg), p = g.attributes.position, n = g.attributes.normal
  const v = new THREE.Vector3(), core = new THREE.Vector3(), half = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r)
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    core.copy(v).clamp(half.clone().negate(), half)
    v.sub(core).normalize()
    n.setXYZ(i, v.x, v.y, v.z)
    p.setXYZ(i, core.x + v.x * r, core.y + v.y * r, core.z + v.z * r)
  }
  return g
}
export const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
