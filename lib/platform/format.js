// lib/platform/format.js — ubah teks gaya WhatsApp (*tebal* _miring_ ~coret~ ```kode``` > kutip) ke format native tiap platform.
//   Telegram -> HTML (parse_mode: 'HTML')       Discord -> Markdown (Discord tidak mengenal HTML)
// Semua teks lewat icons.plain() dulu => bebas emoji.
'use strict'
const { plain } = require('./icons')

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// pecah per baris supaya tidak memotong di tengah kata/tag
function chunk(text, max) {
  const t = String(text || '')
  if (t.length <= max) return [t]
  const out = []; let cur = ''
  for (const line of t.split('\n')) {
    if (line.length > max) { // baris tunggal kepanjangan
      if (cur) { out.push(cur); cur = '' }
      for (let i = 0; i < line.length; i += max) out.push(line.slice(i, i + max))
      continue
    }
    if ((cur + '\n' + line).length > max) { out.push(cur); cur = line } else cur = cur ? cur + '\n' + line : line
  }
  if (cur) out.push(cur)
  return out
}

const WA = {
  bold: /(^|[\s(\[{>])\*(?!\s)([^*\n]+?)(?<!\s)\*(?=$|[\s)\]}.,!?:;<])/g,
  ital: /(^|[\s(\[{>])_(?!\s)([^_\n]+?)(?<!\s)_(?=$|[\s)\]}.,!?:;<])/g,
  strike: /(^|[\s(\[{>])~(?!\s)([^~\n]+?)(?<!\s)~(?=$|[\s)\]}.,!?:;<])/g
}

function waToHtml(input) {
  let t = plain(String(input || ''))
  const hold = []
  const keep = (html) => { hold.push(html); return `\u0000${hold.length - 1}\u0000` }
  t = t.replace(/```(?:[a-z]*\n)?([\s\S]*?)```/g, (_, c) => keep(`<pre>${esc(c.replace(/\n$/, ''))}</pre>`))
  t = t.replace(/`([^`\n]+)`/g, (_, c) => keep(`<code>${esc(c)}</code>`))
  t = esc(t)
  t = t.replace(WA.bold, '$1<b>$2</b>').replace(WA.ital, '$1<i>$2</i>').replace(WA.strike, '$1<s>$2</s>')
  // kutipan: baris berawalan "> " (sudah di-escape jadi &gt; )
  t = t.replace(/(?:^&gt; ?.*(?:\n|$))+/gm, (blk) => {
    const inner = blk.replace(/^&gt; ?/gm, '').replace(/\n$/, '')
    const long = inner.split('\n').length > 6
    return `<blockquote${long ? ' expandable' : ''}>${inner}</blockquote>\n`
  })
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => hold[i])
}

function waToDiscord(input) {
  let t = plain(String(input || ''))
  const hold = []
  const keep = (s) => { hold.push(s); return `\u0000${hold.length - 1}\u0000` }
  t = t.replace(/```[\s\S]*?```/g, keep).replace(/`[^`\n]+`/g, keep)
  t = t.replace(WA.bold, '$1**$2**').replace(WA.strike, '$1~~$2~~')
  return t.replace(/\u0000(\d+)\u0000/g, (_, i) => hold[i])
}

module.exports = { esc, chunk, waToHtml, waToDiscord }
