'use strict';
// استخراج خودکار آیکون از APK و EXE — بدون هیچ وابستگی خارجی (فقط fs و zlib)
const fs = require('fs');
const fsp = fs.promises;
const zlib = require('zlib');

const MAX_ENTRY = 64 * 1024 * 1024;   // سقف حجم فایل‌های داخل APK که خوانده می‌شوند
const MAX_ICON = 4 * 1024 * 1024;     // سقف حجم آیکون خروجی

// ---------- خواندن امن از فایل ----------
async function readAt(fh, pos, len) {
  const b = Buffer.alloc(len);
  const { bytesRead } = await fh.read(b, 0, len, pos);
  return bytesRead === len ? b : b.subarray(0, bytesRead);
}

// ======================================================================
//  ZIP (برای APK)
// ======================================================================
async function openZip(file) {
  const fh = await fsp.open(file, 'r');
  try {
    const size = (await fh.stat()).size;
    const tailLen = Math.min(size, 65557);
    const tail = await readAt(fh, size - tailLen, tailLen);
    let e = -1;
    for (let i = tail.length - 22; i >= 0; i--) if (tail.readUInt32LE(i) === 0x06054b50) { e = i; break; }
    if (e < 0) throw new Error('not a zip');
    const count = tail.readUInt16LE(e + 10), cdSize = tail.readUInt32LE(e + 12), cdOff = tail.readUInt32LE(e + 16);
    if (cdSize > 128 * 1024 * 1024 || cdOff + cdSize > size) throw new Error('bad zip');
    const cd = await readAt(fh, cdOff, cdSize);
    const entries = new Map();
    let p = 0;
    for (let i = 0; i < count && p + 46 <= cd.length; i++) {
      if (cd.readUInt32LE(p) !== 0x02014b50) break;
      const method = cd.readUInt16LE(p + 10), csize = cd.readUInt32LE(p + 20), usize = cd.readUInt32LE(p + 24);
      const nl = cd.readUInt16LE(p + 28), el = cd.readUInt16LE(p + 30), cl = cd.readUInt16LE(p + 32), off = cd.readUInt32LE(p + 42);
      const name = cd.toString('utf8', p + 46, p + 46 + nl);
      entries.set(name, { name, method, csize, usize, off });
      p += 46 + nl + el + cl;
    }
    return {
      entries,
      async read(name) {
        const en = entries.get(name);
        if (!en || en.usize > MAX_ENTRY || en.csize > MAX_ENTRY) return null;
        const lh = await readAt(fh, en.off, 30);
        if (lh.length < 30 || lh.readUInt32LE(0) !== 0x04034b50) return null;
        const start = en.off + 30 + lh.readUInt16LE(26) + lh.readUInt16LE(28);
        const raw = await readAt(fh, start, en.csize);
        if (en.method === 0) return raw;
        if (en.method === 8) return zlib.inflateRawSync(raw, { maxOutputLength: Math.max(en.usize, 1) + 1024 });
        return null;
      },
      close: () => fh.close().catch(() => {})
    };
  } catch (err) { await fh.close().catch(() => {}); throw err; }
}

// ======================================================================
//  Android: Binary XML + resources.arsc
// ======================================================================
function readPool(buf, base) {          // base = شروع chunk
  const count = buf.readUInt32LE(base + 8), flags = buf.readUInt32LE(base + 16), sStart = buf.readUInt32LE(base + 20);
  const utf8 = (flags & 0x100) !== 0, hdr = buf.readUInt16LE(base + 2);
  if (count > 2000000) throw new Error('pool too big');
  const out = new Array(count);
  for (let i = 0; i < count; i++) {
    let p = base + sStart + buf.readUInt32LE(base + hdr + i * 4);
    if (p >= buf.length) { out[i] = ''; continue; }
    if (utf8) {
      let l = buf[p++]; if (l & 0x80) p++;
      let u = buf[p++]; if (u & 0x80) u = ((u & 0x7f) << 8) | buf[p++];
      out[i] = buf.toString('utf8', p, p + u);
    } else {
      let l = buf.readUInt16LE(p); p += 2; if (l & 0x8000) { l = ((l & 0x7fff) << 16) | buf.readUInt16LE(p); p += 2; }
      out[i] = buf.toString('utf16le', p, p + l * 2);
    }
  }
  return out;
}

