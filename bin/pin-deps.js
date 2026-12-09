#!/usr/bin/env node
// bin/pin-deps.js — kunci versi dependency (tanpa ^ ~ latest *) + buat package-lock.json.
//
// Jalankan SEKALI di mesin yang punya internet (VPS / laptop), saat bot sedang jalan normal:
//   npm install            # kalau node_modules belum ada
//   npm run pin            # tulis versi persis yang TERPASANG ke package.json + buat package-lock.json
//   git add package.json package-lock.json   # simpan ke repo
// Deploy berikutnya cukup:  npm ci   (pasang persis sesuai lockfile, tidak pernah naik versi sendiri)
//
//   npm run pin -- --check   hanya periksa: exit 1 kalau masih ada versi mengambang / lockfile belum ada
//   npm run pin -- --dry     tampilkan perubahan tanpa menulis
'use strict'
const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')

const ROOT = path.join(__dirname, '..')
const PKG = path.join(ROOT, 'package.json')
const args = new Set(process.argv.slice(2))
const pkg = JSON.parse(fs.readFileSync(PKG, 'utf8'))
const SECTIONS = ['dependencies', 'optionalDependencies', 'devDependencies']
const EXACT = /^\d+\.\d+\.\d+(?:-[\w.]+)?$/
const aliasRe = /^npm:(.+)@(.+)$/

// spesifikasi sudah "terkunci"? versi persis, atau alias npm: dengan versi persis, atau URL git ber-commit
const pinned = (spec) => { const m = String(spec).match(aliasRe); const v = m ? m[2] : spec; return EXACT.test(v) || /#[0-9a-f]{7,40}$/.test(v) }

function installedVersion(name) {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules', ...name.split('/'), 'package.json'), 'utf8')).version } catch { return null }
}

const floating = []
for (const sec of SECTIONS) for (const [name, spec] of Object.entries(pkg[sec] || {})) if (!pinned(spec)) floating.push({ sec, name, spec })
const hasLock = fs.existsSync(path.join(ROOT, 'package-lock.json'))

if (args.has('--check')) {
  if (floating.length) { console.error(`✖ ${floating.length} dependency belum dikunci, contoh: ${floating.slice(0, 5).map((f) => `${f.name}@${f.spec}`).join(', ')}`) }
  if (!hasLock) console.error('✖ package-lock.json belum ada')
  if (!floating.length && hasLock) console.log('✔ semua dependency terkunci & lockfile ada')
  process.exit(floating.length || !hasLock ? 1 : 0)
}

if (!fs.existsSync(path.join(ROOT, 'node_modules'))) {
  console.error('node_modules belum ada. Jalankan "npm install" dulu (butuh internet), baru "npm run pin".')
  process.exit(2)
}

const changes = []
const missing = []
for (const { sec, name, spec } of floating) {
  const v = installedVersion(name)
  if (!v) { missing.push(`${name}@${spec}${sec === 'optionalDependencies' ? ' (opsional — memang boleh tidak terpasang)' : ''}`); continue }
  const m = String(spec).match(aliasRe)
  const next = m ? `npm:${m[1]}@${v}` : v // alias (mis. baileys fork) tetap alias, hanya versinya dikunci
  changes.push([name, spec, next])
  pkg[sec][name] = next
}
for (const [n, a, b] of changes) console.log(`  ${n.padEnd(34)} ${String(a).padEnd(32)} → ${b}`)
if (missing.length) console.log(`\n⚠ dilewati (tidak terpasang):\n  ${missing.join('\n  ')}`)
if (args.has('--dry')) { console.log(`\n(dry-run) ${changes.length} dependency akan dikunci`); process.exit(0) }

// versi persis juga jadi default untuk "npm install <paket>" berikutnya
const npmrc = path.join(ROOT, '.npmrc')
const rc = fs.existsSync(npmrc) ? fs.readFileSync(npmrc, 'utf8') : ''
if (!/^save-exact\s*=/m.test(rc)) fs.writeFileSync(npmrc, `${rc.replace(/\n*$/, '\n')}save-exact=true\n`)

fs.writeFileSync(PKG, JSON.stringify(pkg, null, 2) + '\n')
console.log(`\n✔ ${changes.length} dependency dikunci di package.json`)

const r = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['install', '--package-lock-only', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: ROOT, stdio: 'inherit' })
if (r.status !== 0) { console.error('✖ gagal membuat package-lock.json — pastikan internet aktif lalu ulangi "npm run pin"'); process.exit(r.status || 1) }
console.log('✔ package-lock.json dibuat. Simpan keduanya ke repo; deploy pakai "npm ci".')
