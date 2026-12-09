// lib/antidelete.js — ANTIDELETE / ANTIREMOVE: pesan yang dihapus (hapus untuk semua orang) dikirim ulang oleh bot.
//
// Cara kerja:
//   1. Setiap pesan masuk di chat yang fiturnya AKTIF disimpan (teks + media diunduh ke folder sementara).
//   2. Saat WhatsApp mengirim tanda "pesan dihapus" (protocolMessage REVOKE lewat messages.upsert, atau
//      messages.update dengan messageStubType REVOKE — tergantung versi Baileys, dua-duanya ditangani),
//      bot mencari salinannya dan mengirim ulang: teks, foto, video, audio/VN, stiker, dokumen, kontak, lokasi, dll.
//   3. Grup  -> dikirim ke grup yang sama.   Chat pribadi (opsional, .antidelete dm on) -> dikirim ke owner.
// Hanya pesan yang masuk SETELAH fitur aktif (dan saat bot online) yang bisa dipulihkan.
'use strict'

const fs = require('fs')
const os = require('os')
const path = require('path')
const { normalizeMessageContent, downloadContentFromMessage } = require('@whiskeysockets/baileys')
const { createStore } = require('./store')

const userOf = (jid) => String(jid || '').split('@')[0].split(':')[0]

const store = createStore('antidelete', { chats: {}, dm: false, all: false })
const D = store.data
D.chats = D.chats || {}

const MAX_MSG = 1200 // jumlah pesan yang diingat
const TTL = 24 * 60 * 60 * 1000 // lama pesan diingat
const MEDIA_MAX = 30 * 1024 * 1024 // satu berkas
const MEDIA_TOTAL = 400 * 1024 * 1024 // total berkas di disk
const DIR = path.join(os.tmpdir(), 'daemonos-antidelete')

try { fs.rmSync(DIR, { recursive: true, force: true }) } catch {}
try { fs.mkdirSync(DIR, { recursive: true }) } catch {}

const cache = new Map() // id -> entry
const handled = new Map() // id pesan yang sudah diproses (cegah kirim dobel dari dua jalur)
let diskTotal = 0

const MEDIA = { imageMessage: 'image', videoMessage: 'video', ptvMessage: 'video', audioMessage: 'audio', documentMessage: 'document', stickerMessage: 'sticker' }
const SKIP = new Set(['protocolMessage', 'reactionMessage', 'senderKeyDistributionMessage', 'messageContextInfo', 'pollUpdateMessage', 'keepInChatMessage', 'pinInChatMessage', 'encReactionMessage', 'albumMessage'])
const LABEL = {
  text: 'Teks', image: 'Foto', video: 'Video', audio: 'Audio', ptt: 'Pesan suara', document: 'Dokumen', sticker: 'Stiker',
  contactMessage: 'Kontak', contactsArrayMessage: 'Kontak', locationMessage: 'Lokasi', liveLocationMessage: 'Lokasi langsung',
  pollCreationMessage: 'Polling', pollCreationMessageV2: 'Polling', pollCreationMessageV3: 'Polling'
}

const log = (...a) => { try { console.log('[ANTIDELETE]', ...a) } catch {} }

// ---------- pengaturan ----------
function isEnabled(chat, isGroup = String(chat).endsWith('@g.us')) {
  if (isGroup) {
    const own = D.chats[chat]
    return own === undefined ? !!D.all : !!own
  }
  return !!D.dm
}
function setChat(chat, on) { D.chats[chat] = !!on; store.save() }
function setDm(on) { D.dm = !!on; store.save() }
function setAll(on) { D.all = !!on; store.save() }
function snapshot(chat) {
  return { chat: isEnabled(chat, true), dm: !!D.dm, all: !!D.all, remembered: cache.size, groups: Object.values(D.chats).filter(Boolean).length }
}

// ---------- baca isi pesan ----------
const numOf = (v) => Number(v?.toString?.() ?? v ?? 0) || 0

function isViewOnce(message) {
  let c = message
  for (let i = 0; c && typeof c === 'object' && i < 5; i++) {
    if (c.viewOnceMessage || c.viewOnceMessageV2 || c.viewOnceMessageV2Extension) return true
    for (const k of Object.keys(c)) if (c[k] && typeof c[k] === 'object' && c[k].viewOnce) return true
    c = c.ephemeralMessage?.message || c.documentWithCaptionMessage?.message || c.editedMessage?.message || null
  }
  return false
}

