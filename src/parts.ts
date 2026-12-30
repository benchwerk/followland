import * as THREE from 'three'
import { B, T, Shape, ball, block, lathe, q as few, rod, ss, torus, tube } from './shape'
import type { BODY, CLOTHES, HAIR, ITEMS } from './look'

/* Sizes in metres. A person is about 1.5 m tall and three heads high, faces +z and stands on y = 0. */
export const HIP = 0.43, LEG_X = 0.095, SHOULDER = 0.835, ARM_X = 0.185, HAND = 0.475, ANKLE = 0.07, NECK = 0.93
const HEAD_Y = 1.2

/** Point on the head in a given direction. Hair and face use it too, so they sit on the skin. */
function headAt(d: THREE.Vector3, grow = 0) {
  const low = ss(0.25, -0.75, d.y)
  const x = 0.272 * (1 + 0.05 * low), y = 0.262, z = 0.258 * (1 + 0.03 * low * Math.max(0, d.z))
  return new THREE.Vector3(d.x * (x + grow), HEAD_Y + d.y * (y + grow), d.z * (z + grow))
}
const dir = (yaw: number, pitch: number) => new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))

function headShell(grow: (d: THREE.Vector3) => number, w = 72, h = 52) {
  const g = new THREE.SphereGeometry(1, few(w, 16), few(h, 12)), p = g.attributes.position, d = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize()
    const q = headAt(d, grow(d))
    p.setXYZ(i, q.x, q.y, q.z)
  }
  g.computeVertexNormals()
  return g
}

export function body() {
  const s = new Shape()
  const face = headShell(() => 0, 56, 40), p = face.attributes.position
  const blush = new Float32Array(p.count * 3), d = new THREE.Vector3()
  const cheeks = [dir(0.62, -0.26), dir(-0.62, -0.26)]
  for (let i = 0; i < p.count; i++) {
    d.set(p.getX(i) / 0.272, (p.getY(i) - HEAD_Y) / 0.262, p.getZ(i) / 0.258).normalize()
    const b = 0.75 * Math.max(...cheeks.map((c) => ss(0.955, 0.998, c.dot(d))))
    const chin = 1 - 0.25 * ss(-0.55, -0.95, d.y)
    blush.set([chin, chin * (1 - 0.22 * b), chin * (1 - 0.2 * b)], i * 3)
  }
  face.setAttribute('color', new THREE.BufferAttribute(blush, 3))
  s.add(face, { bone: B.head, tint: T.skin })
  s.add(rod(0.065, 0.075, 0.12, 16), { at: [0, 0.94, -0.005], bone: B.body, tint: T.skin, color: '#d8c4bc' })
  for (const k of [-1, 1]) {
    s.add(ball(0.052, 16, 12), { size: [0.55, 1, 0.8], at: [k * 0.277, HEAD_Y - 0.03, -0.005], bone: B.head, tint: T.skin, color: '#f7e2dc' })
    const e = headAt(dir(k * 0.36, -0.03), -0.004), yaw = k * 0.36
    s.add(ball(1, 16, 12), { size: [0.026, 0.037, 0.014], turn: [0, yaw, 0], at: [e.x, e.y, e.z], bone: B.eye, color: '#241c1c', gloss: 0.8 })
    s.add(ball(0.0085, 8, 6), { at: [e.x + 0.008, e.y + 0.014, e.z + 0.0125], bone: B.eye, color: '#ffffff' })
    const brow: [number, number, number][] = [-0.11, 0, 0.11].map((a, i) => { const q = headAt(dir(k * 0.36 + a, 0.2 + (i === 1 ? 0.03 : 0)), 0.002); return [q.x, q.y, q.z] })
    s.add(tube(brow, 0.0085, 8, 6), { bone: B.head, tint: T.hair, color: '#c8c0c0' })
    s.add(ball(0.056, 16, 12), { size: [0.9, 1.1, 1], at: [k * ARM_X, HAND, 0.005], bone: k < 0 ? B.armR : B.armL, tint: T.skin })
    s.add(ball(0.024, 10, 8), { size: [0.9, 1.3, 0.9], at: [k * (ARM_X - 0.03), HAND + 0.012, 0.045], bone: k < 0 ? B.armR : B.armL, tint: T.skin })
  }
  const nose = headAt(dir(0, -0.13), 0.004)
  s.add(ball(0.024, 14, 10), { size: [1.05, 0.85, 0.8], at: [nose.x, nose.y, nose.z], bone: B.head, tint: T.skin, color: '#fbe4dc' })
  const smile: [number, number, number][] = [-0.17, -0.09, 0, 0.09, 0.17].map((a) => { const q = headAt(dir(a, -0.37 + 2.2 * a * a), 0); return [q.x, q.y, q.z] })
  s.add(tube(smile, 0.0062, 14, 6), { bone: B.head, tint: T.skin, color: '#8a4038' })
  return s.build()
}

