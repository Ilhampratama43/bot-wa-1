// lib/platform/discord.js — transport Discord (discord.js v14).
// Discord TIDAK punya HTML. Padanan "rich" di Discord: Components V2 (container, teks heading, pemisah, select menu, tombol)
// dan Embed sebagai cadangan; isinya Markdown. Semua ikon = simbol teks, tanpa emoji.
'use strict'
const { makeSock, dispatch, current, extractActions, textOf, mediaOf } = require('./shim')
const { waToDiscord, chunk } = require('./format')
const { plain, GLYPH } = require('./icons')
const menu = require('./menu')

const cfg = () => global.discord || {}
const jidUser = (id) => `dc_${id}@s.whatsapp.net`
const idOf = (jid) => String(jid).split('@')[0].replace(/^dc_/, '')
const keyId = (ch, mid) => `DC${ch}_${mid}`
const parseKey = (id) => { const m = /^DC(\d+)_(\d+)$/.exec(String(id || '')); return m ? { channelId: m[1], messageId: m[2] } : null }

class Discord {
  constructor(D) {
    this.D = D // modul discord.js
    this.chan = new Map() // jid -> channel
    const { Client, GatewayIntentBits: I, Partials } = D
    this.client = new Client({
      intents: [I.Guilds, I.GuildMessages, I.MessageContent, I.DirectMessages],
      partials: [Partials.Channel, Partials.Message]
    })
  }

  // ---- WA-like message ----
  kindOf(att) {
    const t = String(att.contentType || '').toLowerCase()
    if (t.startsWith('image/')) return { type: 'imageMessage', node: { mimetype: t.split(';')[0] } }
    if (t.startsWith('video/')) return { type: 'videoMessage', node: { mimetype: t.split(';')[0] } }
    if (t.startsWith('audio/')) return { type: 'audioMessage', node: { mimetype: t.split(';')[0], ptt: !!att.waveform } }
    return { type: 'documentMessage', node: { mimetype: t || 'application/octet-stream', fileName: att.name || 'file' } }
  }
  downloadFn(url) { return async () => { const r = await fetch(url); if (!r.ok) throw new Error('unduh media Discord gagal'); return Buffer.from(await r.arrayBuffer()) } }

  async toWA(m, depth = 0) {
    const isDM = !m.guild
    const channelJid = isDM ? jidUser(m.author.id) : `dc_${m.channelId}@g.us`
    this.chan.set(channelJid, m.channel)
    const body = String(m.content || '')
    const ci = {}
    const ment = [...(m.mentions?.users?.values?.() || [])].map((u) => jidUser(u.id))
    if (ment.length) ci.mentionedJid = ment
    if (m.reference?.messageId && depth === 0) {
      try {
        const r = await m.channel.messages.fetch(m.reference.messageId)
        const q = await this.toWA(r, 1)
        ci.stanzaId = keyId(m.channelId, r.id); ci.participant = jidUser(r.author.id); ci.quotedMessage = q.message; ci.__pfQuoted = q.__pfDownload
      } catch {}
    }
    const att = m.attachments?.first?.()
    let message, dl
    if (att) { const k = this.kindOf(att); message = { [k.type]: { ...k.node, caption: body, url: att.url, contextInfo: ci } }; dl = this.downloadFn(att.url) }
    else if (Object.keys(ci).length) message = { extendedTextMessage: { text: body, contextInfo: ci } }
    else message = { conversation: body }
    const msg = {
      key: { remoteJid: channelJid, fromMe: false, id: keyId(m.channelId, m.id), participant: isDM ? undefined : jidUser(m.author.id) },
      message, messageTimestamp: Math.floor((m.createdTimestamp || Date.now()) / 1000),
      pushName: m.member?.displayName || m.author.globalName || m.author.username,
      __pf: { platform: 'discord', channelId: m.channelId, messageId: m.id }
    }
    if (dl) msg.__pfDownload = dl
    return msg
  }

  // ---- keluar ----
  async channelOf(jid) {
    if (this.chan.has(jid)) return this.chan.get(jid)
    const id = idOf(jid)
    let ch = await this.client.channels.fetch(id).catch(() => null)
    if (!ch) { const u = await this.client.users.fetch(id).catch(() => null); ch = u && await u.createDM() }
    if (!ch) throw new Error('channel Discord tidak ditemukan')
    this.chan.set(jid, ch); return ch
  }

