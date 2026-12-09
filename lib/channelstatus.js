// lib/channelstatus.js — Status Saluran (Channel Status) WhatsApp.
// Sistemnya mengikuti swgc (status grup): teks berwarna, gambar, video, audio (voice note).
// Pengiriman memakai API status saluran milik Baileys (sendNewsletterStatus). Kalau Baileys yang terpasang belum punya
// API itu, hasilnya DIKATAKAN apa adanya: bisa dikirim sebagai post biasa (hanya bila diminta), tidak pura-pura jadi status.
'use strict'
const { PassThrough } = require('stream')
const ch = require('./channels')

const COLORS = { biru: '#34B7F1', hijau: '#25D366', kuning: '#FFD700', jingga: '#FF8C00', merah: '#FF3B30', ungu: '#9C27B0', abu: '#9E9E9E', cyan: '#00BCD4' }
const colorNames = () => Object.keys(COLORS)
const pickColor = (name) => (name && COLORS[String(name).toLowerCase()]) || Object.values(COLORS)[Math.floor(Math.random() * Object.keys(COLORS).length)]

function capabilities(sock) {
  return {
    status: typeof sock.sendNewsletterStatus === 'function',
    canPost: typeof sock.newsletterCanPostStatus === 'function',
    list: typeof sock.getNewsletterStatuses === 'function',
    metadata: typeof sock.newsletterMetadata === 'function',
    plain: typeof sock.sendMessage === 'function'
  }
}

async function toVN(buffer) {
  const ffmpeg = require('fluent-ffmpeg')
  return new Promise((resolve, reject) => {
    const input = new PassThrough()
    const output = new PassThrough()
    const chunks = []
    input.end(buffer)
    ffmpeg(input).noVideo().audioCodec('libopus').format('ogg').on('error', reject).on('end', () => resolve(Buffer.concat(chunks))).pipe(output)
    output.on('data', (c) => chunks.push(c))
  })
}

// cek izin lebih dulu bila Baileys menyediakan; hasil null = tidak bisa dicek (coba kirim saja)
async function check(sock, jid) {
  if (typeof sock.newsletterCanPostStatus !== 'function') return null
  try { return await sock.newsletterCanPostStatus(jid) } catch (e) { return { error: e.message || String(e) } }
}

// kind: 'text' | 'image' | 'video' | 'audio'
// opts: { text, caption, buffer, color, allowPlain }
async function plainPost(sock, jid, kind, opts) {
  const content = kind === 'text' ? { text: opts.text } : kind === 'image' ? { image: opts.buffer, caption: opts.caption || '' } : kind === 'video' ? { video: opts.buffer, caption: opts.caption || '' } : { audio: opts.buffer, mimetype: 'audio/ogg; codecs=opus', ptt: true }
  const res = await sock.sendMessage(jid, content)
  return { mode: 'post', id: res?.key?.id || res?.key?.server_id || null }
}

async function post(sock, jid, kind, opts = {}) {
  const cap = capabilities(sock)
  // Baileys tanpa API status saluran / pengguna minta "post": kirim sebagai post biasa (selalu bisa) dan katakan apa adanya
  if (!cap.status || opts.allowPlain) {
    const r = await plainPost(sock, jid, kind, opts)
    if (!cap.status) r.note = 'Baileys yang terpasang belum punya sendNewsletterStatus, jadi terkirim sebagai post biasa.'
    return r
  }

  const perm = await check(sock, jid)
  if (perm && perm.canPost === false) {
    const r = await plainPost(sock, jid, kind, opts)
    r.note = 'Saluran ini belum punya izin Status Saluran (bot bukan admin saluran / fitur belum dibuka WhatsApp), jadi terkirim sebagai post biasa.'
    return r
  }

  let payload
  if (kind === 'text') payload = { text: opts.text }
  else if (kind === 'image') payload = { image: opts.buffer, caption: opts.caption || '' }
  else if (kind === 'video') payload = { video: opts.buffer, caption: opts.caption || '' }
  else payload = { audio: opts.buffer }

  const attempt = async (pl) => sock.sendNewsletterStatus(jid, pl)
  let res, lastErr
  const tries = kind === 'text' && opts.color ? [{ ...payload, backgroundColor: opts.color }, payload] : [payload]
  for (const pl of tries) {
    try { res = await attempt(pl); lastErr = null; break } catch (e) { lastErr = e }
  }
  if (lastErr) {
    // status gagal: jangan berhenti, kirim sebagai post biasa supaya isinya tetap sampai
    try {
      const r = await plainPost(sock, jid, kind, opts)
      r.note = `Status Saluran gagal (${lastErr.message || lastErr}), jadi terkirim sebagai post biasa.`
      return r
    } catch (e2) { throw lastErr }
  }
  return { mode: 'status', id: res?.newsletterStatusServerId || res?.serverId || res?.id || null }
}

module.exports = { COLORS, colorNames, pickColor, capabilities, toVN, check, post }