export const faces: Record<(typeof BODY)[number], (() => THREE.BufferGeometry) | null> = {
  neutral: null,
  female() {
    const s = new Shape(), at = (yaw: number, pitch: number, grow: number): [number, number, number] => { const q = headAt(dir(yaw, pitch), grow); return [q.x, q.y, q.z] }
    for (const k of [-1, 1]) {
      s.add(tube([at(k * 0.25, 0.065, 0.012), at(k * 0.36, 0.125, 0.016), at(k * 0.47, 0.085, 0.014), at(k * 0.55, 0.125, 0.012)], 0.0075, 14, 6), { bone: B.eye, color: '#241c1c' })
      s.add(tube([at(k * 0.46, 0.06, 0.012), at(k * 0.56, 0.075, 0.013)], 0.006, 6, 6), { bone: B.eye, color: '#241c1c' })
    }
    s.add(tube([-0.1, -0.05, 0, 0.05, 0.1].map((a) => at(a, -0.385 + 2.2 * a * a, 0.001)), 0.0105, 14, 8), { bone: B.head, tint: T.skin, color: '#c25a55' })
    return s.build()
  },
  male() {
    const s = new Shape()
    for (const k of [-1, 1]) {
      const brow = [-0.13, -0.02, 0.12].map((a, i) => { const q = headAt(dir(k * (0.36 + a), 0.2 + (i === 1 ? 0.035 : 0)), 0.005); return [q.x, q.y, q.z] as [number, number, number] })
      s.add(tube(brow, 0.0145, 10, 8), { bone: B.head, tint: T.hair, color: '#b0a8a8' })
    }
    return s.build()
  },
}

/** Height of the hairline around the head: over the forehead, in front of the ear, down the neck. */
function hairline(d: THREE.Vector3, front: number, side: number, back: number) {
  const a = Math.abs(Math.atan2(d.x, d.z))
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(front, side, ss(0.72, 1.12, a)), back, ss(1.5, 2.1, a))
}
function hairShell(s: Shape, front: number, side: number, back: number, thick: number, strands: number, color = '#ffffff') {
  const g = headShell((d) => {
    const a = Math.atan2(d.x, d.z), edge = ss(-0.045, 0.05, d.y - hairline(d, front, side, back) + 0.025 * Math.sin(a * 9))
    const groove = strands * (Math.sin(a * 23 + d.y * 5) + 0.6 * Math.sin(a * 41 - d.y * 8)) * (1 - ss(0.75, 1, d.y))
    return THREE.MathUtils.lerp(-0.03, thick + groove, edge)
  }, 92, 56)
  s.add(g, { bone: B.head, tint: T.hair, color, shade: (_x, y) => 0.78 + 0.22 * ss(HEAD_Y - 0.2, HEAD_Y + 0.15, y) })
}
function lock(s: Shape, pts: [number, number, number][], r: number, flat = 1) {
  const a = few(14, 6), b = few(10, 5), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), a, 1, b), c = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), p = g.attributes.position, v = new THREE.Vector3()
  for (let i = 0; i <= a; i++) {
    const t = i / a, m = c.getPointAt(t), w = r * Math.max(0.04, Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) ** 0.7)
    for (let j = 0; j <= b; j++) { const k = i * (b + 1) + j; v.fromBufferAttribute(p, k).sub(m).multiplyScalar(w); p.setXYZ(k, m.x + v.x, m.y + v.y, m.z + v.z * flat) }
  }
  g.computeVertexNormals()
  s.add(g, { bone: B.head, tint: T.hair })
}
const on = (yaw: number, pitch: number, grow: number): [number, number, number] => { const q = headAt(dir(yaw, pitch), grow); return [q.x, q.y, q.z] }