// بازگشت: لیست عناصر [{tag, attrs:{resId|name: {type,data,str}}}]
function parseAXML(buf) {
  if (buf.readUInt16LE(0) !== 0x0003) throw new Error('not axml');
  let p = buf.readUInt16LE(2), pool = [], resMap = [];
  const nodes = [];
  while (p + 8 <= buf.length) {
    const type = buf.readUInt16LE(p), hs = buf.readUInt16LE(p + 2), size = buf.readUInt32LE(p + 4);
    if (size < 8) break;
    if (type === 0x0001) pool = readPool(buf, p);
    else if (type === 0x0180) { for (let i = p + 8; i + 4 <= p + size; i += 4) resMap.push(buf.readUInt32LE(i)); }
    else if (type === 0x0102) {
      const q = p + 16;
      const name = buf.readUInt32LE(q + 4), aStart = buf.readUInt16LE(q + 8), aSize = buf.readUInt16LE(q + 10), aCount = buf.readUInt16LE(q + 12);
      const attrs = [];
      for (let i = 0; i < aCount; i++) {
        const a = q + aStart + i * aSize;
        const an = buf.readUInt32LE(a + 4), raw = buf.readUInt32LE(a + 8);
        const dt = buf[a + 15], data = buf.readUInt32LE(a + 16);
        attrs.push({ id: resMap[an] || 0, name: pool[an] || '', type: dt, data, str: dt === 3 ? (pool[data] || '') : (raw !== 0xffffffff ? (pool[raw] || '') : '') });
      }
      nodes.push({ tag: pool[name] || '', attrs });
    }
    p += size;
  }
  return nodes;
}
const attr = (node, id, name) => node.attrs.find(a => (id && a.id === id) || a.name === name);

function parseARSC(buf) {
  if (buf.readUInt16LE(0) !== 0x0002) throw new Error('not arsc');
  const total = Math.min(buf.readUInt32LE(4), buf.length);
  let p = buf.readUInt16LE(2), global = [];
  const types = new Map();                       // key: (type<<16|entry) → [{density, type, data}]
  while (p + 8 <= total) {
    const t = buf.readUInt16LE(p), hs = buf.readUInt16LE(p + 2), size = buf.readUInt32LE(p + 4);
    if (size < 8) break;
    if (t === 0x0001) global = readPool(buf, p);
    else if (t === 0x0200) {
      const pkgId = buf.readUInt32LE(p + 8);
      if (pkgId === 0x7f) {
        let q = p + hs; const end = p + size;
        while (q + 8 <= end) {
          const ct = buf.readUInt16LE(q), ch = buf.readUInt16LE(q + 2), cs = buf.readUInt32LE(q + 4);
          if (cs < 8) break;
          if (ct === 0x0201) {
            const typeId = buf[q + 8], flags = buf[q + 9], n = buf.readUInt32LE(q + 12), eStart = buf.readUInt32LE(q + 16);
            const cfgSize = buf.readUInt32LE(q + 20);
            const density = cfgSize >= 16 ? buf.readUInt16LE(q + 20 + 14) : 0;
            const sparse = (flags & 1) !== 0;
            const list = [];
            if (sparse) for (let i = 0; i < n; i++) list.push([buf.readUInt16LE(q + ch + i * 4), buf.readUInt16LE(q + ch + i * 4 + 2) * 4]);
            else for (let i = 0; i < n; i++) { const o = buf.readUInt32LE(q + ch + i * 4); if (o !== 0xffffffff) list.push([i, o]); }
            for (const [idx, off] of list) {
              const e = q + eStart + off;
              if (e + 16 > q + cs) continue;
              if (buf.readUInt16LE(e + 2) & 1) continue;           // complex (style/array…) نه فایل
              const dt = buf[e + 11], data = buf.readUInt32LE(e + 12);
              const k = (typeId << 16) | idx;
              if (!types.has(k)) types.set(k, []);
              types.get(k).push({ density, type: dt, data, str: dt === 3 ? (global[data] || '') : '' });
            }
          }
          q += cs;
        }
      }
    }
    p += size;
  }
  return { types };
}
const densOrder = d => (d === 0xffff || d === 0xfffe || d === 0 ? 1 : d);   // nodpi/anydpi/بدون‌دانسیته کمترین اولویت

