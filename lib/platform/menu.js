// lib/platform/menu.js — menu RICH native untuk Telegram & Discord (dibaca langsung dari daftar fitur yang termuat).
// Perintah: .menu | .menu <kategori> | .help | .allmenu  (di Telegram juga /menu, /start)
// Fitur yang tidak boleh dipakai pemakai (khusus owner) otomatis tidak ditampilkan.
'use strict'
const cats = require('../categories')
const { plain, GLYPH } = require('./icons')

const prefix = () => (require('../../config').prefix || '.')
const MENU_RE = () => new RegExp('^' + prefix().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(menu|help|allmenu|start)(?:\\s+(.+))?$', 'i')
const isMenuCommand = (text) => MENU_RE().test(String(text || '').trim())

function registry() {
  const map = global.__vxPluginMap
  const seen = new Set(), out = []
  if (!map) return out
  for (const p of map.values()) { if (seen.has(p)) continue; seen.add(p); out.push(p) }
  return out
}

function data({ text = '', isOwner = false, isPremium = false, name = 'Pengguna', per = 25 } = {}) {
  const m = MENU_RE().exec(String(text).trim()) || []
  const wantAll = /^allmenu$/i.test(m[1] || '')
  const [arg = '', pg = '1'] = String(m[2] || '').trim().toLowerCase().split(/\s+/)
  const byCat = new Map()
  for (const p of registry()) {
    if (p.owner && !isOwner) continue
    const c = cats.canon(p.category)
    if (c === 'owner' && !isOwner) continue
    const cmd = [].concat(p.command || [])[0]
    if (!cmd) continue
    if (!byCat.has(c)) byCat.set(c, [])
    byCat.get(c).push({ cmd: String(cmd), desc: String(p.desc || '').replace(/\s+/g, ' ').slice(0, 70), admin: !!p.admin, premium: !!p.premium, group: !!p.group })
  }
  for (const l of byCat.values()) l.sort((a, b) => a.cmd.localeCompare(b.cmd))
  const order = cats.sortCats([...byCat.keys()])
  const total = [...byCat.values()].reduce((a, l) => a + l.length, 0)
  const cat = arg && order.includes(cats.canon(arg)) ? cats.canon(arg) : null
  const page = Math.max(1, parseInt(pg, 10) || 1)
  return { name, isOwner, isPremium, role: isOwner ? 'Owner' : isPremium ? 'Premium' : 'Member', page, per, order, byCat, total, cat, wantAll, prefix: prefix() }
}

const tag = (c) => [c.admin && '[admin]', c.premium && '[premium]', c.group && '[grup]'].filter(Boolean).join(' ')
const label = (c) => plain(cats.labelOf(c)).replace(/^[^\p{L}\p{N}]+/u, '').trim() || c

// ---- teks gaya WhatsApp (nanti diubah ke HTML Telegram / Markdown Discord oleh format.js) ----
function header(d) {
  const L = GLYPH.line.repeat(18)
  return [`*${GLYPH.title} ${(require('../../config').botName || 'DAEMON-OS').toString().toUpperCase()}*`, L,
    `${GLYPH.group} Pengguna : *${d.name}*`, `${GLYPH.owner} Status   : *${d.role}*`, `${GLYPH.folder} Fitur    : *${d.total}* perintah, *${d.order.length}* kategori`, L].join('\n')
}

function render(platform, opts) {
  const d = data(opts)
  const p = d.prefix
  let text
  const buttons = []
  if (d.cat) {
    const all = d.byCat.get(d.cat), PER = 25
    const pages = Math.max(1, Math.ceil(all.length / PER)), pg = Math.min(d.page, pages)
    const list = all.slice((pg - 1) * PER, pg * PER)
    text = [header(d), `*${GLYPH.folder} ${label(d.cat).toUpperCase()}*  _(${all.length} perintah, hal ${pg}/${pages})_`,
      list.map((c) => `> ${GLYPH.bullet} \`${p}${c.cmd}\`${c.desc ? ' - ' + c.desc : ''}${tag(c) ? ' _' + tag(c) + '_' : ''}`).join('\n'),
      `_Ketik ${p}menu untuk kembali._`].join('\n')
    if (pg > 1) buttons.push({ buttonId: `${p}menu ${d.cat} ${pg - 1}`, buttonText: { displayText: `← Sebelumnya` } })
    if (pg < pages) buttons.push({ buttonId: `${p}menu ${d.cat} ${pg + 1}`, buttonText: { displayText: `Berikutnya →` } })
    buttons.push({ buttonId: `${p}menu`, buttonText: { displayText: `${GLYPH.arrow} Kembali` } })
  } else if (d.wantAll) {
    text = [header(d), ...d.order.map((c) => `*${GLYPH.folder} ${label(c).toUpperCase()}*\n> ` + d.byCat.get(c).map((x) => `${p}${x.cmd}`).join(', ')), ''].join('\n')
  } else {
    text = [header(d), `${GLYPH.arrow} Pilih kategori di bawah, atau ketik \`${p}menu <kategori>\`.`, '',
      d.order.map((c) => `${GLYPH.bullet} *${label(c)}* _(${d.byCat.get(c).length})_`).join('\n')].join('\n')
    for (const c of d.order) buttons.push({ buttonId: `${p}menu ${c}`, buttonText: { displayText: label(c) } })
  }
  return { text, markup: buttons, data: d }
}

module.exports = { isMenuCommand, render, data, label }
