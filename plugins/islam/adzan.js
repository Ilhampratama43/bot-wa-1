// islam/adzan — AUTO ADZAN per grup (mesin: lib/adzan.js)
const az = require('../../lib/adzan')
const { getGroupInfo } = require('../../lib/utils')

const ON = ['on', 'aktif', 'enable', '1']
const OFF = ['off', 'mati', 'nonaktif', 'disable', '0']
const flag = (v) => (v ? 'AKTIF' : 'MATI')

module.exports = {
  name: 'adzan',
  command: ['adzan', 'azan', 'autoadzan'],
  category: 'islam',
  desc: 'Adzan otomatis tiap waktu sholat: audio + gambar + teks (atau kartu rich autoplay)',
  usage: 'on | off | kota <nama> | rich on/off | jadwal [kota] | tes | status',
  override: true,
  __ported: 10,
  run: async (c) => {
    const p = c.prefix
    const a = String(c.args[0] || '').toLowerCase()
    const rest = c.args.slice(1).join(' ').trim()

    const status = () => {
      const g = c.isGroup ? az.get(c.from) : null
      return [
        '🕌 *AUTO ADZAN*', '┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈',
        c.isGroup ? `◈ Grup ini : *${flag(g?.on)}*` : null,
        g?.kota ? `◈ Wilayah : ${az.niceName(g.kota.nama)} (${az.zoneLabel(g.tz)})` : null,
        g ? `◈ Mode     : ${g.rich ? 'Rich (autoplay)' : 'Biasa (audio + gambar + teks)'}` : null,
        '┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈',
        `${p}adzan on / off  → hidupkan / matikan (admin)`, `${p}adzan kota <nama>  → ganti wilayah`, `${p}adzan rich on / off  → kartu rich + audio autoplay`,
        `${p}adzan jadwal [kota]  → jadwal hari ini`, `${p}adzan tes  → kirim contoh sekarang`, `${p}adzan audio [link mp3]  → tes / ganti audio (owner)`
      ].filter(Boolean).join('\n')
    }

    // jadwal: boleh siapa saja, juga di chat pribadi
    if (a === 'jadwal' || a === 'jadwalsholat') {
      let cfg = c.isGroup ? az.get(c.from) : null
      if (rest || !cfg?.kota) {
        const k = await az.findKota(rest || 'Jakarta')
        if (!k) return c.reply(`Kota "${rest}" tidak ditemukan.`)
        cfg = { kota: k, tz: az.tzOf(k.nama) }
      }
      const now = az.nowIn(cfg.tz || 'Asia/Jakarta')
      const sched = await az.getSchedule(cfg.kota.id, now)
      return c.reply(az.scheduleText(sched, cfg, now, p))
    }

    if (!a || a === 'status') return c.reply(status())
    if (!c.isGroup) return c.reply('Pengaturan adzan otomatis dipakai di grup. Untuk jadwal: ' + p + 'adzan jadwal <kota>')

    if (!c.isOwner) {
      const info = await getGroupInfo(c.sock, c.from, c.sender)
      if (!info.isAdmin) return c.reply(c.config.mess.only.admin)
    }

    try {
      if (ON.includes(a)) {
        const g = await az.enable(c.from, true, rest || null)
        return c.reply(`*AUTO ADZAN* diaktifkan di grup ini.\n◈ Wilayah : ${az.niceName(g.kota.nama)} (${az.zoneLabel(g.tz)})\nBot akan mengirim audio + gambar + teks tiap masuk waktu sholat.\nGanti wilayah: ${p}adzan kota <nama>   •   Rich autoplay: ${p}adzan rich on`)
      }
      if (OFF.includes(a)) {
        az.patch(c.from, { on: false })
        return c.reply('*AUTO ADZAN* dimatikan di grup ini.')
      }
      if (a === 'kota' || a === 'wilayah') {
        if (!rest) return c.reply(`Pakai: ${p}adzan kota <nama kota>\nContoh: ${p}adzan kota bandung`)
        const g = await az.enable(c.from, !!az.get(c.from)?.on, rest)
        return c.reply(`Wilayah adzan diubah ke *${az.niceName(g.kota.nama)}* (${az.zoneLabel(g.tz)}).` + (g.on ? '' : `\nAktifkan dengan ${p}adzan on`))
      }
      if (a === 'rich') {
        const v = String(c.args[1] || '').toLowerCase()
        if (!ON.includes(v) && !OFF.includes(v)) return c.reply(`Pakai: ${p}adzan rich on / off`)
        az.patch(c.from, { rich: ON.includes(v) })
        return c.reply(`Mode rich adzan ${ON.includes(v) ? 'diaktifkan: kartu rich dengan audio autoplay' : 'dimatikan: kembali audio + gambar + teks'}.`)
      }
      if (a === 'audio') {
        if (!c.isOwner) return c.reply('Mengganti audio adzan khusus owner.')
        if (/^https?:\/\//i.test(rest)) { az.store.audioUrl = rest; az.save() }
        else if (rest) return c.reply(`Pakai: ${p}adzan audio <link mp3>   (tanpa link = tes audio yang sekarang)`)
        az.resetAudio()
        try {
          const au = await az.getAudio()
          await c.sock.sendMessage(c.from, { audio: au.buf, mimetype: au.mime, ptt: false })
          return c.reply(`Audio adzan siap (${(au.buf.length / 1024).toFixed(0)} KB, sumber: ${au.from}).`)
        } catch (e) { return c.reply(`Audio gagal diunduh:\n${e.message}`) }
      }
      if (a === 'tes' || a === 'test') {
        let g = az.get(c.from)
        if (!g?.kota) {
          // belum pernah .adzan on: pakai kota bawaan untuk contoh (tidak mengaktifkan adzan otomatis)
          const q = (global.adzan && global.adzan.defaultCity) || 'Jakarta'
          const k = await az.findKota(q)
          if (!k) return c.reply(`Kota "${q}" tidak ditemukan. Atur dulu: ${p}adzan kota <nama>`)
          g = az.patch(c.from, { kota: k, tz: az.tzOf(k.nama), on: !!g?.on })
        }
        const now = az.nowIn(g.tz || 'Asia/Jakarta')
        const sched = await az.getSchedule(g.kota.id, now)
        const nx = az.nextOf(sched, now.min)
        const res = await az.deliver(c.sock, c.from, g, nx.tomorrow ? 'subuh' : nx.p, sched, now, p)
        if (res.audioError) await c.reply(`Audio adzan gagal disiapkan:\n${res.audioError}\n\nSolusi: taruh file mp3 di assets/adzan/adzan.mp3, atau ${p}adzan audio <link mp3> (owner).`)
        return
      }
    } catch (e) {
      return c.reply('Gagal: ' + (e?.message || e))
    }
    return c.reply(status())
  }
}
