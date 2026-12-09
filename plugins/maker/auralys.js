// maker/auralys — poster "Auralys": gambar + 1-4 lagu Spotify jadi gambar/video (api.izzxd.my.id)
//   kirim/reply gambar dengan:  .auralys lagu1 | lagu2 | lagu3 | lagu4
//   opsi: v=orbit (versi)  r=9:16 (rasio)      contoh: .auralys Blinding Lights | Starboy v=orbit r=9:16
const kit = require('../../lib/kit')
const auralys = require('../../lib/auralys')
const { upload, sniff } = require('../../lib/uploader')

module.exports = kit.multi({
  name: 'auralys',
  category: 'maker',
  emoji: '🎧',
  desc: 'Poster Auralys: gambar + lagu Spotify',
  specs: {
    auralys: {
      desc: 'Buat poster Auralys dari gambar dan 1-4 lagu Spotify (nama atau link, pisahkan dengan |)',
      usage: '<lagu1> | <lagu2> | <lagu3> | <lagu4> [v=orbit] [r=9:16]',
      example: 'Blinding Lights | Starboy | Save Your Tears',
      needs: 'image',
      heavy: true,
      run: async (ctx, media) => {
        const o = auralys.parseArgs(ctx.text)
        let imageUrl
        try { imageUrl = await upload(media.buffer, { filename: 'auralys.jpg' }) } catch (e) { throw Object.assign(new Error('upload gambar gagal'), { userMessage: 'Gagal mengunggah gambar. Coba lagi sebentar lagi.' }) }
        let buf
        try { buf = await auralys.generate({ imageUrl, tracks: o.tracks, version: o.version, ratio: o.ratio }) } catch (e) {
          if (e.user) throw Object.assign(e, { userMessage: e.message })
          throw Object.assign(e, { userMessage: `Gagal membuat poster: ${String(e.message).slice(0, 120)}` })
        }
        const caption = `🎧 *Auralys* • ${o.version} • ${o.ratio}\n${o.tracks.map((t, i) => `${i + 1}. ${t.length > 60 ? t.slice(0, 57) + '…' : t}`).join('\n')}`
        return sniff(buf).mime.startsWith('video/') ? { video: buf, caption } : { image: buf, caption }
      }
    }
  }
})
