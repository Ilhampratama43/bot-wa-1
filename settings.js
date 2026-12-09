//   1. IDENTITAS & LOGIN BOT
// ════════════════════════════════════════════════════════════════
// ---- Nama ----
global.botname       = 'DAEMON-OS'      // nama bot
global.ownername     = 'Pratama Al'      // nama owner
global.footer        = 'By DAEMON-OS'   // teks kaki di kartu & pesan

// ---- Owner & prefix ----
global.ownernumber   = '6289654181055'          // nomor owner utama (tanpa + / spasi) → tampil di .owner, dipakai .report, dll
global.owner         = []                     // owner TAMBAHAN, mis. ['62812xxxxxxx'] (atau pakai .addowner / .claimowner)
global.prefix        = '.'

// ---- Login WhatsApp ----
global.sessionName   = 'session'              // nama folder sesi login (jangan diubah kalau bot sudah login)
global.pairingNumber = ''                     // nomor WA bot untuk pairing code, mis. '628123456789' (kosong = ditanya di console, hanya kalau belum login)
global.pairingCode   = 'DAEMONOS'             // kode pairing kustom: tepat 8 huruf/angka (A-Z, 0-9) → tampil DAEM-ONOS. Kosong/tidak valid = kode acak dari WhatsApp

// ════════════════════════════════════════════════════════════════
//   2. STIKER & TAMPILAN CONSOLE
// ════════════════════════════════════════════════════════════════
// ---- Stiker ----
global.packname      = 'DAEMON-OS'      // nama pack stiker
global.author        = 'DAEMON-OS'      // author stiker
global.stickerPack   = { packname: 'DAEMON-OS', author: 'DAEMON-OS' }   // dipakai fitur stiker tambahan

// ---- Console (banner + log chat) ----
global.consoleCreator = 'Pratama Al'     // nama creator di banner console
global.consoleWA      = '089654181055'         // nomor WhatsApp creator di banner console
global.consoleTG      = 'whatsapp.com/channel/0029VbEAfHb7YSczOWmDJp3o'     // Telegram creator di banner console
global.logChat        = true                  // true = semua chat masuk dicatat di console | false = mati

// ════════════════════════════════════════════════════════════════
//   3. MENU  (.menu / .allmenu)
// ════════════════════════════════════════════════════════════════
// ---- Foto & suara ----
global.thumbnail    = 'https://file.botcahx.eu.org/file/d2xuu6re03fp17byzv8p.jpg'   // foto thumbnail bot: link https://... ATAU path lokal './media/thumbnail.jpg' (kosong = gambar bawaan)
global.thumbnailGif = false                   // true = menu memakai GIF/video di bawah | false = hanya foto
global.thumbnailvid = ''                      // sumber GIF: link .mp4 ATAU path lokal './media/thumbnail.mp4' (link mati → otomatis foto)
global.fotoreply    = 'https://file.botcahx.eu.org/file/d2xuu6re03fp17byzv8p.jpg'   // foto reply palsu (kosong = pakai global.thumbnail). Ganti lewat .ubah reply
global.music        = 'https://cdn.nekohime.site/file/j8n4a9q4.mp4'   // voice note setelah menu ('' = nonaktif)

// ---- Alur menu ----
// "Loading ." → "Loading .." → "Loading ..." → "Loading Complete ✓" (pesan di-EDIT) → menu asli → audio.
global.menuCommands     = ['menu', 'help', 'allmenu']   // perintah yang memakai alur ini
global.menuLoading      = true                // true = animasi loading sebelum menu | false = langsung menu
global.menuLoadingDelay = 500                 // jeda tiap frame animasi (milidetik)
global.menuWithAudio    = true                // true = kirim audio tepat di bawah menu | false = menu saja
global.menuAudio        = './media/menu.mp3'  // path lokal ATAU link https://... (file lokal tidak ada → pakai global.music)
global.menuAudioPtt     = false               // true = audio sebagai voice note | false = audio biasa
global.menuFlowMainOnly = true                // true = hanya .menu/.allmenu polos (pilih kategori lewat tombol tidak mengulang animasi & audio)
global.menuPromo        = 'Info Panel Legal :\nhttps://zanspiwptero.shoppanel.my.id\n> harga murah, kualitas legal, no delay, terpercaya'   // teks paling bawah di semua menu ('' = mati)

