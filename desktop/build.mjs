// Packs the website into the app and makes the installers: npm run dist [-- mac|win]
// The website lives in its own private repository, checked out next to this one as ../plotter-web.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { build, Platform, Arch } from 'electron-builder'
const here = import.meta.dirname, site = join(here, '../../plotter-web'), out = join(here, 'out'), web = join(here, 'web'), art = join(here, 'art')
if (!existsSync(site)) throw new Error('the website is not checked out at ' + site)
const only = process.argv[2]

execFileSync('npm', ['run', '-s', 'build'], { cwd: site, stdio: ['ignore', 'ignore', 'inherit'] })
rmSync(web, { recursive: true, force: true }); rmSync(out, { recursive: true, force: true })
cpSync(join(site, 'dist'), web, { recursive: true })

// Licences of the open source packages inside the app.
const deps = Object.keys(JSON.parse(readFileSync(join(site, 'package.json'), 'utf8')).dependencies)
writeFileSync(join(web, 'THIRD-PARTY.txt'), deps.map((d) => { const dir = join(site, 'node_modules', d), f = readdirSync(dir).find((x) => /^licen[cs]e/i.test(x)); return `${d}\n${'='.repeat(d.length)}\n${f ? readFileSync(join(dir, f), 'utf8') : 'Licence: ' + JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).license}\n` }).join('\n\n'))

mkdirSync(art, { recursive: true })
// Electron's own notices. The Windows build keeps them by itself, the Mac build drops them.
for (const f of ['LICENSE', 'LICENSES.chromium.html']) copyFileSync(join(here, 'node_modules/electron/dist', f), join(art, f))
copyFileSync(join(site, 'src/data/fonts/LICENSES.md'), join(web, 'HANDWRITING-FONTS.txt'))
await import('./art.mjs')
const targets = new Map()
if (only !== 'win') targets.set(Platform.MAC, new Map([[Arch.arm64, ['dmg']], [Arch.x64, ['dmg']]]))
if (only !== 'mac') targets.set(Platform.WINDOWS, new Map([[Arch.x64, ['nsis']]]))
await build({ targets, publish: 'never', projectDir: here, config: {
  appId: 'app.loopscript.desktop', productName: 'Loopscript', copyright: `© ${new Date().getFullYear()} Loopscript`,
  directories: { output: out }, files: ['main.cjs', 'package.json'], extraResources: [{ from: web, to: 'web' }], electronLanguages: ['en', 'en-US'],
  fileAssociations: [{ ext: 'loophand', name: 'Loopscript handwriting', role: 'Editor' }],
  // No paid Apple certificate yet, so the Mac app carries a local ("ad hoc") signature. Apple Silicon needs at least that.
  mac: { extraResources: [{ from: art, to: '.', filter: ['LICENSE*'] }], icon: join(art, 'icon-mac.png'), category: 'public.app-category.graphics-design', identity: '-', hardenedRuntime: false, gatekeeperAssess: false, notarize: false, artifactName: 'Loopscript-mac-${arch}.${ext}' },
  dmg: { title: 'Loopscript', icon: join(art, 'icon-mac.png'), background: join(art, 'dmg.png'), window: { width: 640, height: 420 }, iconSize: 112, iconTextSize: 13, contents: [{ x: 176, y: 236, type: 'file' }, { x: 464, y: 236, type: 'link', path: '/Applications' }] },
  win: { icon: join(art, 'icon-win.png') },
  nsis: { oneClick: true, perMachine: false, createDesktopShortcut: true, createStartMenuShortcut: true, artifactName: 'Loopscript-windows.${ext}', deleteAppDataOnUninstall: false },
} })

// Only the Intel disk image is needed. Opening the loose Intel app on an Apple chip Mac makes macOS warn about it.
rmSync(join(out, 'mac'), { recursive: true, force: true })

// The npm installer travels with the release too, and checks what it downloads against this list.
const pkg = join(here, '../install')
execFileSync('npm', ['pack', '--silent', '--pack-destination', out], { cwd: pkg, stdio: ['ignore', 'ignore', 'inherit'] })
const tgz = readdirSync(out).find((f) => f.endsWith('.tgz')); copyFileSync(join(out, tgz), join(out, 'install.tgz')); rmSync(join(out, tgz))
const ship = readdirSync(out).filter((f) => /\.(dmg|exe)$/.test(f))
writeFileSync(join(out, 'SHA256SUMS.txt'), ship.map((f) => `${createHash('sha256').update(readFileSync(join(out, f))).digest('hex')}  ${f}\n`).join(''))
console.log(readFileSync(join(out, 'SHA256SUMS.txt'), 'utf8'))
