// Loopscript as an app: the Loopscript website, packed in, with access to the printer's USB port. Works offline.
const { app, BrowserWindow, Menu, dialog, powerSaveBlocker, protocol, session, shell } = require('electron')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFile, execFileSync } = require('node:child_process')
const { Readable } = require('node:stream')

const REPO = 'https://github.com/sahajp0618-pixel/loopscript'
const HOME = 'app://loopscript/index.html'
const WEB = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.join(__dirname, 'web')
const selfTest = process.argv.find((a) => a.startsWith('--self-test='))?.slice(12)

const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', woff2: 'font/woff2', woff: 'font/woff', glb: 'model/gltf-binary', wasm: 'application/wasm', mp4: 'video/mp4', pdf: 'application/pdf', zip: 'application/zip' }
// Everything the app shows is inside it. It never needs the internet.
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'"

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }])
if (selfTest) app.setPath('userData', fs.mkdtempSync(path.join(app.getPath('temp'), 'loopscript-test-')))
else if (!app.requestSingleInstanceLock()) app.exit()

/** The file behind an app:// address, or null if it is not one of ours. */
function fileFor(url) {
  const u = new URL(url)
  if (u.protocol !== 'app:' || u.host !== 'loopscript') return null
  const file = path.join(WEB, path.normalize(decodeURIComponent(u.pathname)))
  if (!file.startsWith(WEB + path.sep)) return null
  return fs.existsSync(file) && fs.statSync(file).isFile() ? file : null
}
/** iPhone photos (HEIC) and PDF pages, turned into a PNG with the tools every Mac has. The copies are deleted straight away. */
async function convert(request) {
  if (process.platform !== 'darwin') return new Response(null, { status: 415 })
  const body = Buffer.from(await request.arrayBuffer()), pdf = body.subarray(0, 5).toString('latin1') === '%PDF-', heic = body.subarray(4, 8).toString('latin1') === 'ftyp'
  if ((!pdf && !heic) || body.length > 80e6) return new Response(null, { status: 415 })
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'loopscript-')), from = path.join(dir, pdf ? 'page.pdf' : 'photo.heic'), to = path.join(dir, pdf ? 'page.pdf.png' : 'photo.png')
  try {
    fs.writeFileSync(from, body)
    const [tool, args] = pdf ? ['/usr/bin/qlmanage', ['-t', '-s', '2600', '-o', dir, from]] : ['/usr/bin/sips', ['-s', 'format', 'png', from, '--out', to]]
    await new Promise((ok) => execFile(tool, args, { timeout: 30000 }, ok))
    return fs.existsSync(to) ? new Response(fs.readFileSync(to), { headers: { 'content-type': 'image/png' } }) : new Response(null, { status: 415 })
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
}
function serve(request) {
  if (request.method === 'POST') return new URL(request.url).pathname === '/convert' ? convert(request) : new Response(null, { status: 405 })
  const file = fileFor(request.url)
  if (!file) return new Response('Not found', { status: 404 })
  const size = fs.statSync(file).size
  const headers = { 'content-type': TYPES[path.extname(file).slice(1)] ?? 'application/octet-stream', 'accept-ranges': 'bytes', 'content-security-policy': CSP }
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range') ?? '')
  const from = range ? Number(range[1]) : 0, to = range?.[2] ? Math.min(Number(range[2]), size - 1) : size - 1
  if (from > to && size) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } })
  if (range) headers['content-range'] = `bytes ${from}-${to}/${size}`
  headers['content-length'] = String(size ? to - from + 1 : 0)
  return new Response(size ? Readable.toWeb(fs.createReadStream(file, { start: from, end: to })) : null, { status: range ? 206 : 200, headers })
}

/** What went wrong, on this computer only. It never grows past a few pages. */
function note(what, error) {
  try {
    const file = path.join(app.getPath('userData'), 'problems.log')
    if (fs.existsSync(file) && fs.statSync(file).size > 200e3) fs.rmSync(file)
    fs.appendFileSync(file, `${new Date().toISOString()} ${app.getVersion()} ${what} ${error?.stack ?? error ?? ''}\n`)
  } catch { /* a full disk must not cause a second problem */ }
}
// One failed action must not take the whole app down.
process.on('uncaughtException', (e) => note('error', e))
process.on('unhandledRejection', (e) => note('error', e))

let win = null
const go = (page) => { if (!win) void open(page); else win.webContents.executeJavaScript(`location.hash = ${JSON.stringify('#' + page)}`).catch((e) => note('go', e)) }

