// lib/platform/index.js — menyalakan Telegram & Discord (bot yang sama, fitur yang sama, tampilan rich native).
// Atur di settings.js bagian 14: global.telegram = { enabled, token, owners } dan global.discord = { enabled, token, owners, guildId }.
'use strict'
let started = false

function patchBaileysDownload() {
  // fitur yang memanggil downloadMediaMessage() langsung ke pesan Telegram/Discord tetap bisa mengunduh media
  try {
    const b = require('@whiskeysockets/baileys')
    const orig = b.downloadMediaMessage
    if (typeof orig !== 'function' || orig.__vxPf) return
    const wrap = function (m, ...rest) {
      if (m && m.__pfDownload) return m.__pfDownload()
      const ci = m && m.message && Object.values(m.message)[0] && Object.values(m.message)[0].contextInfo
      if (m && m.__pfQuoted) return m.__pfQuoted()
      return orig.call(this, m, ...rest)
    }
    wrap.__vxPf = true
    Object.defineProperty(b, 'downloadMediaMessage', { value: wrap, configurable: true, writable: true })
  } catch {}
}

function start() {
  if (started) return
  started = true
  const tg = global.telegram || {}, dc = global.discord || {}
  if (!(tg.enabled && tg.token) && !(dc.enabled && dc.token)) return
  patchBaileysDownload()
  if (tg.enabled && tg.token) {
    const { Telegram } = require('./telegram')
    new Telegram(tg.token).start().catch((e) => console.log('[TELEGRAM] gagal start:', e.message))
  }
  if (dc.enabled && dc.token) {
    let D
    try { D = require('discord.js') } catch { console.log('[DISCORD] paket discord.js belum terpasang. Jalankan: npm i discord.js (atau restart, bot memasang otomatis)'); return }
    const { Discord } = require('./discord')
    new Discord(D).start().catch((e) => console.log('[DISCORD] gagal start:', e.message))
  }
}

module.exports = { start }
