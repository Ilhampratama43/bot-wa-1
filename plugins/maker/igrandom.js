const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const axios = require('axios');
const path = require('path');
const fs = require('fs');
const { writeFile } = require('fs/promises');

const TEMPLATE_URLS = [
  'https://i.ibb.co/JjBxz3pF/claudev-48e6c962.jpg',
  'https://i.ibb.co/1YsKmQ8H/claudev-692cc535.jpg',
  'https://i.ibb.co/2YN0HMY2/claudev-65ddf4ee.jpg',
  'https://i.ibb.co/KcP1VHrD/claudev-9fb596a3.jpg',
  'https://i.ibb.co/HpfQsKgf/claudev-bd47e63c.jpg',
  'https://i.ibb.co/6cDpQYHN/claudev-33b5550b.jpg',
  'https://i.ibb.co/LdXvf2GQ/claudev-964f2424.jpg',
  'https://i.ibb.co/Z6fD5VPS/claudev-8147e88a.jpg',
  'https://i.ibb.co/cSwzDTxs/claudev-648a3a95.jpg',
  'https://i.ibb.co/yntg4Y4s/claudev-c086253b.jpg',
  'https://i.ibb.co/KxWsmYCc/claudev-7d802412.jpg',
  'https://i.ibb.co/WNPyMThM/claudev-92f8aac8.jpg',
];

const FONT_URL =
  'https://raw.githubusercontent.com/rzkrohan/Font/2e114f4712fbab9e290cb822ab7bfe0b02bbcaab/arialnarrow.ttf';

const MEDIA_DIR = path.join(process.cwd(), 'media');
const TPL_DIR = path.join(MEDIA_DIR, 'igrandom_v2');
const FONTS_DIR = path.join(MEDIA_DIR, 'fonts');
const FONT_PATH = path.join(FONTS_DIR, 'arialnarrow.ttf');

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36';

async function downloadBufferAxios(url) {
  const u = new URL(url);
  const res = await axios.get(url, {
    responseType: 'arraybuffer',
    timeout: 20000,
    maxRedirects: 5,
    headers: {
      'User-Agent': UA,
      Accept: '*/*',
      Referer: `${u.protocol}//${u.hostname}/`,
    },
  });
  return Buffer.from(res.data);
}

async function ensureFont() {
  fs.mkdirSync(FONTS_DIR, { recursive: true });
  if (!fs.existsSync(FONT_PATH)) {
    const buf = await downloadBufferAxios(FONT_URL);
    if (buf && buf.length > 2048) {
      await writeFile(FONT_PATH, buf);
    }
  }
  if (fs.existsSync(FONT_PATH) && !GlobalFonts.has('Arial Narrow')) {
    try {
      GlobalFonts.registerFromPath(FONT_PATH, 'Arial Narrow');
    } catch {}
  }
}

function detectEmptyTextZone(img) {
  const W = img.width;
  const H = img.height;
  const probeCanvas = createCanvas(W, H);
  const pctx = probeCanvas.getContext('2d');
  pctx.drawImage(img, 0, 0, W, H);

  const scoreBox = (xRatio, yRatio, wRatio, hRatio) => {
    const sx = Math.floor(W * xRatio);
    const sy = Math.floor(H * yRatio);
    const sw = Math.max(10, Math.floor(W * wRatio));
    const sh = Math.max(10, Math.floor(H * hRatio));
    const { data } = pctx.getImageData(sx, sy, sw, sh);

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let count = 0;

    for (let i = 0; i < data.length; i += 16) {
      sumR += data[i];
      sumG += data[i + 1];
      sumB += data[i + 2];
      count++;
    }

    const avgR = sumR / count;
    const avgG = sumG / count;
    const avgB = sumB / count;

    let variance = 0;
    for (let i = 0; i < data.length; i += 16) {
      const dr = data[i] - avgR;
      const dg = data[i + 1] - avgG;
      const db = data[i + 2] - avgB;
      variance += dr * dr + dg * dg + db * db;
    }
    variance /= count;

    const brightness = (avgR + avgG + avgB) / 3;
    return brightness * 2.2 - Math.sqrt(variance) * 1.8;
  };

  const leftScore = scoreBox(0.11, 0.27, 0.34, 0.28);
  const rightScore = scoreBox(0.55, 0.27, 0.34, 0.28);

  if (rightScore > leftScore + 18) {
    return { cx: 0.73, cy: 0.43, w: 0.43, h: 0.31 };
  }

  const innerLeftScore = scoreBox(0.36, 0.30, 0.14, 0.25);
  if (innerLeftScore < leftScore - 45) {
    return { cx: 0.275, cy: 0.395, w: 0.39, h: 0.29 };
  }

  return { cx: 0.295, cy: 0.405, w: 0.44, h: 0.30 };
}

async function getRandomTemplate() {
  fs.mkdirSync(TPL_DIR, { recursive: true });

  const indexed = TEMPLATE_URLS.map((url, idx) => ({
    id: `tpl_${String(idx + 1).padStart(2, '0')}`,
    url,
  }));
  const shuffled = indexed.sort(() => Math.random() - 0.5);

  for (const item of shuffled) {
    const localFile = path.join(TPL_DIR, `${item.id}.jpg`);
    try {
      if (!fs.existsSync(localFile)) {
        const buf = await downloadBufferAxios(item.url);
        if (buf && buf.length > 2048) {
          await writeFile(localFile, buf);
        }
      }
      if (fs.existsSync(localFile)) {
        const img = await loadImage(localFile);
        const zone = detectEmptyTextZone(img);
        return { img, zone };
      }
    } catch {}
  }

  throw new Error('Gagal mengunduh gambar template random dari server.');
}