// ════════════════════════════════════════════════════════════════
//   4. TAMPILAN RICH (KARTU HTML) & TEMA
// ════════════════════════════════════════════════════════════════
// ---- Mode tampilan ----
global.uiMode   = 'text'                      // 'rich' = kartu RICH HTML | 'text' = teks biasa. Ganti lewat chat: .uimode rich / .uimode text
global.uiTheme  = 'inkdev'                    // tema kartu rich. Ganti lewat chat: .tema rich <nama>
//   inkdev = Tinta Terminal (dev x komik, BARU) | tinta | koboy | obsidian | angker | neraka | iblis | cyber | galaxy | toxic | royalblue
//   aurora | sunset | ocean | emerald | sakura | gold | ruby | mono
global.uiCopy   = 'auto'                      // tombol Salin di mode rich: 'auto' (hasil berisi data) | 'all' (semua balasan) | 'off'
global.uiPlain  = []                          // perintah yang tetap teks biasa, mis. ['ai', 'hash']

// ---- Mesin rich ----
global.richMode       = true                  // pesan bertombol/carousel | false = teks biasa
global.richHints      = true                  // petunjuk "balas pesan ini dengan angka" di kartu bertombol
global.richNative     = true                  // true = rich HTML ASLI (bawaan) | false = matikan paksa (balasan jadi teks)
global.richAutoRender = true                  // true = kartu rich langsung tampil tanpa tombol "Unduh" | false = perilaku lama
global.uiBotJid       = '867051314767696@bot' // JID bot untuk pesan rich (sama seperti di ytPlayer)

// ---- Kartu menu ----
global.uiMenuMaxKB  = 150                     // batas ukuran HTML kartu menu (KB). Lebih besar dari ini WhatsApp bisa gagal menampilkan kartu; menu otomatis diringkas
global.uiMenuBanner = false                   // true = banner foto di atas kartu menu rich (tema koboy: assets/koboy-banner.jpg, tema lain: thumbnail)
global.uiNavButtons = false                   // true = tampilkan tombol native "Tap Here!" di bawah kartu menu
global.uiTapLink    = false                   // true = tap perintah di kartu membuka chat bot dengan perintah terisi (wa.me)

// ════════════════════════════════════════════════════════════════
//   5. LINK, KONTAK & SALURAN
// ════════════════════════════════════════════════════════════════
global.ig       = ''                                                     // Instagram (username tanpa @; kosong = tidak ditampilkan)
global.tele     = 'DAEMON-OS'                                      // nama Telegram
global.saluran  = 'https://whatsapp.com/channel/0029VbEAfHb7YSczOWmDJp3o'   // link saluran WhatsApp
global.wagc     = 'https://chat.whatsapp.com/I8stJoeoHiZ3g9POLKaUVX'        // link grup WhatsApp
global.channel  = ''   // JID channel (…@newsletter) untuk label "Diteruskan". KOSONG = otomatis dicari dari link global.saluran saat bot pertama tersambung (lalu disimpan)
global.channeln = 'DAEMON-OS'                 // nama channel untuk label tsb

// ════════════════════════════════════════════════════════════════
//   6. GRUP & MODERASI
// ════════════════════════════════════════════════════════════════
global.antilink  = { maxWarn: 3 }             // setelah N peringatan pelanggar dikeluarkan (0 = hanya hapus + peringatan)
global.warnLimit = 3                          // batas .warn / antibadword sebelum dikeluarkan (bot harus admin)

// ════════════════════════════════════════════════════════════════
//   7. AUTO ADZAN  (.adzan on di grup)
// ════════════════════════════════════════════════════════════════
global.adzan = {
  audio: 'https://file.botcahx.eu.org/file/3o2t1x5x4d6e5cgybyw5.mp3', // mp3 adzan yang dikirim tiap waktu sholat (diunduh sekali, lalu disimpan). Ganti dengan link pilihanmu
  defaultCity: 'Jakarta'                        // kota bawaan bila grup belum memilih (.adzan kota <nama>)
}