/** While a cable is in use, keep the computer awake and the page at full speed, also when its window is hidden. */
let awake = null
const inUse = () => win ? win.webContents.executeJavaScript('window.loopscriptBusy?.() ?? false').catch(() => false) : Promise.resolve(false)
function stayAwake() {
  if (awake || !win) return
  const page = win.webContents, blocker = powerSaveBlocker.start('prevent-app-suspension'), since = Date.now()
  page.setBackgroundThrottling(false)
  const timer = setInterval(async () => {
    if (!page.isDestroyed() && page === win?.webContents && (await inUse() || Date.now() - since < 20000)) return
    clearInterval(timer)
    powerSaveBlocker.stop(blocker)
    if (!page.isDestroyed()) page.setBackgroundThrottling(true)
    awake = null
  }, 5000)
  awake = blocker
}

/** The page can crash or hang, for example when memory runs out. Work is saved as you go, so load it again. */
let crashes = []
function recover(w) {
  const { webContents } = w
  webContents.on('render-process-gone', (_e, { reason }) => {
    if (reason === 'clean-exit') return
    note('page stopped', reason)
    crashes = [...crashes.filter((t) => Date.now() - t < 60000), Date.now()]
    if (w.isDestroyed()) return
    if (crashes.length < 3) { webContents.reload(); return }
    dialog.showMessageBox(w, { type: 'warning', message: 'Loopscript keeps stopping', detail: 'Your saved work is still there. Try again, or restart your computer if it keeps happening.', buttons: ['Try Again', 'Quit'], defaultId: 0, cancelId: 1 })
      .then(({ response }) => { crashes = []; if (response) app.quit(); else if (!w.isDestroyed()) webContents.reload() }).catch((e) => note('dialog', e))
  })
  let asking = null
  w.on('unresponsive', () => {
    if (asking) return
    note('page hangs')
    asking = new AbortController()
    dialog.showMessageBox(w, { type: 'warning', message: 'Loopscript is not answering', detail: 'It may only need a moment. If it is writing to your printer, wait.', buttons: ['Wait', 'Start Again'], defaultId: 0, cancelId: 0, signal: asking.signal })
      .then(({ response }) => { asking = null; if (response && !w.isDestroyed()) webContents.forcefullyCrashRenderer() }).catch(() => { asking = null })
  })
  w.on('responsive', () => asking?.abort())
  // The page holds on to its window while it writes to a board. Say so, instead of not reacting.
  webContents.on('will-prevent-unload', (e) => {
    const answer = selfTest ? 0 : dialog.showMessageBoxSync(w, { type: 'warning', message: 'Loopscript is still working on your board', detail: 'If you stop now, the board may not start until you install again.', buttons: ['Keep Going', 'Stop Anyway'], defaultId: 0, cancelId: 0 })
    if (answer === 1) e.preventDefault()
  })
}

/** Open a handwriting file (.loophand) that was double-clicked or dropped on the app. */
let waiting = null
const handIn = (args) => args.slice(1).find((a) => /\.loophand$/i.test(a) && fs.existsSync(a))
async function openHand(file) {
  if (!app.isReady()) { waiting = file; return }
  let text
  try { if (fs.statSync(file).size > 20e6) return; text = fs.readFileSync(file, 'utf8') } catch { return }
  if (!win) await open('/handwriting'); else go('/handwriting')
  await win?.webContents.executeJavaScript(`window.loopscriptFile = ${JSON.stringify(text)}; window.dispatchEvent(new Event('loopscript:file'))`)
}

function setUpPrinterAccess(ses) {
  const ours = (origin) => origin === 'app://loopscript' || origin === 'app://loopscript/'
  const allowed = new Set(['serial', 'clipboard-sanitized-write', 'fullscreen'])
  ses.setPermissionCheckHandler((_c, permission, origin) => ours(origin) && allowed.has(permission))
  ses.setPermissionRequestHandler((_c, permission, done, details) => done(allowed.has(permission) && details.requestingUrl.startsWith('app://loopscript/')))
  ses.setDevicePermissionHandler(({ deviceType, origin }) => deviceType === 'serial' && ours(origin))
  // The page says what it is about to talk to. It checks the chip at the other end before it writes anything.
  const kind = (p) => /^(2341|2a03|9025|10755)$/i.test(String(p.vendorId)) ? 'Arduino' : p.displayName || 'USB device'
  ses.on('select-serial-port', async (event, ports, contents, choose) => {
    event.preventDefault()
    const usb = ports.filter((p) => p.vendorId) // leaves out Bluetooth and built-in ports
    const arduino = await contents.executeJavaScript('window.loopscriptPort').catch(() => '') === 'arduino', name = arduino ? 'Arduino' : 'printer'
    if (!usb.length) {
      choose('')
      await dialog.showMessageBox(win, { type: 'info', message: `No ${name} found`, detail: arduino ? 'Plug the Arduino into this computer with its USB cable, then press the button again. If it still does not show up, try another cable. Many only carry power.' : 'Turn the printer on and plug in its USB cable, then press the button again. If it still does not show up, try another cable. Many only carry power.' })
      return
    }
    if (usb.length === 1) { stayAwake(); choose(usb[0].portId); return }
    const { response } = await dialog.showMessageBox(win, { type: 'question', message: `Which one is the ${name}?`, detail: 'A printer and a copy of an Arduino can have the same name here. If you are not sure, unplug the other one and press the button again.', buttons: [...usb.map((p) => `${kind(p)} (${p.portName})`), 'Cancel'], cancelId: usb.length, noLink: true })
    if (usb[response]) stayAwake()
    choose(usb[response]?.portId ?? '')
  })
}