// ResId → همه‌ی مقدارهای ممکن (با دنبال کردن alias)
function resolve(arsc, id, depth = 0) {
  if (depth > 5 || ((id >>> 24) & 0xff) !== 0x7f) return [];
  const list = arsc.types.get(id & 0xffffff) || [];
  const out = [];
  for (const v of list) {
    if (v.type === 0x01) out.push(...resolve(arsc, v.data, depth + 1));
    else out.push(v);
  }
  return out;
}
const isRaster = s => /\.(png|webp|jpe?g)$/i.test(s);
const pickRaster = vals => vals.filter(v => v.type === 3 && isRaster(v.str)).sort((a, b) => densOrder(b.density) - densOrder(a.density))[0];
const imgKind = b => (b[0] === 0x89 && b.subarray(1, 4).toString() === 'PNG') ? '.png'
  : (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ? '.jpg'
  : (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') ? '.webp' : null;
const hex = n => '#' + (n & 0xffffff).toString(16).padStart(6, '0');

async function fromApk(file) {
  const z = await openZip(file);
  try {
    let arsc = null, nodes = null;
    try { arsc = parseARSC(await z.read('resources.arsc')); } catch (_) {}
    try { nodes = parseAXML(await z.read('AndroidManifest.xml')); } catch (_) {}

    const take = async v => {
      if (!v) return null;
      const b = await z.read(v.str); if (!b || b.length > MAX_ICON) return null;
      const k = imgKind(b); return k ? { buf: b, ext: k } : null;
    };

    if (arsc && nodes) {
      const app = nodes.find(n => n.tag === 'application');
      if (app) {
        for (const [rid, nm] of [[0x01010002, 'icon'], [0x0101052c, 'roundIcon']]) {
          const a = attr(app, rid, nm); if (!a) continue;
          if (a.type === 3 && isRaster(a.str)) { const r = await take({ str: a.str }); if (r) return r; continue; }
          if (a.type !== 0x01) continue;
          const vals = resolve(arsc, a.data);
          // ۱) نسخه‌ی راستری (png/webp) با بیشترین دانسیته
          let r = await take(pickRaster(vals)); if (r) return r;
          // ۲) آیکون adaptive (XML) → لایه‌ی foreground (و رنگ پس‌زمینه)
          for (const x of vals.filter(v => v.type === 3 && /\.xml$/i.test(v.str))) {
            let ax; try { ax = parseAXML(await z.read(x.str)); } catch (_) { continue; }
            const fg = ax.find(n => n.tag === 'foreground'), bg = ax.find(n => n.tag === 'background');
            const fa = fg && attr(fg, 0x01010199, 'drawable'); if (!fa || fa.type !== 0x01) continue;
            r = await take(pickRaster(resolve(arsc, fa.data)));
            if (!r) continue;
            const ba = bg && attr(bg, 0x01010199, 'drawable');
            if (ba && ba.type === 0x01) {
              const c = resolve(arsc, ba.data).find(v => v.type >= 0x1c && v.type <= 0x1f);
              if (c) r.bg = hex(c.data);
            } else if (ba && ba.type >= 0x1c && ba.type <= 0x1f) r.bg = hex(ba.data);
            return r;
          }
        }
      }
    }
    // ۳) حدس: بزرگ‌ترین png/webp که اسمش شبیه آیکون برنامه است
    const cand = [...z.entries.values()].filter(e => /^res\/(mipmap|drawable)[^/]*\/[^/]*(ic_launcher|icon|logo|app_icon)[^/]*\.(png|webp)$/i.test(e.name) && !/(foreground|background|monochrome)/i.test(e.name))
      .sort((a, b) => b.usize - a.usize);
    for (const c of cand.slice(0, 3)) { const r = await take({ str: c.name }); if (r) return r; }
    return null;
  } finally { await z.close(); }
}

// ======================================================================
//  Windows EXE (PE) — آیکون از resource section
// ======================================================================
const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function pngEncode(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
// تصویر DIB داخل ICO (بدون هدر فایل) → PNG
function dibToPng(d) {
  const hs = d.readUInt32LE(0), w = d.readInt32LE(4), h2 = d.readInt32LE(8), bpp = d.readUInt16LE(14), comp = d.readUInt32LE(16);
  const h = Math.abs(h2) >> 1;
  if (hs < 40 || w <= 0 || w > 1024 || h <= 0 || h > 1024 || comp !== 0 || ![1, 4, 8, 24, 32].includes(bpp)) return null;
  let clr = d.readUInt32LE(32); if (!clr && bpp <= 8) clr = 1 << bpp;
  const palOff = hs, pix = palOff + clr * 4, stride = ((w * bpp + 31) >> 5) << 2, mask = pix + stride * h, mStride = ((w + 31) >> 5) << 2;
  if (pix + stride * h > d.length) return null;
  const out = Buffer.alloc(w * h * 4); let anyAlpha = false;
  for (let y = 0; y < h; y++) {
    const row = pix + (h - 1 - y) * stride;           // DIB از پایین به بالاست
    for (let x = 0; x < w; x++) {
      let r, g, b, a = 255;
      if (bpp === 32) { b = d[row + x * 4]; g = d[row + x * 4 + 1]; r = d[row + x * 4 + 2]; a = d[row + x * 4 + 3]; if (a) anyAlpha = true; }
      else if (bpp === 24) { b = d[row + x * 3]; g = d[row + x * 3 + 1]; r = d[row + x * 3 + 2]; }
      else {
        const per = 8 / bpp, byte = d[row + Math.floor(x / per)], sh = 8 - bpp - (x % per) * bpp;
        const i = (byte >> sh) & ((1 << bpp) - 1), q = palOff + i * 4;
        b = d[q]; g = d[q + 1]; r = d[q + 2];
      }
      out.writeUInt8(r, (y * w + x) * 4); out[(y * w + x) * 4 + 1] = g; out[(y * w + x) * 4 + 2] = b; out[(y * w + x) * 4 + 3] = a;
    }
  }
  if (bpp !== 32 || !anyAlpha) {                       // شفافیت از AND-mask
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const m = mask + (h - 1 - y) * mStride + (x >> 3);
      const transparent = m < d.length ? ((d[m] >> (7 - (x & 7))) & 1) : 0;
      out[(y * w + x) * 4 + 3] = transparent ? 0 : 255;
    }
  }
  return pngEncode(w, h, out);
}

async function fromExe(file) {
  const fh = await fsp.open(file, 'r');
  try {
    const dos = await readAt(fh, 0, 64);
    if (dos.length < 64 || dos.readUInt16LE(0) !== 0x5a4d) return null;
    const pe = dos.readUInt32LE(60);
    const hdr = await readAt(fh, pe, 24 + 240);
    if (hdr.readUInt32LE(0) !== 0x00004550) return null;
    const nSec = hdr.readUInt16LE(6), optSize = hdr.readUInt16LE(20), opt = 24;
    const magic = hdr.readUInt16LE(opt);
    const ddOff = opt + (magic === 0x20b ? 112 : 96);
    const resRva = hdr.readUInt32LE(ddOff + 2 * 8);
    if (!resRva) return null;
    const secBuf = await readAt(fh, pe + 24 + optSize, nSec * 40);
    const secs = [];
    for (let i = 0; i < nSec && i * 40 + 40 <= secBuf.length; i++) {
      const o = i * 40;
      secs.push({ va: secBuf.readUInt32LE(o + 12), vs: secBuf.readUInt32LE(o + 8), raw: secBuf.readUInt32LE(o + 20), rs: secBuf.readUInt32LE(o + 16) });
    }
    const toFile = rva => { const s = secs.find(x => rva >= x.va && rva < x.va + Math.max(x.vs, x.rs)); return s ? s.raw + (rva - s.va) : -1; };
    const rsec = secs.find(x => resRva >= x.va && resRva < x.va + Math.max(x.vs, x.rs));
    if (!rsec || rsec.rs > 256 * 1024 * 1024) return null;
    const base = rsec.raw + (resRva - rsec.va);
    const res = await readAt(fh, rsec.raw, Math.min(rsec.rs, 64 * 1024 * 1024));   // کل بخش resource در حافظه
    const R = off => base - rsec.raw + off;                                          // آفست نسبت به شروع resource dir

    const dirEntries = off => {
      const o = R(off), n = res.readUInt16LE(o + 12) + res.readUInt16LE(o + 14), list = [];
      for (let i = 0; i < n && i < 4096; i++) {
        const id = res.readUInt32LE(o + 16 + i * 8), to = res.readUInt32LE(o + 20 + i * 8);
        list.push({ id, named: !!(id & 0x80000000), sub: !!(to & 0x80000000), off: to & 0x7fffffff });
      }
      return list;
    };
    const leafData = async off => {                                        // از همین node تا داده‌ی نهایی (اولین زبان)
      let e = { sub: true, off };
      for (let d = 0; d < 3 && e.sub; d++) { const l = dirEntries(e.off); if (!l.length) return null; e = l[0]; }
      const o = R(e.off), rva = res.readUInt32LE(o), size = res.readUInt32LE(o + 4);
      const fo = toFile(rva); if (fo < 0 || size > MAX_ENTRY) return null;
      return readAt(fh, fo, size);
    };

    const top = dirEntries(0);
    const groups = top.find(e => e.id === 14 && !e.named && e.sub), icons = top.find(e => e.id === 3 && !e.named && e.sub);
    if (!groups || !icons) return null;
    const iconById = new Map(dirEntries(icons.off).map(e => [e.id, e]));
    const g0 = dirEntries(groups.off)[0]; if (!g0) return null;            // اولین گروه = آیکون اصلی برنامه (همان که Explorer نشان می‌دهد)
    const grp = await leafData(g0.off); if (!grp || grp.length < 6) return null;
    const cnt = grp.readUInt16LE(4), items = [];
    for (let i = 0; i < cnt && 6 + i * 14 + 14 <= grp.length; i++) {
      const o = 6 + i * 14;
      items.push({ w: grp[o] || 256, h: grp[o + 1] || 256, bpp: grp.readUInt16LE(o + 6), id: grp.readUInt16LE(o + 12) });
    }
    // بهترین: عرض ≤۲۵۶، بزرگ‌ترین، سپس عمق رنگ بیشتر
    items.sort((a, b) => (b.w - a.w) || (b.bpp - a.bpp));
    for (const it of items) {
      const e = iconById.get(it.id); if (!e) continue;
      const d = await leafData(e.off); if (!d || d.length < 8) continue;
      if (imgKind(d) === '.png') return { buf: d, ext: '.png' };
      const png = dibToPng(d); if (png) return { buf: png, ext: '.png' };
    }
    return null;
  } finally { await fh.close().catch(() => {}); }
}

// ======================================================================
//  ورودی اصلی
// ======================================================================
async function extractIcon(file, ext) {
  try {
    let r = null;
    if (ext === 'apk') r = await fromApk(file);
    else if (ext === 'exe') r = await fromExe(file);
    if (r && r.buf && r.buf.length <= MAX_ICON && imgKind(r.buf)) return r;
  } catch (e) { console.error('icon-extract:', ext, e.message); }
  return null;
}
module.exports = { extractIcon, _t: { parseAXML, parseARSC, dibToPng, pngEncode } };
