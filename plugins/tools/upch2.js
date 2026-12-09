import e from "fs";
import t from "path";
import a from "fluent-ffmpeg";
import {
    Readable as i,
    PassThrough as s
} from "stream";
import {
    prepareWAMessageMedia as n,
    proto as r
} from "@whiskeysockets/baileys";
import {
    randomBytes as o
} from "node:crypto";
import c from "sharp";
import l from "node-webpmux";
import u from "os";
import {
    exec as d
} from "child_process";
const {
    Image: p
} = l, m = new Map;

function f(e) {
    return new Promise((t, a) => {
        d(e, (e, i, s) => {
            e ? a(new Error(s || e.message)) : t(i)
        })
    })
}

function g(...t) {
    for (const a of t) try {
        a && e.existsSync(a) && e.unlinkSync(a)
    } catch {}
}
async function w(e, t, a) {
    try {
        if (!t && !a) return e;
        const i = new p;
        await i.load(e);
        const s = {
                "sticker-pack-id": "com.lulli.audiosticker." + Date.now(),
                "sticker-pack-name": t || "",
                "sticker-pack-publisher": a || "",
                emojis: ["🎵"]
            },
            n = Buffer.from([73, 73, 42, 0, 8, 0, 0, 0, 1, 0, 65, 87, 7, 0, 0, 0, 0, 0, 22, 0, 0, 0]),
            r = Buffer.from(JSON.stringify(s), "utf-8"),
            o = Buffer.concat([n, r]);
        return o.writeUIntLE(r.length, 14, 4), i.exif = o, await i.save(null), e
    } catch {
        return e
    }
}
async function dur(buf) {
    const p = t.join(u.tmpdir(), `upch2_dur_${Date.now()}_${Math.random().toString(36).slice(2)}.ogg`);
    try {
        e.writeFileSync(p, buf);
        const o = await f(`ffprobe -v error -show_entries format=duration -of csv=p=0 "${p}"`);
        const n = Math.ceil(parseFloat(String(o).trim()));
        return Number.isFinite(n) && n > 0 ? Math.min(n, 60) : 1
    } catch {
        return 1
    } finally {
        try { e.unlinkSync(p) } catch {}
    }
}
async function h(e, t, a, i, s, c, l, u) {
    if (!Buffer.isBuffer(a) || a.length < 100 || a.slice(0, 4).toString("latin1") !== "OggS") throw new Error("Audio bukan ogg/opus valid (ffmpeg harus punya libopus).");
    const d = t.endsWith("@newsletter"),
        p = {
            upload: e.waUploadToServer,
            jid: d ? "@newsletter" : t
        },
        W = Buffer.from(Array.from({
            length: 64
        }, (_, i) => Math.round(40 + 55 * Math.abs(Math.sin(i / 3.1)) + Math.random() * 5))),
        SEC = await dur(a),
        m = await n({
            audio: a,
            mimetype: "audio/ogg; codecs=opus",
            ptt: !0,
            seconds: SEC,
            waveform: W
        }, p),
        f = await n({
            sticker: s,
            mimetype: "image/webp"
        }, p);
    if (!m.audioMessage || !(m.audioMessage.url || m.audioMessage.directPath)) throw new Error("Upload audio ke channel gagal (url kosong).");
    m.audioMessage.seconds = m.audioMessage.seconds || SEC;
    m.audioMessage.ptt = !0;
    m.audioMessage.mimetype = "audio/ogg; codecs=opus";
    m.audioMessage.waveform = m.audioMessage.waveform || W;
    delete m.audioMessage.mediaKey; delete m.audioMessage.fileEncSha256;
    if (f.stickerMessage) { delete f.stickerMessage.mediaKey; delete f.stickerMessage.fileEncSha256 }
    c && f.stickerMessage && (f.stickerMessage.isAvatar = !0);
    const g = f.stickerMessage;
    if (!g) throw new Error("Gagal upload sticker.");
    g.audioMessage = m.audioMessage;
    const w = r.Message.StickerMessage,
        h = r.Message.FutureProofMessage,
        y = r.Message.AudioMessage,
        k = w.encode,
        b = h.encode,
        M = [
            [w, "audioStickerMessage", 1074, h],
            [w, "audioMessage", 210, y]
        ];
    try {
        for (let e = 0; e < M.length; e++) {
            const t = M[e][0],
                a = M[e][1],
                i = M[e][2],
                s = M[e][3],
                n = t.encode;
            t.encode = function(e, t) {
                return e[a] ? s.encode(e[a], n(e, t).uint32(i).fork()).ldelim() : n(e, t)
            }
        }
        await e.relayMessage(t, {
            audioStickerMessage: {
                message: {
                    stickerMessage: g
                }
            },
            messageContextInfo: {
                messageSecret: o(32)
            }
        }, {})
    } finally {
        w.encode = k, h.encode = b
    }
}
export const run = async (n, r, {
    cfg: o,
    func: l,
    quoted: d,
    packname: p,
    author: y
}) => {
    const k = n.text || "",
        b = d || n.quoted;
    if (!b) return n.reply("Reply video/audio/gambar/stiker + link channel.");
    const M = b.mime || b.mimetype || "";
    if (!/audio|video|image|sticker|webp/i.test(M)) return n.reply("✗ Media tidak dikenali.");
    if (!k.includes("whatsapp.com/channel")) return n.reply("Link channel invalid.");
    const v = (k.match(/whatsapp\.com\/channel\/([0-9A-Za-z]{20,24})/i) || [])[1];
    await r.sendReact(n.chat, "⏳", n.key).catch(() => {});
    try {
        const {
            id: l
        } = await async function(e, t, a) {
            if (global.db.newsletter || (global.db.newsletter = {}), global.db.newsletter[a]) return global.db.newsletter[a];
            const i = await e.newsletterMetadata("invite", a);
            if (!i) throw new Error("Channel tidak ditemukan.");
            const s = {
                id: i.id,
                name: i?.thread_metadata?.name?.text || "yaudah iya"
            };
            return global.db.newsletter[a] = s, s
        }(r, 0, v), d = l || o.id.newsletter, _ = /audio/i.test(M) || b.message?.audioMessage, A = /video/i.test(M) || b.message?.videoMessage, E = /image|sticker|webp/i.test(M) || b.message?.stickerMessage || b.message?.imageMessage, S = k.includes("-avatar"), x = k.includes("-ai"), T = k.includes("-prem");
        let $ = "square";
        if (k.includes("-full") ? $ = "full" : k.includes("-circle") && ($ = "circle"), A) {
            const a = await b.download(),
                i = await async function(a) {
                    const i = t.join(u.tmpdir(), `upch2_ain_${Date.now()}_${Math.random().toString(36).slice(2)}.mp4`),
                        s = t.join(u.tmpdir(), `upch2_aout_${Date.now()}_${Math.random().toString(36).slice(2)}.ogg`);
                    try {
                        return e.writeFileSync(i, a), await f(`ffmpeg -y -i "${i}" -t 30 -vn -c:a libopus -b:a 128k -ac 2 -ar 48000 "${s}"`), e.readFileSync(s)
                    } finally {
                        g(i, s)
                    }
                }(a), s = await async function(a, i = "square") {
                    const s = t.join(u.tmpdir(), `upch2_vin_${Date.now()}_${Math.random().toString(36).slice(2)}.mp4`);
                    e.writeFileSync(s, a);
                    const n = [{
                        size: 512,
                        fps: 10,
                        quality: 50
                    }, {
                        size: 512,
                        fps: 8,
                        quality: 40
                    }, {
                        size: 448,
                        fps: 8,
                        quality: 35
                    }, {
                        size: 384,
                        fps: 7,
                        quality: 30
                    }, {
                        size: 320,
                        fps: 6,
                        quality: 25
                    }];
                    try {
                        for (let a = 0; a < n.length; a++) {
                            const r = n[a],
                                o = t.join(u.tmpdir(), `upch2_vout_${Date.now()}_${a}_${Math.random().toString(36).slice(2)}.webp`),
                                c = "full" === i ? `scale=${r.size}:${r.size}:force_original_aspect_ratio=decrease,pad=${r.size}:${r.size}:(ow-iw)/2:(oh-ih)/2:color=black@0,fps=${r.fps}` : `scale=${r.size}:${r.size}:force_original_aspect_ratio=increase,crop=${r.size}:${r.size},fps=${r.fps}`;
                            try {
                                if (await f(`ffmpeg -y -i "${s}" -t 30 -vf "${c}" -an -c:v libwebp -lossless 0 -q:v ${r.quality} -compression_level 6 -pix_fmt yuva420p -loop 0 -vsync 0 "${o}"`), !e.existsSync(o)) throw new Error("Output WebP tidak ditemukan.");
                                const t = e.readFileSync(o);
                                if (g(o), t.length <= 524288) return g(s), t;
                                if (a === n.length - 1) return g(s), t
                            } catch (e) {
                                if (g(o), a === n.length - 1) throw g(s), e
                            }
                        }
                    } finally {
                        g(s)
                    }
                    throw new Error("Gagal menghasilkan WebP animasi.")
                }(a, $);
            let o = await w(s, p, y);
            return await h(r, d, i, "audio/ogg; codecs=opus", o, S), await r.sendReact(n.chat, "✅", n.key).catch(() => {}), n.reply("✅ *Audio Sticker Video berhasil di-upload ke Channel!*")
        }
        if (_) {
            const e = await b.download(),
                t = b.message?.audioMessage?.mimetype || b.mimetype || "audio/mp4";
            return m.set(n.sender, {
                buffer: e,
                mimetype: t
            }), await r.sendReact(n.chat, "🎵", n.key).catch(() => {}), n.reply("✅ *Audio berhasil disimpan!*\n\nSekarang (Step 2) reply **Stiker** atau **Gambar** dengan `.upch2 <link channel>` lagi.")
        }
        if (E) {
            if (!m.has(n.sender)) return n.reply("❌ Kamu belum menyimpan audio!\n\n*Step 1:* Reply Voice Note / File Audio dulu dengan `.upch2 <link channel>`.");
            const e = m.get(n.sender),
                t = await b.download();
            let o;
            o = !/webp/i.test(M) || "square" !== $ || x || T ? await async function(e, t, a, i, s, n) {
                let r = c(e);
                if ("full" === t) r = r.resize(512, 512, {
                    fit: "contain",
                    background: {
                        r: 0,
                        g: 0,
                        b: 0,
                        alpha: 0
                    }
                });
                else if ("circle" === t) {
                    const e = Buffer.from('<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><circle cx="256" cy="256" r="256" fill="white"/></svg>');
                    r = r.resize(512, 512, {
                        fit: "cover"
                    }).composite([{
                        input: e,
                        blend: "dest-in"
                    }])
                } else r = r.resize(512, 512, {
                    fit: "cover"
                });
                const o = [];
                a && o.push({
                    input: Buffer.from('<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><rect x="430" y="16" width="66" height="36" rx="8" fill="#ff3b30"/><text x="463" y="42" font-size="22" fill="white" font-family="sans-serif" text-anchor="middle" font-weight="bold">AI</text></svg>')
                }), i && o.push({
                    input: Buffer.from('<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg"><rect x="16" y="16" width="118" height="36" rx="8" fill="#ffd700"/><text x="75" y="42" font-size="18" fill="black" font-family="sans-serif" text-anchor="middle" font-weight="bold">PREMIUM</text></svg>')
                }), o.length && (r = r.composite(o));
                let l = await r.ensureAlpha().webp({
                    quality: 80
                }).toBuffer();
                return l = await w(l, s, n), l
            }(t, $, x, T, p, y): t, o = await w(o, p, y);
            const l = await async function(e, t) {
                return new Promise((n, r) => {
                    const o = new i;
                    o.push(e), o.push(null);
                    const c = [];
                    let l = a(o);
                    /audio\/mpeg/i.test(t) ? l = l.inputFormat("mp3") : /audio\/(aac|m4a)/i.test(t) && (l = l.inputFormat("aac")), l.audioCodec("libopus").audioChannels(2).audioFrequency(48e3).audioBitrate("128k").outputOptions(["-vbr on", "-compression_level 10", "-application audio", "-frame_duration 20", "-f ogg"]).on("error", e => r(new Error(`Gagal konversi audio: ${e.message}`))).on("end", () => n(Buffer.concat(c))).pipe((new s).on("data", e => c.push(e)))
                })
            }(e.buffer, e.mimetype);
            return await h(r, d, l, "audio/ogg; codecs=opus", o, S), m.delete(n.sender), await r.sendReact(n.chat, "✅", n.key).catch(() => {}), n.reply("✅ *Audio Sticker berhasil di-upload ke Channel!*")
        }
        return n.reply("✗ Media tidak dikenali.")
    } catch (e) {
        return console.error("[UPCH2 ERROR]", e), await r.sendReact(n.chat, "❌", n.key).catch(() => {}), n.reply(`✗ Gagal: ${e.message}`)
    }
};
export default {
    run: run,
    cmd: "upch2",
    alias: ["uptoch2", "upsaluran2"],
    use: "Reply video → langsung jadi audio sticker. Reply audio → simpan. Reply gambar/stiker + audio cached → relay. Opsi: -full, -circle, -avatar, -ai, -prem",
    type: "developer",
    desc: "create audio sticker lalu upload ke channel WhatsApp (newsletter path patch)",
    devs: !0,
    location: "plugins/developer/upch2.js"
};