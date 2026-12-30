import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Extra } from './look'
import { ARM_X, HAND } from './parts'
import { B, Shape, T, ball, block, q as few, rod, torus } from './shape'

/** Every kind fills a box of 1x1x1. Horn and wing start at 0,0,0, the others have it in the middle. */
const kinds: Record<Exclude<Extra['kind'], 'box'>, () => THREE.BufferGeometry> = {
  ball: () => ball(0.5, 28, 20),
  cone: () => new THREE.ConeGeometry(0.5, 1, few(28, 8), 4),
  rod: () => rod(0.5, 0.5, 1, 26),
  ring: () => torus(0.42, 0.08, 12, 40).scale(1, 1, 6.25),
  horn() {
    const c = new THREE.CatmullRomCurve3([[0, 0], [0.34, 0.2], [0.44, 0.55], [0.2, 1]].map(([x, y]) => new THREE.Vector3(x, y, 0))), a = few(22, 8), b = few(14, 6)
    const g = new THREE.TubeGeometry(c, a, 1, b), p = g.attributes.position, v = new THREE.Vector3()
    for (let i = 0; i <= a; i++) { const m = c.getPointAt(i / a), r = 0.2 * (1 - 0.94 * (i / a)); for (let j = 0; j <= b; j++) { const k = i * (b + 1) + j; v.fromBufferAttribute(p, k).sub(m).multiplyScalar(r).add(m); p.setXYZ(k, v.x, v.y, v.z * 2.5) } }
    g.computeVertexNormals(); return g
  },
  wing() {
    const feathers = [[1.12, 0.92], [0.82, 1], [0.5, 0.95], [0.16, 0.8], [-0.2, 0.6], [-0.58, 0.4]].map(([a, l], i) =>
      ball(0.5, 20, 12).scale(l, 0.2, 0.34).translate(l * 0.5, 0, (i - 2.5) * 0.1).rotateZ(a))
    return mergeGeometries(feathers)!
  },
  star() {
    const s = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.2 : 0.46; return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r) }))
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.15, bevelSegments: 2 }).translate(0, 0, -0.35)
    return g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
  },
}

function mirror(g: THREE.BufferGeometry) {
  const m = g.clone(), p = m.attributes.position, n = m.attributes.normal, ix = m.index!
  for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)) }
  for (let i = 0; i < ix.count; i += 3) { const k = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, k) }
  return m
}

const place = (e: Extra, x: number) => ({ head: B.head, body: B.body, hand: B.item, arm: x < 0 ? B.armR : B.armL, leg: x < 0 ? B.legR : B.legL, foot: x < 0 ? B.footR : B.footL })[e.on]
const tint: Record<string, number> = { skin: T.skin, clothes: T.cloth, hair: T.hair }

export function extras(list: Extra[]) {
  const s = new Shape(), rad = Math.PI / 180
  for (const e of list) {
    const [w, h, d] = e.size.map((v) => v / 100), o = { tint: tint[e.color] ?? T.fixed, color: e.color in tint ? '#ffffff' : '#' + e.color, gloss: e.glow ? -2 : 0.15 }
    const g = e.kind === 'box' ? block(w, h, d, Math.min(w, h, d) * 0.22) : kinds[e.kind]().scale(w, h, d)
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(e.turn[0] * rad, e.turn[1] * rad, e.turn[2] * rad))).translate(e.at[0] / 100, e.at[1] / 100, e.at[2] / 100)
    if (e.pair) s.add(mirror(g), { ...o, bone: place(e, -e.at[0] || -1) })
    s.add(g, { ...o, bone: place(e, e.at[0] || 1) })
  }
  return s.build()
}

/** How high and how far to the side a design reaches, in metres. */
export function reach(list: Extra[]) {
  let top = 0, side = 0
  for (const e of list) {
    const g = extras([e]); g.computeBoundingBox(); const b = g.boundingBox!, hand = e.on === 'hand'; g.dispose()
    top = Math.max(top, b.max.y + (hand ? HAND + 0.15 : 0)); side = Math.max(side, b.max.x - (hand ? ARM_X : 0), -b.min.x + (hand ? ARM_X : 0))
  }
  return { top, side }
}
