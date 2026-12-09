// lib/dbbackup.js — backup database otomatis harian: zip database/ + data/ + settings.json, dikirim ke chat pribadi owner.
// Jam kirim: global.backupHour (default 3 = 03:00 WIB). State di database/dbbackup.json (tidak dobel kirim setelah restart).
// Tidak menyertakan session/ (kredensial WA) dan settings.js (berisi apikey).
'use strict'
const fs = require('fs')
const path = require('path')
const archiver = require('archiver')
const config = require('../config')

const ROOT = path.join(__dirname, '..')
const OUT = path.join(ROOT, 'backup')
const STATE = path.join(ROOT, 'database', 'dbbackup.json')
const KEEP = 7
const MAX_SEND = 95 * 1024 * 1024 // batas aman dokumen WhatsApp
const SOURCES = [['database', true], ['data', true], ['settings.json', false]]
const SKIP = /(^|\/)(trash|tofile|autoreply_media|snippets_media)(\/|$)|\.(zip|tmp|lock)$|apichain\.json$/

const wib = (d = new Date()) => new Date(d.getTime() + 7 * 3600 * 1000)
const dayKey = (d) => wib(d).toISOString().slice(0, 10)
const stamp = (d = new Date()) => wib(d).toISOString().slice(0, 16).replace('T', '_').replace(':', '')

const readState = () => { try { return JSON.parse(fs.readFileSync(STATE, 'utf8')) } catch { return { enabled: true, lastDay: '', lastFile: '', lastSize: 0, lastError: '' } } }
const writeState = (s) => { try { fs.mkdirSync(path.dirname(STATE), { recursive: true }); fs.writeFileSync(STATE, JSON.stringify(s, null, 2)) } catch {} }

function makeZip() {
  fs.mkdirSync(OUT, { recursive: true })
  const file = path.join(OUT, `db-backup-${stamp()}.zip`)
  return new Promise((resolve, reject) => {
    const out = fs.createWriteStream(file)
    const zip = archiver('zip', { zlib: { level: 9 } })
    out.on('close', () => resolve({ file, size: fs.statSync(file).size }))
    out.on('error', reject)
    zip.on('error', reject)
    zip.pipe(out)
    let n = 0
    const add = (abs, rel) => {
      if (SKIP.test(rel)) return
      const st = fs.statSync(abs)
      if (st.isDirectory()) { for (const e of fs.readdirSync(abs)) add(path.join(abs, e), `${rel}/${e}`); return }
      zip.file(abs, { name: rel }); n++
    }
    for (const [src] of SOURCES) { const abs = path.join(ROOT, src); if (fs.existsSync(abs)) add(abs, src) }
    if (!n) { zip.abort(); out.destroy(); return reject(new Error('tidak ada file untuk di-backup')) }
    zip.finalize()
  })
}

function prune() {
  try {
    const old = fs.readdirSync(OUT).filter((f) => /^db-backup-.*\.zip$/.test(f)).sort().reverse().slice(KEEP)
    for (const f of old) fs.unlinkSync(path.join(OUT, f))
  } catch {}
}

const owners = () => (config.ownerNumbers && config.ownerNumbers.length ? config.ownerNumbers : [config.ownerNumber]).map((n) => String(n || '').replace(/\D/g, '')).filter(Boolean)
const fmtSize = (b) => (b > 1048576 ? `${(b / 1048576).toFixed(2)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`)

/** Buat zip lalu kirim ke semua owner. Mengembalikan { file, size, sent } */
async function run(sock, { to } = {}) {
  const st = readState()
  try {
    const { file, size } = await makeZip()
    prune()
    let sent = 0
    const caption = `🗄️ *BACKUP DATABASE*\n📅 ${wib().toISOString().slice(0, 16).replace('T', ' ')} WIB\n📦 ${fmtSize(size)}\n\nSimpan baik-baik. Isi: database/, data/, settings.json.`
    if (size > MAX_SEND) {
      for (const n of to ? [to] : owners().map((x) => `${x}@s.whatsapp.net`)) {
        try { await sock.sendMessage(n, { text: `⚠️ Backup dibuat (${fmtSize(size)}) tapi terlalu besar untuk dikirim lewat WhatsApp.\nAmbil dari server: ${path.relative(ROOT, file)}` }); sent++ } catch {}
      }
    } else {
      const buf = fs.readFileSync(file)
      for (const n of to ? [to] : owners().map((x) => `${x}@s.whatsapp.net`)) {
        try { await sock.sendMessage(n, { document: buf, mimetype: 'application/zip', fileName: path.basename(file), caption }); sent++ } catch (e) { st.lastError = e.message }
      }
    }
    Object.assign(st, { lastDay: dayKey(new Date()), lastFile: path.basename(file), lastSize: size, lastError: sent ? '' : st.lastError || 'gagal kirim ke owner' })
    writeState(st)
    return { file, size, sent }
  } catch (e) {
    st.lastError = e.message; writeState(st)
    throw e
  }
}

let timer = null
let curSock = null // socket terbaru (bot bisa reconnect dan membuat socket baru)
// cek tiap menit; kirim sekali per hari setelah jam backup (kalau bot mati saat jam itu, dikirim begitu menyala)
function start(sock) {
  curSock = sock
  if (timer) return false
  timer = setInterval(async () => {
    try {
      const st = readState()
      if (st.enabled === false) return
      const hour = Number.isInteger(global.backupHour) ? global.backupHour : 3
      if (wib().getUTCHours() < hour || st.lastDay === dayKey(new Date())) return
      st.lastDay = dayKey(new Date()); writeState(st) // kunci dulu supaya tidak jalan dobel
      await run(curSock)
    } catch (e) { try { require('./errorlog.js').log('backup database harian', e) } catch {} }
  }, 60 * 1000)
  if (timer.unref) timer.unref()
  return true
}

const status = () => ({ ...readState(), hour: Number.isInteger(global.backupHour) ? global.backupHour : 3 })
const setEnabled = (v) => { const s = readState(); s.enabled = !!v; writeState(s) }

module.exports = { run, start, status, setEnabled, makeZip, SOURCES, OUT }
