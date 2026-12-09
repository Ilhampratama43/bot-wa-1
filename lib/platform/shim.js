// lib/platform/shim.js — "socket" palsu bergaya Baileys untuk Telegram/Discord.
// Seluruh handler bot (cek owner/admin/premium, limit, 3.800 fitur) tetap jalan di jalur yang SAMA dengan WhatsApp;
// yang berbeda hanya pengiriman keluar, yang diterjemahkan ke API platform lewat objek `transport`.
'use strict'
const { AsyncLocalStorage } = require('async_hooks')
const als = new AsyncLocalStorage()

// ---- tombol dari berbagai bentuk konten Baileys -> daftar datar [{label, id, url}] ----
function extractActions(c) {
  const out = []
  const add = (label, id, url, desc) => { if (label && (id || url)) out.push({ label: String(label).slice(0, 80), id: id ? String(id) : '', url: url || '', desc: desc || '' }) }
  for (const b of c.buttons || []) add(b.buttonText?.displayText || b.displayText, b.buttonId || b.id)
  for (const b of c.interactiveButtons || c.nativeFlow?.buttons || []) {
    let p = {}; try { p = JSON.parse(b.buttonParamsJson || '{}') } catch {}
    if (b.name === 'cta_url') add(p.display_text, '', p.url || p.merchant_url)
    else if (b.name === 'single_select') for (const s of p.sections || []) for (const r of s.rows || []) add(r.title, r.id, '', r.description)
    else if (b.name === 'cta_copy') continue
    else add(p.display_text, p.id)
  }
  for (const b of c.templateButtons || []) {
    if (b.quickReplyButton) add(b.quickReplyButton.displayText, b.quickReplyButton.id)
    if (b.urlButton) add(b.urlButton.displayText, '', b.urlButton.url)
  }
  for (const s of c.sections || []) for (const r of s.rows || []) add(r.title, r.rowId || r.id, '', r.description)
  return out
}

// teks gabungan: title + isi + footer
function textOf(c) {
  const body = c.text ?? c.caption ?? c.body ?? ''
  const head = c.title || c.header?.title || ''
  const foot = c.footer || ''
  return [head && `*${head}*`, body, foot && `_${foot}_`].filter(Boolean).join('\n\n')
}

function mediaOf(c) {
  for (const k of ['image', 'video', 'audio', 'document', 'sticker']) {
    if (c[k]) return { kind: k, data: c[k], mimetype: c.mimetype, fileName: c.fileName, ptt: !!c.ptt, gif: !!c.gifPlayback, caption: c.caption || '' }
  }
  return null
}

// ---- socket palsu ----
const NOOP_OK = new Set(['sendPresenceUpdate', 'presenceSubscribe', 'readMessages', 'updateBlockStatus', 'sendReceipt', 'sendReceipts', 'chatModify', 'updateProfileStatus', 'updateProfileName', 'updateProfilePicture', 'query', 'relayMessage', 'newsletterMetadata'])

function makeSock({ platform, botJid, botName, transport }) {
  const target = {
    __platform: platform,
    user: { id: botJid, lid: botJid, name: botName },
    authState: { creds: { me: { id: botJid, name: botName } } },
    ev: { on() {}, off() {}, removeAllListeners() {}, emit() {}, process() {} },
    ws: { on() {}, close() {}, isOpen: true },
    async sendMessage(jid, content, opts = {}) { return transport.send(jid, content || {}, opts) },
    async groupMetadata(jid) { return transport.groupMetadata(jid) },
    async groupParticipantsUpdate(jid, users, action) { return transport.participantsUpdate(jid, users, action) },
    async groupUpdateSubject(jid, v) { return transport.call('groupUpdateSubject', jid, v) },
    async groupUpdateDescription(jid, v) { return transport.call('groupUpdateDescription', jid, v) },
    async groupSettingUpdate(jid, v) { return transport.call('groupSettingUpdate', jid, v) },
    async groupInviteCode(jid) { return transport.call('groupInviteCode', jid) },
    async groupLeave(jid) { return transport.call('groupLeave', jid) },
    async profilePictureUrl(jid) { return transport.call('profilePictureUrl', jid) },
    async sendPresenceUpdate(state, jid) { if (state === 'composing' && transport.typing) return transport.typing(jid) },
    async groupFetchAllParticipating() { return {} },
    async onWhatsApp(...ids) { return ids.flat().map((id) => ({ jid: id, exists: true })) },
    async fetchStatus() { return null },
    async waUploadToServer() { throw new Error('fitur ini khusus WhatsApp') }
  }
  return new Proxy(target, {
    get(t, p) {
      if (p in t) return t[p]
      if (typeof p === 'symbol' || p === 'then' || p === 'toJSON' || p === 'inspect') return undefined
      if (NOOP_OK.has(p)) return async () => undefined
      // fungsi khusus WhatsApp yang tidak ada padanannya: diam saja supaya fitur lain tidak ikut error
      return async () => undefined
    }
  })
}

// ---- kirim pesan masuk ke handler utama (menunggu bot WA selesai start bila perlu) ----
const waiting = []
function dispatch(sock, msg, ctx) {
  const run = () => als.run(ctx || {}, () => global.__vxHandleUpsert(sock, { messages: [msg], type: 'notify' }))
  if (typeof global.__vxHandleUpsert === 'function') return Promise.resolve(run())
  return new Promise((res) => { waiting.push(() => res(run())) })
}
setInterval(() => {
  if (typeof global.__vxHandleUpsert === 'function' && waiting.length) for (const f of waiting.splice(0)) Promise.resolve(f()).catch(() => {})
}, 1000).unref()

const current = () => als.getStore() || {}

module.exports = { makeSock, dispatch, current, extractActions, textOf, mediaOf }