function wrapWindahLines(content, maxChars = 11, maxWords = 2) {
  const paragraphs = String(content || '').split(/\r?\n/);
  const lines = [];

  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    let line = [];

    for (const word of words) {
      const totalChars = line.join('').length + word.length;
      if (line.length >= maxWords || totalChars > maxChars || word.length >= maxChars) {
        if (line.length) lines.push(line.join(' '));
        line = [word];
      } else {
        line.push(word);
      }
    }
    if (line.length) lines.push(line.join(' '));
  }

  return lines.length ? lines : ['...'];
}

async function renderIgRandomTextOnly(quoteText) {
  await ensureFont();
  const { img: tplImg, zone } = await getRandomTemplate();

  const W = tplImg.width;
  const H = tplImg.height;
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');

  ctx.drawImage(tplImg, 0, 0, W, H);

  const fontFamily = GlobalFonts.has('Arial Narrow') ? 'Arial Narrow' : 'sans-serif';
  const stretchX = 0.95;
  const stretchY = 1.95;
  const lineSpacing = 0.86;

  const centerX = Math.round(W * zone.cx);
  const centerY = Math.round(H * zone.cy);
  const areaWidth = Math.round(W * zone.w);
  const areaHeight = Math.round(H * zone.h);

  const lines = wrapWindahLines(quoteText, 11, 2);

  let fontSize = Math.round(W * 0.084);
  const minFontSize = 20;

  while (fontSize > minFontSize) {
    ctx.font = `${fontSize}px "${fontFamily}"`;
    const lh = fontSize * lineSpacing * stretchY;
    const widthFits = lines.every(
      (t) => ctx.measureText(t).width * stretchX <= areaWidth
    );
    const heightFits = lines.length * lh <= areaHeight;
    if (widthFits && heightFits) break;
    fontSize -= 2;
  }

  ctx.font = `${fontSize}px "${fontFamily}"`;
  try {
    ctx.letterSpacing = '-2px';
  } catch {}
  ctx.fillStyle = '#182421';
  ctx.globalAlpha = 0.92;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const lineHeight = fontSize * lineSpacing * stretchY;
  const totalHeight = lines.length * lineHeight;
  const startY = centerY - totalHeight / 2 + lineHeight / 2;

  lines.forEach((lineText, i) => {
    const y = startY + i * lineHeight;
    ctx.save();
    ctx.translate(centerX, y);
    ctx.scale(stretchX, stretchY);
    ctx.fillText(lineText, 0, 0);
    ctx.restore();
  });

  ctx.globalAlpha = 1;
  return await canvas.encode('jpeg', 92);
}

/* ----------------------------------------------------- Universal CommonJS (.js) Handler */

async function handler(m, extra = {}) {
  const sock = extra.sock || extra.conn || this;
  const chat = m?.chat || m?.key?.remoteJid;
  if (!chat || !sock?.sendMessage) return;

  const prefix = extra.usedPrefix || extra.prefix || '.';
  const cmdName = extra.command || 'igrandom';

  const rawBody =
    m?.message?.conversation ||
    m?.message?.extendedTextMessage?.text ||
    m?.message?.imageMessage?.caption ||
    m?.text ||
    '';

  const quotedText =
    m?.quoted?.text ||
    m?.quoted?.body ||
    m?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.conversation ||
    m?.message?.extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text ||
    '';

  const content = (
    extra.text ||
    (Array.isArray(extra.args) ? extra.args.join(' ') : '') ||
    rawBody.replace(/^[./!#]?igrandom\b/i, '').trim() ||
    quotedText
  ).trim();

  const sendText = async (txt) => {
    if (typeof extra.reply === 'function') {
      return extra.reply(String(txt));
    }
    return sock.sendMessage(chat, { text: String(txt) }, { quoted: m });
  };

  const react = async (emoji) => {
    try {
      if (m?.key) await sock.sendMessage(chat, { react: { text: emoji, key: m.key } });
    } catch {}
  };

  if (!content) {
    return sendText(
      `📸 *IG RANDOM MEME*\n\n` +
        `*Cara Pakai:*\n` +
        `• \`${prefix}${cmdName} <kata-kata>\`\n` +
        `• Atau reply pesan teks dengan \`${prefix}${cmdName}\`\n\n` +
        `*Contoh:*\n` +
        `\`${prefix}${cmdName} lah gua mah mantep.\`\n\n` +
        `_Created by Claudev_`
    );
  }

  try {
    await react('⏳');
    const outBuffer = await renderIgRandomTextOnly(content);

    await sock.sendMessage(
      chat,
      {
        image: outBuffer,
        mimetype: 'image/jpeg',
        caption: `✨ *IG Random:* "${content}"\n_Credit: Claudev_`,
      },
      { quoted: m }
    );
    await react('✅');
  } catch (err) {
    console.error('[IGRANDOM ERROR]:', err);
    await react('❌');
    return sendText(`❌ Gagal membuat gambar IG Random: ${err?.message || err}`);
  }
}

handler.help = ['igrandom <teks>'];
handler.tags = ['maker'];
handler.command = ['igrandom'];
handler.cmd = ['igrandom'];
handler.pattern = /^igrandom$/i;
handler.category = 'maker';
handler.name = 'IG Post Random Meme';
handler.credit = 'Claudev';
handler.run = handler;

module.exports = handler;