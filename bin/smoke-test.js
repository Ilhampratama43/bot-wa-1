#!/usr/bin/env node
// bin/smoke-test.js — muat SEMUA plugin tanpa menyambung ke WhatsApp dan tandai yang gagal. Jalankan sebelum deploy:
//   npm run smoke              pemeriksaan penuh (butuh `npm ci` sudah jalan)
//   npm run smoke -- --syntax  hanya sintaks + dependensi (tanpa node_modules)
//   npm run smoke -- --json    keluaran JSON (untuk CI)
// Yang dicek: (1) sintaks tiap file  (2) plugin berhasil dimuat & punya run+command  (3) command yang bentrok antar file
//             (4) modul npm yang di-require tapi tidak ada di package.json  (5) file require relatif yang hilang
// Exit code 1 kalau ada kegagalan (cocok dipakai sebagai gerbang deploy).
'use strict'
const fs = require('fs')
const path = require('path')
const Module = require('module')
const { execFileSync } = require('child_process')

const ROOT = path.join(__dirname, '..')
const args = new Set(process.argv.slice(2))
const SYNTAX_ONLY = args.has('--syntax')
const AS_JSON = args.has('--json')
process.chdir(ROOT)

const C = process.stdout.isTTY && !AS_JSON ? { r: '\x1b[31m', g: '\x1b[32m', y: '\x1b[33m', d: '\x1b[90m', b: '\x1b[1m', x: '\x1b[0m' } : { r: '', g: '', y: '', d: '', b: '', x: '' }
const walk = (dir, accept) => {
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue
    const full = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...walk(full, accept))
    else if (accept(e.name)) out.push(full)
  }
  return out
}
const rel = (f) => path.relative(ROOT, f)
function SECTIONS_FOR_PIN() { return ['dependencies', 'optionalDependencies', 'devDependencies'].flatMap((k) => Object.entries(JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))[k] || {})) }
const report = { syntax: [], load: [], dupes: [], missingDeps: [], missingFiles: [], plugins: 0, commands: 0 }

