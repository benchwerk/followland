import { makeCard } from './card'
import design from '../DESIGN.md?raw'
import { BODY, CLOTHES, CLOTHES_COLOR, HAIR, HAIR_COLOR, ITEMS, JOBS, SKIN, toColor, parseLook, writeLook, type Look } from './look'
import { draw, picture, wear } from './scene'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const problem = $('problem'), name = $<HTMLInputElement>('name'), role = $<HTMLInputElement>('role'), paste = $<HTMLTextAreaElement>('paste'), tag = $('tag'), clock = () => performance.now() / 1000
const skins = Object.fromEntries(SKIN.map((c, i) => [i + 1, c]))
let look: Look = { ...parseLook('PO1;x;curly;red;3;apron;white;baker;bread'), name: '' }

let pasted = false
type Row = [title: string, key: keyof Look, values: readonly string[], colors?: Record<string, string>]
const tabs: [string, Row[]][] = [
  ['Body', [['Body', 'body', BODY], ['Skin', 'skin', Object.keys(skins), skins]]],
  ['Hair', [['Hair', 'hair', HAIR], ['Hair color', 'hairColor', Object.keys(HAIR_COLOR), HAIR_COLOR]]],
  ['Clothes', [['Clothes', 'clothes', CLOTHES], ['Clothes color', 'clothesColor', Object.keys(CLOTHES_COLOR), CLOTHES_COLOR]]],
  ['Item', [['Item', 'item', ITEMS]]],
  ['Custom', []],
]
const rows = tabs.flatMap(([, r]) => r), panels: HTMLElement[] = []
const buttons: [HTMLButtonElement, keyof Look, string][] = [], mixers: [HTMLInputElement, keyof Look, Record<string, string>][] = []
function row([title, key, values, colors]: Row) {
  const options = document.createElement('div')
  options.className = 'options'; options.role = 'group'; options.ariaLabel = title
  for (const v of values) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.pick = `${key}:${v}`
    if (colors) { b.className = 'color'; b.style.background = colors[v]; b.ariaLabel = b.title = v } else b.textContent = v
    b.onclick = () => change({ [key]: key === 'skin' ? Number(v) : v })
    options.append(b); buttons.push([b, key, v])
  }
  if (colors) {
    const own = document.createElement('input'); own.type = 'color'; own.ariaLabel = own.title = `Any ${title.toLowerCase()}`
    own.oninput = () => change({ [key]: own.value.slice(1) }); options.append(own); mixers.push([own, key, colors])
  }
  return options
}
for (const [title, list] of tabs) {
  const tab = document.createElement('button'), panel = list.length ? document.createElement('div') : $('custom')
  tab.type = 'button'; tab.role = 'tab'; tab.textContent = title; tab.dataset.tab = title; panel.role = 'tabpanel'; panel.ariaLabel = title
  if (list.length) { panel.append(...list.map(row)); $('panels').append(panel) }
  tab.onclick = () => { panels.forEach((p) => (p.hidden = p !== panel)); for (const t of $('tabs').querySelectorAll('button')) { t.ariaSelected = String(t === tab); t.tabIndex = t === tab ? 0 : -1 } }
  $('tabs').append(tab); panels.push(panel)
}
$('tabs').querySelector('button')!.click()
$('tabs').onkeydown = (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key], all = [...$('tabs').querySelectorAll('button')]
  if (step) { const t = all[(all.indexOf(document.activeElement as HTMLButtonElement) + step + all.length) % all.length]; t.click(); t.focus() }
}

function say(text: string) { problem.textContent = text; problem.hidden = !text }
function valid() { try { return parseLook(writeLook(look)) } catch { return null } }
function change(part: Partial<Look>) {
  look = { ...look, ...part }; say('')
  if (Object.keys(part).some((k) => k !== 'name' && k !== 'job')) wear(look, clock())
  for (const [b, key, v] of buttons) b.ariaPressed = String(String(look[key]) === v)
  for (const [input, key, colors] of mixers) { const v = String(look[key]); input.value = toColor(v, colors); input.classList.toggle('on', !(v in colors)) }
  if (role.value.trim() !== look.job) role.value = look.job
  $('plain').hidden = !look.extras.length
  const ok = valid(); tag.textContent = look.name.trim() || '?'
  $('code').textContent = ok ? writeLook(ok) : ''; $('code').hidden = true
  if (ok && pasted) paste.value = writeLook(ok)
  history.replaceState(null, '', ok ? '#' + encodeURIComponent(writeLook(ok)) : location.pathname + location.search)
}
function read() {
  if (location.hash.length < 2) return change(look)
  try { const l = parseLook(decodeURIComponent(location.hash.slice(1))); name.value = l.name; change(l) }
  catch (e) { change(look); say(e instanceof URIError ? 'This link is broken.' : (e as Error).message) }
}

