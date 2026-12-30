export const BODY = ['female', 'male', 'neutral'] as const
export const HAIR = ['short', 'long', 'curly', 'bun', 'bald', 'cap'] as const
export const CLOTHES = ['hoodie', 'dress', 'suit', 'apron', 'armor', 'raincoat'] as const
export const JOBS = ['baker', 'doctor', 'thief', 'police', 'farmer', 'wizard', 'builder', 'musician', 'knight'] as const
export const ITEMS = ['bread', 'guitar', 'sword', 'book', 'fish', 'umbrella', 'lantern', 'none'] as const
export const HAIR_COLOR = { black: '#2a2424', brown: '#6d432b', blonde: '#e2b565', red: '#b9502c', grey: '#a5a3a0', blue: '#4a7fb5' }
export const CLOTHES_COLOR = { red: '#c4513f', blue: '#3f74a8', yellow: '#e5b03f', white: '#efe8da', black: '#3a3a42', purple: '#7d5a96' }
export const SKIN = ['#f6d5bd', '#ebbd98', '#d49c71', '#b27a50', '#85553a', '#573628']

export const ON = ['head', 'body', 'arm', 'leg', 'foot', 'hand'] as const
export const KINDS = ['ball', 'box', 'cone', 'rod', 'ring', 'horn', 'wing', 'star'] as const
export const MAX_SHAPES = 20, MAX_CODE = 950

type Three = [number, number, number]
/** One shape of a person's own design, in centimetres and degrees. DESIGN.md explains the numbers. */
export type Extra = { on: (typeof ON)[number]; kind: (typeof KINDS)[number]; color: string; glow: boolean; at: Three; size: Three; turn: Three; pair: boolean }

/** Colors are a name from the lists above or six hex digits. */
export type Look = {
  name: string
  body: (typeof BODY)[number]
  hair: (typeof HAIR)[number]
  hairColor: string
  skin: number | string
  clothes: (typeof CLOTHES)[number]
  clothesColor: string
  job: string
  item: (typeof ITEMS)[number]
  extras: Extra[]
}