function open(page = '/studio') {
  win = new BrowserWindow({ width: 1360, height: 880, minWidth: 420, minHeight: 560, show: !selfTest, title: 'Loopscript', backgroundColor: '#FFFFFF', autoHideMenuBar: false, webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: false } })
  recover(win)
  win.on('closed', () => { win = null })
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url)
    else { const file = url.startsWith('app:') ? fileFor(url) : null; if (file?.endsWith('.pdf')) void shell.openPath(file) }
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (e) => { if (!e.url.startsWith(HOME)) { e.preventDefault(); if (e.url.startsWith('https://')) void shell.openExternal(e.url) } })
  return win.loadURL(`${HOME}#${page}`)
}

/** The Intel app on an Apple chip Mac works for now, but macOS warns that it will stop opening. Offer the right one. */
async function checkChip() {
  if (process.platform !== 'darwin' || !app.runningUnderARM64Translation) return
  const { response } = await dialog.showMessageBox({ type: 'info', message: 'Get Loopscript for your Mac', detail: 'This copy is made for Intel Macs, and yours has an Apple chip. It will stop opening in a future macOS.\n\nDownload the Apple chip version, quit Loopscript, and drag the new one into Applications to replace this one. Your saved work stays.', buttons: ['Download', 'Not Now'], defaultId: 0, cancelId: 1 })
  if (response === 0) await shell.openExternal(REPO + '/releases/latest/download/Loopscript-mac-arm64.dmg')
}

/** Opened from the download? Move into Applications and start again from there. True when the move is under way. */
function settleIn() {
  if (process.platform !== 'darwin' || !app.isPackaged || app.runningUnderARM64Translation || app.isInApplicationsFolder()) return false
  const conflictHandler = () => {
    // An old download never replaces a newer copy.
    try {
      const there = execFileSync('/usr/bin/plutil', ['-extract', 'CFBundleShortVersionString', 'raw', '/Applications/Loopscript.app/Contents/Info.plist'], { encoding: 'utf8' }).trim()
      return there.localeCompare(app.getVersion(), 'en', { numeric: true }) <= 0
    } catch { return true }
  }
  try { return app.moveToApplicationsFolder({ conflictHandler }) } catch { return false } // it still works from where it is
}

/** Undo and Redo go to the Studio's own history first, and to the text field when the page leaves them alone. */
async function history(redo) {
  if (!win) return
  const mac = process.platform === 'darwin', { webContents } = win
  const taken = await webContents.executeJavaScript(`!(document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent('keydown', { key: 'z', code: 'KeyZ', metaKey: ${mac}, ctrlKey: ${!mac}, shiftKey: ${redo}, bubbles: true, cancelable: true }))`)
  if (!taken) redo ? webContents.redo() : webContents.undo()
}

function buildMenu() {
  const mac = process.platform === 'darwin'
  const pages = [['Studio', '/studio'], ['Your Handwriting', '/handwriting'], ['Machine', '/machine'], ['Pen Mounts', '/pens'], ['Printers', '/printers'], ['Printer Setup', '/setup'], ['Build Guide', '/build'], ['About the Machine', '/']]
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{ role: 'appMenu' }] : [{ label: 'File', submenu: [{ role: 'quit' }] }]),
    { label: 'Edit', submenu: [{ label: 'Undo', accelerator: 'CmdOrCtrl+Z', click: () => void history(false) }, { label: 'Redo', accelerator: 'CmdOrCtrl+Shift+Z', click: () => void history(true) }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'delete' }, { role: 'selectAll' }] },
    { label: 'Go', submenu: pages.map(([label, to], i) => ({ label, accelerator: `CmdOrCtrl+${i + 1}`, click: () => go(to) })) },
    { label: 'View', submenu: [{ role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' },
    { role: 'help', submenu: [{ label: 'Installation Guide', click: () => go('/install') }, { label: 'Safety Guide', click: () => go('/safety') }, { type: 'separator' }, { label: 'Terms of Use', click: () => go('/terms') }, { label: 'Privacy Policy', click: () => go('/privacy') }, { label: 'Licenses', click: () => go('/licenses') }, { type: 'separator' }, { label: 'Loopscript Help', click: () => void shell.openExternal(REPO + '#readme') }, { label: 'Get the Latest Version', click: () => void shell.openExternal(REPO + '/releases/latest') }] },
  ]))
}

