// Builds the page, serves it on this computer only, and opens it in the browser that is already installed.
import fs from 'node:fs'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'
import { build } from 'vite'

const root = path.resolve(import.meta.dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' }
function find() {
  const e = process.env, win = [e.PROGRAMFILES, e['PROGRAMFILES(X86)'], e.LOCALAPPDATA].filter(Boolean), app = (n) => `/Applications/${n}.app/Contents/MacOS/${n}`
  return [e.CHROME, ...['Google Chrome', 'Microsoft Edge', 'Chromium', 'Brave Browser'].map(app), ...win.flatMap((d) => ['Google/Chrome/Application/chrome.exe', 'Microsoft/Edge/Application/msedge.exe'].map((f) => path.join(d, f))),
    ...['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge'].flatMap((n) => ['/usr/bin/', '/usr/local/bin/', '/snap/bin/'].map((d) => d + n))].find((f) => f && fs.existsSync(f))
}

export async function start({ gpu = true } = {}) {
  const bin = find()
  if (!bin) throw new Error('No Chrome, Edge, Chromium or Brave found. Set CHROME to its path, or run "npm run dev" and use the page.')
  await build({ root, logLevel: 'error' })
  const dist = path.join(root, 'dist')
  const srv = http.createServer((q, r) => {
    const f = path.join(dist, path.normalize(decodeURIComponent(q.url.split('?')[0]))), file = f.endsWith(path.sep) ? f + 'index.html' : f
    if (!file.startsWith(dist) || !fs.existsSync(file)) { r.statusCode = q.url === '/favicon.ico' ? 204 : 404; return r.end() }
    r.setHeader('content-type', types[path.extname(file)] ?? 'application/octet-stream'); r.end(fs.readFileSync(file))
  }).listen(0, '127.0.0.1')
  await new Promise((r) => srv.once('listening', r))
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'followland-'))
  const chrome = spawn(bin, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), ...(gpu ? [] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
  const close = async () => { chrome.kill(); srv.close(); srv.closeAllConnections(); await new Promise((r) => setTimeout(r, 400)); fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }) }
  let port
  try { port = await new Promise((ok, no) => { let b = ''; chrome.stderr.on('data', (d) => { b += d; const m = b.match(/127\.0\.0\.1:(\d+)/); if (m) ok(m[1]) }); chrome.on('error', no); setTimeout(() => no(new Error('The browser did not start')), 30000).unref() }) } catch (e) { await close(); throw e }

  async function open(hash = '', [width, height, scale] = [390, 844, 2]) {
    const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(), ws = new WebSocket(tab.webSocketDebuggerUrl)
    await new Promise((r) => (ws.onopen = r))
    let id = 0; const waiting = new Map(), errors = new Set(), outside = new Set(), home = `http://127.0.0.1:${srv.address().port}/`
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data), p = m.params
      if (m.id) { waiting.get(m.id)(m); waiting.delete(m.id) }
      else if (m.method === 'Runtime.exceptionThrown') errors.add(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text)
      else if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.type)) errors.add(p.args.map((a) => a.value ?? a.description).join(' ').slice(0, 800))
      else if (m.method === 'Network.requestWillBeSent' && !/^(data|blob):/.test(p.request.url) && !p.request.url.startsWith(home)) outside.add(p.request.url)
    }
    const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
    const run = async (expression) => { const { result: r } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value }
    for (const d of ['Runtime', 'Page', 'Network']) await send(d + '.enable')
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: width < 600 })
    await send('Page.navigate', { url: home + (hash && '#' + encodeURIComponent(hash)) })
    for (let i = 0; !(await run('!!window.followland')); i++) { if (i > 150) throw new Error([...errors].join('\n') || 'The page did not start'); await new Promise((r) => setTimeout(r, 200)) }
    return { run, send, errors, outside, async photo(file) { const { result } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 90 }); fs.writeFileSync(file, Buffer.from(result.data, 'base64')) } }
  }
  return { open, close }
}
export const savePicture = (file, url) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')) }