function pick<T extends string>(what: string, value: string, list: readonly T[]): T {
  const hit = list.find((x) => x === value.toLowerCase())
  if (!hit) throw new Error(`"${value}" is not a choice for ${what}. Choose: ${list.join(', ')}`)
  return hit
}
const hex = (v: string) => { const h = v.replace(/^#/, '').toLowerCase(); return /^[0-9a-f]{6}$/.test(h) ? h : null }
const color = (what: string, v: string, list: object) => hex(v) ?? pick(what, v, Object.keys(list))
export const toColor = (v: string | number, list: Record<string, string> | readonly string[]) =>
  typeof v === 'number' ? (list as readonly string[])[v - 1] : ((list as Record<string, string>)[v] ?? '#' + v)

const text = (v: string, max: number, also: string) => v.length > 0 && new RegExp(`^(?=.*[\\p{L}\\p{N}])(?:[\\p{L}\\p{N}]\\p{M}*|[ ${also}_-]){1,${max}}$`, 'u').test(v)

function parseExtra(line: string, nr: number): Extra {
  const bad = (why: string) => new Error(`Shape ${nr}: ${why}`), p = line.split(',').map((s) => s.trim()), pair = p.at(-1)?.toLowerCase() === 'pair'
  if (pair) p.pop()
  if (p.length !== 9 && p.length !== 12) throw bad('needs place, kind, color, 3 numbers for the position, 3 for the size and, if turned, 3 for the turn')
  const glow = p[2].endsWith('!'), c = p[2].replace(/!$/, '').toLowerCase(), n = p.slice(3).map((v) => (/^-?\d{1,3}(\.\d+)?$/.test(v) ? Math.round(Number(v)) : NaN))
  const shade = ['skin', 'clothes', 'hair'].includes(c) ? c : hex(c)
  if (!shade) throw bad(`"${p[2]}" is not a color. Use six hex digits, or skin, clothes or hair`)
  if (n.some(Number.isNaN)) throw bad('positions, sizes and turns are numbers with up to 3 digits')
  const at = n.slice(0, 3) as Three, size = n.slice(3, 6) as Three, turn = (n.length > 6 ? n.slice(6) : [0, 0, 0]) as Three, on = pick(`shape ${nr}, place`, p[0], ON)
  if (Math.abs(at[0]) > 100 || Math.abs(at[2]) > 100 || at[1] > 220 || at[1] < (on === 'hand' ? -100 : 0)) throw bad('is too far from the body')
  if (size.some((v) => v < 1 || v > 120)) throw bad('sizes go from 1 to 120')
  if (turn.some((v) => Math.abs(v) > 360)) throw bad('turns go from -360 to 360')
  return { on, kind: pick(`shape ${nr}, kind`, p[1], KINDS), color: shade, glow, at, size, turn, pair }
}
const writeExtra = (e: Extra) => [e.on, e.kind, e.color + (e.glow ? '!' : ''), ...e.at, ...e.size, ...(e.turn.some(Boolean) ? e.turn : []), ...(e.pair ? ['pair'] : [])].join()

/**
 * PO2;name;body;hair;haircolor;skin;clothes;clothescolor;item;role;shapes
 * PO1;name;hair;haircolor;skin;clothes;clothescolor;job;item   the first version, still read
 */
export function parseLook(line: string): Look {
  // Chats like to add a full stop, long dashes or invisible characters.
  let p = line.normalize('NFC').replace(/[\u200b\u2060\ufeff]/g, '').replace(/[\u2010-\u2015\u2212]/g, '-').trim().replace(/[;.\s]+$/, '').split(';').map((s) => s.trim())
  if (p[0].toUpperCase() === 'PO1' && p.length === 9) p = ['PO2', p[1], 'neutral', p[2], p[3], p[4], p[5], p[6], p[8], pick('job', p[7], JOBS)]
  else if (p[0].toUpperCase() !== 'PO2' || p.length < 10 || p.length > 11) throw new Error('A code starts with PO2 and has 10 parts, or 11 with an own design')
  if (!text(p[1], 12, '')) throw new Error('The nickname needs 1 to 12 letters or numbers')
  if (!text(p[9], 24, "'&")) throw new Error('The role needs 1 to 24 letters or numbers')
  const skin = /^[1-6]$/.test(p[5]) ? Number(p[5]) : hex(p[5])
  if (!skin) throw new Error('Skin is a number from 1 to 6, or a color with six hex digits')
  const shapes = (p[10] ?? '').split('/').map((s) => s.trim()).filter((s) => s && s.toLowerCase() !== 'none')
  if (shapes.length > MAX_SHAPES) throw new Error(`An own design has up to ${MAX_SHAPES} shapes, this one has ${shapes.length}`)
  const look: Look = {
    name: p[1],
    body: pick('body', p[2], BODY),
    hair: pick('hair', p[3], HAIR),
    hairColor: color('hair color', p[4], HAIR_COLOR),
    skin,
    clothes: pick('clothes', p[6], CLOTHES),
    clothesColor: color('clothes color', p[7], CLOTHES_COLOR),
    item: pick('item', p[8], ITEMS),
    job: p[9],
    extras: shapes.map((s, i) => parseExtra(s, i + 1)),
  }
  if (writeLook(look).length > MAX_CODE) throw new Error(`The code is longer than ${MAX_CODE} characters. Use fewer shapes`)
  return look
}

/** Characters the first version can hold keep their old code. */
export function writeLook(l: Look) {
  const job = JOBS.find((j) => j === l.job.toLowerCase())
  if (l.body === 'neutral' && job && !l.extras.length && typeof l.skin === 'number' && l.hairColor in HAIR_COLOR && l.clothesColor in CLOTHES_COLOR)
    return ['PO1', l.name, l.hair, l.hairColor, l.skin, l.clothes, l.clothesColor, job, l.item].join(';')
  return ['PO2', l.name, l.body, l.hair, l.hairColor, l.skin, l.clothes, l.clothesColor, l.item, job ?? l.job, ...(l.extras.length ? [l.extras.map(writeExtra).join('/')] : [])].join(';')
}