/** Loopscript --self-test=result.json opens every page unseen, tries practice mode and the downloads, and writes down what happened. */
async function runSelfTest() {
  const result = { version: app.getVersion(), platform: process.platform, arch: process.arch, pages: {}, errors: [] }
  const js = (code) => win.webContents.executeJavaScript(code)
  const wait = (ms) => new Promise((r) => setTimeout(r, ms))
  const until = async (code) => { for (let i = 0; i < 80; i++) { if (await js(code).catch(() => false)) return true; await wait(250) } return false }
  try {
    const loaded = open('/setup/check')
    win.webContents.on('console-message', (e) => { if (e.level === 'error') result.errors.push(e.message) })
    await loaded
    result.pages.setup = await until(`!!document.querySelector('h1')`)
    result.serial = await js(`'serial' in navigator && 'setSignals' in SerialPort.prototype`)
    result.font = await js(`document.fonts.ready.then(() => document.fonts.check('500 40px "Ysabeau Office Variable"'))`)
    result.agreement = await until(`!!document.querySelector('dialog[open]')`)
    await js(`[...document.querySelectorAll('dialog button')].find((b) => b.textContent === 'I agree').click()`)
    result.agreement &&= await until(`!document.querySelector('dialog[open]')`)
    await js(`[...document.querySelectorAll('button')].find((b) => /Practi[sc]e/.test(b.textContent)).click()`)
    result.practice = await until(`document.body.innerText.includes('Pretend printer: Ready')`)
    for (const [name, to, want] of [['studio', '/studio', 'Write cards'], ['handwriting', '/handwriting', 'your own handwriting'], ['pens', '/pens', 'your exact pen'], ['printers', '/printers', 'Ender 3'], ['build', '/build', 'Build the machine'], ['home', '/', 'endless loop'], ['install', '/install', 'orange arrows'], ['safety', '/safety', 'wall voltage'], ['terms', '/terms', 'No warranty'], ['privacy', '/privacy', 'never uploaded'], ['licenses', '/licenses', 'Open source software, in full']]) { go(to); result.pages[name] = await until(`document.body.innerText.replace(/\\s+/g, ' ').includes(${JSON.stringify(want)})`) }
    go('/machine'); result.pages.machine = await until(`!!document.querySelector('canvas')`)
    result.files = await js(`Promise.all(['loopscript-422.bin','loopscript-427.bin','loopscript-114.bin','boot-114.bin','helper-uno.bin','loopscript-setup-guide.pdf','LICENSE.txt'].map((f) => fetch('./downloads/firmware/' + f).then((r) => r.ok && r.arrayBuffer()).then((b) => b.byteLength)))`)
    // the page crashes, and comes back with what was saved
    await js(`localStorage.setItem('loopscript.test', 'kept')`); await wait(1500)
    win.webContents.forcefullyCrashRenderer(); await wait(1500)
    result.recovered = await until(`!!document.querySelector('h1, canvas') && localStorage.getItem('loopscript.test') === 'kept'`)
    stayAwake(); result.awake = powerSaveBlocker.isStarted(awake)
    result.outside = await js(`fetch('app://loopscript/..%2f..%2fpackage.json').then((r) => r.status)`)
  } catch (e) { result.errors.push(String(e)) }
  result.ok = Object.values(result.pages).every(Boolean) && Object.keys(result.pages).length === 13 && result.agreement === true && result.serial === true && result.font === true && result.practice === true && result.recovered === true && result.awake === true && result.files?.every((n) => n > 500) === true && result.outside === 404 && !result.errors.length
  fs.writeFileSync(selfTest, JSON.stringify(result, null, 2))
  app.exit(result.ok ? 0 : 1)
}

app.on('second-instance', (_e, args) => { const file = handIn(args); if (win) { if (win.isMinimized()) win.restore(); win.focus() } if (file) void openHand(file); else if (!win) void open() })
app.on('open-file', (e, file) => { e.preventDefault(); void openHand(file) })
app.on('activate', () => { if (!win && app.isReady()) void open() })
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
app.whenReady().then(() => {
  protocol.handle('app', async (request) => {
    try { return await serve(request) } catch (e) { note('file', e); return new Response('Not found', { status: 404 }) }
  })
  app.on('child-process-gone', (_e, d) => { if (d.reason !== 'clean-exit') note(`${d.type} stopped`, d.reason) }) // Chromium starts these again by itself
  setUpPrinterAccess(session.defaultSession)
  buildMenu()
  const file = waiting ?? handIn(process.argv)
  if (selfTest) void runSelfTest(); else if (file || !settleIn()) { void (file ? openHand(file) : open()); checkChip().catch((e) => note('chip', e)) }
})
