// lib/adzan.js — AUTO ADZAN: tiap masuk waktu sholat, bot mengirim audio adzan + gambar + teks ke grup yang mengaktifkan.
//   .adzan on/off            → aktif/nonaktif di grup (admin)
//   .adzan kota <nama>       → wilayah jadwal (admin)         .adzan rich on/off → kartu rich + audio autoplay
//   .adzan jadwal [kota]     → jadwal hari ini                .adzan tes         → kirim contoh sekarang (admin)
// Sumber jadwal: api.myquran.com (Kemenag RI). Audio: global.adzan.audio di settings.js (diunduh sekali lalu disimpan).
'use strict'

const fs = require('fs')
const os = require('os')
const path = require('path')
const axios = require('axios')
const { createStore } = require('./store')

const store = createStore('adzan', { groups: {}, sent: {} })
const D = store.data
D.groups = D.groups || {}
D.sent = D.sent || {}

const API = 'https://api.myquran.com/v2/sholat'
const ASSET = path.join(__dirname, '..', 'assets', 'adzan')
const AUDIO_FILE = path.join(os.tmpdir(), 'daemonos-adzan.mp3')
const DEFAULT_AUDIO = 'https://files.catbox.moe/z2bj5s.mp3'
const PRAYERS = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']
const WINDOW_MIN = 3 // toleransi telat kirim (menit) kalau tick sempat tertunda

const log = (...a) => { try { console.log('[ADZAN]', ...a) } catch {} }
const cfgOf = () => Object.assign({ audio: DEFAULT_AUDIO, defaultCity: 'Jakarta' }, global.adzan || {})

// ---------- isi teks per waktu sholat (kalimat sendiri, bukan salinan) ----------
const INFO = {
  subuh: { name: 'Subuh', line: 'Fajar baru saja merekah. Bangun, ambil wudhu, lalu sambut hari dengan dua rakaat yang paling dirindukan.', icon: 'moon' },
  dzuhur: { name: 'Dzuhur', line: 'Matahari tepat di atas kepala. Jeda sebentar dari kesibukan, dan temui Yang Maha Mengatur segala urusan.', icon: 'sun' },
  ashar: { name: 'Ashar', line: 'Sore mulai merunduk. Jangan biarkan pekerjaan menyita waktu sholat yang paling mudah terlewat.', icon: 'cloud-sun' },
  maghrib: { name: 'Maghrib', line: 'Senja turun, siang berpamitan. Waktunya berbuka, bersyukur, dan segera tunaikan sholat Maghrib.', icon: 'star-and-crescent' },
  isya: { name: 'Isya', line: 'Malam sudah pekat. Tutup hari dengan sholat Isya, lalu istirahat dalam keadaan tenang.', icon: 'moon' }
}
const AYAT = '“Sungguh, sholat itu kewajiban yang waktunya telah ditentukan bagi orang-orang beriman.” (QS. An-Nisa: 103)'
const HIJRI = ['Muharram', 'Safar', 'Rabiul Awal', 'Rabiul Akhir', 'Jumadil Awal', 'Jumadil Akhir', 'Rajab', "Sya'ban", 'Ramadhan', 'Syawal', "Dzulqa'dah", 'Dzulhijjah']

// ---------- zona waktu ----------
const WITA = /makassar|denpasar|bali|mataram|lombok|kupang|ntt|balikpapan|samarinda|banjarmasin|banjarbaru|palangkaraya|pontianak.*x|manado|gorontalo|palu|kendari|bau-?bau|parepare|palopo|bulukumba|gowa|maros|singaraja|tarakan|bontang|sumbawa|labuan bajo|manggarai|ende|maumere|tomohon|bitung|luwuk|mamuju|poso/i
const WIT = /jayapura|sorong|manokwari|merauke|ambon|ternate|tidore|timika|nabire|biak|wamena|fakfak|tual|namlea|sofifi|halmahera|raja ampat/i
const tzOf = (name) => (WIT.test(name) ? 'Asia/Jayapura' : WITA.test(name) ? 'Asia/Makassar' : 'Asia/Jakarta')
const zoneLabel = (tz) => (tz === 'Asia/Jayapura' ? 'WIT' : tz === 'Asia/Makassar' ? 'WITA' : 'WIB')

