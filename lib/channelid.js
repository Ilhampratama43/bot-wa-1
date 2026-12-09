// lib/channelid.js — menentukan JID Saluran (…@newsletter) dari link global.saluran, tanpa perlu mengisi manual.
// Alur: (1) global.channel diisi di settings.js -> dipakai apa adanya. (2) kosong -> pakai hasil simpanan database/channelid.json
// bila link-nya sama. (3) belum ada -> saat bot tersambung, tanya WhatsApp lewat newsletterMetadata('invite', kode) lalu simpan.
// Setelah JID didapat, semua tempat yang menyimpan JID saluran (global.channel / idch / idSaluran, config.newsletter, config.saluran) ikut diperbarui.
'use strict'
const fs = require('fs')
const path = require('path')

const FILE = path.join(process.env.VX_DB_DIR || path.join(__dirname, '..', 'database'), 'channelid.json')
const JID_RE = /^\d{8,}@newsletter$/
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let manual = null // JID dari settings.js (kalau diisi)

const codeOf = (link) => (String(link || '').match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/) || [])[1] || ''
const readCache = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')) || {} } catch { return {} } }
const writeCache = (o) => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(o, null, 2)) } catch {} }

function apply(jid, name) {
  const g = global
  g.channel = jid
  g.idch = jid
  g.idSaluran = jid
  if (name && !g.namech) g.namech = name
  const patch = (fn) => { try { fn() } catch {} }
  patch(() => { const c = require('../config.js'); if (c && c.newsletter) c.newsletter.jid = jid })
  patch(() => { const e = require('./ext/config.js'); if (e && e.saluran) e.saluran.id = jid })
  patch(() => { const e = require('./ext/config.e3.js'); if (e && e.saluran) e.saluran.id = jid })
}

// dipanggil sekali saat config dimuat (sinkron): pakai JID dari settings.js atau dari cache
function init() {
  const g = global
  if (JID_RE.test(String(g.channel || ''))) { manual = g.channel; return g.channel }
  const code = codeOf(g.saluran)
  if (!code) return ''
  const c = readCache()
  if (c.code === code && JID_RE.test(String(c.jid || ''))) { g.channel = c.jid; g.idch = c.jid; g.idSaluran = c.jid; return c.jid }
  return ''
}

// dipanggil saat bot tersambung: cari JID kalau belum ada
async function resolve(sock) {
  if (manual) return manual
  const g = global
  const code = codeOf(g.saluran)
  if (!code) return ''
  const c = readCache()
  if (c.code === code && JID_RE.test(String(c.jid || ''))) { if (g.channel !== c.jid) apply(c.jid, c.name); return c.jid }
  if (typeof sock?.newsletterMetadata !== 'function') return ''
  for (let i = 1; i <= 4; i++) {
    try {
      const meta = await sock.newsletterMetadata('invite', code)
      const jid = String(meta?.id || '')
      if (JID_RE.test(jid)) {
        const name = String(meta?.thread_metadata?.name?.text || meta?.name || '')
        writeCache({ code, jid, name })
        apply(jid, name)
        console.log(`[CHANNEL] JID saluran ditemukan & disimpan: ${jid}`)
        return jid
      }
    } catch (e) {
      if (i === 4) console.log('[CHANNEL] gagal mencari JID saluran dari link (dicoba lagi saat tersambung berikutnya):', e?.message || e)
    }
    await sleep(4000 * i)
  }
  return ''
}

module.exports = { init, resolve, codeOf }
