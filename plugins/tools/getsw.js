// tools/getsw — ambil media/teks Status WhatsApp atau Status Grup: balas (reply) statusnya dengan .getsw
const baileys = require('@whiskeysockets/baileys')
const { normalizeMessageContent, downloadContentFromMessage } = baileys

const MEDIA = { imageMessage: 'image', videoMessage: 'video', ptvMessage: 'video', audioMessage: 'audio', documentMessage: 'document', stickerMessage: 'sticker' }
const userOf = (j) => String(j || '').split('@')[0].split(':')[0]

// bungkus status grup / ephemeral / viewonce dibuka sampai ketemu isi aslinya
function unwrap(q) {
  let c = q
  for (let i = 0; c && i < 8; i++) {
    c = normalizeMessageContent(c) || c
    const gs = c.groupStatusMessageV2 || c.groupStatusMessage
    if (gs?.message) { c = gs.message; continue }
    break
  }
  return c
}

async function download(node, kind) {
  const stream = await downloadContentFromMessage(node, kind)
  const chunks = []
  for await (const ch of stream) chunks.push(ch)
  const buf = Buffer.concat(chunks)
  if (!buf.length) throw new Error('media kosong')
  return buf
}

module.exports = {
  name: 'getsw',
  command: ['getsw', 'gsw'],
  category: 'tools',
  desc: 'Ambil status WhatsApp / status grup (foto, video, audio, teks) dengan membalas statusnya',
  usage: 'balas status dengan .getsw',
  override: true,
  __ported: 10,
  run: async (c) => {
    const { sock, msg, from } = c
    const own = normalizeMessageContent(msg.message) || msg.message || {}
    const ctx = Object.values(own).find((v) => v && typeof v === 'object' && v.contextInfo?.quotedMessage)?.contextInfo
    if (!ctx) return c.reply(`Balas (reply) status atau status grup yang mau diambil dengan ${c.prefix}getsw`)

    const content = unwrap(ctx.quotedMessage)
    const type = Object.keys(content || {}).find((k) => k !== 'messageContextInfo' && content[k] != null)
    if (!type) return c.reply('Gagal: isi status tidak terbaca.')
    const q = { quoted: msg }
    const owner = ctx.participant ? `\nDari: @${userOf(ctx.participant)}` : ''
    const mentions = ctx.participant ? [ctx.participant] : []

    // status teks
    if (type === 'conversation' || type === 'extendedTextMessage') {
      const text = content.conversation || content.extendedTextMessage?.text || ''
      if (!text) return c.reply('Gagal: status teks kosong.')
      return sock.sendMessage(from, { text: `Status berhasil diambil${owner}\n\n${text}`, mentions }, q)
    }

    const kind = MEDIA[type]
    if (!kind) return c.reply('Yang kamu balas bukan status berisi foto, video, audio, atau teks.')
    const node = content[type]

    let buf = null
    let lastErr = ''
    try { buf = await download(node, kind) } catch (e) { lastErr = e?.message || String(e) }
    if (!buf) {
      // cadangan: minta WhatsApp mengunggah ulang media lalu unduh lagi
      try {
        const key = { remoteJid: ctx.remoteJid || 'status@broadcast', id: ctx.stanzaId, participant: ctx.participant, fromMe: false }
        buf = await baileys.downloadMediaMessage({ key, message: content }, 'buffer', {}, {
          logger: require('pino')({ level: 'silent' }),
          reuploadRequest: (m) => sock.updateMediaMessage(m)
        })
      } catch (e) { lastErr = e?.message || lastErr }
    }
    if (!buf || !buf.length) return c.reply(`Gagal mengunduh media status (${lastErr || 'tidak diketahui'}).\nStatus mungkin sudah kedaluwarsa (24 jam) atau dihapus.`)

    const cap = `Status berhasil diambil${owner}${node.caption ? `\n\n${node.caption}` : ''}`
    if (kind === 'image') return sock.sendMessage(from, { image: buf, caption: cap, mimetype: node.mimetype || 'image/jpeg', mentions }, q)
    if (kind === 'video') return sock.sendMessage(from, { video: buf, caption: cap, mimetype: node.mimetype || 'video/mp4', mentions }, q)
    if (kind === 'audio') return sock.sendMessage(from, { audio: buf, mimetype: node.mimetype || 'audio/mpeg', ptt: !!node.ptt }, q)
    if (kind === 'sticker') return sock.sendMessage(from, { sticker: buf }, q)
    return sock.sendMessage(from, { document: buf, mimetype: node.mimetype || 'application/octet-stream', fileName: node.fileName || 'status', caption: cap, mentions }, q)
  }
}