function describe(msg) {
  if (isViewOnce(msg.message)) return null // sekali-lihat ditangani .vv / .rvo, tidak disimpan di sini
  const content = normalizeMessageContent(msg.message) || msg.message
  if (!content || typeof content !== 'object') return null
  const type = Object.keys(content).find((k) => !SKIP.has(k) && content[k] != null)
  if (!type) return null
  if (type === 'conversation') return { type, label: LABEL.text, text: String(content.conversation || '') }
  if (type === 'extendedTextMessage') return { type, label: LABEL.text, text: String(content.extendedTextMessage?.text || '') }
  if (MEDIA[type]) {
    const node = content[type]
    const kind = MEDIA[type]
    return { type, kind, node, label: kind === 'audio' && node.ptt ? LABEL.ptt : LABEL[kind], text: String(node.caption || '') }
  }
  return { type, label: LABEL[type] || 'Pesan' , text: '' }
}

function revokeOf(msg) {
  const m = msg?.message
  if (!m) return null
  const content = normalizeMessageContent(m) || m
  const pm = content.protocolMessage || m.protocolMessage
  if (!pm) return null
  if (!(pm.type === 0 || pm.type === 'REVOKE') || !pm.key?.id) return null
  return { id: pm.key.id }
}

// ---------- simpan pesan masuk ----------
function evict() {
  const now = Date.now()
  for (const [id, e] of cache) {
    if (now - e.at > TTL || cache.size > MAX_MSG || diskTotal > MEDIA_TOTAL) drop(id)
    else break
  }
  while (handled.size > 3000) handled.delete(handled.keys().next().value)
}
function drop(id) {
  const e = cache.get(id)
  if (!e) return
  cache.delete(id)
  if (e.file) { diskTotal -= e.size || 0; fs.promises.unlink(e.file).catch(() => {}) }
}

async function downloadNode(node, kind) {
  const stream = await downloadContentFromMessage(node, kind)
  const chunks = []
  let size = 0
  for await (const c of stream) {
    size += c.length
    if (size > MEDIA_MAX) throw new Error('berkas terlalu besar')
    chunks.push(c)
  }
  const buf = Buffer.concat(chunks)
  if (!buf.length) throw new Error('media kosong')
  return buf
}

