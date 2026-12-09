// lib/cmdstats.js — hitung pemakaian perintah (untuk .topcmd dan .riwayat) + catat HASIL tiap perintah (untuk .fiturrusak)
// Data di database/cmdstats.json. Skema lama (total/cmds/users) tetap utuh; bagian baru:
//   recent: { perintah: "1101..." }  20 hasil terakhir ('1' = sukses, '0' = gagal)
//   errs:   { perintah: { n, last, at } }  jumlah error sepanjang masa + pesan & waktu error terakhir
//   alerts: { perintah: waktuNotifTerakhir }  supaya owner tidak dispam notifikasi yang sama
const { createStore } = require('./store')
const { userOf } = require('./utils')
const store = createStore('cmdstats', { total: 0, cmds: {}, users: {}, recent: {}, errs: {}, alerts: {} })
for (const k of ['recent', 'errs', 'alerts']) if (!store.data[k] || typeof store.data[k] !== 'object') store.data[k] = {}

const WINDOW = 20
const DEFAULT_RULE = { minCalls: 5, rate: 0.5, streak: 3 } // rusak bila >=5 hasil terakhir & >=50% gagal, ATAU 3 gagal beruntun

function hit(command, sender) {
  const s = store.data
  s.total++
  s.cmds[command] = (s.cmds[command] || 0) + 1
  const u = (s.users[userOf(sender)] ||= { n: 0, cmds: {} })
  u.n++
  u.cmds[command] = (u.cmds[command] || 0) + 1
  store.save()
}

// dipanggil setelah perintah selesai: ok=false kalau fitur melempar error / membalas pesan gagal
function done(command, ok, message = '') {
  const s = store.data
  const r = ((s.recent[command] || '') + (ok ? '1' : '0')).slice(-WINDOW)
  s.recent[command] = r
  if (!ok) {
    const e = (s.errs[command] ||= { n: 0, last: '', at: 0 })
    e.n++
    e.last = String(message || 'gagal').replace(/\s+/g, ' ').slice(0, 160)
    e.at = Date.now()
  }
  store.save()
}

// daftar perintah dengan error tinggi, diurutkan dari yang paling parah
function broken(rule = {}) {
  const o = { ...DEFAULT_RULE, ...rule }
  const out = []
  for (const [cmd, r] of Object.entries(store.data.recent)) {
    const fails = (r.match(/0/g) || []).length
    const tail = (r.match(/0+$/) || [''])[0].length // gagal beruntun di ujung
    const rate = fails / r.length
    if ((r.length >= o.minCalls && rate >= o.rate) || tail >= o.streak) {
      const e = store.data.errs[cmd] || {}
      out.push({ cmd, fails, total: r.length, rate, streak: tail, calls: store.data.cmds[cmd] || r.length, last: e.last || '', at: e.at || 0 })
    }
  }
  return out.sort((a, b) => b.rate - a.rate || b.streak - a.streak || b.fails - a.fails)
}

// perintah yang baru rusak & belum diberi tahu ke owner dalam `quietMs` terakhir (default 24 jam); sekaligus menandainya
function takeAlerts(rule = {}, quietMs = 24 * 3600 * 1000) {
  const now = Date.now()
  const fresh = broken(rule).filter((b) => now - (store.data.alerts[b.cmd] || 0) > quietMs)
  for (const b of fresh) store.data.alerts[b.cmd] = now
  if (fresh.length) store.save()
  return fresh
}

// owner sudah memperbaiki / ingin mulai dari nol
function clear(cmd) {
  const s = store.data
  const list = cmd ? [cmd] : Object.keys(s.recent)
  for (const c of list) { delete s.recent[c]; delete s.errs[c]; delete s.alerts[c] }
  store.save()
  return list.length
}

const topCmds = (n = 10) => Object.entries(store.data.cmds).sort((a, b) => b[1] - a[1]).slice(0, n)
const userStat = (sender) => store.data.users[userOf(sender)] || { n: 0, cmds: {} }
const total = () => store.data.total
module.exports = { hit, done, broken, takeAlerts, clear, topCmds, userStat, total, DEFAULT_RULE }