// ════════════════════════════════════════════════════════════════
//   8. DOWNLOADER
// ════════════════════════════════════════════════════════════════
global.downloader = {
  maxMB: 80,                                  // batas ukuran file
  maxImages: 10,                              // batas foto/slide per permintaan
  ytQuality: '720',                           // 360 / 480 / 720 / 1080
  cobalt: { url: '', apiKey: '' },            // opsional (instance cobalt milikmu)
  scriptmind: true,                           // YouTube lewat scriptmind.co
  ytultra: true,                              // YouTube lewat ytultra.com
  cobaltPool: true,                           // cobalt komunitas (instances.cobalt.best)
  scrapers: true,                             // TikTok (mobile API, snaptik) & Instagram (savefromins, instaloadr)
  ytdlp: {
    path: '',                                 // kosong = otomatis
    cookies: '',                              // path cookies.txt (atau kirim lewat .ytcookies)
    proxy: '',                                // mis. 'http://user:pass@host:port' (atau .ytdlp proxy)
    autoInstall: true,
    maxMinutes: 30
  }
}

// ════════════════════════════════════════════════════════════════
//   9. API KEY  (semua kunci layanan di satu tempat)
//      Isi di antara tanda kutip → simpan → restart bot.
//      Kosong = fitur terkait membalas "butuh apikey" (bot tidak crash).
// ════════════════════════════════════════════════════════════════
// ---- AI & pencarian ----
global.termaikey   = 'YAEMIKO'   // Termai → https://termai.cc . Dipakai: .autoai .aichat dan semua fitur termai-*
global.vamxkey     = ''          // VamxAPI (https://vamxapi.my.id) → auto-react saluran: .setkeych / .addch / .listch / .reactchv. Bisa juga diisi lewat chat: .setkeych <key>
global.geminikey   = process.env.GEMINI_API_KEY || ''   // Google Gemini → https://aistudio.google.com/apikey
global.groqkey     = process.env.GROQ_API_KEY || ''     // Groq → https://console.groq.com/keys
global.aquakey     = 'SK-wmKywW4bb47ib9K8w37rhuw'                                  // Free-RestAPI    → https://free-restapi.biz.id . Dipakai: .ai-models .kimi-vision .talkingphoto .age-detection .gpt2image
global.fishkey     = ''                       // Fish Audio      → https://fish.audio (menu API Keys). Dipakai: suara AI
global.youtubekey  = ''                       // YouTube Data v3 → https://console.cloud.google.com . Dipakai: pencarian YouTube resmi

// ---- Downloader & media ----
global.loaderkey   = 'dfcb6d76f2f6a9894gjkege8a4ab232222'   // loader.to/savenow → https://loader.to . Dipakai: .ytmp3 .ytmp4
global.topmediakey = 'dac23a9006fc4039ae6aac98ae7c7b46'     // TopMedia          → scraper media. Ganti kalau pemilik layanan memberi kunci baru
global.anabotkey   = 'freeApikey'             // Anabot       → https://anabot.my.id (kunci publik 'freeApikey'). Dipakai: .ringtone .izen, downloader cadangan
global.miftahkey   = 'miftah'                 // Miftahganzz  → https://api.miftahganzz.my.id (kunci publik). Dipakai: downloader Twitter cadangan
global.cukikey     = 'cuki-x'                 // Cuki API     → https://api.cuki.biz.id (kunci publik 'cuki-x'). Dipakai: .pin .pap .lahelu .susutaro .hotline dll

