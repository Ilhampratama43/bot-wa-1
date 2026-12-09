// lib/platform/telegram.js — transport Telegram (Bot API, long polling, tanpa dependency tambahan).
// Tampilan: parse_mode HTML penuh (<b> <i> <s> <code> <pre> <blockquote>), tombol inline keyboard, tanpa emoji.
'use strict'
const { makeSock, dispatch, extractActions, textOf, mediaOf } = require('./shim')
const { waToHtml, chunk } = require('./format')
const { plain } = require('./icons')
const menu = require('./menu')

const cfg = () => global.telegram || {}
const jidUser = (id) => `tg_${id}@s.whatsapp.net`
const jidChat = (chat) => (chat.type === 'private' ? jidUser(chat.id) : `tg_${String(chat.id).replace('-', 'n')}@g.us`)
const chatIdOf = (jid) => {
  const u = String(jid).split('@')[0].replace(/^tg_/, '')
  return u.startsWith('n') ? '-' + u.slice(1) : u
}
const userIdOf = (jid) => String(jid).split('@')[0].replace(/^tg_/, '')
const keyId = (chatId, mid) => `TG${chatId}_${mid}`
const parseKey = (id) => { const m = /^TG(-?\d+)_(\d+)$/.exec(String(id || '')); return m ? { chatId: m[1], messageId: Number(m[2]) } : null }

class Telegram {
  constructor(token) {
    this.token = token
    this.base = `https://api.telegram.org/bot${token}`
    this.fileBase = `https://api.telegram.org/file/bot${token}`
    this.offset = 0
    this.running = false
    this.cb = new Map() // id panjang -> data callback
    this.admins = new Map() // chatId -> {t, list}
  }