function nowIn(tz, d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(d).map((x) => [x.type, x.value]))
  return { y: +p.year, m: +p.month, d: +p.day, hh: +p.hour, mm: +p.minute, date: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }
}
const toMin = (t) => { const m = /^(\d{1,2})[:.](\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null }

function dateText(tz, d = new Date()) {
  const greg = new Intl.DateTimeFormat('id-ID', { timeZone: tz, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d)
  let hijri = ''
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: tz, day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d).map((x) => [x.type, x.value]))
    hijri = `${p.day} ${HIJRI[(+p.month || 1) - 1]} ${String(p.year).replace(/\D/g, '')} H`
  } catch {}
  return { greg, hijri }
}

// ---------- API jadwal ----------
const kotaCache = new Map()
const jadwalCache = new Map()

async function findKota(q) {
  const key = String(q).toLowerCase().trim()
  if (kotaCache.has(key)) return kotaCache.get(key)
  const { data } = await axios.get(`${API}/kota/cari/${encodeURIComponent(key)}`, { timeout: 12000 })
  const list = data?.status && Array.isArray(data.data) ? data.data : []
  // utamakan nama kota yang persis diawali kata kunci ("KOTA BANDUNG" sebelum "KAB. BANDUNG BARAT")
  const hit = list.find((x) => /^kota\s/i.test(x.lokasi) && x.lokasi.toLowerCase().includes(key)) || list[0]
  if (!hit) return null
  const res = { id: String(hit.id), nama: String(hit.lokasi) }
  kotaCache.set(key, res)
  return res
}

async function getSchedule(kotaId, now) {
  const key = `${kotaId}|${now.date}`
  if (jadwalCache.has(key)) return jadwalCache.get(key)
  const { data } = await axios.get(`${API}/jadwal/${kotaId}/${now.y}/${String(now.m).padStart(2, '0')}/${String(now.d).padStart(2, '0')}`, { timeout: 12000 })
  const j = data?.status && data.data?.jadwal
  if (!j) throw new Error('jadwal tidak tersedia')
  for (const k of jadwalCache.keys()) if (!k.endsWith(now.date)) jadwalCache.delete(k)
  jadwalCache.set(key, j)
  return j
}

const niceName = (s) => String(s).replace(/^(KOTA|KAB\.?|KABUPATEN)\s+/i, '').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())

// ---------- pengaturan grup ----------
const get = (jid) => D.groups[jid] || null
async function enable(jid, on, kotaQuery) {
  const cur = D.groups[jid] || {}
  if (on && (!cur.kota || kotaQuery)) {
    const k = await findKota(kotaQuery || cfgOf().defaultCity)
    if (!k) throw new Error(`Kota "${kotaQuery || cfgOf().defaultCity}" tidak ditemukan.`)
    cur.kota = k
    cur.tz = tzOf(k.nama)
  }
  cur.on = !!on
  D.groups[jid] = cur
  store.save()
  return cur
}
function patch(jid, obj) { D.groups[jid] = Object.assign(D.groups[jid] || {}, obj); store.save(); return D.groups[jid] }
const all = () => Object.entries(D.groups)

// ---------- pesan ----------
function nextOf(sched, nowMin) {
  for (const p of PRAYERS) { const t = toMin(sched[p]); if (t != null && t > nowMin) return { p, time: sched[p], tomorrow: false } }
  return { p: 'subuh', time: sched.subuh, tomorrow: true }
}