// ---- 1) sintaks ----
const jsFiles = [...walk(path.join(ROOT, 'plugins'), (n) => /\.(js|cjs|mjs)$/.test(n)), ...walk(path.join(ROOT, 'lib'), (n) => /\.(js|cjs|mjs)$/.test(n)), path.join(ROOT, 'index.js'), path.join(ROOT, 'config.js'), path.join(ROOT, 'settings.js')].filter((f) => fs.existsSync(f))
const esmRe = /^[ \t]*(?:import\s*(?:[\w$*{'"]|\s)|export\s+(?:default\b|\{|\*|async\b|function\b|class\b|const\b|let\b|var\b))/m
for (const f of jsFiles) {
  const src = fs.readFileSync(f, 'utf8')
  if (f.endsWith('.mjs') || esmRe.test(src)) continue // ESM dimuat lewat lib/esmload.js (dicek di tahap 2)
  try { new (require('vm').Script)(Module.wrap(src.replace(/^#!.*/, '')), { filename: f }) } catch (e) { report.syntax.push({ file: rel(f), error: String(e.message).split('\n')[0] }) }
}

// ---- 4) dependensi npm yang dipakai tapi tidak dideklarasikan ----
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
const declared = new Set([...Object.keys(pkg.dependencies || {}), ...Object.keys(pkg.optionalDependencies || {}), ...Object.keys(pkg.devDependencies || {})])
const builtin = new Set(Module.builtinModules)
const used = new Map() // modul -> [file]
const reqRe = /(?:require|import)\s*\(\s*['"]([^'"\n]+)['"]\s*\)|(?:^|\n)\s*(?:import|export)\s[^'"\n;]*?from\s*['"]([^'"\n]+)['"]|(?:^|\n)\s*import\s*['"]([^'"\n]+)['"]/g
const pkgName = (s) => (s.startsWith('@') ? s.split('/').slice(0, 2).join('/') : s.split('/')[0])
for (const f of jsFiles) {
  if (f.startsWith(path.join(ROOT, 'lib', 'kernel', 'lib', 'engine'))) continue // bundle minify milik engine
  const src = fs.readFileSync(f, 'utf8')
  let m
  const virtual = /^lib\/(kernel\/plugins|ext\/src|ext\/plugins|ext\/lib)\// .test(rel(f)) // dimuat lewat require virtual (lib/adapter/extmap.js, lib/kernel/bridge.js)
  while ((m = reqRe.exec(src))) {
    const spec = m[1] || m[2] || m[3]
    if (!spec) continue
    const line = src.slice(src.lastIndexOf('\n', m.index) + 1, src.indexOf('\n', m.index + 1) === -1 ? undefined : src.indexOf('\n', m.index + 1))
    if (/^\s*(\/\/|\*|\/\*|>|#)/.test(line) || line.slice(0, line.indexOf(m[0])).includes('`') || /\.\.$/.test(spec)) continue // komentar / teks di dalam template string
    const optional = /\btry\b|\bcatch\b|\.catch\(/.test(line) // require opsional (dibungkus try/catch)
    if (spec.startsWith('.') || spec.startsWith('/')) {
      if (!/[`$]/.test(spec) && !virtual && !optional && !/^\.{2,}$|\.\.\.$/.test(spec)) {
        const base = path.resolve(path.dirname(f), spec)
        const ok = [base, `${base}.js`, `${base}.cjs`, `${base}.mjs`, `${base}.json`, path.join(base, 'index.js')].some((p) => fs.existsSync(p) && fs.statSync(p).isFile())
        if (!ok && !/\.(node|wasm)$/.test(spec)) report.missingFiles.push({ file: rel(f), spec })
      }
      continue
    }
    if (optional || virtual || spec.length < 2 || !/^(@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*(\/.*)?$/i.test(spec) || /\.mjs$/.test(spec)) continue
    if (spec.startsWith('node:') || builtin.has(spec.split('/')[0]) || spec.includes('${')) continue
    const name = pkgName(spec)
    if (!used.has(name)) used.set(name, [])
    used.get(name).push(rel(f))
  }
}
for (const [name, files] of used) {
  if (declared.has(name)) continue
  const own = fs.existsSync(path.join(ROOT, 'node_modules', name)) // kalau terpasang tapi tak dideklarasikan = rapuh
  report.missingDeps.push({ module: name, installed: own, files: [...new Set(files)].slice(0, 3) })
}

// ---- 2 & 3) muat plugin ----
if (!SYNTAX_ONLY) {
  if (!fs.existsSync(path.join(ROOT, 'node_modules'))) {
    console.error(`${C.r}node_modules belum ada.${C.x} Jalankan "npm ci" dulu, atau pakai "npm run smoke -- --syntax".`)
    process.exit(2)
  }
  try { require(path.join(ROOT, 'config.js')) } catch (e) { report.load.push({ file: 'config.js', error: e.message }) }
  const esm = require(path.join(ROOT, 'lib', 'esmload.js'))
  const pluginDir = path.join(ROOT, 'plugins')
  const found = []
  for (const full of walk(pluginDir, (n) => /\.(js|mjs|cjs)$/.test(n)).sort()) {
    const file = path.relative(pluginDir, full)
    try {
      const p = esm.loadFile(full, pluginDir)
      if (!p) { report.load.push({ file: `plugins/${file}`, error: 'format salah (butuh run & command)' }); continue }
      if (p.hook === true && (p.passive || p.onParticipants || p.init)) { found.push({ file, hook: true }); continue }
      if (typeof p.run !== 'function' || !p.command) { report.load.push({ file: `plugins/${file}`, error: 'tidak punya run() / command' }); continue }
      found.push({ file, ported: p.__ported || 0, override: !!p.override, cmds: [].concat(p.command).map((c) => String(c).toLowerCase()) })
    } catch (e) { report.load.push({ file: `plugins/${file}`, error: String(e.message).split('\n')[0].slice(0, 160) }) }
  }
  // meniru urutan pendaftaran di lib/core/bot.js supaya "bentrok" = command yang benar-benar tertimpa
  const cmdsOnly = found.filter((f) => !f.hook).sort((a, b) => a.ported - b.ported || (a.file < b.file ? -1 : 1))
  const owner = new Map()
  for (const p of cmdsOnly) {
    const mine = p.ported && !p.override ? p.cmds.filter((c) => !owner.has(c)) : p.cmds
    for (const c of mine) { if (owner.has(c) && owner.get(c) !== p.file) (report.dupes.push({ command: c, kept: p.file, lost: owner.get(c) })); owner.set(c, p.file) }
  }
  report.plugins = found.length
  report.commands = owner.size
}

// ---- keluaran ----
const failures = report.syntax.length + report.load.length + report.missingFiles.length + report.missingDeps.filter((d) => !d.installed).length
if (AS_JSON) {
  console.log(JSON.stringify({ ok: failures === 0, ...report }, null, 2))
} else {
  const sec = (title, list, fmt, color = C.r) => { if (list.length) { console.log(`\n${color}${C.b}${title} (${list.length})${C.x}`); for (const x of list.slice(0, 40)) console.log(`  ${C.d}•${C.x} ${fmt(x)}`); if (list.length > 40) console.log(`  ${C.d}… dan ${list.length - 40} lainnya (pakai --json untuk daftar penuh)${C.x}`) } }
  sec('Sintaks error', report.syntax, (x) => `${x.file} ${C.d}— ${x.error}${C.x}`)
  sec('Plugin gagal dimuat', report.load, (x) => `${x.file} ${C.d}— ${x.error}${C.x}`)
  sec('File require() yang tidak ada', report.missingFiles, (x) => `${x.file} ${C.d}→ ${x.spec}${C.x}`)
  sec('Modul npm dipakai tapi tidak ada di package.json', report.missingDeps, (x) => `${x.module} ${C.d}(${x.installed ? 'terpasang kebetulan' : 'TIDAK terpasang'}; dipakai di ${x.files.join(', ')})${C.x}`)
  sec('Command bentrok antar file (yang kalah tidak pernah jalan)', report.dupes, (x) => `.${x.command} ${C.d}menang ${x.kept} • kalah ${x.lost}${C.x}`, C.y)
  console.log(`\n${failures ? `${C.r}${C.b}✖ SMOKE TEST GAGAL` : `${C.g}${C.b}✔ SMOKE TEST LULUS`}${C.x}  ${C.d}${SYNTAX_ONLY ? 'mode sintaks' : `${report.plugins} plugin • ${report.commands} command aktif`} • ${jsFiles.length} file dicek${C.x}`)
}
const floatingDeps = SECTIONS_FOR_PIN().filter(([, v]) => !/^(npm:.+@)?\d+\.\d+\.\d+(-[\w.]+)?$/.test(v)).length
if (!AS_JSON && (floatingDeps || !fs.existsSync(path.join(ROOT, 'package-lock.json')))) console.log(`${C.y}⚠ ${floatingDeps} dependency belum dikunci / package-lock.json ${fs.existsSync(path.join(ROOT, 'package-lock.json')) ? 'ada' : 'belum ada'} — jalankan "npm run pin" (lihat bin/pin-deps.js)${C.x}`)
process.exit(failures ? 1 : 0)
