// lib/antiswgc.js — Anti Status Grup (antiswgc) & hapus status grup (delswgc)
'use strict'
const { createStore } = require('./store')

const store = createStore('antiswgc', { chats: {}, kick: {} })
store.data.chats = store.data.chats || {}
store.data.kick = store.data.kick || {}

const userOf = (j) => String(j || '').split('@')[0].split(':')[0]
// pesan mentah (JANGAN dinormalisasi: normalizeMessageContent membuang pembungkus status grup)
const TYPES = ['groupStatusMessageV2', 'groupStatusMessage', 'groupStatusMentionMessage', 'groupMentionedMessage']

function isGroupStatus(message) {
  if (!message) return false
  let m = message
  for (let i = 0; m && i < 4; i++) {
    if (TYPES.some((t) => m[t])) return true
    m = m.ephemeralMessage?.message || m.viewOnceMessage?.message || m.viewOnceMessageV2?.message || m.documentWithCaptionMessage?.message || null
  }
  return false
}

const isOn = (chat) => !!store.data.chats[chat]
const isKick = (chat) => !!store.data.kick[chat]
function set(chat, on) { store.data.chats[chat] = !!on; store.save() }
function setKick(chat, on) { store.data.kick[chat] = !!on; if (on) store.data.chats[chat] = true; store.save() }

async function enforce({ sock, msg, from, sender, isOwner }) {
  if (!from.endsWith('@g.us') || !isOn(from) || msg.key.fromMe || isOwner) return false
  if (!isGroupStatus(msg.message)) return false
  let info
  try { info = await require('./utils').getGroupInfo(sock, from, sender) } catch { return false }
  if (info.isAdmin || !info.isBotAdmin) return false
  try { await sock.sendMessage(from, { delete: msg.key }) } catch (e) { console.log('[ANTISWGC] gagal hapus:', e.message); return false }
  const tag = `@${userOf(sender)}`
  if (isKick(from)) {
    try { await sock.groupParticipantsUpdate(from, [sender], 'remove') } catch (e) { console.log('[ANTISWGC] gagal kick:', e.message) }
    await sock.sendMessage(from, { text: `Status grup dari ${tag} dihapus dan pengirim dikeluarkan.`, mentions: [sender] }).catch(() => {})
  } else {
    await sock.sendMessage(from, { text: `Status grup dari ${tag} dihapus (antiswgc aktif).`, mentions: [sender] }).catch(() => {})
  }
  return true
}

module.exports = { isGroupStatus, isOn, isKick, set, setKick, enforce, store }
