// lib/permguard.js — PENJAGA PUSAT hak akses fitur DAEMON-OS
// Masalah yang ditutup: fitur yang di kode aslinya "khusus admin/owner/premium" tapi metadata pembungkusnya lupa
// membawa flag itu, sehingga cek izin di bot.js terlewat dan member biasa bisa memakainya (contoh: .kickall).
// Cara kerja (dipanggil sekali per plugin saat loadPlugins):
//   1. Baca flag izin dari KODE ASLI fitur (isOwner/isAdmin/isBotAdmin/isPremium: true, handler.rowner/admin/premium = true).
//   2. Terapkan tabel OVERRIDE di bawah (kunci per command) — ini yang boleh lu edit sendiri.
//   3. Flag hanya DITAMBAH, tidak pernah dilonggarkan. Hasil audit: .permguard di console / logs/permguard.json.
const fs = require('fs')
const path = require('path')

// owner = hanya owner | admin = admin grup (owner lolos) | botAdmin = bot harus admin | premium = user premium (owner lolos) | group = hanya grup
const OVERRIDE = {
  // owner-only: bisa merusak data / menyalahgunakan akun / mengirim spam ke pihak ketiga
  owner: ['addmoney', 'addam', 'delam', 'setam', 'addamrole', 'delamrole', 'unam', 'listam', 'setcmd', 'delcmd', 'unlockcmd',
    'encjs', 'fakemsg', 'spamngl', 'spamotp', 'spamapibottele', 'rusuhpanel', 'spampanel', 'masscreatepanel', 'sitagrup'],
  admin: ['kickall', 'kicksemua', 'kick-all-member', 'antilinkkick', 'setantilinkkick', 'spamtag', 'spamclose', 'tagmember', 'tagsider', 'mampir'],
  botAdmin: ['kickall', 'kicksemua', 'antilinkkick', 'spamclose', 'mampir', 'swapadmin'],
  premium: [],
  group: ['kickall', 'kicksemua', 'tagmember', 'tagsider', 'spamclose', 'spamtag']
}

const RE = {
  owner: /handler\.(?:owner|rowner|mods)\s*=\s*true|\bisOwner\s*:\s*true/,
  admin: /handler\.admin\s*=\s*true|\bisAdmin\s*:\s*true/,
  botAdmin: /handler\.(?:botAdmin|botadmin)\s*=\s*true|\bisBotAdmin\s*:\s*true/,
  premium: /handler\.premium\s*=\s*true/,
  group: /handler\.group\s*=\s*true|\bisGroup\s*:\s*true/
}
const KERNEL = path.join(__dirname, 'kernel', 'plugins')
const report = []

function sourceOf(full) {
  let s = ''
  try { s = fs.readFileSync(full, 'utf8') } catch { return '' }
  const m = s.match(/adapter\/e9\.js'\)\.plugin\("([^"]+)"/) // fitur kernel: kode aslinya ada di lib/kernel/plugins
  if (m) { try { s += fs.readFileSync(path.join(KERNEL, m[1] + '.js'), 'utf8') } catch {} }
  return s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1') // komentar tidak dihitung
}

function apply(plugin, full) {
  const cmds = [].concat(plugin.command || []).map(c => String(c).toLowerCase())
  const before = { owner: !!plugin.owner, admin: !!plugin.admin, botAdmin: !!plugin.botAdmin, premium: !!plugin.premium, group: !!plugin.group }
  const src = sourceOf(full)
  const want = {}
  for (const k of Object.keys(RE)) want[k] = RE[k].test(src)
  // "owner:true + admin:true" di kode asli berarti "owner ATAU admin" -> jangan dikunci ke owner saja
  if (want.admin && want.owner) want.owner = false
  for (const k of Object.keys(OVERRIDE)) if (cmds.some(c => OVERRIDE[k].includes(c))) want[k] = true
  if (want.admin && OVERRIDE.owner.some(c => cmds.includes(c))) want.admin = before.admin // tabel owner menang
  const added = []
  for (const k of Object.keys(want)) if (want[k] && !before[k]) { plugin[k] = true; added.push(k) }
  if (added.length) report.push({ file: path.basename(full), command: cmds[0], added })
  return plugin
}

function saveReport(root) {
  try {
    const dir = path.join(root, 'logs'); fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'permguard.json'), JSON.stringify(report, null, 2))
  } catch {}
  return report.length
}
function reset() { report.length = 0 }

module.exports = { apply, saveReport, reset, OVERRIDE }