async function saveMedia(e) {
  const buf = await downloadNode(e.node, e.kind)
  const file = path.join(DIR, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.bin`)
  try {
    await fs.promises.writeFile(file, buf)
    e.file = file
    e.size = buf.length
    diskTotal += buf.length
  } catch {
    if (buf.length <= 5 * 1024 * 1024) e.buf = buf // disk penuh/tidak bisa ditulis: simpan di memori (kecil saja)
  }
  evict()
}

function remember(msg) {
  const id = msg?.key?.id
  const chat = msg?.key?.remoteJid
  if (!id || !chat || !msg.message || msg.key.fromMe) return
  if (chat === 'status@broadcast' || chat.endsWith('@newsletter') || chat.endsWith('@broadcast')) return
  const isGroup = chat.endsWith('@g.us')
  if (!isEnabled(chat, isGroup)) return
  const info = describe(msg)
  if (!info) return
  const entry = {
    id, chat, isGroup, key: msg.key, message: msg.message, pushName: msg.pushName || '',
    sender: isGroup ? (msg.key.participant || msg.participant || '') : chat,
    ts: Number(msg.messageTimestamp) || Math.floor(Date.now() / 1000), at: Date.now(), ...info
  }
  cache.set(id, entry)
  evict()
  if (entry.kind && numOf(entry.node?.fileLength) <= MEDIA_MAX) {
    entry.dl = saveMedia(entry).catch((err) => log('media tidak terunduh saat masuk:', err.message)).finally(() => { entry.dl = null })
  }
}

// ---------- kirim ulang ----------
const rawSend = (sock) => (typeof sock.__rawSend === 'function' ? sock.__rawSend : sock.sendMessage.bind(sock))

function ownerDest(sock) {
  try {
    const num = require('./owners.js').all().find((x) => /^\d{6,}$/.test(x))
    if (num) return `${num}@s.whatsapp.net`
  } catch {}
  const me = userOf(sock.user?.id)
  return me ? `${me}@s.whatsapp.net` : null
}

function clock(ts) {
  try { return new Date(ts * 1000).toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false }).replace(/\./g, ':') + ' WIB' } catch { return '-' }
}

function header(title, e, deleter) {
  const who = e.sender ? `@${userOf(e.sender)}${e.pushName ? ` (${e.pushName})` : ''}` : (e.pushName || userOf(e.chat))
  const lines = [`╭─▣「 *${title}* 」▣─╮`, `┃ ✦ Pengirim : ${who}`]
  if (!e.isGroup) lines.push(`┃ ✦ Chat : ${e.pushName || userOf(e.chat)}`)
  if (e.isGroup && deleter && userOf(deleter) !== userOf(e.sender)) lines.push(`┃ ✦ Dihapus oleh : @${userOf(deleter)}`)
  lines.push(`┃ ✦ Dikirim : ${clock(e.ts)}`, `┃ ✦ Tipe : ${e.label}`, '╰─────────────➤')
  return lines.join('\n')
}

async function resend(sock, e, deleter, title) {
  const send = rawSend(sock)
  const dest = e.isGroup ? e.chat : ownerDest(sock)
  if (!dest) return log('tujuan kiriman tidak ditemukan')
  const mentions = [...new Set([e.sender, e.isGroup ? deleter : null].filter((j) => j && /@(s\.whatsapp\.net|lid)$/.test(j)))]
  const head = header(title, e, deleter)

  // media: tunggu unduhan awal, kalau belum ada coba unduh sekarang
  let buf = null
  if (e.kind) {
    if (e.dl) await e.dl
    try { if (e.file) buf = await fs.promises.readFile(e.file) } catch {}
    if (!buf && e.buf) buf = e.buf
    if (!buf) { try { buf = await downloadNode(e.node, e.kind) } catch (err) { log('unduh ulang gagal:', err.message) } }
  }

  if (e.type === 'conversation' || e.type === 'extendedTextMessage') {
    return send(dest, { text: `${head}\n\n${e.text}`, mentions })
  }

  if (e.kind && buf) {
    const cap = e.text ? `${head}\n\n${e.text}` : head
    const n = e.node
    if (e.kind === 'image') return send(dest, { image: buf, caption: cap, mimetype: n.mimetype || 'image/jpeg', mentions })
    if (e.kind === 'video') return send(dest, { video: buf, caption: cap, mimetype: n.mimetype || 'video/mp4', gifPlayback: !!n.gifPlayback, mentions })
    if (e.kind === 'document') return send(dest, { document: buf, caption: cap, mimetype: n.mimetype || 'application/octet-stream', fileName: n.fileName || 'file', mentions })
    await send(dest, { text: head, mentions })
    if (e.kind === 'audio') return send(dest, { audio: buf, mimetype: n.mimetype || 'audio/ogg; codecs=opus', ptt: !!n.ptt })
    if (e.kind === 'sticker') return send(dest, { sticker: buf })
  }

  // kontak, lokasi, polling, atau media yang tidak bisa diunduh: coba teruskan pesan aslinya
  await send(dest, { text: head, mentions })
  try {
    await send(dest, { forward: { key: e.key, message: e.message } })
  } catch (err) {
    log('gagal meneruskan pesan asli:', err.message)
    await send(dest, { text: e.kind ? '_Media tidak bisa dipulihkan (sudah dihapus dari server WhatsApp)._' : '_Isi pesan tidak bisa ditampilkan ulang._' })
  }
}

async function handleRevoke(sock, id, deleter) {
  if (!id || handled.has(id)) return
  handled.set(id, Date.now())
  const e = cache.get(id)
  if (!e) return log(`pesan ${id} dihapus tapi tidak ada salinannya (dikirim sebelum fitur aktif / bot offline)`)
  if (!isEnabled(e.chat, e.isGroup)) return
  try {
    await resend(sock, e, deleter, e.isGroup ? 'ANTIDELETE' : 'ANTIDELETE • CHAT PRIBADI')
  } catch (err) {
    log('gagal mengirim ulang:', err?.message || err)
  } finally {
    drop(id)
  }
}

// Dipanggil bot.js untuk SETIAP pesan dari messages.upsert (sebelum dedup & sebelum pemrosesan perintah). Tidak pernah melempar error.
function onUpsert(sock, msg, type) {
  try {
    const rv = revokeOf(msg)
    if (rv) {
      if (type === 'notify' && !msg.key.fromMe) handleRevoke(sock, rv.id, msg.key.participant || msg.participant || msg.key.remoteJid).catch((e) => log(e?.message || e))
      return true
    }
    if (type === 'notify') remember(msg)
  } catch (err) { log('onUpsert:', err?.message || err) }
  return false
}

// Jalur kedua: sebagian versi Baileys melaporkan penghapusan lewat messages.update (messageStubType REVOKE = 1)
function attach(sock) {
  if (!sock?.ev || sock.__antideleteAttached) return
  sock.__antideleteAttached = true
  sock.ev.on('messages.update', (updates) => {
    for (const u of updates || []) {
      try {
        const up = u.update || {}
        const revoked = up.messageStubType === 1 || up.messageStubType === 'REVOKE' || up.message === null
        if (!revoked || !u.key?.id) continue
        if (up.key?.fromMe || u.key.fromMe) continue
        const deleter = up.key?.participant || u.key.participant || u.key.remoteJid
        handleRevoke(sock, u.key.id, deleter).catch((e) => log(e?.message || e))
      } catch (err) { log('messages.update:', err?.message || err) }
    }
  })
}

setInterval(evict, 10 * 60 * 1000).unref?.()

module.exports = { attach, onUpsert, isEnabled, setChat, setDm, setAll, snapshot, _cache: cache, _handle: handleRevoke }
