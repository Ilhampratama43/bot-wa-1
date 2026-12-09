'use strict'
Object.defineProperty(exports, "__esModule", { value: true });
const __vxDef = (m) => (m && m.__esModule ? m.default : m);
const __vxExports = {};
const Builder = __vxDef(require("../../MessageBuilder.js"));

const { AIRich } = Builder

async function sendSocialMedia(conn, jid, quoted) {
    const pp = (/^https?:\/\//.test(String(global.thumbnail || '')) && global.thumbnail) || 'https://file.botcahx.eu.org/file/d2xuu6re03fp17byzv8p.jpg'
    const wa = global.saluran || 'https://whatsapp.com/channel/0029VbEAfHb7YSczOWmDJp3o'
    const gc = global.wagc || ''
    const ig = global.ig ? 'https://instagram.com/' + String(global.ig).replace(/^@/, '') : ''
    const card = (title, subtitle, caption, url, source) => ({
        username: title,
        profile_url: pp,
        title,
        subtitle,
        caption,
        verified: true,
        url,
        thumbnail: pp,
        source,
        footer: subtitle,
        deeplink: url,
        icon: pp,
        orientation: 'LANDSCAPE',
        post_type: 'PHOTO',
        like: 0,
        comment: 0,
        share: 0
    })

    const cards = [card('DAEMON-OS', 'WhatsApp Channel', 'follow saluran DAEMON-OS ya', wa, 'WHATSAPP')]
    if (gc) cards.push(card('DAEMON-OS', 'WhatsApp Group', 'gabung grup WhatsApp DAEMON-OS', gc, 'WHATSAPP'))
    if (ig) cards.push(card('DAEMON-OS', 'Instagram', 'follow Instagram DAEMON-OS', ig, 'INSTAGRAM'))

    return await new AIRich(conn)
        .addPost(cards)
        .send(jid, { quoted })
}
Object.defineProperty(__vxExports, "sendSocialMedia", { enumerable: true, get: () => sendSocialMedia });
Object.defineProperties(exports, Object.getOwnPropertyDescriptors(__vxExports));
