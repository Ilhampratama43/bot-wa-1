// lib/platform/icons.js — ikon TANPA EMOJI untuk Telegram & Discord.
// Semua emoji di teks keluar diganti simbol teks (glyph) yang tampil sama di semua perangkat dan tidak berubah jadi emoji berwarna.
// Emoji yang tidak ada di tabel dibuang. Edit tabel MAP kalau mau ganti simbolnya.
'use strict'

// simbol yang AMAN (tampil sebagai teks, bukan emoji) — kalau sudah ada di teks, dibiarkan
const ALLOWED = new Set('★☆✦✧▸◆◇●○■□▪❯➜☰♪⌘❖⚑✎✓✗▲△◔◉'.split(''))

const MAP = {
  '✅': '✓', '✔': '✓', '☑': '✓', '❌': '✗', '✖': '✗', '❎': '✗', '🚫': '⊘', '⛔': '⊘',
  '⚠': '△', '❗': '!', '❕': '!', '❓': '?', '❔': '?', '‼': '!!', '⁉': '!?',
  '⏳': '◔', '⌛': '◔', '⏱': '◷', '⏰': '◷', '🕐': '◷', '🕒': '◷',
  '🔎': '⌕', '🔍': '⌕', '👤': '◉', '👥': '◉', '🧑': '◉', '👑': '♛', '🤖': '◈', '🛡': '◈', '🔒': '▣', '🔓': '▢', '🔑': '⚷',
  '📌': '▸', '📍': '▸', '👉': '▸', '➡': '➜', '▶': '▸', '🔹': '◆', '🔸': '◆', '🔷': '◆', '🔶': '◆', '🔺': '▲', '🔻': '▼',
  '🔥': '✦', '✨': '✦', '⭐': '★', '🌟': '★', '💫': '✧', '⚡': 'ϟ', '💎': '◇', '🏆': '♛', '🎖': '★', '🥇': '①', '🥈': '②', '🥉': '③',
  '📂': '▤', '📁': '▤', '📄': '▤', '📃': '▤', '📝': '✎', '✏': '✎', '🖊': '✎', '📋': '☰', '📊': '▥', '📈': '▥', '📉': '▥',
  '💰': '$', '💵': '$', '💸': '$', '🪙': '$', '💳': '▭', '🛒': '▭', '🏪': '▭', '🎁': '❖', '🎉': '✦', '🎊': '✦',
  '🎵': '♪', '🎶': '♪', '🎧': '♪', '🎤': '♪', '🎬': '▶', '📹': '▶', '🎥': '▶', '📷': '▣', '📸': '▣', '🖼': '▣', '🎨': '❖', '🎮': '◈', '🕹': '◈',
  '🎲': '◈', '🃏': '◈', '🏓': '●', '⚽': '●', '🏀': '●', '🎯': '◎', '🧩': '❖',
  '⚙': '⌘', '🔧': '⌘', '🛠': '⌘', '🔨': '⌘', '🧰': '⌘', '💻': '▭', '📱': '▯', '🖥': '▭', '⌨': '▭', '🔌': '⌁', '🔋': '▮', '📡': '◉',
  '🌐': '◎', '🔗': '⟡', '🔔': '◈', '🔕': '◇', '📢': '◈', '📣': '◈', '💬': '❯', '💭': '❯', '📨': '❯', '📩': '❯', '✉': '❯', '📧': '❯', '📞': '☎',
  '🕌': '◇', '🕋': '◇', '📿': '○', '🌙': '☾', '☪': '☾', '🤲': '◇', '📖': '▤', '📚': '▤', '🔖': '▸',
  '🍃': '❖', '🌱': '❖', '🌸': '✿', '🌹': '✿', '🍀': '❖', '🐱': '◈', '🐶': '◈', '🐾': '◈',
  '😀': '', '😂': '', '🤣': '', '😭': '', '😊': '', '😍': '', '😎': '', '🥰': '', '😤': '', '😡': '', '💢': '', '😳': '', '🙏': '', '👍': '', '👎': '', '👋': '', '👏': '', '💪': '', '❤': '', '💖': '', '💕': '', '💔': '', '😅': '', '🤔': '', '😏': '', '🥺': '', '😢': '', '😱': '', '🙄': '', '😘': '', '🤝': '', '✌': '', '🫡': '', '😴': '', '🤧': '', '😷': '',
  '🟢': '●', '🔴': '●', '🟡': '●', '🔵': '●', '⚪': '○', '⚫': '●', '🟠': '●', '🟣': '●',
  '♻': '↻', '🔄': '↻', '🔁': '↻', '⬆': '↑', '⬇': '↓', '⬅': '←', '↗': '↗', '↘': '↘',
  '🏠': '⌂', '🏢': '▭', '📦': '▣', '🚀': '➜', '🗑': '⊗', '🧹': '⊗', '🧾': '☰', '🔰': '◈', '🆔': 'ID', '🆕': 'NEW', '🔝': '▲', '🆓': 'FREE', '🅿': 'P'
}

const EMOJI_RE = /(?:(?:[0-9#*]\uFE0F?\u20E3)|(?:\p{Regional_Indicator}{1,2})|(?:\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}]|\u200D\p{Extended_Pictographic})*))( ?)/gu

function plain(text) {
  if (!text) return text
  const out = String(text).replace(EMOJI_RE, (full, sp) => {
    const m = sp ? full.slice(0, -1) : full
    const r = one(m)
    return r === '' ? '' : r + sp // emoji dibuang -> spasi sesudahnya ikut dibuang
  })
  return out.replace(/\uFE0F/g, '').replace(/[ \t]+$/gm, '')
}

function one(m) {
  const km = m.match(/^([0-9#*])\uFE0F?\u20E3$/)
  if (km) return km[1] + '.'
  const first = [...m][0]
  if (m.length === first.length && ALLOWED.has(first)) return m // simbol teks yang memang aman
  if (/^\p{Regional_Indicator}/u.test(m)) return ''
  return Object.prototype.hasOwnProperty.call(MAP, first) ? MAP[first] : ''
}

// ikon bernama untuk tampilan rich buatan sendiri (menu, kartu info)
const GLYPH = {
  title: '◈', bullet: '▸', sub: '◇', ok: '✓', no: '✗', warn: '△', wait: '◔', owner: '♛', admin: '◈', premium: '★', group: '◉',
  folder: '▤', tool: '⌘', link: '⟡', money: '$', game: '◈', music: '♪', search: '⌕', arrow: '➜', star: '★', dot: '●', line: '━'
}

module.exports = { plain, MAP, GLYPH, ALLOWED }