function buildText(prayer, sched, cfg, now, prefix = '.') {
  const info = INFO[prayer]
  const tz = cfg.tz || 'Asia/Jakarta'
  const z = zoneLabel(tz)
  const { greg, hijri } = dateText(tz)
  const nx = nextOf(sched, toMin(sched[prayer]) ?? now.min)
  return [
    `🕌 *ADZAN ${info.name.toUpperCase()} BERKUMANDANG*`,
    '┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈',
    `◈ Pukul    : *${sched[prayer]} ${z}*`,
    `◈ Wilayah : ${niceName(cfg.kota?.nama || '-')}`,
    `◈ Tanggal : ${greg}`,
    hijri ? `◈ Hijriah  : ${hijri}` : null,
    '┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈',
    `_${info.line}_`,
    '',
    AYAT,
    '',
    `➜ Berikutnya : *${INFO[nx.p].name}* • ${nx.time} ${z}${nx.tomorrow ? ' (besok)' : ''}`,
    `✦ Matikan di grup ini: ${prefix}adzan off`
  ].filter((x) => x !== null).join('\n')
}

function scheduleText(sched, cfg, now, prefix = '.') {
  const tz = cfg.tz || 'Asia/Jakarta'
  const z = zoneLabel(tz)
  const { greg, hijri } = dateText(tz)
  const nx = nextOf(sched, now.min)
  const row = (k, label) => `◈ ${label.padEnd(8)}: ${sched[k]} ${z}${nx.p === k && !nx.tomorrow ? '  ⬅ berikutnya' : ''}`
  return [
    `🕌 *JADWAL SHOLAT*`, '┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈',
    `◈ Wilayah : ${niceName(cfg.kota?.nama || '-')}`, `◈ Tanggal : ${greg}`, hijri ? `◈ Hijriah  : ${hijri}` : null, '┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈',
    row('imsak', 'Imsak'), row('subuh', 'Subuh'), row('terbit', 'Terbit'), row('dhuha', 'Dhuha'), row('dzuhur', 'Dzuhur'), row('ashar', 'Ashar'), row('maghrib', 'Maghrib'), row('isya', 'Isya'),
    '┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈', `✦ Adzan otomatis: ${prefix}adzan on`
  ].filter((x) => x !== null).join('\n')
}