// ---- Maker, stiker & hiburan ----
global.lolkey      = '65663da894ff86ca7fdd8b3a'   // LoLHuman → https://api.lolhuman.xyz (Dashboard). Dipakai: .superhero .stikerwa .kannabrat .ohno .meme2 .meme3 .pacarsertifikat .facedetector
global.neoxrkey    = 'wva249cmayitsulf0nqevf'     // Neoxr    → https://api.neoxr.eu (dashboard). Dipakai ±90 fitur: .attp2 .emojimix .getmusik .carimusik .pixiv .bingimage .jadwalbola dll
global.theresavkey = 'JpLZ3'                  // Theresav → https://api.theresav.biz.id . Dipakai: .bratcewek2 .animebrat2 .animebrat3
global.fgsikey     = ''                       // FGSI     → https://fgsi.dpdns.org (format fgsiapi-xxxx). Dipakai: .sora2 dll
global.fireflykey  = ''                       // Firefly  → https://firefly.maiku.my.id . Dipakai: .pinvid .text2img .npmstalk .ytstalk
global.albykey     = ''                       // Alby     → https://albyoffc.my.id (format albymd-xxxx). Dipakai: .suppbypass
global.xrinakey    = ''                       // Xrina    → https://apiii-xrina.vercel.app (minta ke pemilik API). Dipakai: .rch (react channel)
global.btc         = ''                       // BetaBotz → https://api.betabotz.eu.org (format btz-xxxx). Dipakai fitur hasil port yang memanggil api.betabotz
global.xyro        = ''                       // Xyroinee → https://api.xyroinee.xyz (menu Profile/Dashboard). Dipakai fitur hasil port yang memanggil api.xyroinee

// ---- Layanan lain ----
global.jasaotpkey  = ''                       // JasaOTP  → https://jasaotp.id (menu API). Dipakai: .nokos versi JasaOTP
global.pitucodekey = '7C0dEefbfc1'            // PituCode → https://api.pitucode.com . Dipakai: .ceknamadana (cek nama e-wallet)

// ---- Kumpulan kunci (dibaca plugin lewat global.apiKeys.<nama>) ----
global.apiKeys = {
  // kunci khusus fitur tertentu
  kyzz: 'kyzz87061175',                       // WAJIB untuk: .brat(black/green/pink/gojo/v2/vermeil/vid*) .qc .ssweb .twitstalk
  azbry: '',                                  // .spotifydl (bila API-nya meminta kunci)
  siputzx: '',
  covenant: '',                               // .melolo (bila penyedia API meminta kunci)
  obscura: '',                                // api.obscuraworks.org → .nikparser
  vercel: '',                                 // token Vercel → .deploy (owner)
  shoppanel: process.env.SHOPPANEL_API_KEY || '',        // reseller API panel → .produkpanel .belipanel .cekpay dst.
  vamx: 'vamx_live_b11467d947846ab9c3412d2059197ba6',                      // .nftoken .netflixtoken .nftv (kunci bawaan fitur; ganti kalau punya sendiri)
  // dari daftar di atas
  lolhuman: global.lolkey,   betabotz: global.btc,        xyroinee: global.xyro,
  neoxr: global.neoxrkey,    cuki: global.cukikey,        anabot: global.anabotkey,   theresav: global.theresavkey,
  miftah: global.miftahkey,  fgsi: global.fgsikey,        alby: global.albykey,       xrina: global.xrinakey,
  firefly: global.fireflykey, aqua: global.aquakey,       gemini: global.geminikey,
  groq: global.groqkey,      jasaotp: global.jasaotpkey,  fishaudio: global.fishkey,  youtube: global.youtubekey,
  topmedia: global.topmediakey, loaderto: global.loaderkey, pitucode: global.pitucodekey,
  izzxd: 'izzxd-z93rgp8'                      // api.izzxd.my.id → .auralys
}

// ════════════════════════════════════════════════════════════════
//  10. ALAMAT API  (ganti kalau alamat penyedia berubah)
// ════════════════════════════════════════════════════════════════
// ---- API utama fitur dari plugins.zip (±200 fitur ai/downloader/maker/game/dll) ----
// Satu penyedia REST API lewat global.web + global.apikey.vxapi. Docs: https://api.jerexd.my.id/docs
// Kunci kosong = fitur terkait membalas error dari server. Ganti global.web bila domain penyedia API kamu beda.
global.web    = 'https://api.jerexd.my.id'
global.apikey = { vxapi: 'OZIlRr2fEizs5Y1S' }

