// lib/fiturrusak.js — logika laporan fitur rusak (dipakai plugins/owner/fiturrusak.js dan hook pemeriksaan otomatis)
'use strict'
const cmdstats = require('./cmdstats')
const config = require('../config')

const toJid = (n) => `${String(n).replace(/\D/g, '')}@s.whatsapp.net`
const ago = (t) => {
  if (!t) return '-'
  const m = Math.round((Date.now() - t) / 60000)
  return m < 1 ? 'baru saja' : m < 60 ? `${m} mnt lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : `${Math.round(m / 1440)} hari lalu`
}
const bar = (r) => '█'.repeat(Math.round(r * 10)).padEnd(10, '░')

function laporan(list, { judul = '🔧 *FITUR RUSAK*', max = 15 } = {}) {
  if (!list.length) return `${judul}\n\n✅ Tidak ada fitur dengan error tinggi. Semua aman.`
  const rows = list.slice(0, max).map((b, i) =>
    `${i + 1}. *.${b.cmd}*  ${bar(b.rate)} ${Math.round(b.rate * 100)}%\n   gagal ${b.fails}/${b.total} terakhir${b.streak >= 3 ? ` • ${b.streak} gagal beruntun` : ''} • ${ago(b.at)}${b.last ? `\n   ↳ ${b.last}` : ''}`
  )
  return `${judul}\n_${list.length} fitur ditandai_\n\n${rows.join('\n\n')}${list.length > max ? `\n\n… dan ${list.length - max} lainnya` : ''}\n\nSetelah diperbaiki: *.fiturrusak reset <fitur>*`
}

function statusApi() {
  let rows = []
  try { rows = require('./apichain').status() } catch {}
  if (!rows.length) return '🌐 *PROVIDER API*\n\nBelum ada data. Muncul setelah fitur downloader/upload dipakai.'
  const off = rows.filter((r) => r.off)
  const fmt = (r) => `${r.off ? '⛔' : '✅'} ${r.feature} › *${r.provider}*${r.off ? ` — mati ±${r.offMinutes} mnt` : ''}  (ok ${r.ok} / gagal ${r.bad})${r.lastError && (r.off || r.bad) ? `\n   ↳ ${r.lastError}` : ''}`
  return `🌐 *PROVIDER API*\n_${off.length} dimatikan sementara dari ${rows.length}_\n\n${rows.slice(0, 25).map(fmt).join('\n')}`
}

async function kirimKeOwner(sock, text) {
  let n = 0
  for (const num of config.ownerNumbers && config.ownerNumbers.length ? config.ownerNumbers : [config.ownerNumber]) {
    if (!String(num || '').replace(/\D/g, '')) continue
    try { await sock.sendMessage(toJid(num), { text }); n++ } catch {}
  }
  return n
}

const autoOn = () => global.fiturrusakAuto !== false // default aktif

let timer = null
let curSock = null // socket terbaru (bot bisa reconnect dan membuat socket baru)
// pemeriksaan otomatis tiap 30 menit: fitur yang BARU rusak dikabarkan ke owner (maks sekali per 24 jam per fitur)
function startWatch(sock, every = 30 * 60 * 1000) {
  curSock = sock
  if (timer) return false
  timer = setInterval(async () => {
    if (!autoOn()) return
    try {
      const fresh = cmdstats.takeAlerts()
      if (fresh.length) await kirimKeOwner(curSock, laporan(fresh, { judul: '🚨 *FITUR BARU RUSAK*' }))
    } catch {}
  }, every)
  if (timer.unref) timer.unref()
  return true
}

module.exports = { laporan, statusApi, kirimKeOwner, startWatch, autoOn }