// kartu RICH: ikon Font Awesome (tanpa emoji), audio autoplay + tombol putar cadangan
function buildRich(prayer, sched, cfg, now, imgB64, audioSrc) {
  const fa = require('./fa')
  const info = INFO[prayer]
  const tz = cfg.tz || 'Asia/Jakarta'
  const z = zoneLabel(tz)
  const { greg, hijri } = dateText(tz)
  const nx = nextOf(sched, toMin(sched[prayer]) ?? now.min)
  const esc = fa.esc
  const I = (n) => fa.useTag(n, 'fi')
  const row = (ic, label, val) => `<div class="row"><span class="ic">${I(ic)}</span><span class="lb">${esc(label)}</span><span class="vl">${esc(val)}</span></div>`
  const pal = { subuh: ['#ffd6aa', '#ec7896'], dzuhur: ['#fff4be', '#4aa3e8'], ashar: ['#ffeca0', '#e8963a'], maghrib: ['#ffc478', '#ff6e3c'], isya: ['#c8e1ff', '#4d6fe0'] }[prayer]
  const h = `<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
html,body{background:transparent!important}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#fff;padding:2px}
.fi{width:1em;height:1em;fill:currentColor;vertical-align:-.125em}
.card{max-width:420px;margin:0 auto;border-radius:26px;overflow:hidden;background:linear-gradient(170deg,#12121c,#0a0a12);border:3px solid rgba(255,255,255,.1);box-shadow:0 10px 28px rgba(0,0,0,.5)}
.hero{position:relative}
.hero img{width:100%;display:block}
.chip{position:absolute;left:12px;bottom:12px;display:flex;gap:7px;align-items:center;background:rgba(0,0,0,.5);padding:6px 12px;border-radius:16px;font-size:12px;font-weight:700;letter-spacing:.4px}
.chip .fi{color:${pal[0]}}
.body{padding:14px 16px 16px}
.ttl{font-size:19px;font-weight:900;letter-spacing:.3px;display:flex;gap:9px;align-items:center;color:${pal[0]}}
.sub{font-size:12px;opacity:.7;margin:3px 0 12px}
.rows{border-radius:16px;background:rgba(255,255,255,.06);padding:4px 12px}
.row{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:13.5px}
.row:last-child{border:0}
.ic{width:22px;text-align:center;color:${pal[1]}}
.lb{opacity:.65;width:76px}
.vl{flex:1;font-weight:700;text-align:right}
.quote{margin:12px 2px 4px;font-size:12.5px;line-height:1.5;opacity:.85;font-style:italic}
.ayat{margin:0 2px 12px;font-size:11px;opacity:.55}
.player{display:flex;align-items:center;gap:12px;background:linear-gradient(135deg,${pal[1]},#1b1b2a);border-radius:18px;padding:10px 12px}
.pb{width:44px;height:44px;border-radius:50%;border:0;background:#fff;color:#111;font-size:18px;display:flex;align-items:center;justify-content:center;flex:none}
.pb:active{transform:scale(.92)}
.pm{flex:1;min-width:0}
.pt{font-size:13px;font-weight:800}
.bar{height:5px;border-radius:3px;background:rgba(255,255,255,.25);margin-top:7px;overflow:hidden}
.bar i{display:block;height:100%;width:0;background:#fff;border-radius:3px}
.tm{font-size:11px;opacity:.8;margin-top:4px}
.next{margin-top:12px;display:flex;gap:9px;align-items:center;font-size:12.5px;opacity:.9}
.next .fi{color:${pal[0]}}
.off{margin-top:6px;font-size:11px;opacity:.5}
</style>
<div class="card">
  <div class="hero"><img src="${imgB64}" alt=""><div class="chip">${I('mosque')}<span>ADZAN ${esc(info.name.toUpperCase())}</span></div></div>
  <div class="body">
    <div class="ttl">${I(info.icon)}<span>Waktu ${esc(info.name)} telah tiba</span></div>
    <div class="sub">Pukul ${esc(sched[prayer])} ${z} &middot; ${esc(niceName(cfg.kota?.nama || '-'))}</div>
    <div class="rows">
      ${row('clock', 'Pukul', `${sched[prayer]} ${z}`)}
      ${row('location-dot', 'Wilayah', niceName(cfg.kota?.nama || '-'))}
      ${row('calendar-days', 'Tanggal', greg)}
      ${hijri ? row('moon', 'Hijriah', hijri) : ''}
    </div>
    <div class="quote">${esc(info.line)}</div>
    <div class="ayat">${esc(AYAT)}</div>
    <div class="player">
      <button class="pb" id="pb" type="button" onclick="window.__adz()">${I('play')}</button>
      <div class="pm"><div class="pt">${I('volume-high')} Adzan ${esc(info.name)}</div><div class="bar"><i id="pg"></i></div><div class="tm" id="tm">Memuat audio...</div></div>
    </div>
    <audio id="au" src="${audioSrc}" autoplay playsinline preload="auto"></audio>
    <div class="next">${I('forward-step')}<span>Berikutnya: <b>${esc(INFO[nx.p].name)}</b> ${esc(nx.time)} ${z}${nx.tomorrow ? ' (besok)' : ''}</span></div>
    <div class="off">Matikan di grup ini: .adzan off</div>
  </div>
</div>
<script>
(function(){
  var a=document.getElementById('au'),b=document.getElementById('pb'),pg=document.getElementById('pg'),tm=document.getElementById('tm');
  var PLAY='${I('play').replace(/'/g, "\\'")}',PAUSE='${I('pause').replace(/'/g, "\\'")}';
  function f(s){s=Math.floor(s||0);return Math.floor(s/60)+':'+('0'+(s%60)).slice(-2)}
  function ui(){b.innerHTML=a.paused?PLAY:PAUSE}
  function go(){var p=a.play();if(p&&p.catch)p.catch(function(){tm.textContent='Ketuk tombol untuk memutar';ui()})}
  window.__adz=function(){if(a.paused)go();else a.pause();ui()};
  a.addEventListener('canplay',function(){if(a.paused)tm.textContent='Siap diputar - ketuk tombol'});
  a.addEventListener('play',ui);a.addEventListener('pause',ui);a.addEventListener('ended',function(){ui();tm.textContent='Selesai'});
  a.addEventListener('timeupdate',function(){if(a.duration)pg.style.width=(a.currentTime/a.duration*100)+'%';tm.textContent=f(a.currentTime)+' / '+f(a.duration)});
  a.addEventListener('error',function(){tm.textContent='Audio tidak bisa dimuat'});
  go();setTimeout(function(){if(a.paused&&!a.ended)go()},1200);
})();
<\/script>`
  return fa.withSprite(h)
}