// ---- Alamat dasar penyedia lain ----
global.APIs = {
  kyzz: 'https://api.kyzzz.xyz',
  siputzx: 'https://api.siputzx.my.id',
  azbry: 'https://api.azbry.com',
  deline: 'https://api.deline.web.id'         // .bratcewek
}

// ════════════════════════════════════════════════════════════════
//  11. AI  (.ai, autoai)
//      Autoai & fitur termai-* memakai global.termaikey (bagian 9).
// ════════════════════════════════════════════════════════════════
// ---- Mesin AI utama (autoai, dll) ----
global.kyzoapi = {
  url: 'https://rizkyrohan.ai.id',
  key: 'kyzo_8c654bff7c735cff'
}

// ---- .ai (OpenAI-kompatibel / Claude resmi) ----
global.ai = {
  provider: 'openai',                         // 'openai' (kompatibel OpenAI/OpenRouter/Groq) | 'anthropic' (Claude resmi)
  url: 'https://api.openai.com/v1/chat/completions',
  apiKey: '',                                 // ISI DI SINI. Kosong = pakai layanan gratis (Pollinations)
  model: 'gpt-4o-mini',                       // untuk anthropic mis. 'claude-sonnet-5-5'
  free: { url: 'https://gen.pollinations.ai/v1/chat/completions', model: 'openai' },
  system: 'Kamu adalah DAEMON-OS, asisten WhatsApp yang ramah dan membantu. Jawab singkat, jelas, dan dalam bahasa yang dipakai pengguna.'
}

// ════════════════════════════════════════════════════════════════
//  12. PAYMENT GATEWAY  (AutoOrder QRIS)
//      Docs: https://auto-order.alxzyy.my.id/docs — QRIS otomatis (order toko, topup saldo bot, premium)
// ════════════════════════════════════════════════════════════════
global.autoorder = {
  apiKey: 'AOC-32B4A15AFEB7511213E8CBD112D2A82A8403BE533F047184',   // X-API-Key dari dashboard AutoOrder (kosong = QRIS otomatis mati)
  baseUrl: 'https://auto-order.alxzyy.my.id/api/v2',
  storageKey: '',                             // key Storage (ak_live_...) bila beda dari apiKey; kosong = pakai apiKey
  minTopup: 1000,                             // minimal topup saldo bot (Rp). Batas API: 300
  maxTopup: 1000000,                          // maksimal sekali bayar (Rp). Batas API: 10.000.000
  topupRate: 1,                               // 1 Rp = N saldo bot (money). Contoh 10 → bayar Rp1.000 dapat 10.000 money
  maxPending: 3,                              // maksimal tagihan QRIS belum dibayar per user
  premium: { 7: 5000, 30: 15000 },            // paket premium otomatis { hari: harga Rp }. {} = matikan .premqris
  nokos: true,                                // jual nomor virtual OTP (.nokos); harga dipotong dari saldo bot pembeli, modal dari saldo AutoOrder
  nokosMarkup: { percent: 10, flat: 0 }       // harga jual = (harga API × (1 + percent/100)) + flat, lalu × topupRate jadi saldo bot
}

// ════════════════════════════════════════════════════════════════
//  13. PANEL PTERODACTYL, VPS & SMM
// ════════════════════════════════════════════════════════════════
// ---- Pterodactyl multi-server (v1–v5) ----
// Dipakai: cadminv1..v5, listserverv1..v5, delserverv1..v5, serverinfov1..v5, listadminv1..v5, deladminv1..v5, gcseller, rolemanager
// Kosongkan domain/apikey server yang tidak dipakai. ownerPanels/sellers = nomor (tanpa +) yang boleh mengelola panel.
global.pterodactyl = {
  ownerPanels: [],
  sellers: [],
  server1: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 },
  server2: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 },
  server3: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 },
  server4: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 },
  server5: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 }
}

// ---- VPS DigitalOcean (.createvps .listvps .cekvps .delvps) ----
global.digitalocean = {
  token: '',                                  // API token DigitalOcean (kosong = fitur VPS nonaktif)
  region: 'sgp1',
  ownerPanels: [],
  sellers: []
}

