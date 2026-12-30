export const HAIR = ['short', 'long', 'curly', 'bun', 'bald', 'cap'] as const
export const CLOTHES = ['hoodie', 'dress', 'suit', 'apron', 'armor', 'raincoat'] as const
export const JOBS = ['baker', 'doctor', 'thief', 'police', 'farmer', 'wizard', 'builder', 'musician', 'knight'] as const
export const ITEMS = ['bread', 'guitar', 'sword', 'book', 'fish', 'umbrella', 'lantern', 'none'] as const
export const HAIR_COLOR = { black: '#2a2424', brown: '#6d432b', blonde: '#e2b565', red: '#b9502c', grey: '#a5a3a0', blue: '#4a7fb5' }
export const CLOTHES_COLOR = { red: '#c4513f', blue: '#3f74a8', yellow: '#e5b03f', white: '#efe8da', black: '#3a3a42', purple: '#7d5a96' }
export const SKIN = ['#f6d5bd', '#ebbd98', '#d49c71', '#b27a50', '#85553a', '#573628']

export type Look = {
  name: string
  hair: (typeof HAIR)[number]
  hairColor: keyof typeof HAIR_COLOR
  skin: number
  clothes: (typeof CLOTHES)[number]
  clothesColor: keyof typeof CLOTHES_COLOR
  job: (typeof JOBS)[number]
  item: (typeof ITEMS)[number]
}

const hairColors = Object.keys(HAIR_COLOR) as (keyof typeof HAIR_COLOR)[]
const clothesColors = Object.keys(CLOTHES_COLOR) as (keyof typeof CLOTHES_COLOR)[]

function pick<T extends string>(what: string, value: string, list: readonly T[]): T {
  const hit = list.find((x) => x === value.toLowerCase())
  if (!hit) throw new Error(`"${value}" is not a choice for ${what}. Choose: ${list.join(', ')}`)
  return hit
}

/** PO1;name;hair;haircolor;skin;clothes;clothescolor;job;item */
export function parseLook(line: string): Look {
  const p = line.normalize('NFC').trim().split(';').map((s) => s.trim())
  if (p[0] !== 'PO1' || p.length !== 9) throw new Error('A character line starts with PO1 and has 9 parts')
  if (!/^(?=.*[\p{L}\p{N}])(?:[\p{L}\p{N}]\p{M}*|[ _-]){1,12}$/u.test(p[1])) throw new Error('The nickname needs 1 to 12 letters or numbers')
  if (!/^[1-6]$/.test(p[4])) throw new Error('Skin is a number from 1 to 6')
  return {
    name: p[1],
    hair: pick('hair', p[2], HAIR),
    hairColor: pick('hair color', p[3], hairColors),
    skin: Number(p[4]),
    clothes: pick('clothes', p[5], CLOTHES),
    clothesColor: pick('clothes color', p[6], clothesColors),
    job: pick('job', p[7], JOBS),
    item: pick('item', p[8], ITEMS),
  }
}

export const writeLook = (l: Look) => ['PO1', l.name, l.hair, l.hairColor, l.skin, l.clothes, l.clothesColor, l.job, l.item].join(';')