export const hair: Record<(typeof HAIR)[number], (() => THREE.BufferGeometry) | null> = {
  short() {
    const s = new Shape()
    hairShell(s, 0.42, -0.02, -0.42, 0.03, 0.0025)
    for (const [a, b, r] of [[-0.55, 0.3, 0.05], [-0.25, 0.36, 0.056], [0.1, 0.37, 0.058], [0.42, 0.33, 0.052]])
      lock(s, [on(a - 0.35, 0.95, 0.022), on(a - 0.12, 0.66, 0.045), on(a + 0.12, b, 0.02)], r, 0.8)
    return s.build()
  },
  long() {
    const s = new Shape()
    hairShell(s, 0.46, -0.3, -0.5, 0.032, 0.003)
    const g = new THREE.CylinderGeometry(1, 1, 1, few(60, 24), few(18, 6), true, Math.PI * 0.36, Math.PI * 1.28), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i)), t = 0.5 - p.getY(i), wave = 0.006 * Math.sin(a * 21) + 0.004 * Math.sin(a * 34 + t * 6)
      const r = 0.292 + 0.012 * Math.sin(t * Math.PI) - 0.055 * ss(0.62, 1, t) + wave
      p.setXYZ(i, Math.sin(a) * r, HEAD_Y + 0.04 - t * (0.47 + 0.02 * Math.sin(a * 7)), Math.cos(a) * r * 0.94 - 0.005)
    }
    g.computeVertexNormals()
    const back = g.clone(), ix = back.index!, bn = back.attributes.normal, bp = back.attributes.position
    for (let i = 0; i < ix.count; i += 3) { const k = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, k) }
    for (let i = 0; i < bp.count; i++) { bn.setXYZ(i, -bn.getX(i), -bn.getY(i), -bn.getZ(i)); bp.setXYZ(i, bp.getX(i) * 0.93, bp.getY(i), bp.getZ(i) * 0.93) }
    s.add(g, { bone: B.head, tint: T.hair, shade: (_x, y) => 0.8 + 0.2 * ss(0.8, 1.2, y) })
    s.add(back, { bone: B.head, tint: T.hair, color: '#8c8484' })
    for (const k of [-1, 1]) lock(s, [on(k * 0.05, 1.05, 0.03), on(k * 0.6, 0.62, 0.045), on(k * 1.05, 0.12, 0.036), [k * 0.272, 1.02, 0.085], [k * 0.225, 0.86, 0.1]], 0.05, 0.8)
    return s.build()
  },
  curly() {
    const s = new Shape()
    hairShell(s, 0.44, -0.05, -0.45, 0.025, 0)
    const n = few(150, 70), big = Math.sqrt(150 / n)
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, d = new THREE.Vector3(Math.sin(a) * Math.sqrt(1 - y * y), y, Math.cos(a) * Math.sqrt(1 - y * y))
      if (y < hairline(d, 0.44, 0, -0.42)) continue
      const q = headAt(d, 0.05 + 0.014 * Math.sin(i * 12.9)), r = (0.05 + 0.01 * Math.sin(i * 7.7)) * big
      s.add(ball(r, 16, 11), { at: [q.x, q.y, q.z], bone: B.head, tint: T.hair, shade: (x, yy, z) => 0.68 + 0.32 * ss(0.27, 0.36, Math.hypot(x, yy - HEAD_Y, z)) })
    }
    return s.build()
  },
  bun() {
    const s = new Shape()
    hairShell(s, 0.5, 0.0, -0.36, 0.024, 0.003)
    s.add(ball(0.105, 28, 20), { size: [1, 0.86, 1], at: [0, HEAD_Y + 0.335, -0.06], bone: B.head, tint: T.hair, shade: (_x, y) => 0.7 + 0.3 * ss(HEAD_Y + 0.25, HEAD_Y + 0.33, y) })
    s.add(torus(0.06, 0.017, 8, 24), { turn: [Math.PI / 2 - 0.15, 0, 0], at: [0, HEAD_Y + 0.268, -0.045], bone: B.head, tint: T.cloth })
    for (const k of [-1, 1]) lock(s, [on(k * 0.1, 0.85, 0.02), on(k * 0.55, 0.52, 0.034), on(k * 1.0, 0.08, 0.018)], 0.042, 0.8)
    return s.build()
  },
  bald: null,
  cap() {
    const s = new Shape()
    hairShell(s, 0.7, -0.05, -0.42, 0.018, 0.0025)
    const dome = headShell((d) => THREE.MathUtils.lerp(-0.05, 0.042 + 0.012 * ss(0.5, 1, d.y), ss(-0.02, 0.02, d.y - 0.36 - 0.06 * d.z)), 72, 64)
    s.add(dome, { bone: B.head, tint: T.cloth, shade: (_x, y) => 0.82 + 0.18 * ss(HEAD_Y + 0.08, HEAD_Y + 0.2, y) })
    s.add(ball(0.02, 12, 8), { size: [1, 0.6, 1], at: [0, HEAD_Y + 0.316, 0], bone: B.head, tint: T.cloth, color: '#d8d0c8' })
    const brim = new THREE.CylinderGeometry(1, 1, 0.018, 40, 1, false, -1.15, 2.3), p = brim.attributes.position
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setXYZ(i, x * 0.225, p.getY(i) - 0.045 * x * x, z * 0.15) }
    brim.computeVertexNormals()
    s.add(brim, { turn: [0.04, 0, 0], at: [0, HEAD_Y + 0.135, 0.2], bone: B.head, tint: T.cloth, color: '#c9bfb6' })
    return s.build()
  },
}

const side = (k: number) => ({ arm: k < 0 ? B.armR : B.armL, leg: k < 0 ? B.legR : B.legL, foot: k < 0 ? B.footR : B.footL })
type Paint = { tint?: number; color?: string; gloss?: number }

