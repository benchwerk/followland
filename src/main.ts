import { makeCard } from './card'
import { CLOTHES, CLOTHES_COLOR, HAIR, HAIR_COLOR, ITEMS, JOBS, SKIN, parseLook, writeLook, type Look } from './look'
import { draw, picture, wear } from './scene'

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const problem = $('problem'), name = $<HTMLInputElement>('name'), tag = $('tag'), clock = () => performance.now() / 1000
const skins = Object.fromEntries(SKIN.map((c, i) => [i + 1, c]))
let look: Look = { ...parseLook('PO1;x;curly;red;3;apron;white;baker;bread'), name: '' }

type Row = [title: string, key: keyof Look, values: readonly string[], colors?: Record<string, string>]
const rows: Row[] = [
  ['Job', 'job', JOBS], ['Clothes', 'clothes', CLOTHES], ['Clothes color', 'clothesColor', Object.keys(CLOTHES_COLOR), CLOTHES_COLOR], ['Carries', 'item', ITEMS],
  ['Hair', 'hair', HAIR], ['Hair color', 'hairColor', Object.keys(HAIR_COLOR), HAIR_COLOR], ['Skin', 'skin', Object.keys(skins), skins],
]
const buttons: [HTMLButtonElement, keyof Look, string][] = []
for (const [title, key, values, colors] of rows) {
  const row = document.createElement('div'), head = document.createElement('b'), options = document.createElement('div')
  row.className = 'row'; row.role = 'group'; row.ariaLabel = title; head.textContent = title; options.className = 'options'; row.append(head, options)
  for (const v of values) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.pick = `${key}:${v}`
    if (colors) { b.className = 'color'; b.style.background = colors[v]; b.ariaLabel = b.title = v } else b.textContent = v === 'none' ? 'nothing' : v
    b.onclick = () => change({ [key]: key === 'skin' ? Number(v) : v })
    options.append(b); buttons.push([b, key, v])
  }
  $('choices').append(row)
}

function say(text: string) { problem.textContent = text; problem.hidden = !text }
function valid() { try { return parseLook(writeLook(look)) } catch { return null } }
function change(part: Partial<Look>) {
  look = { ...look, ...part }; say('')
  if (Object.keys(part).some((k) => k !== 'name')) wear(look, clock())
  for (const [b, key, v] of buttons) b.ariaPressed = String(String(look[key]) === v)
  const ok = valid(); tag.textContent = look.name.trim() || 'your name'
  $('code').textContent = ok ? writeLook(ok) : 'Add a nickname to get your code'
  history.replaceState(null, '', ok ? '#' + encodeURIComponent(writeLook(ok)) : location.pathname + location.search)
}
function read() {
  if (location.hash.length < 2) return change(look)
  try { const l = parseLook(decodeURIComponent(location.hash.slice(1))); name.value = l.name; change(l) }
  catch (e) { change(look); say(e instanceof URIError ? 'This link is broken.' : (e as Error).message) }
}

name.oninput = () => change({ name: name.value })
$('random').onclick = () => { const one = <T>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)]; change(Object.fromEntries(rows.map(([, k, v]) => [k, k === 'skin' ? Number(one(v)) : one(v)]))) }
function needName() { const ok = valid(); if (!ok) { say('Add a nickname first: 1 to 12 letters or numbers.'); name.focus() } return ok }
async function copy(button: HTMLElement, text: string) {
  const old = button.textContent
  try { await navigator.clipboard.writeText(text); button.textContent = 'Copied'; setTimeout(() => (button.textContent = old), 1500) } catch { say('Your browser blocked copying. Select the text and copy it by hand.') }
}
$('copy').onclick = () => { const ok = needName(); if (ok) void copy($('copy'), writeLook(ok)) }
$('copyprompt').onclick = () => void copy($('copyprompt'), $('prompt').textContent!)
$('save').onclick = async () => {
  const ok = needName(); if (!ok) return
  const blob = await new Promise<Blob>(async (r) => (await makeCard(ok)).toBlob((b) => r(b!), 'image/png'))
  const file = new File([blob], `followland-${ok.name.replace(/\s+/g, '-')}.png`, { type: 'image/png' })
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }) } catch (e) { if ((e as Error).name !== 'AbortError') say('Saving did not work. Take a screenshot instead.') } return }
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
