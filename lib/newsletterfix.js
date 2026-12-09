// lib/newsletterfix.js — penambal sock.newsletterMetadata
// Masalah: pada beberapa versi WhatsApp/Baileys, balasan data saluran bukan JSON ("Unexpected token ... is not valid JSON"),
// sehingga .setch, .idch, .upch, .swch, .cekidch, dll gagal. Penambal ini mencoba cara asli dulu; kalau gagal karena balasan
// tidak terbaca, ID saluran diambil langsung dari isi balasan mentah, lalu nama diambil dari halaman publik saluran.
'use strict'

const JID_RE = /(\d{12,24})@newsletter/i
const RAW_ID_RE = /1203\d{10,16}/

// jalankan fn() sambil merekam teks yang gagal di-JSON.parse
async function withCapture(fn) {
  const orig = JSON.parse
  const cap = { text: null }
  JSON.parse = function (text, reviver) {
    try { return orig.call(this, text, reviver) } catch (e) {
      if (cap.text == null && typeof text === 'string' && RAW_ID_RE.test(text)) cap.text = text
      throw e
    }
  }
  try { return { value: await fn(), cap } } catch (error) { return { error, cap } } finally { JSON.parse = orig }
}

async function publicName(code) {
  try {
    if (typeof fetch !== 'function' || !code) return ''
    const res = await fetch(`https://whatsapp.com/channel/${code}`, { headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36' }, signal: AbortSignal.timeout(12000) })
    const html = await res.text()
    const t = html.match(/<meta property="og:title" content="([^"]+)"/i)?.[1] || html.match(/<title>(.*?)<\/title>/i)?.[1] || ''
    return t.replace(/<\/?[^>]+>/g, '').split('|')[0].trim()
  } catch { return '' }
}

function patch(sock) {
  if (!sock || sock.__nlfix || typeof sock.newsletterMetadata !== 'function') return sock
  sock.__nlfix = true
  const orig = sock.newsletterMetadata.bind(sock)
  const memo = new Map() // "type:key" -> hasil darurat (kode undangan tidak berubah)

  sock.newsletterMetadata = async function newsletterMetadata(type, key, ...rest) {
    const r = await withCapture(() => orig(type, key, ...rest))
    if (!r.error) return r.value

    const msg = String(r.error?.message || r.error)
    const id = r.cap.text && (r.cap.text.match(JID_RE)?.[0] || (r.cap.text.match(RAW_ID_RE)?.[0] + '@newsletter'))
    const jidKey = String(type).toLowerCase() === 'jid' ? String(key) : ''
    const found = id || jidKey
    if (!found || !/JSON|Unexpected|token/i.test(msg) && !r.cap.text) throw r.error

    const mk = `${type}:${key}`
    if (memo.has(mk)) return memo.get(mk)
    const code = String(type).toLowerCase() === 'invite' ? String(key) : ''
    const name = (await publicName(code)) || 'Saluran WhatsApp'
    const md = { id: found, name: { text: name }, thread_metadata: { name: { text: name }, invite: code }, invite: code, subscribers: 0, viewer_metadata: {}, __fallback: true }
    memo.set(mk, md)
    console.log(`[NEWSLETTER] balasan tidak berformat JSON, ID diambil langsung: ${found}`)
    return md
  }
  return sock
}

module.exports = { patch, withCapture }