function sleeves(s: Shape, end: number, r: number, o: Paint, cuff?: Paint) {
  for (const k of [-1, 1]) {
    const g = lathe([[r * 0.72, end], [r * 0.95, end + 0.03], [r, (end + SHOULDER) / 2], [r * 1.06, SHOULDER - 0.03], [r * 0.7, SHOULDER + 0.045], [0, SHOULDER + 0.062]], 18, 20)
    s.add(g, { ...o, at: [k * ARM_X, 0, 0], bone: side(k).arm, shade: (x, y) => 1 - 0.28 * ss(ARM_X, ARM_X - 0.06, Math.abs(x)) * ss(end, end + 0.1, y) })
    if (cuff) s.add(torus(r * 0.76, 0.014, 8, 20), { ...cuff, turn: [Math.PI / 2, 0, 0], at: [k * ARM_X, end + 0.008, 0], bone: side(k).arm })
    if (end > 0.56) s.add(rod(0.043, 0.038, end - HAND + 0.03, 14), { tint: T.skin, at: [k * ARM_X, (end + HAND) / 2 + 0.01, 0], bone: side(k).arm })
  }
}
function legs(s: Shape, r: number, o: Paint) {
  for (const k of [-1, 1])
    s.add(lathe([[r * 0.8, ANKLE - 0.01], [r * 0.9, 0.16], [r, 0.3], [r * 1.05, HIP], [r * 0.6, HIP + 0.05], [0, HIP + 0.06]], 18, 18), { ...o, at: [k * LEG_X, 0, 0], bone: side(k).leg, shade: (x) => 1 - 0.35 * ss(LEG_X, 0.02, Math.abs(x)) })
}
function shoes(s: Shape, color: string, boot = 0) {
  for (const k of [-1, 1]) {
    const b = side(k).foot, x = k * (LEG_X + 0.004)
    s.add(ball(1, 22, 16), { size: [0.062, 0.058, 0.102], color, at: [x, 0.05, 0.03], bone: b, gloss: boot ? 0.45 : 0.15 })
    s.add(torus(0.05, 0.013, 10, 28), { size: [1, 1.8, 1], turn: [Math.PI / 2, 0, 0], color: boot ? '#5d4a3e' : '#e6d9c3', at: [x, 0.014, 0.03], bone: b })
    s.add(rod(0.052, 0.055, 0.02, 24), { size: [1, 1, 1.8], color: boot ? '#5d4a3e' : '#e6d9c3', at: [x, 0.011, 0.03], bone: b })
    if (boot) s.add(lathe([[0.068, 0.05], [0.066, 0.12], [0.074, boot], [0.066, boot + 0.004]], 18, 12), { color, at: [k * LEG_X, 0, 0], bone: side(k).leg, gloss: 0.45 })
  }
}
const torsoShade = (_x: number, y: number) => 1 - 0.3 * ss(0.86, 0.95, y) - 0.12 * ss(0.5, 0.4, y)
function torso(s: Shape, pts: [number, number][], o: Paint, bone = B.body) {
  s.add(lathe(pts, 40, 30), { ...o, size: [1, 1, 0.82], bone, shade: torsoShade })
}
const button = (s: Shape, y: number, z: number, color: string, bone = B.body, x = 0) => s.add(ball(0.013, 10, 8), { size: [1, 1, 0.5], at: [x, y, z], color, bone, gloss: 0.4 })

