// npm test                 Checks the codes, every part, the page on phone and laptop, and the card.
// npm test -- --no-gpu     For computers without a graphics chip.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'
import { BODY, CLOTHES, CLOTHES_COLOR, HAIR, HAIR_COLOR, ITEMS, KINDS, MAX_CODE, MAX_SHAPES, ON, parseLook, writeLook } from '../src/look.ts'
import { savePicture, start } from '../tools/browser.mjs'

let failed = 0
const check = async (what, fn) => { try { await fn(); console.log('ok   ' + what) } catch (e) { failed++; console.log(`FAIL ${what}\n     ${e.message}`) } }
const root = path.resolve(import.meta.dirname, '..'), out = path.join(root, 'test/pictures'), good = 'PO1;Milo;curly;red;3;apron;white;baker;bread'
const design = fs.readFileSync(path.join(root, 'DESIGN.md'), 'utf8'), dragon = design.match(/^`(PO2;Ember.*)`$/m)[1]
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true })

await check('types', () => { try { execFileSync(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '--noEmit'], { cwd: root, encoding: 'utf8' }) } catch (e) { throw new Error(e.stdout || e.message) } })
await check('good codes are read', () => { assert.equal(writeLook(parseLook(good)), good); assert.equal(writeLook(parseLook('  PO1; Milo ;Curly;RED;3;apron;white;Baker;bread ')), good); for (const n of ['Zoë 7', 'प्रिया', 'Jose\u0301']) assert.equal(parseLook(good.replace('Milo', n)).name, n.normalize('NFC')) })
await check('bad codes are refused', () => { for (const b of [good.replace('bread', 'laser sword'), good.replace(';3;', ';7;'), good.replace('Milo', 'ANameThatIsTooLong'), good.replace('Milo', '<b>x</b>'), good.replace('Milo', '@milo'), good.replace('Milo', '---'), good.replace('PO1', 'PO2'), dragon.replace('dragon', '<b>'), dragon.replace('dragon', 'x'.repeat(25)), dragon.replace('horn', 'gun'), dragon.replace('f2dfb0', 'gold'), dragon.replace('142', '900'), dragon.replace(',14,', ',0,'), dragon + '/ball', dragon + '/head,ball,skin,0,0,0,1,1,1'.repeat(16), good.replace('apron', 'plain'), good + ';x', '']) assert.throws(() => parseLook(b), undefined, b) })
await check('own designs, free roles and free colors are read', () => {
  assert.equal(writeLook(parseLook(dragon)), dragon); assert.equal(parseLook(dragon).extras.length, 5)
  const free = 'PO2;Zed;male;short;12ab9f;4fa36b;suit;ff8800;none;Dragon Tamer'; assert.equal(writeLook(parseLook(free)), free); assert.equal(writeLook(parseLook(free.replace('12ab9f', '#12AB9F'))), free)
  for (const v of [dragon + ';', dragon + '.', dragon + '/', dragon.replaceAll('-', '–'), dragon.replaceAll('-', '−'), '\u200b' + dragon + '\u200b']) assert.equal(writeLook(parseLook(v)), dragon)
  assert.equal(parseLook(free + ';none').extras.length, 0); assert.equal(parseLook(good).body, 'neutral'); assert.equal(writeLook(parseLook('PO2;Milo;neutral;curly;red;3;apron;white;bread;baker')), good)
})
await check('DESIGN.md lists every choice', () => { const t = design; for (const [k, l] of [['body', BODY], ['hair', HAIR], ['hair color', Object.keys(HAIR_COLOR)], ['clothes', CLOTHES], ['clothes color', Object.keys(CLOTHES_COLOR)], ['item', ITEMS]]) assert.ok(t.includes(`| ${k} | ${l.join(', ')} |`), k); for (const w of [...ON, ...KINDS]) assert.match(t, new RegExp(`\\b${w}\\b`)); assert.ok(t.includes(`up to ${MAX_SHAPES} simple shapes`) && t.includes(`at most ${MAX_CODE} characters`)) })

