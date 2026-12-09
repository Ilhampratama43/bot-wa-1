// group/delswgc — .delswgc (reply status grup) : hapus status grup di grup ini (admin)
const { getGroupInfo } = require('../../lib/utils')
const { normalizeMessageContent } = require('@whiskeysockets/baileys')

module.exports = {
  name: 'delswgc',
  command: ['delswgc', 'delsw', 'hapusswgc'],
  category: 'group',
  desc: 'Hapus status grup: reply status grup lalu ketik .delswgc',
  usage: 'reply status grup + .delswgc',
  group: true,
  override: true,
  __ported: 10,
  run: async (c) => {
    const { sock, msg, from } = c
    if (!c.isGroup) return c.reply('Fitur ini hanya untuk grup.')
    const own = normalizeMessageContent(msg.message) || msg.message || {}
    const ctx = Object.values(own).find((v) => v && typeof v === 'object' && v.contextInfo?.stanzaId)?.contextInfo
    if (!ctx) return c.reply(`Reply status grup yang mau dihapus dengan ${c.prefix}delswgc`)
    const info = await getGroupInfo(sock, from, c.sender)
    if (!c.isOwner && !info.isAdmin) return c.reply(c.config.mess.only.admin)
    const me = String(sock.user?.id || '').split(':')[0].split('@')[0]
    const target = String(ctx.participant || '').split(':')[0].split('@')[0]
    const mine = target && target === me
    if (!mine && !info.isBotAdmin) return c.reply('Bot harus jadi admin grup untuk menghapus status member.')
    try {
      await sock.sendMessage(from, { delete: { remoteJid: from, fromMe: !!mine, id: ctx.stanzaId, participant: ctx.participant } })
      return c.reply('Status grup berhasil dihapus.')
    } catch (e) {
      return c.reply(`Gagal menghapus status: ${e?.message || e}\nPastikan yang kamu reply memang status grup dan bot admin.`)
    }
  }
}