// ---------- audio & gambar ----------
// Urutan sumber audio: berkas lokal assets/adzan/adzan.mp3 → link dari .adzan audio <url> → global.adzan.audio (string / array) → cadangan bawaan
const LOCAL_AUDIO = path.join(ASSET, 'adzan.mp3')
const FALLBACK_AUDIO = ['https://files.catbox.moe/z2bj5s.mp3', 'https://media.vocaroo.com/mp3/1ofLT2YUJAjQ', 'https://www.islamcan.com/audio/adhan/azan1.mp3']

const audioKind = (b) => {
  if (!b || b.length < 20000) return null
  const h = b.slice(0, 4).toString('latin1')
  if (h.startsWith('ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return 'audio/mpeg'
  if (b.slice(4, 8).toString('latin1') === 'ftyp') return 'audio/mp4'
  if (h === 'OggS') return 'audio/ogg; codecs=opus'
  return null // bukan audio (mis. halaman error HTML)
}
const audioSources = () => [...new Set([D.audioUrl, ...[].concat(cfgOf().audio || []), ...FALLBACK_AUDIO].filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u)))]

let audioBusy = null
let audioMem = null // { buf, mime, from }
async function loadAudio() {
  if (audioMem) return audioMem
  try { const b = fs.readFileSync(LOCAL_AUDIO); const m = audioKind(b); if (m) return (audioMem = { buf: b, mime: m, from: 'assets/adzan/adzan.mp3' }) } catch {}
  try { const b = fs.readFileSync(AUDIO_FILE); const m = audioKind(b); if (m) return (audioMem = { buf: b, mime: m, from: 'cache' }) } catch {}
  const errs = []
  for (const url of audioSources()) {
    try {
      const r = await axios.get(url, { responseType: 'arraybuffer', timeout: 45000, maxContentLength: 25 * 1024 * 1024, headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'audio/*,*/*' } })
      const b = Buffer.from(r.data)
      const m = audioKind(b)
      if (!m) { errs.push(`${url} → bukan file audio (${b.length} byte)`); continue }
      try { fs.writeFileSync(AUDIO_FILE, b) } catch {}
      return (audioMem = { buf: b, mime: m, from: url })
    } catch (e) { errs.push(`${url} → ${e?.response?.status ? 'HTTP ' + e.response.status : e?.message || e}`) }
  }
  throw new Error(errs.join('\n') || 'tidak ada sumber audio')
}
const getAudio = () => (audioBusy || (audioBusy = loadAudio().finally(() => { audioBusy = null })))
function resetAudio() { audioMem = null; try { fs.unlinkSync(AUDIO_FILE) } catch {}; richAudio = null }

// Audio untuk kartu rich: WhatsApp tidak memuat audio dari link luar, jadi audionya ditanam di kartu (data URI).
// Dikecilkan dengan ffmpeg (mono, bitrate rendah) supaya total pesan tetap kecil.
const RICH_AUDIO_MAX = 330 * 1024
let richAudio = null
function ffmpegShrink(buf, kbps, sec) {
  const { spawnSync } = require('child_process')
  const tin = path.join(os.tmpdir(), `adz-in-${process.pid}.bin`)
  const tout = path.join(os.tmpdir(), `adz-out-${process.pid}.mp3`)
  try {
    fs.writeFileSync(tin, buf)
    const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-i', tin, '-vn', '-ac', '1', '-ar', '22050', '-c:a', 'libmp3lame', '-b:a', `${kbps}k`, '-t', String(sec), tout], { timeout: 60000 })
    if (r.status !== 0) return null
    return fs.readFileSync(tout)
  } catch { return null } finally { try { fs.unlinkSync(tin) } catch {}; try { fs.unlinkSync(tout) } catch {} }
}
async function getRichAudio() {
  if (richAudio) return richAudio
  const src = await getAudio()
  let out = null
  if (src.buf.length <= RICH_AUDIO_MAX && src.mime === 'audio/mpeg') out = src.buf
  else for (const [k, t] of [[20, 130], [16, 160], [12, 210]]) { const b = ffmpegShrink(src.buf, k, t); if (b && b.length <= RICH_AUDIO_MAX) { out = b; break } }
  if (!out) throw new Error('audio terlalu besar untuk ditanam di kartu (ffmpeg tidak tersedia?)')
  return (richAudio = `data:audio/mpeg;base64,${out.toString('base64')}`)
}