export const clothes: Record<(typeof CLOTHES)[number], () => THREE.BufferGeometry> = {
  hoodie() {
    const s = new Shape(), o = { tint: T.cloth }
    torso(s, [[0.13, 0.4], [0.178, 0.405], [0.192, 0.45], [0.196, 0.58], [0.185, 0.74], [0.15, 0.86], [0.09, 0.925], [0.06, 0.93]], o)
    s.add(torus(0.174, 0.02, 10, 40), { ...o, color: '#c8c0b8', turn: [Math.PI / 2, 0, 0], size: [1, 0.83, 1], at: [0, 0.42, 0], bone: B.body, shade: () => 0.95 })
    s.add(torus(0.115, 0.048, 14, 32), { ...o, turn: [Math.PI / 2 - 0.32, 0, 0], at: [0, 0.915, -0.03], bone: B.body, color: '#eee6de' })
    s.add(ball(0.13, 24, 16), { ...o, size: [1, 0.85, 0.55], at: [0, 0.87, -0.135], bone: B.body, color: '#e6ded6' })
    const pocket = block(0.2, 0.115, 0.05, 0.022)
    s.add(pocket, { ...o, at: [0, 0.515, 0.142], turn: [-0.03, 0, 0], bone: B.body, color: '#d8cfc6' })
    for (const k of [-1, 1]) s.add(tube([[k * 0.045, 0.885, 0.112], [k * 0.05, 0.82, 0.15], [k * 0.047, 0.755, 0.163]], 0.0075, 8, 6), { color: '#f4ecdf', bone: B.body })
    sleeves(s, 0.5, 0.072, o, { ...o, color: '#c8c0b8' })
    legs(s, 0.083, { color: '#4c5a70' })
    shoes(s, '#d9d2c4')
    return s.build()
  },
  dress() {
    const s = new Shape(), o = { tint: T.cloth }
    torso(s, [[0.15, 0.56], [0.152, 0.62], [0.165, 0.74], [0.14, 0.86], [0.085, 0.92], [0.06, 0.93]], o)
    const g = lathe([[0.1, 0.45], [0.2, 0.36], [0.262, 0.297], [0.275, 0.308], [0.235, 0.42], [0.185, 0.53], [0.145, 0.62]], 72, 30), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + 0.045 * Math.sin(a * 11) * ss(0.58, 0.32, p.getY(i)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
    g.computeVertexNormals()
    s.add(g, { ...o, bone: B.skirt, shade: (x, _y, z) => 0.72 + 0.28 * ss(0.1, 0.17, Math.hypot(x, z)) })
    s.add(torus(0.147, 0.019, 10, 40), { size: [1, 0.86, 1], color: '#f4ead8', turn: [Math.PI / 2, 0, 0], at: [0, 0.605, 0], bone: B.body })
    for (const k of [-1, 1]) s.add(ball(0.06, 16, 10), { size: [1, 0.3, 0.8], turn: [0.5, 0, -k * 0.35], at: [k * 0.052, 0.905, 0.082], color: '#f7efe0', bone: B.body })
    for (const y of [0.83, 0.76, 0.69]) button(s, y, 0.135 + (0.83 - y) * 0.02, '#f7efe0')
    sleeves(s, 0.7, 0.078, o)
    for (const k of [-1, 1]) s.add(rod(0.052, 0.044, 0.36, 16), { tint: T.skin, at: [k * LEG_X, 0.25, 0], bone: side(k).leg })
    for (const k of [-1, 1]) s.add(lathe([[0.05, 0.05], [0.051, 0.13], [0.058, 0.15], [0.05, 0.165]], 16, 10), { color: '#f7efe0', at: [k * LEG_X, 0, 0], bone: side(k).leg })
    shoes(s, '#7a4632')
    return s.build()
  },
  suit() {
    const s = new Shape(), o = { tint: T.cloth }
    torso(s, [[0.1, 0.385], [0.186, 0.385], [0.184, 0.45], [0.168, 0.58], [0.178, 0.74], [0.152, 0.86], [0.09, 0.92], [0.055, 0.935]], o)
    const front = (x: number, y: number, up = 0) => { const r = y > 0.74 ? 0.178 - 0.026 * ss(0.74, 0.86, y) - 0.05 * ss(0.84, 0.92, y) : 0.17 + 0.008 * ss(0.6, 0.74, y); return Math.sqrt(Math.max(0, r * r - x * x)) * 0.82 + up }
    const flat = (pts: [number, number][], up: number, paint: Paint) => {
      const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 4 }), q = g.attributes.position
      for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + front(q.getX(i), q.getY(i), up))
      g.computeVertexNormals()
      g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
      s.add(g, { ...paint, bone: B.body })
    }
    flat([[-0.062, 0.915], [-0.05, 0.8], [0, 0.64], [0.05, 0.8], [0.062, 0.915]], -0.008, { color: '#faf5ea' })
    flat([[-0.02, 0.9], [0.02, 0.9], [0.013, 0.875], [0.026, 0.72], [0, 0.685], [-0.026, 0.72], [-0.013, 0.875]], 0.006, { color: '#a83b36' })
    for (const k of [-1, 1]) {
      const l: [number, number][] = [[k * 0.06, 0.918], [k * 0.112, 0.85], [k * 0.088, 0.815], [k * 0.1, 0.79], [k * 0.008, 0.635], [k * 0.045, 0.79]]
      flat(k > 0 ? l : l.slice().reverse(), 0.004, { ...o, color: '#d6cec8' })
    }
    for (const y of [0.6, 0.53]) button(s, y, front(0, y) + 0.004, '#e8ddc8')
    flat([[0.085, 0.76], [0.13, 0.765], [0.127, 0.79], [0.108, 0.782], [0.09, 0.793]], 0.004, { color: '#faf5ea' })
    sleeves(s, 0.52, 0.064, o, { color: '#faf5ea' })
    legs(s, 0.078, { ...o, color: '#e2dcd8' })
    shoes(s, '#46302a')
    return s.build()
  },
  apron() {
    const s = new Shape(), shirt = { color: '#8fa6ae' }, o = { tint: T.cloth }
    torso(s, [[0.13, 0.4], [0.172, 0.405], [0.178, 0.5], [0.172, 0.62], [0.176, 0.74], [0.148, 0.86], [0.09, 0.925], [0.06, 0.935]], shirt)
    const g = new THREE.CylinderGeometry(1, 1, 1, few(40, 14), few(24, 8), true, -1.25, 2.5), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i)), t = 0.5 - p.getY(i), y = 0.83 - t * 0.54
      const wide = THREE.MathUtils.lerp(0.5, 1, ss(0.66, 0.6, y)), r = 0.19 + 0.045 * ss(0.5, 0.29, y) + 0.006 * Math.sin(a * 9) * ss(0.55, 0.35, y)
      p.setXYZ(i, Math.sin(a * wide) * r, y, Math.cos(a * wide) * r * 0.86 - 0.02 * ss(0.74, 0.84, y))
    }
    g.computeVertexNormals()
    const inner = g.clone(), ix = inner.index!
    for (let i = 0; i < ix.count; i += 3) { const k = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, k) }
    inner.computeVertexNormals()
    s.add(g, { ...o, bone: B.skirt }).add(inner, { ...o, color: '#a09890', bone: B.skirt })
    s.add(torus(0.19, 0.012, 8, 40), { ...o, color: '#d2cac0', turn: [Math.PI / 2, 0, 0], at: [0, 0.6, 0], size: [1, 0.86, 1], bone: B.body })
    s.add(block(0.15, 0.085, 0.022, 0.01), { ...o, color: '#d8d0c6', at: [0, 0.505, 0.171], turn: [-0.08, 0, 0], bone: B.skirt })
    for (const k of [-1, 1]) {
      s.add(tube([[k * 0.075, 0.825, 0.135], [k * 0.085, 0.9, 0.06], [k * 0.06, 0.92, -0.05]], 0.013, 12, 8), { ...o, bone: B.body })
      s.add(ball(0.04, 14, 10), { ...o, size: [1.3, 0.75, 0.45], turn: [0, 0, k * 0.3], at: [k * 0.045, 0.6, -0.155], bone: B.body })
      s.add(ball(0.05, 14, 10), { ...shirt, color: '#a4b8bf', size: [1, 0.3, 0.8], turn: [0.5, 0, -k * 0.35], at: [k * 0.048, 0.913, 0.07], bone: B.body })
    }
    sleeves(s, 0.6, 0.066, shirt, { color: '#a4b8bf' })
    legs(s, 0.08, { color: '#6b5646' })
    shoes(s, '#58412f')
    return s.build()
  },
  armor() {
    const s = new Shape(), steel = { color: '#a9b1b8', gloss: 1 }, o = { tint: T.cloth }
    torso(s, [[0.12, 0.42], [0.17, 0.43], [0.172, 0.55], [0.198, 0.7], [0.19, 0.79], [0.145, 0.875], [0.085, 0.925], [0.06, 0.94]], steel)
    const skirt = lathe([[0.1, 0.45], [0.17, 0.4], [0.218, 0.33], [0.226, 0.34], [0.2, 0.44], [0.165, 0.53]], 60, 20), p = skirt.attributes.position
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + 0.03 * Math.sin(a * 10) * ss(0.5, 0.36, p.getY(i)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
    skirt.computeVertexNormals()
    s.add(skirt, { ...o, bone: B.skirt })
    s.add(torus(0.17, 0.021, 10, 40), { size: [1, 0.84, 1], color: '#6b4630', turn: [Math.PI / 2, 0, 0], at: [0, 0.525, 0], bone: B.body })
    s.add(block(0.062, 0.054, 0.02, 0.009), { color: '#d9a94c', gloss: 0.9, at: [0, 0.525, 0.162], bone: B.body })
    s.add(torus(0.082, 0.024, 10, 32), { ...o, turn: [Math.PI / 2 - 0.1, 0, 0], at: [0, 0.925, 0.004], bone: B.body })
    s.add(ball(0.05, 16, 12), { ...o, size: [0.9, 1.15, 0.28], at: [0, 0.73, 0.162], bone: B.body })
    for (const k of [-1, 1]) {
      s.add(new THREE.SphereGeometry(0.1, few(22, 10), few(12, 5), 0, Math.PI * 2, 0, Math.PI * 0.56), { ...steel, color: '#bcc4ca', size: [1, 0.85, 1.02], turn: [0, 0, -k * 0.35], at: [k * (ARM_X + 0.012), SHOULDER - 0.012, 0], bone: side(k).arm })
      s.add(torus(0.083, 0.011, 8, 26), { color: '#d9a94c', gloss: 0.9, turn: [Math.PI / 2, 0, -k * 0.35], at: [k * (ARM_X + 0.012), SHOULDER - 0.018, 0], size: [1, 1, 1], bone: side(k).arm })
      s.add(lathe([[0.052, 0.505], [0.062, 0.52], [0.06, 0.6], [0.068, 0.625], [0.05, 0.63]], 18, 12), { ...steel, at: [k * ARM_X, 0, 0], bone: side(k).arm })
    }
    sleeves(s, 0.53, 0.055, { color: '#5c5a60' })
    legs(s, 0.072, { color: '#5c5a60' })
    shoes(s, '#8f979e', 0.24)
    return s.build()
  },
  raincoat() {
    const s = new Shape(), o = { tint: T.cloth, gloss: 0.5 }
    torso(s, [[0.17, 0.55], [0.172, 0.62], [0.176, 0.74], [0.15, 0.86], [0.09, 0.92], [0.06, 0.93]], o)
    s.add(lathe([[0.1, 0.46], [0.18, 0.38], [0.23, 0.29], [0.24, 0.3], [0.218, 0.4], [0.19, 0.52], [0.168, 0.63]], 48, 26), { ...o, size: [1, 1, 0.9], bone: B.skirt, shade: (x, _y, z) => 0.7 + 0.3 * ss(0.1, 0.16, Math.hypot(x, z)) })
    s.add(torus(0.11, 0.045, 14, 32), { ...o, turn: [Math.PI / 2 - 0.35, 0, 0], at: [0, 0.915, -0.02], bone: B.body, color: '#f2eae2' })
    s.add(ball(0.13, 24, 16), { ...o, size: [0.95, 1, 0.5], at: [0, 0.86, -0.14], bone: B.body, color: '#eae2da' })
    s.add(tube([[0.004, 0.875, 0.124], [0.004, 0.74, 0.149], [0.004, 0.6, 0.148]], 0.009, 12, 8), { ...o, color: '#b8b0a6', bone: B.body })
    s.add(tube([[0.004, 0.6, 0.15], [0.004, 0.45, 0.187], [0.004, 0.31, 0.214]], 0.009, 12, 8), { ...o, color: '#b8b0a6', bone: B.skirt })
    for (const [y, z] of [[0.82, 0.144], [0.72, 0.153], [0.62, 0.15]]) button(s, y, z, '#5a4030', B.body, 0.032)
    for (const k of [-1, 1]) s.add(block(0.085, 0.03, 0.026, 0.011), { ...o, color: '#d8d0c6', turn: [-0.2, k * 0.55, 0], at: [k * 0.115, 0.49, 0.147], bone: B.skirt })
    sleeves(s, 0.51, 0.072, o, { ...o, color: '#d0c8be' })
    legs(s, 0.068, { color: '#4a4f5c' })
    shoes(s, '#7a4a38', 0.25)
    return s.build()
  },
}

