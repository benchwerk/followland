// npm run card -- "PO1;Milo;curly;red;3;apron;white;baker;bread"   Checks a code and saves its picture in cards/.
import path from 'node:path'
import { parseLook, writeLook } from '../src/look.ts'
import { savePicture, start } from './browser.mjs'

try {
  const look = parseLook(process.argv[2] ?? ''), code = writeLook(look)
  const file = path.resolve(import.meta.dirname, '../cards', `followland-${look.name.replace(/\s+/g, '-')}.png`), b = await start({ gpu: !process.argv.includes('--no-gpu') })
  try { savePicture(file, await (await b.open(code)).run(`followland.card(${JSON.stringify(code)})`)) } finally { await b.close() }
  console.log(`Picture: ${file}\nCode:    ${code}`)
} catch (e) { console.error(e.message); process.exitCode = 1 }
