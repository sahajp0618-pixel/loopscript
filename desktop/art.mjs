// Draws the app icons and the Mac installer window with headless Chrome, from the website's own mark and font.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const here = import.meta.dirname, site = join(here, '../../plotter-web'), art = join(here, 'art')
mkdirSync(art, { recursive: true })
const svg = readFileSync(join(site, 'public/brand/mark.svg'), 'utf8'), inner = svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>'))
// Icons sit on yellow in light and dark mode alike, so they keep the light colours.
const mark = inner.replace(/@media.*?}}/s, '')
const view = /viewBox="([^"]+)"/.exec(svg)[1]
const font = (f) => `data:font/woff2;base64,${readFileSync(join(site, 'node_modules/@fontsource-variable', f)).toString('base64')}`
function draw(name, w, h, scale, body) {
  const dir = mkdtempSync(join(tmpdir(), 'ls-art-'))
  writeFileSync(join(dir, 'a.html'), `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:D;src:url(${font('ysabeau-office/files/ysabeau-office-latin-wght-normal.woff2')});font-weight:100 900}*{margin:0;box-sizing:border-box}html,body{width:${w}px;height:${h}px;background:transparent;overflow:hidden}</style>${body}`)
  execFileSync(process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--user-data-dir=${join(dir, 'p')}`, '--default-background-color=00000000', '--hide-scrollbars', `--force-device-scale-factor=${scale}`, `--window-size=${w},${h}`, `--screenshot=${join(art, name)}`, `file://${join(dir, 'a.html')}`], { stdio: 'ignore', timeout: 60000 })
  rmSync(dir, { recursive: true, force: true })
}
const icon = (inset, radius) => `<div style="position:absolute;inset:${inset}px;border-radius:${radius}px;background:#FFD02E;display:grid;place-items:center"><svg viewBox="${view}" fill="none" style="width:82%;overflow:visible">${mark}</svg></div>`
draw('icon-mac.png', 1024, 1024, 1, icon(100, 185))
draw('icon-win.png', 1024, 1024, 1, icon(24, 190))
const dmg = `<div style="width:640px;height:420px;background:#FFFDF6;font-family:D;color:#10131C;text-align:center;padding-top:44px"><div style="font-size:33px;font-weight:500;letter-spacing:-.01em">Drag Loopscript into Applications</div>
<svg width="640" height="420" style="position:absolute;inset:0"><path d="M262 238C286 216 300 256 320 236S352 222 372 236" fill="none" stroke="#2438D6" stroke-width="4" stroke-linecap="round"/><path d="M362 225l12 12-15 8" fill="none" stroke="#2438D6" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>`
draw('dmg.png', 640, 420, 1, dmg)
draw('dmg@2x.png', 640, 420, 2, dmg)