  components(content) {
    const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = this.D
    const acts = extractActions(content)
    if (!acts.length) return []
    const rows = []
    if (acts.length <= 25) {
      for (let i = 0; i < acts.length; i += 5) {
        const row = new ActionRowBuilder()
        for (const a of acts.slice(i, i + 5)) {
          const b = new ButtonBuilder().setLabel(plain(a.label).slice(0, 80) || '-')
          if (a.url) b.setStyle(ButtonStyle.Link).setURL(a.url)
          else b.setStyle(ButtonStyle.Secondary).setCustomId(('c:' + a.id).slice(0, 100))
          row.addComponents(b)
        }
        rows.push(row)
      }
    } else {
      for (let i = 0; i < Math.min(acts.length, 125); i += 25) {
        rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId('sel' + i).setPlaceholder('Pilih...').addOptions(
          acts.slice(i, i + 25).map((a) => ({ label: plain(a.label).slice(0, 100) || '-', value: (a.id || a.url).slice(0, 100), description: a.desc ? plain(a.desc).slice(0, 100) : undefined })))))
      }
    }
    return rows.slice(0, 5)
  }

  async reply(opts, payload, channel) {
    const pf = opts.quoted?.__pf
    const it = pf && pf.interaction
    if (it && !it.__vxDone) { it.__vxDone = true; try { return await (it.deferred || it.replied ? it.editReply(payload) : it.reply(payload)) } catch {} }
    else if (it) { try { return await it.followUp(payload) } catch {} }
    if (pf && pf.messageId && String(pf.channelId) === String(channel.id)) payload.reply = { messageReference: pf.messageId, failIfNotExists: false }
    return channel.send(payload)
  }

  async send(jid, content, opts = {}) {
    if (content.delete) { const k = parseKey(content.delete.id); if (k) { const ch = await this.channelOf(jid); await ch.messages.delete(k.messageId).catch(() => {}) } return { key: content.delete } }
    if (content.react) return { key: content.react.key }
    const ch = await this.channelOf(jid)
    const md = mediaOf(content)
    const rows = this.components(content)
    let sent
    if (content.edit) {
      const k = parseKey(content.edit.id)
      if (k) { const m = await ch.messages.fetch(k.messageId).catch(() => null); if (m && m.editable) { await m.edit({ content: waToDiscord(textOf(content)).slice(0, 2000) || '-', components: rows }).catch(() => {}); return { key: content.edit } } }
    }
    if (md) {
      const { AttachmentBuilder } = this.D
      const src = md.data
      const buf = Buffer.isBuffer(src) ? src : src && src.url ? src.url : src
      const name = md.fileName || `file.${md.kind === 'image' ? 'jpg' : md.kind === 'video' ? 'mp4' : md.kind === 'audio' ? 'mp3' : md.kind === 'sticker' ? 'webp' : 'bin'}`
      sent = await this.reply(opts, { content: waToDiscord(textOf({ ...content, text: undefined, caption: md.caption })).slice(0, 2000) || undefined, files: [new AttachmentBuilder(buf, { name })], components: rows }, ch)
    } else {
      const parts = chunk(String(textOf(content) || '-'), 1900)
      for (let i = 0; i < parts.length; i++) sent = await this.reply(opts, { content: waToDiscord(parts[i]) || '-', components: i === parts.length - 1 ? rows : [], allowedMentions: { parse: [] } }, ch)
    }
    return { key: { remoteJid: jid, fromMe: true, id: sent ? keyId(ch.id, sent.id) : keyId(ch.id, 0) }, message: content, messageTimestamp: Math.floor(Date.now() / 1000) }
  }

  // ---- menu RICH (Components V2) ----
  menuPayload(info) {
    const D = this.D
    const d = menu.data({ ...info, per: 12 })
    const p = d.prefix
    const title = `# ${GLYPH.title} ${String(require('../../config').botName || 'DAEMON-OS').toUpperCase()}`
    const stat = `${GLYPH.group} **${d.name}**   ${GLYPH.owner} ${d.role}   ${GLYPH.folder} ${d.total} perintah / ${d.order.length} kategori`
    let body
    if (d.cat) {
      const all = d.byCat.get(d.cat), pages = Math.max(1, Math.ceil(all.length / d.per)), pg = Math.min(d.page, pages)
      const list = all.slice((pg - 1) * d.per, pg * d.per)
      body = `## ${GLYPH.folder} ${menu.label(d.cat).toUpperCase()}\n-# ${all.length} perintah - halaman ${pg}/${pages}\n` + list.map((c) => `> ${GLYPH.bullet} \`${p}${c.cmd}\`${c.desc ? ' - ' + plain(c.desc).slice(0, 55) : ''}`).join('\n')
      d.nav = { pg, pages }
    } else body = `${GLYPH.arrow} Pilih kategori lewat menu di bawah.\n-# atau ketik ${p}menu <kategori>`
    const nav = []
    const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = D
    const selects = []
    for (let i = 0; i < d.order.length; i += 25) {
      selects.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId('menusel' + i).setPlaceholder(i === 0 ? 'Pilih kategori' : 'Kategori lainnya').addOptions(
        d.order.slice(i, i + 25).map((c) => ({ label: menu.label(c).slice(0, 100), value: `${p}menu ${c}`, description: `${d.byCat.get(c).length} perintah` })))))
    }
    if (d.cat) {
      const { pg, pages } = d.nav
      const row = new ActionRowBuilder()
      row.addComponents(new ButtonBuilder().setCustomId(`c:${p}menu ${d.cat} ${pg - 1}`).setLabel('Sebelumnya').setStyle(ButtonStyle.Secondary).setDisabled(pg <= 1))
      row.addComponents(new ButtonBuilder().setCustomId(`c:${p}menu`).setLabel('Kembali').setStyle(ButtonStyle.Primary))
      row.addComponents(new ButtonBuilder().setCustomId(`c:${p}menu ${d.cat} ${pg + 1}`).setLabel('Berikutnya').setStyle(ButtonStyle.Secondary).setDisabled(pg >= pages))
      nav.push(row)
    }
    if (D.ContainerBuilder && D.TextDisplayBuilder && D.MessageFlags?.IsComponentsV2) {
      const c = new D.ContainerBuilder().setAccentColor(0x5865f2)
        .addTextDisplayComponents(new D.TextDisplayBuilder().setContent(`${title}\n${stat}`))
        .addSeparatorComponents(new D.SeparatorBuilder().setSpacing(D.SeparatorSpacingSize.Small).setDivider(true))
        .addTextDisplayComponents(new D.TextDisplayBuilder().setContent(body.slice(0, 3800)))
        .addSeparatorComponents(new D.SeparatorBuilder().setSpacing(D.SeparatorSpacingSize.Small).setDivider(true))
      for (const r of [...selects, ...nav].slice(0, 5)) c.addActionRowComponents(r)
      return { components: [c], flags: D.MessageFlags.IsComponentsV2, allowedMentions: { parse: [] } }
    }
    const e = new D.EmbedBuilder().setColor(0x5865f2).setDescription(`${stat}\n\n${body}`.slice(0, 4000)).setAuthor({ name: String(require('../../config').botName || 'DAEMON-OS') })
    return { embeds: [e], components: [...selects, ...nav].slice(0, 5), allowedMentions: { parse: [] } }
  }

  // ---- grup / hak akses (dibaca dari konteks pesan yang sedang diproses) ----
  perms(member) {
    const F = this.D.PermissionsBitField.Flags
    return !!member && (member.permissions.has(F.Administrator) || member.permissions.has(F.ManageGuild))
  }
  async groupMetadata(jid) {
    const c = current(); const g = c.dcGuild
    if (!g) throw new Error('bukan server Discord')
    const bot = this.botJid
    const F = this.D.PermissionsBitField.Flags
    const me = g.members.me
    const parts = []
    if (c.sender) parts.push({ id: c.sender, admin: c.dcOwner ? 'superadmin' : c.dcAdmin ? 'admin' : null })
    parts.push({ id: bot, admin: me && (me.permissions.has(F.Administrator) || (me.permissions.has(F.KickMembers) && me.permissions.has(F.BanMembers))) ? 'admin' : null })
    return { id: jid, subject: g.name, desc: '', owner: jidUser(g.ownerId), participants: parts, size: g.memberCount }
  }
  async participantsUpdate(jid, users, action) {
    const g = current().dcGuild
    const res = []
    for (const u of users) {
      try {
        if (action === 'remove' && g) { await g.members.kick(idOf(u)); res.push({ status: '200', jid: u }) } else res.push({ status: '501', jid: u })
      } catch (e) { res.push({ status: '403', jid: u, error: e.message }) }
    }
    return res
  }
  async call(name, jid, v) {
    const g = current().dcGuild
    if (name === 'groupUpdateSubject' && g) return g.setName(v)
    if (name === 'groupLeave' && g) return g.leave()
    if (name === 'groupInviteCode') { const ch = await this.channelOf(jid); const inv = await ch.createInvite({ maxAge: 0 }); return inv.code }
  }
  typing(jid) { return this.channelOf(jid).then((c) => c.sendTyping()).catch(() => {}) }

  // ---- event ----
  async ctxOf(author, member, guild) {
    const owners = require('../owners.js')
    const sender = jidUser(author.id)
    return { platform: 'discord', sender, isOwner: owners.isOwner(sender), dcGuild: guild || null, dcAdmin: this.perms(member), dcOwner: !!guild && guild.ownerId === author.id }
  }

  async start() {
    const D = this.D, c = this.client
    c.once(D.Events.ClientReady || 'ready', async () => {
      this.botJid = jidUser(c.user.id)
      this.sock = makeSock({ platform: 'discord', botJid: this.botJid, botName: c.user.username, transport: this })
      console.log(`[DISCORD] tersambung sebagai ${c.user.tag}`)
      try {
        const defs = [
          { name: 'menu', description: 'Tampilkan menu bot', options: [{ name: 'kategori', description: 'Nama kategori', type: 3 }] },
          { name: 'run', description: 'Jalankan perintah bot', options: [{ name: 'perintah', description: 'Contoh: ping', type: 3, required: true }, { name: 'argumen', description: 'Argumen perintah', type: 3 }] }
        ]
        if (cfg().guildId) { const g = await c.guilds.fetch(cfg().guildId); await g.commands.set(defs) } else await c.application.commands.set(defs)
      } catch (e) { console.log('[DISCORD] gagal daftar slash command:', e.message) }
    })
    c.on(D.Events.MessageCreate || 'messageCreate', (m) => this.onMessage(m).catch((e) => console.log('[DISCORD] error:', e.message)))
    c.on(D.Events.InteractionCreate || 'interactionCreate', (i) => this.onInteraction(i).catch((e) => console.log('[DISCORD] error:', e.message)))
    await c.login(cfg().token)
  }
  stop() { this.client.destroy() }

  async onMessage(m) {
    if (m.author.bot || m.system) return
    const msg = await this.toWA(m)
    const body = msg.message.conversation || msg.message.extendedTextMessage?.text || Object.values(msg.message)[0]?.caption || ''
    const ctx = await this.ctxOf(m.author, m.member, m.guild)
    if (menu.isMenuCommand(body)) return this.reply({ quoted: msg }, this.menuPayload({ text: body, isOwner: ctx.isOwner, name: msg.pushName, isPremium: require('../adapter/owner.js').isPremium(ctx.sender) }), m.channel)
    return dispatch(this.sock, msg, ctx)
  }

  async onInteraction(i) {
    const p = require('../../config').prefix || '.'
    let text = ''
    if (i.isChatInputCommand()) text = i.commandName === 'menu' ? `${p}menu ${i.options.getString('kategori') || ''}`.trim() : `${p}${i.options.getString('perintah')} ${i.options.getString('argumen') || ''}`.trim()
    else if (i.isButton()) text = String(i.customId).startsWith('c:') ? i.customId.slice(2) : ''
    else if (i.isStringSelectMenu()) text = i.values[0] || ''
    else return
    if (!text) return
    const ctx = await this.ctxOf(i.user, i.member, i.guild)
    const premium = require('../adapter/owner.js').isPremium(ctx.sender)
    if (menu.isMenuCommand(text)) {
      const payload = this.menuPayload({ text, isOwner: ctx.isOwner, isPremium: premium, name: i.member?.displayName || i.user.globalName || i.user.username })
      return i.isMessageComponent() ? i.update(payload) : i.reply(payload)
    }
    await i.deferReply().catch(() => {})
    const channelJid = i.guild ? `dc_${i.channelId}@g.us` : jidUser(i.user.id)
    if (i.channel) this.chan.set(channelJid, i.channel)
    const msg = {
      key: { remoteJid: channelJid, fromMe: false, id: keyId(i.channelId, i.id), participant: i.guild ? jidUser(i.user.id) : undefined },
      message: { conversation: text }, messageTimestamp: Math.floor(Date.now() / 1000), pushName: i.user.globalName || i.user.username,
      __pf: { platform: 'discord', channelId: i.channelId, messageId: null, interaction: i }
    }
    return dispatch(this.sock, msg, ctx)
  }
}

module.exports = { Discord, jidUser, idOf, parseKey }