// gambar kartu rich diperkecil (sharp) supaya pesan ringan
async function richImage(prayer) {
  const raw = imageOf(prayer)
  try { return `data:image/jpeg;base64,${(await require('sharp')(raw).resize({ width: 640 }).jpeg({ quality: 72, mozjpeg: true }).toBuffer()).toString('base64')}` } catch { return `data:image/jpeg;base64,${raw.toString('base64')}` }
}
const imageOf = (prayer) => fs.readFileSync(path.join(ASSET, `${prayer}.jpg`))

// ---------- kirim ----------
const rawSend = (sock) => (typeof sock.__rawSend === 'function' ? sock.__rawSend : sock.sendMessage.bind(sock))

// hasil: { mode: 'rich' | 'biasa', audioError?: string }
async function deliver(sock, jid, cfg, prayer, sched, now, prefix = '.') {
  const send = rawSend(sock)
  const text = buildText(prayer, sched, cfg, now, prefix)
  let audioError = ''
  if (cfg.rich) {
    try {
      const html = buildRich(prayer, sched, cfg, now, await richImage(prayer), await getRichAudio())
      await require('./richsend').sendHtml(sock, jid, html, { label: `ADZAN ${INFO[prayer].name.toUpperCase()}` })
      return { mode: 'rich' }
    } catch (e) { audioError = e?.message || String(e); log('rich gagal, pakai mode biasa:', audioError) }
  }
  try {
    const au = await getAudio()
    await send(jid, { audio: au.buf, mimetype: au.mime, ptt: false })
  } catch (e) { audioError = e?.message || String(e); log('audio gagal:', audioError) }
  await send(jid, { image: imageOf(prayer), caption: text })
  return { mode: 'biasa', audioError }
}

let timer = null
let busy = false
async function tick() {
  if (busy) return
  busy = true
  try {
    const sock = global.mainSock
    if (!sock?.user) return
    for (const [jid, cfg] of all()) {
      if (!cfg.on || !cfg.kota) continue
      try {
        const tz = cfg.tz || 'Asia/Jakarta'
        const now = nowIn(tz)
        const sched = await getSchedule(cfg.kota.id, now)
        for (const p of PRAYERS) {
          const t = toMin(sched[p])
          if (t == null) continue
          const diff = now.min - t
          const key = `${jid}|${now.date}|${p}`
          if (diff >= 0 && diff < WINDOW_MIN && !D.sent[key]) {
            D.sent[key] = Date.now()
            store.save()
            const res = await deliver(sock, jid, cfg, p, sched, now)
            log(`${INFO[p].name} dikirim ke ${jid} (${res.mode})`)
            await new Promise((r) => setTimeout(r, 1500))
          }
        }
      } catch (e) { log(`gagal untuk ${jid}:`, e?.message || e) }
    }
    const old = Date.now() - 36 * 3600 * 1000
    for (const k of Object.keys(D.sent)) if (D.sent[k] < old) delete D.sent[k]
  } finally { busy = false }
}

function start() {
  if (timer) return
  timer = setInterval(() => tick().catch((e) => log(e?.message || e)), 20 * 1000)
  timer.unref?.()
  log(`penjadwal aktif (${all().filter(([, c]) => c.on).length} grup)`)
}

module.exports = { start, getAudio, resetAudio, store: D, save: () => store.save(), audioSources, richImage, getRichAudio, tick, enable, patch, get, all, findKota, getSchedule, nowIn, tzOf, zoneLabel, niceName, buildText, scheduleText, deliver, nextOf, PRAYERS, INFO, buildRich, dateText }
