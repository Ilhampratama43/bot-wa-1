// search/pinsave — simpan gambar Pinterest dari link gambar (dipakai tombol unduh di kartu .pinz)
const axios = require('axios')

module.exports = {
  name: 'pinsave',
  command: ['pinsave'],
  category: 'search',
  desc: 'Kirim gambar Pinterest resolusi asli dari link gambar (i.pinimg.com)',
  usage: '.pinsave <link gambar pinimg>',
  run: async (c) => {
    const url = String(c.args[0] || '').trim()
    if (!/^https?:\/\/[^/]*pinimg\.com\//i.test(url)) return c.reply(`Pakai: ${c.prefix}pinsave <link gambar pinimg>\nLink didapat dari kartu ${c.prefix}pinz (ketuk gambar → tombol unduh).`)
    const cands = [url.replace(/\/(?:\d+x|originals)\//, '/originals/'), url.replace(/\/(?:\d+x|originals)\//, '/736x/'), url]
    let buf = null
    for (const u of [...new Set(cands)]) {
      try {
        const r = await axios.get(u, { responseType: 'arraybuffer', timeout: 30000, headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://www.pinterest.com/' }, maxContentLength: 30 * 1024 * 1024 })
        const b = Buffer.from(r.data)
        if (b.length > 1000) { buf = b; break }
      } catch {}
    }
    if (!buf) return c.reply('Gagal mengunduh gambar Pinterest. Link mungkin sudah tidak valid.')
    return c.sock.sendMessage(c.from, { image: buf, caption: 'Pinterest • tersimpan' }, { quoted: c.msg })
  }
}
