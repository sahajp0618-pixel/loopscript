// Walks through the real app and takes the installation guide's screenshots, with the place of everything the arrows point at.
// node guide/shots.mjs <folder for the pictures> <photo of a handwritten paragraph>
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const [out, photo] = process.argv.slice(2), here = import.meta.dirname, W = 1280, H = 800, marks = {}
const home = mkdtempSync(join(tmpdir(), 'loopscript-shots-')), port = 9417
const app = spawn(join(here, '../node_modules/.bin/electron'), ['.', `--remote-debugging-port=${port}`, `--user-data-dir=${home}`, '--mute-audio'], { cwd: join(here, '..'), stdio: 'ignore' })
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
let failed = 0
try {
  let page
  for (let i = 0; i < 60 && !page; i++) { await wait(250); page = (await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).catch(() => [])).find((t) => t.url.startsWith('app:')) }
  const ws = new WebSocket(page.webSocketDebuggerUrl), open = new Map(), errors = []
  await new Promise((r) => { ws.onopen = r })
  let id = 0
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { open.get(m.id)(m); open.delete(m.id) } else if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text); else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(JSON.stringify(m.params.args.map((a) => a.value ?? a.description))) }
  const cdp = (method, params = {}) => new Promise((r) => { open.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
  const js = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(expression.slice(0, 80) + ' ' + r.result.exceptionDetails.exception?.description); return r.result.result.value }
  const until = async (code, what = code) => { for (let i = 0; i < 160; i++) { if (await js(code)) return; await wait(250) } failed++; throw new Error('never happened: ' + what) }
  await cdp('Runtime.enable'); await cdp('DOM.enable'); await cdp('Page.enable')
  await cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1.5, mobile: false })
  await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] })
  await js(`window.find1 = (sel, text) => [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length && (!text || e.textContent.trim().startsWith(text)))`)
  const shot = async (name, spots) => {
    await wait(900)
    marks[name] = []
    for (const [sel, text] of spots) { const r = await js(`(() => { const e = find1(${JSON.stringify(sel)}, ${JSON.stringify(text ?? '')}); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height] })()`); if (!r) { failed++; console.log('MISSING', name, sel, text) } marks[name].push(r) }
    writeFileSync(join(out, name + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'))
  }
  const click = (sel, text) => js(`find1(${JSON.stringify(sel)}, ${JSON.stringify(text)}).click()`)
  const go = async (to, seen) => { await js(`location.hash = ${JSON.stringify(to)}`); await until(`document.body.innerText.includes(${JSON.stringify(seen)})`) }

  await until(`!!document.querySelector('dialog[open]')`, 'the agreement')
  await shot('app-1-agree', [['button', 'I agree']])
  await go('#/safety', 'Read this before you build')          // can be read before agreeing
  if (await js(`!!document.querySelector('dialog[open]')`)) { failed++; console.log('AGREEMENT COVERS THE GUIDE') }
  await go('#/studio', 'Before you start')                     // and is asked again
  await click('button', 'I agree')
  await until(`!document.querySelector('dialog[open]') && localStorage.getItem('loopscript.terms')`)

  await go('#/setup/check', 'Practise without a printer'); await js(`window.scrollTo(0, 250)`)
  await shot('app-2-practice', [['header nav a', 'Setup'], ['nav[aria-label="Setup steps"] a', '5Check'], ['button', 'Practise without']])

  await go('#/handwriting', 'Copy this paragraph by hand'); await js(`window.scrollTo(0, document.querySelector('#copy').getBoundingClientRect().top + scrollY - 90)`)
  await shot('app-3-photo', [['header nav a', 'Handwriting'], ['blockquote'], ['button', 'Choose a photo']])
  const { result: { root } } = await cdp('DOM.getDocument'), { result: { nodeId } } = await cdp('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[type=file]' })
  await cdp('DOM.setFileInputFiles', { nodeId, files: [photo] })
  await until(`!!find1('button', 'Learn my handwriting')`, 'the photo'); await wait(600)
  const t = Date.now(); await click('button', 'Learn my handwriting')
  await until(`!!find1('button', 'Use it on my card')`, 'the handwriting'); console.log('read in', ((Date.now() - t) / 1000).toFixed(1), 's;', await js(`document.body.innerText.match(/\\d+ letters learned/)?.[0]`))
  await js(`window.scrollTo(0, find1('h2', 'This is you').getBoundingClientRect().top + scrollY - 100)`)
  await shot('app-4-use', [['button', 'Use it on my card']])
  await click('button', 'Use it on my card'); await until(`location.hash === '#/studio' && !!find1('button', 'Write cards')`, 'the Studio'); await wait(1500)
  await js(`(() => { const e = find1('[data-layer], li', 'Message') ?? find1('span, p, div', 'Message'); e.id = 'layer'; const o = { bubbles: true, button: 0, pointerId: 1 }; const t = [...e.querySelectorAll('*')].find((x) => x.textContent.trim() === 'Message') ?? e; for (const k of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) t.dispatchEvent(new (k.startsWith('p') ? PointerEvent : MouseEvent)(k, o)) })()`); await until(`!!find1('textarea')`, 'the words to edit')
  await shot('app-5-studio', [['#layer'], ['textarea'], ['button', 'Write cards']])
  const doc = await js(`JSON.stringify(localStorage).includes('own:')`); console.log('card uses the handwriting', doc); if (!doc) failed++
  await click('button', 'Write cards'); await wait(1500)
  console.log('job:', await js(`document.body.innerText.match(/Download G-code/)?.[0] ?? 'NO G-CODE BUTTON'`))
  for (const [p, seen] of [['terms', 'No warranty'], ['privacy', 'never uploaded'], ['licenses', 'Open source software, in full'], ['install', 'orange arrows']]) await go('#/' + p, seen)
  console.log('errors', errors)
  if (errors.length) failed++
  ws.close()
} catch (e) { failed++; console.log(e.message) } finally { app.kill(); await wait(500); rmSync(home, { recursive: true, force: true }); writeFileSync(join(out, 'marks.json'), JSON.stringify(marks)) }
console.log(failed ? `${failed} PROBLEMS` : 'all good'); process.exit(failed ? 1 : 0)