// ---- SMM / suntik sosmed (.smmorder .smmservices .smmstatus) ----
global.alipshop = { baseUrl: '', apiKey: '' } // kosong = fitur SMM menampilkan peringatan belum diatur

// ════════════════════════════════════════════════════════════════
//  14. GITHUB, TELEGRAM & DISCORD
// ════════════════════════════════════════════════════════════════
// ---- GitHub ----
global.ghTokens = ''                          // token GitHub (classic, scope: gist + repo) → .gist .upgh/.url/.cdn .ubah
global.userGh   = ''                          // username pemilik token (repo CDN cdn1..cdn5 dibuat otomatis)

// ---- Telegram & Discord: bot yang sama, fitur yang sama, tampilan rich native tanpa emoji ----
global.tgToken  = '9130034756:AAFLnSB5HFW_6aGCAYul70W9Ofb29ehnW4U'   // token bot Telegram untuk fitur .sticketele (dari @BotFather)
// Telegram: token dari @BotFather. owners = ID akun Telegram (angka, cek lewat @userinfobot). Tampil: HTML + tombol inline.
// Discord : token dari discord.com/developers (aktifkan "Message Content Intent"). owners = ID user Discord (mode developer -> klik kanan profil -> Copy User ID).
//           guildId (opsional) = ID server untuk slash command instan; kosong = global (bisa sampai 1 jam).
// Owner di platform ini otomatis dikenali sebagai owner bot (sama seperti nomor WhatsApp owner).
global.telegram = { enabled: false, token: '', owners: [] }
global.discord  = { enabled: false, token: '', owners: [], guildId: '' }

// ════════════════════════════════════════════════════════════════
//  15. PESAN BOT & LAIN-LAIN
// ════════════════════════════════════════════════════════════════
global.weather = { name: 'Jakarta, Indonesia', lat: -6.2088, lon: 106.8456 }   // kota bawaan .cuaca

global.mess = {
  error: {
    fitur: 'Hah?! Eror?! 💢 Ini pasti gara-gara kamu yang aneh-aneh! Sana laporin ke DAEMON-OS (12493496432) biar dia yang urus! 😤'
  },
  only: {
    group: 'Hmph! 😤 Fitur ini cuma bisa dipake di dalam grup ya! Jangan sok asik mau pake di sini!',
    owner: 'Heh! 💢 Kamu pikir kamu siapa? Cuma *DAEMON-OS* yang boleh perintah-perintah aku pake fitur ini!',
    admin: 'Sadar diri dong! 😤 Fitur ini khusus buat Admin grup aja. Kamu kan bukan siapa-siapa di sini!',
    badmin: 'Gimana aku mau kerja kalau aku nggak dijadiin Admin? 💢 Cepetan jadiin aku Admin dulu, baru aku bantuin!'
  }
}

// ════════════════════════════════════════════════════════════════
//  16. KOMPATIBILITAS FITUR LAMA  (jangan diubah)
// ════════════════════════════════════════════════════════════════
// Nilai-nilai ini dipanggil langsung oleh fitur lama (wm, eror, library, versi, dst.)
global.wm       = 'DAEMON-OS'                                    // watermark/nama bot untuk fitur lama yang memanggil `wm`
global.eror     = '❌ Terjadi kesalahan. Coba lagi nanti.'               // pesan error umum untuk fitur lama yang memanggil `eror`
global.library  = global.library || 'Baileys (@itsliaaa fork)'   // dipakai menu teks: "library"
global.versi    = global.versi || (() => { try { return 'v' + require('./package.json').version } catch { return 'v1' } })()
global.typeSc   = global.typeSc || 'CommonJS + ESM kernel'
if (!Object.getOwnPropertyDescriptor(global, 'rtBot')) Object.defineProperty(global, 'rtBot', { configurable: true, get: () => { const s = Math.floor(process.uptime()); return `${Math.floor(s / 86400)}d ${Math.floor(s % 86400 / 3600)}h ${Math.floor(s % 3600 / 60)}m` }, set: (v) => Object.defineProperty(global, 'rtBot', { value: v, writable: true, configurable: true }) })
