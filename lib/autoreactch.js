const axios = require("axios");
const fs = require("fs");
const path = require("path");

/**
 * Plugin Auto-React Saluran WhatsApp (Baileys + VamxAPI)
 * Menggunakan API Key VamxAPI Mandiri (x-api-key)
 * Penyedia: VamxAPI
 *
 * Download:
 *   curl -sL "https://code.vamxapi.my.id/snippet/raw/autoreactch-plugin" -o autoreactch-plugin.js
 *
 * CLI Test:
 *   node autoreactch-plugin.js test "YOUR_VAMX_API_KEY" "https://whatsapp.com/channel/0029Vb8n36OGE56uvRAq4y3y/100" "👍,🔥"
 */

const VAMX_ENDPOINT = "https://vamxapi.my.id/api/v1/tools/reactch";
const CONFIG_PATH = path.join(process.cwd(), "database", "autoreactch-config.json"); // disimpan di database/ supaya root tetap rapi

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
    }
  } catch {}
  return { apiKey: global.vamxkey || "", defaultReaction: "👍,🔥,❤️", channels: [] };
}

function saveConfig(cfg) {
  fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true });
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2));
}

function extractInviteCode(input) {
  const m = String(input || "").match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/i);
  return m ? m[1] : null;
}

async function sendVamxReactCh({ apiKey, url, reaction }) {
  if (!apiKey) throw new Error("API Key VamxAPI belum diset. Gunakan .setkeych <api_key>");
  const { data } = await axios.post(
    VAMX_ENDPOINT,
    { url, reaction: reaction || "👍,🔥" },
    {
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      timeout: 20000,
    }
  );
  return data;
}

// Track post yang sudah direact agar tidak double
const reactedCache = new Set();

/**
 * Pasang listener auto-react di Baileys (panggil sekali saat socket connect)
 * Contoh di index.js bot:
 *   const { attachAutoReactCh } = require("./plugins/autoreactch-plugin");
 *   attachAutoReactCh(sock);
 */
function attachAutoReactCh(sock) {
  if (sock.__autoReactChAttached) return;
  sock.__autoReactChAttached = true;

  sock.ev.on("messages.upsert", async ({ messages }) => {
    const cfg = loadConfig();
    if (!cfg.apiKey || !Array.isArray(cfg.channels) || cfg.channels.length === 0) return;

    for (const m of messages || []) {
      const jid = m?.key?.remoteJid || "";
      if (!jid.endsWith("@newsletter")) continue;

      const serverId = m?.key?.server_id || m?.key?.id;
      if (!serverId) continue;

      const cacheKey = `${jid}:${serverId}`;
      if (reactedCache.has(cacheKey)) continue;

      // Cari saluran target yang cocok dengan JID
      let target = cfg.channels.find((c) => c.jid === jid);

      // Jika belum punya JID (user daftar pakai link invite), coba resolve metadata
      if (!target && typeof sock.newsletterMetadata === "function") {
        for (const ch of cfg.channels) {
          if (!ch.jid && ch.inviteCode) {
            try {
              const meta = await sock.newsletterMetadata("invite", ch.inviteCode);
              if (meta?.id) {
                ch.jid = meta.id;
                ch.name = meta.name || ch.name;
                saveConfig(cfg);
                if (ch.jid === jid) {
                  target = ch;
                  break;
                }
              }
            } catch {}
          }
        }
      }

      if (!target || !target.inviteCode) continue;

      reactedCache.add(cacheKey);
      if (reactedCache.size > 500) {
        const first = reactedCache.values().next().value;
        reactedCache.delete(first);
      }

      const postUrl = `https://whatsapp.com/channel/${target.inviteCode}/${serverId}`;
      const reaction = target.reaction || cfg.defaultReaction || "👍,🔥";

      try {
        const res = await sendVamxReactCh({ apiKey: cfg.apiKey, url: postUrl, reaction });
        console.log(`[AutoReactCH] OK -> ${postUrl}`, res?.result?.message || "");
      } catch (err) {
        console.error(`[AutoReactCH] ERR -> ${postUrl}:`, err?.response?.data?.message || err.message);
      }
    }
  });
}

/**
 * Handler command plugin bot WhatsApp (multi-command)
 * Command: .setkeych, .addch, .delch, .listch, .reactch
 */