// Items: the hand is at 0,0,0.

type Item = Exclude<(typeof ITEMS)[number], 'none'>
/** How the right arm holds it: 1 hangs down, 2 lifted in front, 3 held up high, 0 worn on the back. */
export const HOLD: Record<Item, number> = { bread: 2, guitar: 0, sword: 2, book: 2, fish: 1, umbrella: 3, lantern: 2 }

export const items: Record<Item, () => THREE.BufferGeometry> = {
  bread() {
    const s = new Shape(), g = new THREE.CapsuleGeometry(0.058, 0.3, few(10, 3), few(22, 8)), at: [number, number, number] = [0.02, 0.09, 0.02], turn: [number, number, number] = [0.25, 0, 0.42]
    s.add(g, { color: '#cf8c42', bone: B.item, turn, at, shade: (_x, y) => 0.84 + 0.2 * ss(-0.1, 0.25, y) })
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...turn)).setPosition(...at)
    for (const y of [-0.12, -0.04, 0.04, 0.12]) s.add(new THREE.CapsuleGeometry(0.011, 0.062, 2, few(10, 5)).rotateZ(1.05).translate(0, y, 0.054).applyMatrix4(m), { color: '#f6dba6', bone: B.item })
    return s.build()
  },
  guitar() {
    const s = new Shape(), tilt = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.06, Math.PI, 0.62)).setPosition(0.0, 0.6, -0.285)
    const put = (g: THREE.BufferGeometry, color: string, gloss = 0) => s.add(g.applyMatrix4(tilt), { color, gloss, bone: B.body })
    const o = new THREE.Shape(); o.moveTo(0, -0.17)
    o.bezierCurveTo(0.17, -0.17, 0.17, 0.0, 0.095, 0.03); o.bezierCurveTo(0.08, 0.05, 0.13, 0.07, 0.11, 0.13); o.bezierCurveTo(0.09, 0.175, 0.05, 0.182, 0, 0.182)
    o.bezierCurveTo(-0.05, 0.182, -0.09, 0.175, -0.11, 0.13); o.bezierCurveTo(-0.13, 0.07, -0.08, 0.05, -0.095, 0.03); o.bezierCurveTo(-0.17, 0.0, -0.17, -0.17, 0, -0.17)
    const flat = (g: THREE.BufferGeometry) => { g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); return g }
    put(flat(new THREE.ExtrudeGeometry(o, { depth: 0.05, bevelEnabled: true, bevelSize: 0.009, bevelThickness: 0.009, bevelSegments: 3, curveSegments: few(14, 4) })).translate(0, 0, -0.025), '#c9803d', 0.4)
    put(rod(0.036, 0.036, 0.004, 24).rotateX(Math.PI / 2).translate(0, 0.03, 0.036), '#3a241a')
    put(block(0.095, 0.02, 0.014, 0.006).translate(0, -0.075, 0.038), '#3a241a')
    put(block(0.036, 0.34, 0.024, 0.008).translate(0, 0.31, 0.03), '#5a3826')
    put(block(0.062, 0.095, 0.022, 0.009).translate(0, 0.515, 0.024), '#3a241a')
    for (const y of [0.49, 0.535]) for (const k of [-1, 1]) put(ball(0.011, 8, 6).translate(k * 0.041, y, 0.024), '#e9dcc0', 0.5)
    s.add(tube([[-0.13, 0.86, -0.13], [-0.1, 0.9, 0.05], [0.0, 0.76, 0.17], [0.12, 0.6, 0.15], [0.2, 0.52, 0.0], [0.12, 0.5, -0.24]], 0.014, 30, 8), { color: '#5a3426', bone: B.body })
    return s.build()
  },
  sword() {
    const s = new Shape(), t: [number, number, number] = [0.32, 0, 0.12], m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...t))
    const blade = new THREE.CylinderGeometry(0.03, 0.036, 0.5, 4, 1).scale(1, 1, 0.3).translate(0, 0.33, 0), tip = new THREE.ConeGeometry(0.03, 0.075, 4).scale(1, 1, 0.3).translate(0, 0.617, 0)
    for (const g of [blade, tip]) s.add(g.applyMatrix4(m), { color: '#cfd8de', gloss: 1, bone: B.item })
    s.add(new THREE.CapsuleGeometry(0.019, 0.15, 6, 12).rotateZ(Math.PI / 2).translate(0, 0.07, 0).applyMatrix4(m), { color: '#d9a94c', gloss: 0.9, bone: B.item })
    s.add(rod(0.017, 0.017, 0.12, 12).applyMatrix4(m), { color: '#5a3426', bone: B.item })
    s.add(ball(0.027, 12, 10).translate(0, -0.072, 0).applyMatrix4(m), { color: '#d9a94c', gloss: 0.9, bone: B.item })
    return s.build()
  },
  book() {
    const s = new Shape(), m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.25, 0.25, 0.08)).setPosition(0.02, 0.07, 0.035)
    const put = (g: THREE.BufferGeometry, color: string) => s.add(g.applyMatrix4(m), { color, bone: B.item })
    put(block(0.18, 0.235, 0.014, 0.006).translate(0, 0, 0.03), '#35706c'); put(block(0.18, 0.235, 0.014, 0.006).translate(0, 0, -0.03), '#35706c')
    put(block(0.165, 0.215, 0.05, 0.004), '#f6ecd4'); put(block(0.018, 0.235, 0.072, 0.008).translate(-0.088, 0, 0), '#2c5e5b')
    put(block(0.095, 0.035, 0.006, 0.0025).translate(0.005, 0.045, 0.038), '#e9c46d'); put(block(0.02, 0.09, 0.006, 0.0025).translate(0.055, -0.15, 0), '#c4513f')
    return s.build()
  },
  fish() {
    const s = new Shape(), y0 = -0.2
    const g = ball(1, 26, 20), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), w = 1 - 0.35 * ss(-0.1, 1, y); p.setXYZ(i, p.getX(i) * 0.042 * w, y * 0.15 + y0, p.getZ(i) * 0.075 * w) }
    g.computeVertexNormals()
    s.add(g, { color: '#6fa3b0', gloss: 0.6, bone: B.item, shade: (_x, _y, z) => 1 + 0.45 * ss(0, 0.06, z) })
    const fin = (pts: [number, number][]) => { const e = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.008, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 1 }).rotateY(-Math.PI / 2); e.setIndex(Array.from({ length: e.attributes.position.count }, (_, i) => i)); return e }
    s.add(fin([[0, -0.07], [0.075, 0.02], [0.02, 0.005], [-0.02, 0.005], [-0.075, 0.02]]), { color: '#4d8292', bone: B.item })
    s.add(fin([[-0.06, -0.14], [-0.1, -0.2], [-0.062, -0.25]]), { color: '#4d8292', bone: B.item })
    for (const k of [-1, 1]) s.add(ball(0.012, 10, 8), { at: [k * 0.032, y0 - 0.095, 0.018], color: '#1f1b1c', gloss: 0.8, bone: B.item })
    s.add(tube([[0, 0.02, 0], [0.002, -0.03, 0], [0, -0.07, 0]], 0.005, 6, 6), { color: '#e8dcc4', bone: B.item })
    return s.build().rotateY(Math.PI / 2 - 0.35)
  },
  umbrella() {
    const s = new Shape(), n = 8, top = 0.9, R = 0.45
    const g = new THREE.SphereGeometry(1, few(64, 32), few(14, 5), 0, Math.PI * 2, 0, Math.PI * 0.42), p = g.attributes.position, col = new Float32Array(p.count * 3)
    const a1 = new THREE.Color('#d8604a'), a2 = new THREE.Color('#f4e6cb')
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i)), rr = Math.hypot(p.getX(i), p.getZ(i)) / Math.sin(Math.PI * 0.42), rib = Math.abs(Math.sin((a * n) / 2))
      const r = rr * R * (1 - 0.07 * rib * rr); p.setXYZ(i, Math.sin(a) * r, top - 0.2 * rr ** 1.9 + 0.025 * rib * rr * rr, Math.cos(a) * r)
      const c = Math.floor(((a + Math.PI) / (Math.PI * 2)) * n) % 2 ? a1 : a2; col.set([c.r, c.g, c.b], i * 3)
    }
    g.computeVertexNormals()
    const under = g.clone(), ix = under.index!
    for (let i = 0; i < ix.count; i += 3) { const k = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, k) }
    under.computeVertexNormals(); under.scale(0.985, 1, 0.985).translate(0, -0.008, 0)
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); under.setAttribute('color', new THREE.BufferAttribute(col.slice(), 3))
    s.add(g, { bone: B.item }).add(under, { bone: B.item, color: '#b0a8a4' })
    s.add(rod(0.01, 0.01, 1.02, 10), { at: [0, 0.43, 0], color: '#6b4a34', bone: B.item })
    s.add(new THREE.ConeGeometry(0.014, 0.05, 10), { at: [0, top + 0.022, 0], color: '#6b4a34', bone: B.item })
    s.add(tube([[0, -0.06, 0], [0, -0.115, 0.004], [0, -0.135, 0.03], [0, -0.115, 0.055]], 0.014, 12, 8), { color: '#8a5a3a', bone: B.item })
    return s.build()
  },
  lantern() {
    const s = new Shape(), iron = { color: '#4a423e', gloss: 0.6, bone: B.item }, y = -0.2
    s.add(torus(0.052, 0.0075, 8, 24), { ...iron, at: [0, -0.045, 0] })
    s.add(new THREE.ConeGeometry(0.085, 0.055, 6), { ...iron, at: [0, y + 0.105, 0] })
    s.add(rod(0.074, 0.08, 0.026, 6), { ...iron, at: [0, y - 0.082, 0] })
    for (let i = 0; i < 6; i++) { const a = ((i + 0.0) / 6) * Math.PI * 2; s.add(rod(0.0065, 0.0065, 0.16, 6), { ...iron, at: [Math.sin(a) * 0.066, y, Math.cos(a) * 0.066] }) }
    s.add(rod(0.056, 0.056, 0.145, 6), { at: [0, y, 0], color: '#ffc05a', gloss: -1, bone: B.item })
    return s.build()
  },
}