name.oninput = () => change({ name: name.value })
role.oninput = () => change({ job: role.value.trim() })
paste.oninput = () => {
  pasted = false
  const line = paste.value.replace(/([,;/])\s*\n\s*/g, '$1').replace(/\s*\n\s*(?=[,;/])/g, '').match(/PO[12];[^`*"“”\n]*/i)?.[0]
  if (!line) return say(paste.value.trim() ? 'No code found. It starts with PO2;' : '')
  try { const l = parseLook(line); name.value = l.name; change(l); pasted = true } catch (e) { say(`The code has a mistake. Tell the chat: ${(e as Error).message}`) }
}
$('plain').onclick = () => change({ extras: [] })
$('copydesign').onclick = () => void copy($('copydesign'), design).then((done) => { if (!done) open('https://github.com/benchwerk/followland/blob/main/DESIGN.md') })
$('random').onclick = () => { const one = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]; change({ extras: [], job: JOBS[Math.floor(Math.random() * JOBS.length)], ...Object.fromEntries(rows.map(([, k, v]) => [k, k === 'skin' ? Number(one(v)) : one(v)])) }) }
function needName() { const ok = valid(); if (!ok) { const named = look.name.trim() && !/[^\p{L}\p{M}\p{N} _-]/u.test(look.name) && look.name.trim().length < 13; say(named ? 'Add a role, up to 24 letters.' : 'Add a nickname, up to 12 letters.'); (named ? role : name).focus() } return ok }
async function copy(button: HTMLElement, text: string) {
  const old = (button.dataset.label ??= button.textContent!)
  try { await navigator.clipboard.writeText(text); say(''); button.textContent = 'Copied'; setTimeout(() => (button.textContent = old), 1500) } catch { return false }
  return true
}
$('copy').onclick = () => { const ok = needName(); if (ok) void copy($('copy'), writeLook(ok)).then((done) => { if (!done) { say('Copying is blocked here. Select the code and copy it.'); $('code').hidden = false; $('code').scrollIntoView({ block: 'end' }) } }) }
const shares = () => matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File([], 'x.png', { type: 'image/png' })] })
$('save').textContent = shares() ? 'Share' : 'Save picture'
$('save').onclick = async () => {
  const ok = needName(); if (!ok) return
  // Instagram and some other apps keep only the picture, so the code is on the clipboard too.
  if (shares()) void copy($('copy'), writeLook(ok))
  const blob = await new Promise<Blob>(async (r) => (await makeCard(ok)).toBlob((b) => r(b!), 'image/png'))
  const file = new File([blob], `followland-${ok.name.replace(/\s+/g, '-')}.png`, { type: 'image/png' })
  if (shares()) { try { await navigator.share({ files: [file], text: writeLook(ok) }) } catch (e) { if ((e as Error).name !== 'AbortError') say('Sharing failed. Take a screenshot and use Copy code.') } return }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}

// Used by tools/card.mjs and test/check.mjs.
declare global { interface Window { followland: { card(line: string): Promise<string>; sheet(lines: string[]): { picture: string; each: string[] } } } }
window.followland = {
  async card(line) { const l = parseLook(line); wear(l, clock()); const c = await makeCard(l); wear(look, clock()); return c.toDataURL('image/png') },
  sheet(lines) {
    const w = 240, h = 300, per = 7, c = document.createElement('canvas'); c.width = w * per; c.height = h * Math.ceil(lines.length / per); const g = c.getContext('2d')!
    const each = lines.map((l, i) => { wear(parseLook(l), 0); const p = picture(w, h).canvas; g.drawImage(p, (i % per) * w, Math.floor(i / per) * h); return p.toDataURL('image/png') })
    wear(look, clock()); return { picture: c.toDataURL('image/jpeg', 0.92), each }
  },
}

addEventListener('hashchange', read); read()
requestAnimationFrame(function loop() { const [x, y] = draw(clock()); tag.style.transform = `translate(${x}px,${Math.max(y, 40)}px) translate(-50%,-100%)`; requestAnimationFrame(loop) })