async function handler(m, { sock, command, text, args, reply }) {
  const send = reply || ((msg) => sock.sendMessage(m.chat || m.key.remoteJid, { text: msg }, { quoted: m }));
  const cmd = (command || "").toLowerCase();
  const cfg = loadConfig();

  if (cmd === "setkeych") {
    const key = (args[0] || text || "").trim();
    if (!key) return send("Contoh: .setkeych vamx_live_xxxxxxxx");
    cfg.apiKey = key;
    saveConfig(cfg);
    return send(`API Key VamxAPI berhasil disimpan (${key.slice(0, 12)}...).`);
  }

  if (cmd === "addch") {
    const linkOrCode = (args[0] || "").trim();
    const reaction = (args[1] || cfg.defaultReaction || "👍,🔥").trim();
    const inviteCode = extractInviteCode(linkOrCode) || (/^[A-Za-z0-9_-]{15,}$/.test(linkOrCode) ? linkOrCode : null);
    if (!inviteCode) {
      return send("Format salah!\nContoh: .addch https://whatsapp.com/channel/0029Vb8n36OGE56uvRAq4y3y 👍,🔥");
    }

    let jid = null;
    let name = inviteCode;
    if (typeof sock?.newsletterMetadata === "function") {
      try {
        const meta = await sock.newsletterMetadata("invite", inviteCode);
        if (meta?.id) {
          jid = meta.id;
          name = meta.name || inviteCode;
        }
      } catch {}
    }

    const existing = cfg.channels.find((c) => c.inviteCode === inviteCode);
    if (existing) {
      existing.reaction = reaction;
      if (jid) existing.jid = jid;
      existing.name = name;
    } else {
      cfg.channels.push({ inviteCode, jid, name, reaction });
    }
    saveConfig(cfg);
    return send(
      `Saluran berhasil ditambahkan ke Auto-React!\n• Nama: ${name}\n• Invite: ${inviteCode}\n• JID: ${jid || "(auto-resolve saat ada post)"}\n• Reaksi: ${reaction}`
    );
  }

  if (cmd === "delch") {
    const target = (args[0] || "").trim();
    const code = extractInviteCode(target) || target;
    const before = cfg.channels.length;
    cfg.channels = cfg.channels.filter((c) => c.inviteCode !== code && c.jid !== target);
    saveConfig(cfg);
    return send(cfg.channels.length < before ? `Saluran ${code} dihapus dari daftar.` : "Saluran tidak ditemukan.");
  }

  if (cmd === "listch") {
    const keyStatus = cfg.apiKey ? `${cfg.apiKey.slice(0, 12)}... (Aktif)` : "Belum diset (.setkeych)";
    if (cfg.channels.length === 0) {
      return send(`API Key: ${keyStatus}\nDaftar saluran auto-react masih kosong.\nGunakan: .addch <link_saluran> [emoji]`);
    }
    const list = cfg.channels
      .map((c, i) => `${i + 1}. ${c.name || c.inviteCode}\n   Code: ${c.inviteCode}\n   Emoji: ${c.reaction}`)
      .join("\n");
    return send(`*Auto-React Saluran (VamxAPI)*\nAPI Key: ${keyStatus}\n\n${list}`);
  }

  if (cmd === "reactch") {
    const url = (args[0] || "").trim();
    const reaction = (args[1] || cfg.defaultReaction || "👍,🔥").trim();
    if (!url.includes("whatsapp.com/channel/")) {
      return send("Contoh: .reactch https://whatsapp.com/channel/0029Vb8n36OGE56uvRAq4y3y/123 👍,🔥");
    }
    if (!cfg.apiKey) return send("Set API Key dulu dengan .setkeych <api_key>");
    try {
      const res = await sendVamxReactCh({ apiKey: cfg.apiKey, url, reaction });
      return send(`Berhasil!\n• Target: ${url}\n• Reaksi: ${reaction}\n• Status: ${res?.result?.message || "Queued"}`);
    } catch (err) {
      return send(`Gagal: ${err?.response?.data?.message || err.message}`);
    }
  }
}

handler.command = ["setkeych", "addch", "delch", "listch", "reactch"];
handler.tags = ["tools"];
handler.help = ["setkeych", "addch", "delch", "listch", "reactch"];

// ==================== CLI TEST RUNNER ====================
async function main() {
  const args = process.argv.slice(2);
  if (args[0] !== "test" || !args[1] || !args[2]) {
    console.log("Usage:");
    console.log('  node autoreactch-plugin.js test "YOUR_VAMX_API_KEY" "https://whatsapp.com/channel/0029Vb8n36OGE56uvRAq4y3y/100" "👍,🔥"');
    process.exit(1);
  }
  const res = await sendVamxReactCh({
    apiKey: args[1],
    url: args[2],
    reaction: args[3] || "👍,🔥",
  });
  console.log(JSON.stringify(res, null, 2));
}

if (require.main === module) {
  main().catch((err) => {
    console.log(JSON.stringify({ status: false, error: err?.response?.data || err.message }, null, 2));
    process.exit(1);
  });
}

module.exports = handler;
module.exports.attachAutoReactCh = attachAutoReactCh;
module.exports.sendVamxReactCh = sendVamxReactCh;
