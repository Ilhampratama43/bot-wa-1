// lib/auralys.js — pembuat poster "Auralys" (api.izzxd.my.id/api/maker/auralys): gambar + 1-4 lagu Spotify -> gambar/video.
// Kunci API: global.apiKeys.izzxd (settings.js) -> env IZZXD_APIKEY -> kunci bawaan di bawah (supaya langsung jalan
// walau settings.js belum diperbarui). Untuk mengganti kunci, isi global.apiKeys.izzxd di settings.js.
'use strict'
const axios = require('axios')
const apichain = require('./apichain')

const ENDPOINT = 'https://api.izzxd.my.id/api/maker/auralys'
const DEFAULTS = { version: 'orbit', ratio: '9:16' }
const isHttp = (s) => typeof s === 'string' && /^https?:\/\/\S+$/i.test(s.trim())
const userError = (msg) => Object.assign(new Error(msg), { user: true })

/**
 * ".auralys <lagu1> | <lagu2> | <lagu3> | <lagu4> v=orbit r=9:16"
 * Pemisah "|" (boleh nama lagu / link Spotify). Tanpa "|" dan semuanya link -> dipisah per spasi.
 */
function parseArgs(text) {
  let t = String(text || '').trim()
  const o = { ...DEFAULTS, tracks: [] }
  t = t.replace(/(?:^|\s)(?:v|version|versi)=(\S+)/i, (_, v) => { o.version = v.toLowerCase(); return ' ' })
  t = t.replace(/(?:^|\s)(?:r|ratio|rasio)=(\d{1,2}:\d{1,2})/i, (_, r) => { o.ratio = r; return ' ' })
  t = t.trim()
  let parts = t.includes('|') ? t.split('|') : t.split(/\s+/)
  if (!t.includes('|') && !parts.every(isHttp)) parts = [t] // satu nama lagu yang berspasi
  o.tracks = parts.map((s) => s.trim()).filter(Boolean)
  if (!o.tracks.length) throw userError('Isi minimal 1 lagu (nama atau link Spotify).')
  if (o.tracks.length > 4) throw userError('Maksimal 4 lagu.')
  return o
}

// cari URL hasil di dalam JSON respons (bentuk persisnya tidak terdokumentasi, jadi dicari secara umum)
function extractUrl(data) {
  const PREF = ['url', 'result', 'image', 'video', 'link', 'download', 'data', 'output']
  const walk = (v, depth = 0) => {
    if (depth > 4 || v == null) return null
    if (typeof v === 'string') return isHttp(v) ? v.trim() : null
    if (Array.isArray(v)) { for (const x of v) { const r = walk(x, depth + 1); if (r) return r } return null }
    if (typeof v === 'object') {
      for (const k of PREF) if (k in v) { const r = walk(v[k], depth + 1); if (r) return r }
      for (const k of Object.keys(v)) { const r = walk(v[k], depth + 1); if (r) return r }
    }
    return null
  }
  return walk(data)
}

function failureMessage(data) {
  if (!data || typeof data !== 'object') return ''
  if (data.status === false || data.success === false || data.error) {
    const m = data.message || data.msg || data.error || data.result
    return typeof m === 'string' ? m : 'API menolak permintaan'
  }
  return ''
}

const DEFAULT_KEY = 'izzxd-z93rgp8'
const getKey = () => (global.apiKeys && global.apiKeys.izzxd) || process.env.IZZXD_APIKEY || DEFAULT_KEY

/** Panggil API. http dapat diganti (pengujian). Mengembalikan { url } atau { buffer, contentType }. */
async function request({ imageUrl, tracks, version, ratio }, http = axios) {
  const apikey = getKey()
  const params = { image: imageUrl, version, ratio, apikey }
  tracks.forEach((t, i) => { params[`spotify${i + 1}`] = t })
  const res = await http.get(ENDPOINT, { params, timeout: 120000, responseType: 'arraybuffer', validateStatus: () => true, maxContentLength: 80 * 1024 * 1024 })
  const type = String(res.headers?.['content-type'] || '').toLowerCase()
  const buf = Buffer.from(res.data || [])
  if (/^(image|video)\//.test(type)) return { buffer: buf, contentType: type }
  let json
  try { json = JSON.parse(buf.toString('utf8')) } catch { throw new Error(`respons tidak dikenali (HTTP ${res.status})`) }
  const fail = failureMessage(json)
  if (fail) throw (res.status === 401 || res.status === 403 ? new Error(`API menolak kunci: ${fail}`) : new Error(fail))
  const url = extractUrl(json)
  if (!url) throw new Error(`API tidak mengembalikan link hasil (HTTP ${res.status})`)
  return { url }
}

/** Satu pintu: unduh hasil jika berupa link. Provider tercatat di apichain agar muncul di .fiturrusak api. */
async function generate(opts, http = axios) {
  const { result } = await apichain.runDetailed('auralys', [{
    name: 'izzxd',
    timeoutMs: 150000,
    fn: async () => {
      const r = await request(opts, http)
      if (r.buffer) return r.buffer
      const dl = await http.get(r.url, { responseType: 'arraybuffer', timeout: 90000, maxContentLength: 80 * 1024 * 1024 })
      const b = Buffer.from(dl.data || [])
      if (!b.length) throw new Error('file hasil kosong')
      return b
    }
  }], { isUserError: (e) => e && e.user === true, validate: (b) => Buffer.isBuffer(b) && b.length > 0 })
  return result
}

module.exports = { parseArgs, extractUrl, failureMessage, request, generate, ENDPOINT, DEFAULTS }
