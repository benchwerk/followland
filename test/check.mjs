// npm test                 Checks the codes, every part, the page on phone and laptop, and the card.
// npm test -- --no-gpu     For computers without a graphics chip.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'
import { CLOTHES, CLOTHES_COLOR, HAIR, HAIR_COLOR, ITEMS, JOBS, parseLook, writeLook } from '../src/look.ts'
import { savePicture, start } from '../tools/browser.mjs'

let failed = 0
const check = async (what, fn) => { try { await fn(); console.log('ok   ' + what) } catch (e) { failed++; console.log(`FAIL ${what}\n     ${e.message}`) } }
const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'test/pictures'), good = 'PO1;Milo;curly;red;3;apron;white;baker;bread'
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true })

await check('types', () => { try { execFileSync(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '--noEmit'], { cwd: root, encoding: 'utf8' }) } catch (e) { throw new Error(e.stdout || e.message) } })
await check('good codes are read', () => { assert.equal(writeLook(parseLook(good)), good); assert.equal(writeLook(parseLook('  PO1; Milo ;Curly;RED;3;apron;white;Baker;bread ')), good); for (const n of ['Zoë 7', 'प्रिया', 'Jose\u0301']) assert.equal(parseLook(good.replace('Milo', n)).name, n.normalize('NFC')) })
await check('bad codes are refused', () => { for (const b of [good.replace('bread', 'laser sword'), good.replace(';3;', ';7;'), good.replace('Milo', 'ANameThatIsTooLong'), good.replace('Milo', '<b>x</b>'), good.replace('Milo', '@milo'), good.replace('Milo', '---'), good.replace('PO1', 'PO2'), good.replace('apron', 'plain'), good + ';x', '']) assert.throws(() => parseLook(b), undefined, b) })
await check('AGENTS.md lists every choice', () => { const t = fs.readFileSync(path.join(root, 'AGENTS.md'), 'utf8'); for (const [k, l] of [['hair', HAIR], ['hair color', Object.keys(HAIR_COLOR)], ['clothes', CLOTHES], ['clothes color', Object.keys(CLOTHES_COLOR)], ['job', JOBS], ['item', ITEMS]]) assert.ok(t.includes(`| ${k} | ${l.join(', ')} |`), k) })

const b = await start({ gpu: !process.argv.includes('--no-gpu') })
try {
  for (const [name, size] of [['phone', [390, 844, 2]], ['laptop', [1280, 800, 1]]]) {
    const p = await b.open('', size)
    await check(`${name}: make a character by hand`, async () => {
      await p.run(`document.querySelector('#save').click()`); assert.match(await p.run(`document.querySelector('#problem').textContent`), /nickname/)
      await p.run(`(()=>{const n=document.querySelector('#name');n.value='Nova';n.dispatchEvent(new Event('input'));for(const v of ['job:knight','clothes:armor','clothesColor:red','item:sword','hair:long','hairColor:black','skin:5'])document.querySelector('[data-pick="'+v+'"]').click()})()`)
      assert.equal(await p.run(`document.querySelector('#code').textContent`), 'PO1;Nova;long;black;5;armor;red;knight;sword'); assert.equal(await p.run(`document.querySelector('#problem').hidden`), true)
    })
    await new Promise((r) => setTimeout(r, 900)); await p.photo(path.join(out, name + '.jpg'))
    await check(`${name}: nothing sticks out sideways`, async () => assert.ok(await p.run('document.documentElement.scrollWidth<=innerWidth')))
    await p.run('scrollTo(0,9e9)'); await new Promise((r) => setTimeout(r, 300)); await p.photo(path.join(out, name + '-end.jpg'))
    await check(`${name}: no errors, nothing loaded from outside`, () => assert.deepEqual([...p.errors, ...p.outside], []))
  }
  const p = await b.open(good)
  await check('a link with a code opens that character', async () => assert.equal(await p.run(`document.querySelector('#code').textContent`), good))
  await check('every hair, outfit and item looks different', async () => {
    const line = (h, c, i) => `PO1;x;${h};brown;3;${c};blue;baker;${i}`, lines = [...HAIR.map((h) => line(h, 'hoodie', 'none')), ...CLOTHES.map((c) => line('bald', c, 'none')), ...ITEMS.map((i) => line('bald', 'hoodie', i))]
    const s = await p.run(`followland.sheet(${JSON.stringify(lines)})`); savePicture(path.join(out, 'parts.jpg'), s.picture)
    assert.equal(new Set(s.each).size, new Set(lines).size)
  })
  await check('cards are 1080x1920, also with the longest code', async () => {
    for (const [f, line] of [['card.png', good], ['card-longest.png', 'PO1;WWWWWWWWWWWW;short;blonde;1;raincoat;yellow;musician;umbrella']]) {
      const url = await p.run(`followland.card(${JSON.stringify(line)})`), png = Buffer.from(url.split(',')[1], 'base64'); savePicture(path.join(out, f), url); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1920])
    }
  })
  await check('no errors at the end', () => assert.deepEqual([...p.errors, ...p.outside], []))
} finally { await b.close() }
console.log(failed ? `\n${failed} checks failed` : `\nAll checks passed. Now look at the pictures in test/pictures.`)
process.exitCode = failed ? 1 : 0
