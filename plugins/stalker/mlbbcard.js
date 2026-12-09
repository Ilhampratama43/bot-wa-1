// stalker/mlbbcard — MLBB Stalker + Poster Card (kode: lib/mlbb.js, protokol Moonton tanpa login)
// .mlbbcard 8961254 2201   |  .mlbbcard 8961254 (2201)   |  tambahan: all (semua skin) wm=TEKS cols=10
const mlbb = require('../../lib/mlbb')

const busy = new Set()
const f = (n) => (n === undefined || n === null || n === '' ? '-' : n)

module.exports = {
  name: 'mlbbcard',
  command: ['mlbbcard', 'mlbbposter', 'mlbbstalk', 'mlcard'],
  category: 'stalker',
  desc: 'Stalk akun Mobile Legends (rank, hero, skin) + poster showcase HD',
  usage: '.mlbbcard <role id> <zone id>  (contoh: .mlbbcard 8961254 2201)',
  run: async (c) => {
    const p = c.prefix
    const raw = String(c.text || '').trim()
    const opts = { all: /(^|\s)all(\s|$)/i.test(raw) }
    const wm = raw.match(/(?:^|\s)wm=("[^"]+"|\S+)/i)
    const cols = raw.match(/(?:^|\s)cols=(\d{1,2})/i)
    const idText = raw.replace(/(^|\s)all(?=\s|$)/gi, ' ').replace(/(^|\s)(wm|cols)=("[^"]+"|\S+)/gi, ' ').trim()
    if (!idText) return c.reply(`Contoh: ${p}${c.command} 8961254 2201\nBisa juga: ${p}${c.command} 8961254 (2201)\nTambahan: all (semua skin), wm=TEKS, cols=10`)

    let ids
    try { ids = mlbb.parseTarget(idText) } catch { return c.reply(`Format salah.\nContoh: ${p}${c.command} 8961254 2201`) }
    if (busy.has(c.sender)) return c.reply('Permintaanmu sebelumnya masih diproses, tunggu sebentar.')
    busy.add(c.sender)
    try {
      await c.sock.sendMessage(c.from, { react: { text: '⏳', key: c.msg.key } }).catch(() => {})
      await c.reply('Mengambil data akun & merender poster, tunggu sekitar 10-40 detik...')
      const data = await Promise.race([mlbb.stalkWithCard(ids.roleId, ids.zoneId, {
        save: false, returnBuffer: true,
        limit: opts.all ? 0 : 50, cardLimit: opts.all ? 0 : 50,
        cols: Number(cols?.[1]) >= 5 && Number(cols?.[1]) <= 12 ? Number(cols[1]) : 10,
        watermark: wm ? wm[1].replace(/^"|"$/g, '') : undefined
      }), new Promise((_, rej) => setTimeout(() => rej(new Error('Server Moonton tidak merespons (timeout 120 detik). Port 30021/30103 mungkin diblokir hosting, atau coba lagi nanti.')), 120000))])
      if (data.found === false || data.status === 'not_found') return c.reply(`Akun tidak ditemukan (${ids.roleId} / ${ids.zoneId}). Periksa Role ID dan Zone ID.`)
      const pr = data.profile || data.stats?.profile
      if (!pr) return c.reply(`Gagal mengambil data akun.\n${Object.values(data.errors || {}).join('\n') || 'Server Moonton tidak membalas.'}`)

      const hi = pr.highestRank || null
      const lines = [
        `*MLBB STALKER*`,
        `Nama : ${f(pr.name)}`,
        `ID : ${pr.roleId} (${pr.zoneId})`,
        `Level : ${f(pr.level)}`,
        `Rank : ${pr.rank?.fullName || '-'}${hi ? `\nRank tertinggi : ${hi.fullName}` : ''}`,
        pr.laneMastery?.primary ? `Lane : ${pr.laneMastery.primary.fullName} (${pr.laneMastery.primary.lane})` : null,
        pr.squad && (pr.squad.name || pr.squad.tag) ? `Squad : ${pr.squad.tag ? `[${pr.squad.tag}] ` : ''}${pr.squad.name || '-'}` : null,
        `Credit score : ${f(pr.creditScore)}`,
        pr.countryCode ? `Negara : ${pr.countryCode}` : null,
        Array.isArray(data.skins) ? `Skin : ${data.skins.length}` : null,
        pr.signature ? `Bio : ${pr.signature}` : null
      ].filter(Boolean)
      const png = data.poster?.buffer
      if (png && png.length) {
        await c.sock.sendMessage(c.from, { image: png, caption: lines.join('\n') + `\n\n${c.config?.footer || 'By DAEMON-OS'}` }, { quoted: c.msg })
        if (png.length > 4.5 * 1024 * 1024) await c.sock.sendMessage(c.from, { document: png, mimetype: 'image/png', fileName: `poster_${pr.roleId}_${pr.zoneId}.png` }, { quoted: c.msg }).catch(() => {})
      } else {
        const why = data.errors?.poster ? `\n(poster gagal: ${data.errors.poster})` : ''
        await c.reply(lines.join('\n') + why)
      }
      await c.sock.sendMessage(c.from, { react: { text: '✅', key: c.msg.key } }).catch(() => {})
    } catch (e) {
      const m = String(e?.message || e)
      await c.reply(/zstd/i.test(m) ? 'Fitur ini butuh Node.js 22 ke atas (zlib.zstd). Update Node di panel/VPS.' : `Gagal: ${m}`)
    } finally { busy.delete(c.sender) }
  }
}
