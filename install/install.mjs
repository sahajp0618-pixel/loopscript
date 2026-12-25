#!/usr/bin/env node
// Installs the Loopscript app: downloads the newest release, checks it, and puts it where apps go.
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { accessSync, constants, createWriteStream, existsSync, mkdirSync, mkdtempSync, renameSync, rmSync } from 'node:fs'
import http from 'node:http'
import https from 'node:https'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { Transform } from 'node:stream'
import { text } from 'node:stream/consumers'
import { pipeline } from 'node:stream/promises'

const FROM = process.env.LOOPSCRIPT_FROM ?? 'https://github.com/sahajp0618-pixel/loopscript/releases/latest/download'
const say = (t) => console.log(t)
class Problem extends Error {}

// Node's own fetch can crash on large downloads (Node 24), so this uses the plain client.
function open(url, hops = 5) {
  return new Promise((resolve, reject) => {
    const request = (url.startsWith('https:') ? https : http).get(url, { headers: { 'user-agent': 'loopscript-install' } }, (r) => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && hops) { r.resume(); resolve(open(new URL(r.headers.location, url).href, hops - 1)) } else resolve(r)
    })
    request.setTimeout(30000, () => request.destroy(new Error('timed out')))
    request.on('error', reject)
  })
}
async function get(name) {
  const r = await open(`${FROM}/${name}`).catch(() => { throw new Problem('Could not reach GitHub. Check your internet connection and try again.') })
  if (r.statusCode !== 200) { r.resume(); throw new Problem(`Could not download ${name} (${r.statusCode}). Try again in a few minutes.`) }
  return r
}
async function download(name, dir) {
  const wanted = (await text(await get('SHA256SUMS.txt'))).split('\n').map((l) => l.trim().split(/\s+/)).find(([, f]) => f === name)?.[0]
  if (!wanted) throw new Problem(`${name} is not part of the newest release.`)
  const r = await get(name), size = Number(r.headers['content-length']) || 0, hash = createHash('sha256'), file = join(dir, name)
  let done = 0, shown = -1
  const meter = new Transform({ transform(chunk, _e, next) {
    hash.update(chunk); done += chunk.length
    const pct = size ? Math.floor((done / size) * 100) : -1
    if (process.stdout.isTTY && pct !== shown) { shown = pct; process.stdout.write(`\rDownloading Loopscript  ${pct}%`) }
    next(null, chunk)
  } })
  if (!process.stdout.isTTY) say('Downloading Loopscript')
  await pipeline(r, meter, createWriteStream(file)).catch(() => { throw new Problem('The download was cut off. Run the same command again.') })
  if (process.stdout.isTTY) process.stdout.write('\n')
  if (hash.digest('hex') !== wanted) throw new Problem('The download does not match the release, so nothing was installed. Run the same command again.')
  return file
}

async function mac(dir) {
  // An Intel copy of Node on an Apple Silicon Mac says x64, so ask the Mac itself.
  const arm = spawnSync('sysctl', ['-n', 'hw.optional.arm64'], { encoding: 'utf8' }).stdout?.trim() === '1'
  if (spawnSync('pgrep', ['-x', 'Loopscript']).status === 0) throw new Problem('Loopscript is open. Quit it first, then run the same command again.')
  const image = await download(`Loopscript-mac-${arm ? 'arm64' : 'x64'}.dmg`, dir), mount = join(dir, 'disk')
  let apps = '/Applications'
  try { accessSync(apps, constants.W_OK) } catch { apps = join(homedir(), 'Applications'); mkdirSync(apps, { recursive: true }) }
  const to = join(apps, 'Loopscript.app'), fresh = join(apps, `.Loopscript-${process.pid}.app`), old = join(dir, 'old.app')
  execFileSync('hdiutil', ['attach', image, '-nobrowse', '-readonly', '-quiet', '-mountpoint', mount])
  try {
    execFileSync('ditto', [join(mount, 'Loopscript.app'), fresh])
    execFileSync('codesign', ['--verify', '--deep', '--strict', fresh], { stdio: 'ignore' })
    // The old copy is only taken away once the new one is complete.
    const had = existsSync(to)
    if (had) execFileSync('mv', [to, old])
    try { renameSync(fresh, to) } catch (e) { if (had) execFileSync('mv', [old, to]); throw e }
  } finally { rmSync(fresh, { recursive: true, force: true }); spawnSync('hdiutil', ['detach', mount, '-quiet', '-force']) }
  say(`Installed: ${to}`)
  say('By using Loopscript you agree to its terms: https://loopscript-one.vercel.app/#/terms')
  if (!process.env.CI) spawnSync('open', [to])
}

async function windows(dir) {
  if (process.arch === 'ia32') throw new Problem('Loopscript needs 64-bit Windows.')
  const running = spawnSync('tasklist', ['/FI', 'IMAGENAME eq Loopscript.exe', '/NH'], { encoding: 'utf8' }).stdout ?? ''
  if (running.includes('Loopscript.exe')) throw new Problem('Loopscript is open. Close it first, then run the same command again.')
  const setup = await download('Loopscript-windows.exe', dir)
  say('Installing')
  execFileSync(setup, ['/S'])
  const to = join(process.env.LOCALAPPDATA, 'Programs', 'loopscript', 'Loopscript.exe')
  if (!existsSync(to)) throw new Problem('The installer did not finish. Download it from github.com/sahajp0618-pixel/loopscript/releases and run it by hand.')
  say(`Installed: ${to}`)
  say('By using Loopscript you agree to its terms: https://loopscript-one.vercel.app/#/terms')
  say('You will find Loopscript in the Start menu.')
  if (!process.env.CI) spawn(to, { detached: true, stdio: 'ignore' }).unref()
}

const dir = mkdtempSync(join(tmpdir(), 'loopscript-'))
try {
  if (process.platform === 'darwin') await mac(dir)
  else if (process.platform === 'win32') await windows(dir)
  else throw new Problem('Loopscript runs on Mac and Windows.')
} catch (e) {
  console.error(e instanceof Problem ? e.message : `Something went wrong: ${e.message}`)
  process.exitCode = 1
} finally {
  // Antivirus can hold on to the download for a moment. It sits in the temporary folder, so leaving it is harmless.
  try { rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }) } catch {}
}