const b = await start({ gpu: !process.argv.includes('--no-gpu') })
try {
  for (const [name, size] of [['small phone', [320, 568, 2]], ['phone', [390, 844, 2]], ['laptop', [1280, 800, 1]]]) {
    const p = await b.open('', size)
    await check(`${name}: make a character by hand`, async () => {
      await p.run(`document.querySelector('#save').click()`); assert.match(await p.run(`document.querySelector('#problem').textContent`), /nickname/)
      await p.run(`(()=>{const n=document.querySelector('#name');n.value='Nova';n.dispatchEvent(new Event('input'));const r=document.querySelector('#role');r.value='knight';r.dispatchEvent(new Event('input'));for(const v of ['body:neutral','clothes:armor','clothesColor:red','item:sword','hair:long','hairColor:black','skin:5'])document.querySelector('[data-pick="'+v+'"]').click()})()`)
      assert.equal(await p.run(`document.querySelector('#code').textContent`), 'PO1;Nova;long;black;5;armor;red;knight;sword'); assert.equal(await p.run(`document.querySelector('#problem').hidden`), true)
    })
    await check(`${name}: arrow keys change the tab, a blocked copy shows the code`, async () => {
      const key = (k) => p.run(`document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'${k}',bubbles:true}))`), tab = () => p.run(`document.querySelector('#tabs [aria-selected=true]').textContent`)
      await p.run(`document.querySelector('#tabs button').focus()`); await key('ArrowLeft'); assert.equal(await tab(), 'Custom'); await key('ArrowRight'); assert.equal(await tab(), 'Body')
      await p.run(`Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:()=>Promise.reject()}});document.querySelector('#copy').click()`); await new Promise((r) => setTimeout(r, 200))
      assert.equal(await p.run(`(()=>{const e=document.querySelector('#code'),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+20,r.top+10))&&e.contains(document.elementFromPoint(r.left+20,r.bottom-10))})()`), true, 'the code is hidden'); await p.run('scrollTo(0,0)')
    })
    await check(`${name}: a code split over lines or in bold still works, a bad one shows why`, async () => {
      const put = (t) => p.run(`(()=>{const t=document.querySelector('#paste');t.value=${JSON.stringify(t)};t.dispatchEvent(new Event('input'))})()`), code = () => p.run(`document.querySelector('#code').textContent`)
      for (const t of [dragon.replaceAll('/', '/\n'), dragon.replaceAll('/', '\n/'), `**${dragon}**`, `"${dragon}"`]) { await put(good); assert.equal(await code(), good); await put(t); assert.equal(await code(), dragon) }
      await put(dragon.replace('horn', 'gun')); assert.match(await p.run(`document.querySelector('#problem').textContent`), /gun/)
      await p.run(`document.querySelector('[data-tab=Custom]').click();document.querySelector('#paste').scrollIntoView({block:'end'})`); await new Promise((r) => setTimeout(r, 200))
      assert.equal(await p.run(`(()=>{const e=document.querySelector('#problem'),r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))})()`), true, 'the message is hidden'); await p.photo(path.join(out, name + '-problem.jpg'))
      await put(good); await p.run(`document.querySelector('[data-tab=Clothes]').click();scrollTo(0,0)`)
    })
    await check(`${name}: a pasted code stays visible and follows later changes`, async () => {
      const box = () => p.run(`document.querySelector('#paste').value`)
      await p.run(`(()=>{document.querySelector('[data-tab=Custom]').click();const t=document.querySelector('#paste');t.focus();t.value=${JSON.stringify(dragon)};t.dispatchEvent(new Event('input'))})()`); assert.equal(await box(), dragon)
      await new Promise((r) => setTimeout(r, 700)); await p.photo(path.join(out, name + '-custom.jpg'))
      await p.run(`document.querySelector('#paste').blur();document.querySelector('[data-pick="body:male"]').click()`); assert.equal(await box(), dragon.replace(';neutral;', ';male;'))
      await p.run(`document.querySelector('#plain').click()`); assert.equal((await box()).split(';').length, 10); await p.run(`document.querySelector('[data-tab=Clothes]').click();scrollTo(0,0)`)
    })
    await check(`${name}: Random updates a focused paste box, a code with a mistake stays`, async () => {
      const put = (v) => p.run(`(()=>{const t=document.querySelector('#paste');t.focus();t.value=${JSON.stringify(v)};t.dispatchEvent(new Event('input'))})()`), box = () => p.run(`document.querySelector('#paste').value`)
      await p.run(`document.querySelector('[data-tab=Custom]').click()`); await put(dragon); await p.run(`document.querySelector('#random').click()`)
      assert.notEqual(await box(), dragon); assert.equal(await box(), await p.run(`document.querySelector('#code').textContent`))
      const bad = dragon.replace('horn', 'gun'); await put(bad); await p.run(`document.querySelector('[data-pick="body:male"]').click()`); assert.equal(await box(), bad)
      await put(dragon); await p.run(`document.querySelector('[data-tab=Clothes]').click();scrollTo(0,0)`)
    })
    await check(`${name}: the share button sends the picture and the code`, async () => {
      const r = await p.run(`(async()=>{const m=window.matchMedia;window.matchMedia=(q)=>q.includes('coarse')?{matches:true}:m(q);let got;Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async(d)=>{got=d}});document.querySelector('#save').click();for(let i=0;i<60&&!got;i++)await new Promise(r=>setTimeout(r,100));window.matchMedia=m;return got&&{text:got.text,name:got.files[0].name,type:got.files[0].type,big:got.files[0].size>50000}})()`)
      assert.deepEqual(r, { text: await p.run(`document.querySelector('#code').textContent`), name: 'followland-Ember.png', type: 'image/png', big: true })
    })
    await check(`${name}: paste an own design, then change the role`, async () => {
      await p.run(`(()=>{const t=document.querySelector('#paste');t.value=${JSON.stringify('Here is your code:\n```\n' + dragon + '\n```')};t.dispatchEvent(new Event('input'))})()`); assert.equal(await p.run(`document.querySelector('#code').textContent`), dragon)
      await p.run(`(()=>{const t=document.querySelector('#role');t.value='sky pilot';t.dispatchEvent(new Event('input'))})()`); assert.equal(await p.run(`document.querySelector('#code').textContent`), dragon.replace(';dragon;', ';sky pilot;'))
    })
    await new Promise((r) => setTimeout(r, 900)); await p.photo(path.join(out, name + '.jpg'))
    await check(`${name}: nothing sticks out sideways`, async () => assert.ok(await p.run('document.documentElement.scrollWidth<=innerWidth')))
    await p.run('scrollTo(0,9e9)'); await new Promise((r) => setTimeout(r, 300)); await p.photo(path.join(out, name + '-end.jpg'))
    await check(`${name}: no errors, nothing loaded from outside`, () => assert.deepEqual([...p.errors, ...p.outside], []))
  }
  const p = await b.open(good)
  await check('a link with a code opens that character', async () => assert.equal(await p.run(`document.querySelector('#code').textContent`), good))
  await check('every body and every kind of shape looks different', async () => {
    const lines = [...BODY.map((v) => `PO2;x;${v};short;brown;3;hoodie;blue;none;x`), ...KINDS.map((k) => `PO2;x;neutral;bald;brown;3;hoodie;blue;none;x;body,${k},ffcc33,20,70,10,40,40,20,pair`)]
    const s = await p.run(`followland.sheet(${JSON.stringify(lines)})`); savePicture(path.join(out, 'shapes.jpg'), s.picture); assert.equal(new Set(s.each).size, lines.length)
  })
  await check('every hair, outfit and item looks different', async () => {
    const line = (h, c, i) => `PO1;x;${h};brown;3;${c};blue;baker;${i}`, lines = [...HAIR.map((h) => line(h, 'hoodie', 'none')), ...CLOTHES.map((c) => line('bald', c, 'none')), ...ITEMS.map((i) => line('bald', 'hoodie', i))]
    const s = await p.run(`followland.sheet(${JSON.stringify(lines)})`); savePicture(path.join(out, 'parts.jpg'), s.picture)
    assert.equal(new Set(s.each).size, new Set(lines).size)
  })
  await check('cards are 1080x1920, also with the longest code', async () => {
    for (const [f, line] of [['card.png', good], ['card-longest.png', 'PO1;WWWWWWWWWWWW;short;blonde;1;raincoat;yellow;musician;umbrella'], ['card-own.png', dragon]]) {
      const url = await p.run(`followland.card(${JSON.stringify(line)})`), png = Buffer.from(url.split(',')[1], 'base64'); savePicture(path.join(out, f), url); assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1920])
    }
  })
  await check('no errors at the end', () => assert.deepEqual([...p.errors, ...p.outside], []))
} finally { await b.close() }
console.log(failed ? `\n${failed} checks failed` : `\nAll checks passed. Now look at the pictures in test/pictures.`)
process.exitCode = failed ? 1 : 0