  async api(method, params = {}, form) {
    const res = await fetch(`${this.base}/${method}`, form
      ? { method: 'POST', body: form }
      : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(params) })
    const j = await res.json().catch(() => ({}))
    if (!j.ok) { const e = new Error(j.description || `Telegram ${method} gagal (${res.status})`); e.code = j.error_code; throw e }
    return j.result
  }

  // ---- WA-like message dari pesan Telegram ----
  fileFn(fileId) {
    return async () => {
      const f = await this.api('getFile', { file_id: fileId })
      const r = await fetch(`${this.fileBase}/${f.file_path}`)
      if (!r.ok) throw new Error('unduh media Telegram gagal')
      return Buffer.from(await r.arrayBuffer())
    }
  }

  mediaNode(m) {
    if (m.photo?.length) { const p = m.photo[m.photo.length - 1]; return { type: 'imageMessage', fileId: p.file_id, node: { mimetype: 'image/jpeg', fileLength: p.file_size || 0, width: p.width, height: p.height } } }
    if (m.animation) return { type: 'videoMessage', fileId: m.animation.file_id, node: { mimetype: m.animation.mime_type || 'video/mp4', gifPlayback: true, seconds: m.animation.duration } }
    if (m.video) return { type: 'videoMessage', fileId: m.video.file_id, node: { mimetype: m.video.mime_type || 'video/mp4', seconds: m.video.duration, fileLength: m.video.file_size || 0 } }
    if (m.video_note) return { type: 'videoMessage', fileId: m.video_note.file_id, node: { mimetype: 'video/mp4', seconds: m.video_note.duration } }
    if (m.voice) return { type: 'audioMessage', fileId: m.voice.file_id, node: { mimetype: m.voice.mime_type || 'audio/ogg; codecs=opus', ptt: true, seconds: m.voice.duration } }
    if (m.audio) return { type: 'audioMessage', fileId: m.audio.file_id, node: { mimetype: m.audio.mime_type || 'audio/mpeg', seconds: m.audio.duration, fileName: m.audio.file_name } }
    if (m.sticker) return { type: 'stickerMessage', fileId: m.sticker.file_id, node: { mimetype: m.sticker.is_video ? 'video/webm' : m.sticker.is_animated ? 'application/x-tgsticker' : 'image/webp', isAnimated: !!(m.sticker.is_animated || m.sticker.is_video) } }
    if (m.document) return { type: 'documentMessage', fileId: m.document.file_id, node: { mimetype: m.document.mime_type || 'application/octet-stream', fileName: m.document.file_name || 'file', fileLength: m.document.file_size || 0 } }
    return null
  }

  normalizeText(raw) {
    let t = String(raw || '')
    if (t.startsWith('/')) {
      const first = t.split(/\s/)[0]
      const cmd = first.slice(1).replace(/@\w+$/, '').toLowerCase()
      const rest = t.slice(first.length)
      const pf = (require('../../config').prefix || '.')
      t = (cmd === 'start' ? pf + 'menu' : pf + cmd) + rest
    }
    return t
  }

  toWA(m, depth = 0) {
    const chat = m.chat, from = m.from || { id: chat.id }
    const media = this.mediaNode(m)
    const body = this.normalizeText(m.text || m.caption || '')
    const ci = {}
    const mentioned = []
    for (const e of [...(m.entities || []), ...(m.caption_entities || [])]) if (e.type === 'text_mention' && e.user) mentioned.push(jidUser(e.user.id))
    if (mentioned.length) ci.mentionedJid = mentioned
    if (m.reply_to_message && depth === 0) {
      const r = m.reply_to_message
      const q = this.toWA(r, 1)
      ci.stanzaId = keyId(r.chat.id, r.message_id)
      ci.participant = jidUser((r.from || {}).id || r.chat.id)
      ci.quotedMessage = q.message
      ci.__pfQuoted = q.__pfDownload
    }
    let message
    if (media) message = { [media.type]: { ...media.node, caption: body, url: 'tg://' + media.fileId, contextInfo: ci } }
    else if (m.location) message = { locationMessage: { degreesLatitude: m.location.latitude, degreesLongitude: m.location.longitude, contextInfo: ci } }
    else if (Object.keys(ci).length) message = { extendedTextMessage: { text: body, contextInfo: ci } }
    else message = { conversation: body }
    const msg = {
      key: { remoteJid: jidChat(chat), fromMe: false, id: keyId(chat.id, m.message_id), participant: chat.type === 'private' ? undefined : jidUser(from.id) },
      message,
      messageTimestamp: m.date,
      pushName: [from.first_name, from.last_name].filter(Boolean).join(' ') || from.username || String(from.id),
      __pf: { platform: 'telegram', chatId: chat.id, messageId: m.message_id }
    }
    if (media) msg.__pfDownload = this.fileFn(media.fileId)
    return msg
  }

  // ---- keluar ----
  markup(content) {
    const acts = extractActions(content)
    if (!acts.length) return undefined
    const btns = acts.slice(0, 40).map((a) => {
      if (a.url) return { text: plain(a.label), url: a.url }
      let data = 'c:' + a.id
      if (Buffer.byteLength(data) > 64) { const k = 'k' + this.cb.size; this.cb.set(k, a.id); data = 'k:' + k }
      return { text: plain(a.label), callback_data: data }
    })
    const rows = []
    for (let i = 0; i < btns.length; i += 2) rows.push(btns.slice(i, i + 2))
    return { inline_keyboard: rows }
  }

  async sendText(chatId, text, extra = {}) {
    const parts = chunk(String(text || ''), 3300).map(waToHtml)
    let last
    for (let i = 0; i < parts.length; i++) {
      const p = { chat_id: chatId, text: parts[i] || '-', parse_mode: 'HTML', ...(i === parts.length - 1 ? extra : { ...extra, reply_markup: undefined }) }
      try { last = await this.api('sendMessage', p) }
      catch (e) {
        if (/parse entities|can't parse/i.test(e.message)) last = await this.api('sendMessage', { ...p, parse_mode: undefined, text: parts[i].replace(/<[^>]+>/g, '') })
        else throw e
      }
    }
    return last
  }

  async send(jid, content, opts = {}) {
    const chatId = chatIdOf(jid)
    const q = opts.quoted?.key?.id ? parseKey(opts.quoted.key.id) : null
    const extra = {}
    if (q && String(q.chatId) === String(chatId)) { extra.reply_to_message_id = q.messageId; extra.allow_sending_without_reply = true }
    const markup = this.markup(content)
    if (markup) extra.reply_markup = markup
    let sent
    if (content.delete) { const k = parseKey(content.delete.id); if (k) await this.api('deleteMessage', { chat_id: k.chatId, message_id: k.messageId }).catch(() => {}); return { key: content.delete } }
    if (content.react) return { key: content.react.key } // reaksi = emoji, dilewati supaya tampilan tetap tanpa emoji
    if (content.edit) {
      const k = parseKey(content.edit.id)
      if (k) { await this.api('editMessageText', { chat_id: k.chatId, message_id: k.messageId, text: waToHtml(textOf(content)) || '-', parse_mode: 'HTML', reply_markup: markup }).catch(() => {}); return { key: content.edit } }
    }
    if (content.location) {
      sent = await this.api('sendLocation', { chat_id: chatId, latitude: content.location.degreesLatitude, longitude: content.location.degreesLongitude, ...extra })
    } else {
      const md = mediaOf(content)
      if (md) sent = await this.sendMedia(chatId, md, content, extra)
      else sent = await this.sendText(chatId, textOf(content), extra)
    }
    const id = sent ? keyId(chatId, sent.message_id) : keyId(chatId, 0)
    return { key: { remoteJid: jid, fromMe: true, id }, message: content, messageTimestamp: Math.floor(Date.now() / 1000) }
  }

  async sendMedia(chatId, md, content, extra) {
    const map = { image: ['sendPhoto', 'photo'], video: md.gif ? ['sendAnimation', 'animation'] : ['sendVideo', 'video'], audio: md.ptt ? ['sendVoice', 'voice'] : ['sendAudio', 'audio'], document: ['sendDocument', 'document'], sticker: ['sendSticker', 'sticker'] }
    let [method, field] = map[md.kind]
    const src = md.data
    const caption = md.kind === 'sticker' ? '' : waToHtml(textOf({ ...content, text: undefined, caption: md.caption }))
    const form = new FormData()
    form.append('chat_id', String(chatId))
    if (caption) { form.append('caption', caption.slice(0, 1000)); form.append('parse_mode', 'HTML') }
    for (const [k, v] of Object.entries(extra)) if (v !== undefined) form.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v))
    if (Buffer.isBuffer(src) || src instanceof Uint8Array) form.append(field, new Blob([src], { type: md.mimetype || undefined }), md.fileName || `file.${md.kind === 'image' ? 'jpg' : md.kind === 'video' ? 'mp4' : md.kind === 'audio' ? 'ogg' : md.kind === 'sticker' ? 'webp' : 'bin'}`)
    else if (src && src.url) form.append(field, src.url)
    else if (typeof src === 'string') form.append(field, src)
    else throw new Error('sumber media tidak dikenali')
    try { return await this.api(method, null, form) }
    catch (e) { // stiker animasi WA (webp) tidak diterima Telegram -> kirim sebagai dokumen
      if (md.kind === 'sticker') { const f2 = new FormData(); f2.append('chat_id', String(chatId)); f2.append('document', new Blob([src]), 'sticker.webp'); return this.api('sendDocument', null, f2) }
      throw e
    }
  }

  // ---- grup ----
  async adminsOf(chatId) {
    const c = this.admins.get(chatId)
    if (c && Date.now() - c.t < 30000) return c.list
    const list = await this.api('getChatAdministrators', { chat_id: chatId })
    this.admins.set(chatId, { t: Date.now(), list })
    return list
  }
  async groupMetadata(jid) {
    const chatId = chatIdOf(jid)
    const [chat, admins] = await Promise.all([this.api('getChat', { chat_id: chatId }), this.adminsOf(chatId)])
    return {
      id: jid, subject: chat.title || '', desc: chat.description || '', owner: jidUser((admins.find((a) => a.status === 'creator') || {}).user?.id || 0),
      participants: admins.map((a) => ({ id: jidUser(a.user.id), admin: a.status === 'creator' ? 'superadmin' : 'admin' })),
      size: await this.api('getChatMemberCount', { chat_id: chatId }).catch(() => admins.length)
    }
  }
  async participantsUpdate(jid, users, action) {
    const chatId = chatIdOf(jid)
    const res = []
    for (const u of users) {
      const uid = userIdOf(u)
      try {
        if (action === 'remove') { await this.api('banChatMember', { chat_id: chatId, user_id: uid }); await this.api('unbanChatMember', { chat_id: chatId, user_id: uid, only_if_banned: true }) }
        else if (action === 'promote') await this.api('promoteChatMember', { chat_id: chatId, user_id: uid, can_delete_messages: true, can_restrict_members: true, can_pin_messages: true, can_invite_users: true, can_manage_chat: true })
        else if (action === 'demote') await this.api('promoteChatMember', { chat_id: chatId, user_id: uid, can_delete_messages: false, can_restrict_members: false, can_pin_messages: false, can_invite_users: false, can_manage_chat: false })
        else { res.push({ status: '403', jid: u }); continue } // add: Telegram tidak mengizinkan bot menambah anggota
        this.admins.delete(chatId)
        res.push({ status: '200', jid: u })
      } catch (e) { res.push({ status: '403', jid: u, error: e.message }) }
    }
    return res
  }
  async call(name, jid, v) {
    const chatId = chatIdOf(jid || '')
    if (name === 'groupUpdateSubject') return this.api('setChatTitle', { chat_id: chatId, title: v })
    if (name === 'groupUpdateDescription') return this.api('setChatDescription', { chat_id: chatId, description: v })
    if (name === 'groupSettingUpdate') { const lock = v === 'announcement'; return this.api('setChatPermissions', { chat_id: chatId, permissions: { can_send_messages: !lock, can_send_audios: !lock, can_send_documents: !lock, can_send_photos: !lock, can_send_videos: !lock, can_send_other_messages: !lock, can_send_polls: !lock } }) }
    if (name === 'groupInviteCode') return String(await this.api('exportChatInviteLink', { chat_id: chatId })).replace(/^https?:\/\/t\.me\//, '')
    if (name === 'groupLeave') return this.api('leaveChat', { chat_id: chatId })
    if (name === 'profilePictureUrl') return undefined
  }
  typing(jid) { return this.api('sendChatAction', { chat_id: chatIdOf(jid), action: 'typing' }).catch(() => {}) }

  // ---- polling ----
  async start() {
    const me = await this.api('getMe')
    this.me = me
    const botJid = jidUser(me.id)
    this.sock = makeSock({ platform: 'telegram', botJid, botName: me.first_name, transport: this })
    await this.api('deleteWebhook', { drop_pending_updates: false }).catch(() => {})
    await this.api('setMyCommands', { commands: [{ command: 'menu', description: 'Menu utama' }, { command: 'help', description: 'Bantuan' }, { command: 'ping', description: 'Cek bot' }, { command: 'owner', description: 'Kontak owner' }] }).catch(() => {})
    this.running = true
    console.log(`[TELEGRAM] tersambung sebagai @${me.username}`)
    this.loop()
  }
  stop() { this.running = false }

  async loop() {
    let backoff = 1000
    while (this.running) {
      try {
        const ups = await this.api('getUpdates', { offset: this.offset, timeout: 30, allowed_updates: ['message', 'callback_query'] })
        backoff = 1000
        for (const u of ups) { this.offset = u.update_id + 1; this.onUpdate(u).catch((e) => console.log('[TELEGRAM] error:', e.message)) }
      } catch (e) {
        console.log('[TELEGRAM] polling error:', e.message)
        await new Promise((r) => setTimeout(r, backoff)); backoff = Math.min(backoff * 2, 30000)
      }
    }
  }

  async onUpdate(u) {
    if (u.callback_query) {
      const q = u.callback_query
      this.api('answerCallbackQuery', { callback_query_id: q.id }).catch(() => {})
      let id = String(q.data || '')
      if (id.startsWith('k:')) id = this.cb.get(id.slice(2)) || ''
      else if (id.startsWith('c:')) id = id.slice(2)
      if (!id || !q.message) return
      const m = { ...q.message, from: q.from, text: id, entities: [], reply_to_message: undefined }
      return this.handle(this.toWA(m), q.message.chat, q.from)
    }
    const m = u.message
    if (!m || (m.from && m.from.is_bot)) return
    if (m.new_chat_members || m.left_chat_member) return
    return this.handle(this.toWA(m), m.chat, m.from)
  }

  async handle(msg, chat, from) {
    const body = msg.message.conversation || msg.message.extendedTextMessage?.text || Object.values(msg.message)[0]?.caption || ''
    const sender = jidUser(from.id)
    const owners = require('../owners.js')
    const ctx = { platform: 'telegram', sender, isOwner: owners.isOwner(sender) }
    if (menu.isMenuCommand(body)) {
      const out = menu.render('telegram', { text: body, isOwner: ctx.isOwner, isAdmin: false, isPremium: require('../adapter/owner.js').isPremium(sender), name: msg.pushName })
      return this.sendText(chat.id, out.text, { reply_markup: out.markup ? this.markup({ buttons: out.markup }) : undefined, link_preview_options: { is_disabled: true } })
    }
    return dispatch(this.sock, msg, ctx)
  }
}

module.exports = { Telegram, jidUser, jidChat, chatIdOf, parseKey }
