'use strict';
require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const express = require('express');
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const os = require('os');
const { execFile } = require('child_process');
const { pipeline } = require('stream/promises');
const { Transform } = require('stream');
const { promisify } = require('util');
const execFileAsync = promisify(execFile);
const { extractIcon } = require('./icon-extract');
const { createBackupAutomation } = require('./backup-automation');
const githubAppUpdater = require('./github-app-updater');
const externalFileDownloader = require('./external-file-downloader');
const { createAutomaticGithubUpdates } = require('./github-app-auto-updater');
const { createAiDevops } = require('./ai-devops');

// ---------- تنظیمات ----------
const PORT = process.env.PORT || 3000;
const SECRET = process.env.SESSION_SECRET || '';
const MAX_APK = (parseInt(process.env.MAX_FILE_MB || process.env.MAX_APK_MB, 10) || 1024) * 1024 * 1024;
const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';
const SESSION_HOURS = 12;
const CHUNK_MAX = 8 * 1024 * 1024;
const PARTIAL_DAYS = 3;
if (SECRET.length < 24) { console.error('SESSION_SECRET باید حداقل 24 کاراکتر باشد (.env را ببینید).'); process.exit(1); }

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const APK_DIR = path.join(ROOT, 'uploads', 'apk');
const ICON_DIR = path.join(ROOT, 'uploads', 'icons');
const WALLPAPER_DIR = path.join(ROOT, 'uploads', 'wallpapers');
const FONTS_DIR = path.join(ROOT, 'uploads', 'fonts');
const ADS_DIR = path.join(ROOT, 'uploads', 'ads');
const LOGO_DIR = path.join(ROOT, 'uploads', 'logos');
const PART_DIR = path.join(ROOT, 'uploads', 'partial');
[DATA_DIR, APK_DIR, ICON_DIR, WALLPAPER_DIR, FONTS_DIR, ADS_DIR, LOGO_DIR, PART_DIR].forEach(d => fs.mkdirSync(d, { recursive: true }));

// ---------- ذخیره‌ساز JSON (نوشتن اتمیک و پشت‌سرهم) ----------
function store(file) {
  let arr = [];
  try {
    arr = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(arr)) throw new Error('آرایه نیست');
  } catch (e) {
    arr = [];
    if (fs.existsSync(file)) {
      try { fs.copyFileSync(file, file + '.corrupt-' + Date.now()); console.error('⚠️ فایل ' + path.basename(file) + ' خراب بود؛ از آن نسخه‌ی پشتیبان (.corrupt-...) گرفته شد.'); } catch (_) {}
    }
  }
  let q = Promise.resolve();
  return {
    arr,
    save() {
      // Keep writes serialized, but never turn a failed write into a success.
      const write = q.catch(() => {}).then(async () => {
        const tmp = file + '.tmp-' + process.pid;
        await fsp.writeFile(tmp, JSON.stringify(arr, null, 2), { mode: 0o600 });
        await fsp.rename(tmp, file);
      });
      q = write.catch(e => {
        console.error('save error (' + path.basename(file) + '):', e);
        throw e;
      });
      return q;
    }
  };
}
const appsDB = store(path.join(DATA_DIR, 'apps.json')), apps = appsDB.arr;
const usersFileExistedAtStartup = fs.existsSync(path.join(DATA_DIR, 'users.json'));
const usersDB = store(path.join(DATA_DIR, 'users.json')), users = usersDB.arr;
const sessDB = store(path.join(DATA_DIR, 'sessions.json')), sessions = sessDB.arr;
const sizesDB = store(path.join(DATA_DIR, 'sizes.json')), bannersDB = store(path.join(DATA_DIR, 'banners.json')), banners = bannersDB.arr;
const fontsDB = store(path.join(DATA_DIR, 'fonts.json')), fonts = fontsDB.arr;
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const DEFAULT_SETTINGS = {
  siteName: 'فروشگاه فایل',
  tagline: 'دانلود سریع، امن و ساده',
  footer: '© تمامی حقوق محفوظ است',
  panelVersion: 'نسخه‌ی پنل: ۶',
  theme: 'dark',
  logoImage: '',
  panelLogoImage: '',
  panelTemplate: '',
  panelStyle: {},
  dlStyle: '',
  dlClick: {},
  dlHover: {},
  logoSymbol: '',
  logoFit: 'cover',
  glass: true,
  primary: '#7c5cff',
  secondary: '#19b7a5',
  background: '#0b1020',
  surface: '#131b2e',
  text: '#f3f5fb',
  muted: '#a2acc2',
  wallpaper: '',
  wallpaperOpacity: 100,
  wallpaperBlur: 0,
  blur: 16,
  radius: 20,
  density: 'comfortable',
  font: 'vazirmatn',
  contentWidth: 1160,
  cardStyle: 'glass',
  motion: true,
  shadow: 'medium',
  template: 'classic',
  supportEnabled: false,
  supportTelegram: '',
  supportLabel: 'پشتیبانی تلگرام',
  supportPosition: 'both',
  adEnabled: false,
  adDuration: 8,
  adCloseMode: 'instant',
  adFrequency: 'always',
  adTitle: '',
  adText: '',
  adImage: '',
  adBtnText: 'مشاهده',
  adLink: '',
  adNewTab: true
};
const settingsDB = store(SETTINGS_FILE);
const settings = Object.assign({}, DEFAULT_SETTINGS, settingsDB.arr[0] || {});
const backupAutoDB = store(path.join(DATA_DIR, 'backup-automation.json'));
let backupAutoConfig = Object.assign({ enabled: false, hour: 3, minute: 0, second: 0, localEnabled: true, siteContent: { code: true, data: true, uploads: true }, telegramContent: { code: true, data: true, uploads: true }, remoteContent: { code: true, data: true, uploads: true }, remoteServers: [], telegramEnabled: false, remoteEnabled: false, remoteUrl: '', telegramToken: '', telegramChatId: '', remoteToken: '' }, backupAutoDB.arr[0] || {});

const localImgRegex = dir => new RegExp('^/' + dir + '/[a-f0-9]{24}\.(?:png|jpe?g|webp|gif)$', 'i');
const clean = (v, max) => String(v || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
const cleanMultiline = (v, max) => String(v || '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, max);

function numIn(v, min, max, fallback) {
  if (v === undefined || v === null || v === '' || typeof v === 'boolean') return fallback;
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function cleanImageUrl(raw, fallback, localRegex) {
  if (typeof raw !== 'string') return fallback;
  const s = raw.trim().slice(0, 500);
  if (!s) return '';
  if (s.startsWith('/')) return localRegex.test(s) ? s : '';
  try {
    const u = new URL(s);
    if (!['http:', 'https:'].includes(u.protocol)) return '';
    const ext = path.extname(u.pathname).toLowerCase();
    const imageExts = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
    if (ext && !imageExts.includes(ext)) return '';
    return u.href.replace(/[()"'\\\s]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  } catch (_) { return ''; }
}

function normalizeTelegram(raw) {
  const s0 = clean(raw, 200);
  if (!s0) return { ok: true, value: '' };
  let s = s0;
  if (s.startsWith('@')) s = s.slice(1);
  if (/^[A-Za-z0-9_]{3,64}$/.test(s)) return { ok: true, value: 'https://t.me/' + s };
  if (/^(?:t\.me|www\.t\.me|telegram\.me|www\.telegram\.me)\//i.test(s)) s = 'https://' + s;
  try {
    const u = new URL(s);
    const host = u.hostname.toLowerCase();
    if (u.protocol === 'tg:') return { ok: true, value: u.href };
    if (['https:', 'http:'].includes(u.protocol) && ['t.me', 'www.t.me', 'telegram.me', 'www.telegram.me'].includes(host)) {
      u.protocol = 'https:';
      return { ok: true, value: u.href };
    }
  } catch (_) {}
  return { ok: false, value: '' };
}

function cleanAdLink(raw) {
  const s = clean(raw, 500);
  if (!s) return { ok: true, value: '' };
  if (s.startsWith('/') && !s.startsWith('//')) return { ok: true, value: s };
  try {
    const u = new URL(s);
    if (['http:', 'https:', 'tg:'].includes(u.protocol)) return { ok: true, value: u.href };
  } catch (_) {}
  return { ok: false, value: '' };
}

// پاک‌سازی تنظیمات افکت دکمه (کلیک و لمس/ماوس) برای گوشی و دسکتاپ
function cleanFx(src, defOn) {
  return Object.fromEntries(['m', 'd'].map(k => {
        const c = src[k] || {};
        const key = (v, def) => typeof v === 'string' && /^[a-z]{1,12}$/.test(v) ? v : def;
        const num = (v, min, max, def) => Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def;
        const hex = v => /^#[0-9a-f]{6}$/i.test(v) ? v : '';
        return [k, { on: defOn ? c.on !== false : c.on === true, change: c.change !== false, ripple: c.ripple === true, bar: c.bar === true,
          fx: key(c.fx, 'shine'), burst: key(c.burst, 'none'), sound: key(c.sound, 'none'),
          repeat: num(c.repeat, 1, 20, 2), speed: num(c.speed, 0.2, 3, 0.7), count: num(c.count, 4, 100, 18), volume: num(c.volume, 5, 100, 40),
          sec: num(c.sec, 0.5, 6, 2.5), loop: c.loop === true, delay: num(c.delay, 0, 3, 0), size: num(c.size, 10, 48, 18), spread: num(c.spread, 0.4, 3, 1),
          ease: ['ease', 'linear', 'ease-in', 'ease-out', 'ease-in-out', 'cubic-bezier(.3,1.8,.5,1)'].includes(c.ease) ? c.ease : 'ease-in-out', text: clean(c.text, 60), color: hex(c.color), bg: hex(c.bg), fg: hex(c.fg) }];
      }));
}
function safeSettings(input, strict) {
  const b = input && typeof input === 'object' ? input : {};
  const hex = (v, d) => /^#[0-9a-fA-F]{6}$/.test(v) ? v : d;
  const wallpaper = cleanImageUrl(b.wallpaper, settings.wallpaper, localImgRegex('wallpapers'));
  const adImage = cleanImageUrl(b.adImage, settings.adImage, localImgRegex('ads'));

  const tgRes = b.supportTelegram === undefined
    ? { ok: true, value: settings.supportTelegram }
    : normalizeTelegram(b.supportTelegram);
  if (strict && !tgRes.ok) return { error: 'آیدی یا لینک تلگرام معتبر نیست. مثال: @support یا https://t.me/support' };

  const adLinkRes = b.adLink === undefined
    ? { ok: true, value: settings.adLink }
    : cleanAdLink(b.adLink);
  if (strict && !adLinkRes.ok) return { error: 'لینک دکمه تبلیغ معتبر نیست. باید با https://، http:// یا / شروع شود.' };

  return {
    data: {
      siteName: clean(b.siteName === undefined ? settings.siteName : b.siteName, 50) || DEFAULT_SETTINGS.siteName,
      tagline: clean(b.tagline === undefined ? settings.tagline : b.tagline, 120),
      footer: clean(b.footer === undefined ? settings.footer : b.footer, 120),
    panelVersion: clean(b.panelVersion === undefined ? settings.panelVersion : b.panelVersion, 60),
      logoImage: cleanImageUrl(b.logoImage, settings.logoImage, localImgRegex('logos')),
      panelLogoImage: cleanImageUrl(b.panelLogoImage, settings.panelLogoImage, localImgRegex('logos')),
      panelStyle: b.panelStyle && typeof b.panelStyle === 'object' ? Object.fromEntries(Object.entries(b.panelStyle).filter(([k, v]) => k === 'radius' ? Number.isFinite(v) && v >= 8 && v <= 32 : ['primary', 'secondary', 'background', 'surface', 'text'].includes(k) && /^#[0-9a-f]{6}$/i.test(v))) : settings.panelStyle,
      dlClick: b.dlClick && typeof b.dlClick === 'object' ? cleanFx(b.dlClick, true) : settings.dlClick,
      dlHover: b.dlHover && typeof b.dlHover === 'object' ? cleanFx(b.dlHover, false) : settings.dlHover,
      dlStyle: typeof b.dlStyle === 'string' && /^((1?[0-9])-[0-9]-[0-9](:(#[0-9a-f]{6}|x),(#[0-9a-f]{6}|x),(#[0-9a-f]{6}|x))?)?$/i.test(b.dlStyle) ? b.dlStyle : settings.dlStyle,
      panelTemplate: b.panelTemplate === '' || TEMPLATE_KEYS.includes(b.panelTemplate) ? b.panelTemplate : settings.panelTemplate,
      logoSymbol: clean(b.logoSymbol === undefined ? settings.logoSymbol : b.logoSymbol, 8),
      logoFit: ['cover', 'contain'].includes(b.logoFit) ? b.logoFit : settings.logoFit,
      theme: ['dark', 'light', 'auto', 'off'].includes(b.theme) ? b.theme : settings.theme,
      glass: b.glass === undefined ? !!settings.glass : !!b.glass,
      primary: hex(b.primary, settings.primary),
      secondary: hex(b.secondary, settings.secondary),
      background: hex(b.background, settings.background),
      surface: hex(b.surface, settings.surface),
      text: hex(b.text, settings.text),
      muted: hex(b.muted, settings.muted),
      wallpaper,
      wallpaperOpacity: numIn(b.wallpaperOpacity, 0, 100, settings.wallpaperOpacity ?? 100),
      wallpaperBlur: numIn(b.wallpaperBlur, 0, 30, settings.wallpaperBlur ?? 0),
      blur: numIn(b.blur, 0, 24, settings.blur),
      radius: numIn(b.radius, 8, 32, settings.radius),
      density: ['compact', 'comfortable'].includes(b.density) ? b.density : settings.density,
      font: fontOk(b.font) ? b.font : settings.font,
      template: TEMPLATE_KEYS.includes(b.template) ? b.template : settings.template,
      contentWidth: numIn(b.contentWidth, 900, 1500, settings.contentWidth),
      cardStyle: ['glass', 'solid', 'outline'].includes(b.cardStyle) ? b.cardStyle : settings.cardStyle,
      motion: b.motion === undefined ? !!settings.motion : !!b.motion,
      shadow: ['none', 'soft', 'medium', 'strong'].includes(b.shadow) ? b.shadow : settings.shadow,
      supportEnabled: b.supportEnabled === undefined ? !!settings.supportEnabled : !!b.supportEnabled,
      supportTelegram: tgRes.value,
      supportLabel: clean(b.supportLabel === undefined ? settings.supportLabel : b.supportLabel, 40) || DEFAULT_SETTINGS.supportLabel,
      supportPosition: ['both', 'floating', 'header'].includes(b.supportPosition) ? b.supportPosition : settings.supportPosition,
      adEnabled: b.adEnabled === undefined ? !!settings.adEnabled : !!b.adEnabled,
      adDuration: numIn(b.adDuration, 0, 120, settings.adDuration ?? 5),
      adCloseMode: ['countdown', 'auto', 'instant'].includes(b.adCloseMode) ? b.adCloseMode : settings.adCloseMode,
      adFrequency: ['always', 'session', 'daily'].includes(b.adFrequency) ? b.adFrequency : settings.adFrequency,
      adTitle: clean(b.adTitle === undefined ? settings.adTitle : b.adTitle, 100),
      adText: cleanMultiline(b.adText === undefined ? settings.adText : b.adText, 600),
      adImage,
      adBtnText: clean(b.adBtnText === undefined ? settings.adBtnText : b.adBtnText, 40) || DEFAULT_SETTINGS.adBtnText,
      adLink: adLinkRes.value,
      adNewTab: b.adNewTab === undefined ? !!settings.adNewTab : !!b.adNewTab
    }
  };
}
// ---------- بنرهای تبلیغاتی ----------
// ---------- فونت‌های فارسی ----------
// فونت‌های «داخلی» فقط وقتی کار می‌کنند که روی دستگاه کاربر نصب باشند؛ برای اینکه هر فونتی روی همه‌ی دستگاه‌ها کار کند، فایلش را از پنل آپلود کنید.
const MAX_FONTS = 15, MAX_FONT_BYTES = 8 * 1024 * 1024;
const TEMPLATE_KEYS = ['classic', 'appstore', 'material', 'bento', 'neon', 'aurora', 'minimal', 'brutal', 'sabz', 'abi', 'firoozeh', 'vitrin', 'roznameh', 'terminal', 'gooshi', 'timeline', 'belit', 'dotikke', 'jadval', 'sass', 'vizhe', 'sherkat', 'lux', 'narm', 'swiss', 'anbuh', 'navar', 'majale', 'yakhi', 'ghoroob', 'jangal', 'yas', 'sadaf', 'oghianoos', 'anar', 'zoghal', 'nana', 'shab', 'br-grid', 'br-row', 'br-slide', 'br-mason', 'br-star', 'br-zig', 'br-tile', 'br-side', 'ne-grid', 'ne-row', 'ne-slide', 'ne-mason', 'ne-star', 'ne-zig', 'ne-tile', 'ne-side', 'ka-grid', 'ka-row', 'ka-slide', 'ka-mason', 'ka-star', 'ka-zig', 'ka-tile', 'ka-side', 'tr-grid', 'tr-row', 'tr-slide', 'tr-mason', 'tr-star', 'tr-zig', 'tr-tile', 'tr-side', 'kh-grid', 'kh-row', 'kh-slide', 'kh-mason', 'kh-star', 'kh-zig', 'kh-tile', 'kh-side'];
const BUILTIN_FONTS = ['vazirmatn', 'tahoma', 'system', 'sahel', 'shabnam', 'samim', 'yekan', 'iransans', 'nazanin', 'noto-sans-arabic', 'noto-naskh', 'segoe'];
const fontOk = v => typeof v === 'string' && (BUILTIN_FONTS.includes(v) || (v.startsWith('custom:') && fonts.some(f => f.id === v.slice(7))));
function sfntHasFvar(buf, dirStart, woff) {
  try {
    const n = buf.readUInt16BE(woff ? 12 : 4), step = woff ? 20 : 16;
    for (let i = 0; i < n; i++) { const o = dirStart + i * step; if (o + 4 > buf.length) break; if (buf.toString('latin1', o, o + 4) === 'fvar') return true; }
  } catch (_) {}
  return false;
}
function woff2HasFvar(buf) {
  try {
    const n = buf.readUInt16BE(12); let p = 48;
    const b128 = () => { let v = 0; for (let i = 0; i < 5; i++) { const c = buf[p++]; v = v * 128 + (c & 0x7f); if (!(c & 0x80)) return v; } throw new Error('bad'); };
    for (let i = 0; i < n; i++) {
      const flags = buf[p++], idx = flags & 0x3f, ver = flags >> 6;
      let tag = '';
      if (idx === 63) { tag = buf.toString('latin1', p, p + 4); p += 4; } else if (idx === 47) tag = 'fvar';
      if (tag === 'fvar') return true;
      b128();
      if (idx === 10 || idx === 11 ? ver === 0 : ver !== 0) b128();
    }
  } catch (_) {}
  return false;
}
// نوع فونت از روی محتوای فایل (نه نام آن) + اینکه فونت متغیر (چندوزنی) است یا نه
function fontKind(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 16) return null;
  const sig = buf.toString('latin1', 0, 4);
  if (sig === 'wOF2') return { ext: 'woff2', fmt: 'woff2', variable: woff2HasFvar(buf) };
  if (sig === 'wOFF') return { ext: 'woff', fmt: 'woff', variable: sfntHasFvar(buf, 44, true) };
  if (sig === 'OTTO') return { ext: 'otf', fmt: 'opentype', variable: sfntHasFvar(buf, 12, false) };
  if (buf.readUInt32BE(0) === 0x00010000 || sig === 'true') return { ext: 'ttf', fmt: 'truetype', variable: sfntHasFvar(buf, 12, false) };
  return null;
}
const fontPub = f => ({ id: f.id, name: f.name, ext: f.ext, size: f.size, variable: !!f.variable, createdAt: f.createdAt });

const MAX_BANNERS = 50;
const BANNER_PLACES = ['top', 'bottom'];
const bannerImgRe = localImgRegex('ads');
function bannerTime(v) {
  if (v === undefined) return undefined;
  if (v === null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 && n < 8.64e15 ? Math.round(n) : NaN;
}
function cleanBanner(input, old) {
  const b = input && typeof input === 'object' ? input : {};
  const o = old || {};
  const pick = (k, d) => b[k] === undefined ? (o[k] === undefined ? d : o[k]) : b[k];
  const title = clean(pick('title', ''), 100);
  const text = cleanMultiline(pick('text', ''), 300);
  const image = cleanImageUrl(b.image, o.image || '', bannerImgRe);
  const linkRes = b.link === undefined ? { ok: true, value: o.link || '' } : cleanAdLink(b.link);
  if (!linkRes.ok) return { error: 'لینک بنر معتبر نیست. باید با https://، http://، tg:// یا / شروع شود.' };
  if (!title && !text && !image) return { error: 'حداقل یکی از «عنوان»، «متن» یا «تصویر» را برای بنر وارد کنید.' };
  let startAt = bannerTime(b.startAt), endAt = bannerTime(b.endAt);
  if (Number.isNaN(startAt) || Number.isNaN(endAt)) return { error: 'تاریخ شروع یا پایان نامعتبر است.' };
  if (startAt === undefined) startAt = o.startAt || null;
  if (endAt === undefined) endAt = o.endAt || null;
  if (startAt && endAt && endAt <= startAt) return { error: 'تاریخ پایان باید بعد از تاریخ شروع باشد.' };
  // اندازه‌ی دلخواه: عرض بر حسب درصد، ارتفاع بر حسب پیکسل (۰ = خودکار)
  const size = (k, min, max, d) => { const n = Math.round(Number(pick(k, d))); return !Number.isFinite(n) || n <= 0 ? d : Math.min(max, Math.max(min, n)); };
  const fit = pick('fit', 'cover');
  return {
    data: {
      width: size('width', 20, 100, 100), height: size('height', 60, 800, 0),
      mWidth: size('mWidth', 20, 100, 100), mHeight: size('mHeight', 60, 600, 0),
      fit: ['cover', 'contain', 'fill'].includes(fit) ? fit : 'cover',
      title, text, image, link: linkRes.value,
      btnText: clean(pick('btnText', ''), 40),
      newTab: !!pick('newTab', true),
      placement: BANNER_PLACES.includes(b.placement) ? b.placement : (o.placement || 'top'),
      active: !!pick('active', true),
      dismissible: !!pick('dismissible', true),
      startAt, endAt
    }
  };
}
const bannerLive = (b, now) => !!b.active && (!b.startAt || b.startAt <= now) && (!b.endAt || b.endAt > now);
const bannerPub = b => ({ id: b.id, rev: b.updatedAt || b.createdAt || 0, title: b.title, text: b.text, image: b.image, link: b.link, btnText: b.btnText, newTab: b.newTab, placement: b.placement, dismissible: b.dismissible, width: b.width, height: b.height, mWidth: b.mWidth, mHeight: b.mHeight, fit: b.fit });

if (!fs.existsSync(SETTINGS_FILE)) { settingsDB.arr.push(settings); settingsDB.save().catch(e => console.error('initial settings save failed', e)); }
const rid = () => crypto.randomBytes(6).toString('hex');

// حساب مدیر فقط از فرم راه‌اندازی اولیه‌ی داخل پنل ساخته می‌شود.
// دسترسی‌های قابل تنظیم برای معاون‌ها (مدیر همیشه همه را دارد)
const DEF_PERMS = { upload: true, edit: true, delete: false, password: false, template: false, look: false, ads: false, support: false, users: false, texts: false, panel: false, dlbtn: false, backup: false, updater: false, smartUpdate: false, github: false, ops: false, devops: false };
const PERM_KEYS = Object.keys(DEF_PERMS);
const cleanPerms = p => { const o = {}; PERM_KEYS.forEach(k => { o[k] = !!(p && p[k]); }); return o; };
const can = (u, k) => u.role === 'manager' || !!(u.perms && u.perms[k]);
let migrated = false;
users.forEach(u => { if (u.role === 'deputy' && !u.perms) { u.perms = { ...DEF_PERMS }; migrated = true; } });
if (migrated) usersDB.save().catch(e => console.error('permission migration save failed', e));
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 12);

// ---------- توکن ورود ----------
const hmac = v => crypto.createHmac('sha256', SECRET).update(v).digest('hex');
function makeToken(u) { const p = [u.id, Date.now() + SESSION_HOURS * 3600e3, u.ver].join('.'); return p + '.' + hmac(p); }
function readToken(t) {
  if (!t) return null;
  const parts = t.split('.');
  if (parts.length !== 4) return null;
  const [id, exp, ver, sig] = parts, p = [id, exp, ver].join('.');
  const a = Buffer.from(sig), b = Buffer.from(hmac(p));
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b) || Number(exp) < Date.now()) return null;
  const u = users.find(x => x.id === id);
  return u && String(u.ver) === ver ? u : null;
}
function setCookie(res, u) {
  res.cookie('adm', makeToken(u), { httpOnly: true, sameSite: 'strict', secure: COOKIE_SECURE, maxAge: SESSION_HOURS * 3600e3, path: '/' });
}
function getCookie(req, name) {
  const m = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(name + '='));
  if (!m) return null;
  try { return decodeURIComponent(m.slice(name.length + 1)); } catch (_) { return null; }
}
function auth(req, res, next) {
  const u = readToken(getCookie(req, 'adm'));
  if (!u) return res.status(401).json({ error: 'ابتدا وارد شوید.' });
  req.user = u; next();
}
function managerOnly(req, res, next) {
  if (req.user.role === 'manager') return next();
  const p = req.path || '';
  let permission = null;
  if (p.startsWith('/api/admin/backup')) permission = 'backup';
  else if (p.startsWith('/api/admin/devops')) permission = 'devops';
  else if (p.startsWith('/api/admin/ops')) permission = 'ops';
  else if (p.startsWith('/api/admin/smart-update') || p.startsWith('/api/admin/github-auto-updates')) permission = 'smartUpdate';
  else if (p.startsWith('/api/admin/apps/from-github') || p.startsWith('/api/admin/apps/from-url') ||
      /^\/api\/admin\/apps\/[^/]+\/(?:url\/update|github(?:\/|$))/.test(p) ||
      p.startsWith('/api/admin/github/import-jobs') || p.startsWith('/api/admin/github/update-jobs')) permission = 'github';
  else if (p === '/api/admin/update' || p.startsWith('/api/admin/update/')) permission = 'updater';
  if (permission && can(req.user, permission)) return next();
  return res.status(403).json({ error: 'فقط مدیر یا معاون دارای دسترسی مربوطه می‌تواند این بخش را اجرا کند.' });
}
const need = k => (req, res, next) =>
  can(req.user, k) ? next() : res.status(403).json({ error: 'مدیر این دسترسی را به شما نداده است.' });
function sameOrigin(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const o = req.headers.origin;
  if (o) { try { if (new URL(o).host !== req.headers.host) throw 0; } catch (_) { return res.status(403).json({ error: 'forbidden' }); } }
  next();
}

// ---------- ابزارها ----------
const rm = p => fsp.unlink(p).catch(() => {});
async function magic(file, n = 12) {
  const fh = await fsp.open(file, 'r');
  try { const b = Buffer.alloc(n); await fh.read(b, 0, n, 0); return b; }
  finally { await fh.close().catch(() => {}); }
}
const isZip = b => b[0] === 0x50 && b[1] === 0x4b && ((b[2] === 3 && b[3] === 4) || (b[2] === 5 && b[3] === 6) || (b[2] === 7 && b[3] === 8));
const s4 = (b, o, str) => b.slice(o, o + str.length).toString('latin1') === str;
const FILE_TYPES = {
  apk: { mime: 'application/vnd.android.package-archive', ok: isZip },
  zip: { mime: 'application/zip', ok: isZip },
  rar: { ok: b => s4(b, 0, 'Rar!') },
  '7z': { ok: b => b[0] === 0x37 && b[1] === 0x7a && b[2] === 0xbc && b[3] === 0xaf },
  gz: { ok: b => b[0] === 0x1f && b[1] === 0x8b },
  tar: {},
  iso: {},
  exe: { ok: b => b[0] === 0x4d && b[1] === 0x5a },
  msi: { ok: b => b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0 },
  mp3: { ok: b => s4(b, 0, 'ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0) },
  mp4: { ok: b => s4(b, 4, 'ftyp') },
  jpg: { ok: b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  jpeg: { ok: b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  png: { ok: b => b[0] === 0x89 && s4(b, 1, 'PNG') },
  pdf: { ok: b => s4(b, 0, '%PDF-') }
};
const extOf = n => path.extname(String(n || '')).slice(1).toLowerCase();
const ALLOW_ALL = process.env.ALLOW_ALL_TYPES !== 'false';
const typeOk = e => Object.prototype.hasOwnProperty.call(FILE_TYPES, e) || (ALLOW_ALL && /^[a-z0-9]{1,15}$/.test(e));
let migApps = false;
apps.forEach(a => { if (!a.ext) { a.ext = extOf(a.file) || 'apk'; migApps = true; } });
if (migApps) appsDB.save().catch(e => console.error('app migration save failed', e));
function imgExt(b) {
  if (b.length > 8 && b[0] === 0x89 && b.slice(1, 4).toString() === 'PNG') return '.png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return '.jpg';
  if (b.length > 12 && b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP') return '.webp';
  return null;
}
function detectUploadedImage(data) {
  if (data.length > 8 && data[0] === 0x89 && data.slice(1, 4).toString() === 'PNG') return 'png';
  if (data.length > 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return 'jpg';
  if (data.length > 12 && data.slice(0, 4).toString() === 'RIFF' && data.slice(8, 12).toString() === 'WEBP') return 'webp';
  if (data.length > 6 && (data.slice(0, 6).toString() === 'GIF87a' || data.slice(0, 6).toString() === 'GIF89a')) return 'gif';
  return '';
}
function sha256(file) {
  return new Promise((ok, bad) => {
    const h = crypto.createHash('sha256');
    fs.createReadStream(file).on('data', d => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', bad);
  });
}
const dlSign = (a, exp) => hmac('dl.' + a.id + '.' + exp + '.' + (a.pwv || 0));
function makeDl(a) { const exp = Date.now() + 30 * 60e3; return exp + '.' + dlSign(a, exp); }
function checkDl(a, t) {
  if (typeof t !== 'string') return false;
  const [exp, sig] = t.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const x = Buffer.from(sig), y = Buffer.from(dlSign(a, exp));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
// bcrypt فقط ۷۲ بایت اول رمز را در نظر می‌گیرد؛ پس سقف بر حسب بایت است
const validFilePw = p => typeof p === 'string' && p.length >= 4 && Buffer.byteLength(p, 'utf8') <= 72;
const PREVIEW_MIME = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
const previewable = a => !a.pw && !!PREVIEW_MIME[a.ext] && a.size > 0 && a.size <= 8 * 1024 * 1024;
const pub = a => ({ locked: !!a.pw, id: a.id, ext: a.ext || 'apk', name: a.name, version: a.version || '', desc: a.desc, size: a.size, sha256: a.sha256, downloads: a.downloads, createdAt: a.createdAt, updatedAt: a.updatedAt || null, preview: previewable(a) ? '/preview/' + a.id + '?v=' + (a.updatedAt || a.createdAt) : null, icon: a.icon ? '/icon/' + a.id + (a.updatedAt ? '?v=' + a.updatedAt : '') : null, iconBg: a.iconBg || null });
const SET_PERMS = ['template', 'look', 'ads', 'support', 'panel', 'dlbtn'];
const needAny = (...keys) => (req, res, next) => keys.some(k => can(req.user, k)) ? next() : res.status(403).json({ error: 'مدیر این دسترسی را به شما نداده است.' });
const PRESET_KEYS = ['template', 'theme', 'primary', 'secondary', 'background', 'surface', 'text', 'muted', 'radius', 'blur', 'glass', 'cardStyle', 'shadow', 'density', 'motion'];
function allowedSettings(user, body) {
  const out = {};
  for (const [k, v] of Object.entries(body || {})) {
    const ok = (k === 'dlStyle' || k === 'dlClick' || k === 'dlHover') ? can(user, 'dlbtn') : (k === 'panelTemplate' || k === 'panelLogoImage' || k === 'panelStyle') ? can(user, 'panel') : k.startsWith('ad') ? can(user, 'ads') : k.startsWith('support') ? can(user, 'support') : k === 'template' ? can(user, 'template') : can(user, 'look') || (PRESET_KEYS.includes(k) && can(user, 'template'));
    if (ok) out[k] = v;
  }
  return out;
}
// معاون فقط کسی را مدیریت می‌کند که دسترسی‌اش از خودش بیشتر نباشد
const mayManage = (me, t) => me.role === 'manager' || (t.role === 'deputy' && t.id !== me.id && PERM_KEYS.every(k => !(t.perms && t.perms[k]) || can(me, k)));
const grant = (me, wanted) => { const p = cleanPerms(wanted); PERM_KEYS.forEach(k => { if (!can(me, k)) p[k] = false; }); return p; };
const userPub = u => ({ id: u.id, username: u.username, role: u.role, createdAt: u.createdAt, perms: u.role === 'manager' ? cleanPerms(Object.fromEntries(PERM_KEYS.map(k => [k, true]))) : cleanPerms(u.perms) });
const validUser = s => typeof s === 'string' && /^[A-Za-z0-9_.-]{3,32}$/.test(s);
const validPass = s => typeof s === 'string' && s.length >= 8 && Buffer.byteLength(s, 'utf8') <= 72;
const nameTaken = (name, exceptId) => users.some(u => u.id !== exceptId && u.username.toLowerCase() === name.toLowerCase());
const MEDIA_TMP = path.join(ROOT, 'uploads', 'media-tmp');
fs.mkdirSync(MEDIA_TMP, { recursive: true });
const mediaPath = id => /^[a-f0-9]{24}$/.test(id) ? path.join(MEDIA_TMP, id) : null;
const sweepMedia = () => { for (const f of fs.readdirSync(MEDIA_TMP)) { try { const p = path.join(MEDIA_TMP, f); if (Date.now() - fs.statSync(p).mtimeMs > 86400e3) fs.unlinkSync(p); } catch (_) {} } };
sweepMedia(); setInterval(sweepMedia, 3600e3).unref();

function readBody(req, max) {
  const staged = mediaPath(String(req.headers['x-upload-id'] || ''));
  if (staged) return fsp.stat(staged).then(async st => {
    const data = st.size > max ? null : await fsp.readFile(staged);
    await fsp.unlink(staged);
    if (!data) throw new Error('big');
    return data;
  });
  return new Promise((resolve, reject) => {
    const bufs = []; let n = 0, tooBig = false, settled = false;
    const fail = err => { if (!settled) { settled = true; reject(err); } };
    req.on('data', chunk => {
      if (tooBig) return;
      n += chunk.length;
      if (n > max) { tooBig = true; bufs.length = 0; return; }
      bufs.push(chunk);
    });
    req.on('end', () => {
      if (tooBig) return fail(new Error('big'));
      if (!settled) { settled = true; resolve(Buffer.concat(bufs)); }
    });
    req.on('error', fail);
    req.on('aborted', () => fail(new Error('aborted')));
  });
}

async function handleImageUpload(req, res, dir, urlPrefix, fieldKey) {
  try {
    let type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    if (type === 'image/jpg') type = 'image/jpeg';
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/octet-stream'];
    if (type && !allowedTypes.includes(type)) return res.status(415).json({ error: 'فقط تصویر JPG، PNG، WEBP یا GIF مجاز است.' });
    const data = await readBody(req, 15 * 1024 * 1024);
    if (!data.length) return res.status(400).json({ error: 'فایل تصویری خالی است.' });
    const ext = detectUploadedImage(data);
    if (!ext) return res.status(400).json({ error: 'محتوای فایل با فرمت تصویر معتبر مطابقت ندارد.' });
    const expectedType = ({ jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' })[ext];
    if (type && type !== 'application/octet-stream' && type !== expectedType) {
      return res.status(415).json({ error: 'نوع فایل ارسالی با محتوای واقعی تصویر مطابقت ندارد.' });
    }
    const filename = crypto.randomBytes(12).toString('hex') + '.' + ext;
    await fsp.writeFile(path.join(dir, filename), data, { flag: 'wx' });
    res.json({ ok: true, [fieldKey]: urlPrefix + filename });
  } catch (e) {
    console.error(fieldKey + ' upload error:', e.message);
    res.status(e.message === 'big' ? 413 : 500).json({ error: e.message === 'big' ? 'حجم تصویر حداکثر ۱۵ مگابایت است.' : 'آپلود تصویر انجام نشد.' });
  }
}

// ---------- اپ ----------
const app = express();
// Express 4 does not forward rejected async route handlers automatically.
for (const method of ['get', 'post', 'put', 'delete', 'patch']) {
  const original = app[method].bind(app);
  app[method] = function (route, ...handlers) {
    if (handlers.length) {
      handlers = handlers.map(handler => {
        if (typeof handler !== 'function') return handler;
        return function (req, res, next) {
          try {
            const result = handler.call(this, req, res, next);
            if (result && typeof result.then === 'function') result.catch(next);
            return result;
          } catch (error) {
            return next(error);
          }
        };
      });
    }
    return original(route, ...handlers);
  };
}
app.disable('x-powered-by');
{
  const tp = process.env.TRUST_PROXY;
  app.set('trust proxy', tp === undefined || tp === '' ? 1 : tp === 'false' ? false : /^\d+$/.test(tp) ? Number(tp) : tp);
}
app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: COOKIE_SECURE ? [] : null, defaultSrc: ["'self'"], imgSrc: ["'self'", 'data:', 'https:', 'http:'], scriptSrc: ["'self'"], styleSrc: ["'self'"], fontSrc: ["'self'", 'data:'], objectSrc: ["'none'"], frameAncestors: ["'none'"] } } }));
app.use('/api/admin/ui-texts', express.json({ limit: '500kb' }));
app.use(express.json({ limit: '50kb' }));
app.post('/api/backup/receive', async (req, res) => {
  if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning()) return res.status(409).json({ error: 'عملیات بکاپ یا بازیابی دیگری در حال انجام است.' });
  const expected = String(backupAutoConfig.remoteToken || '');
  const authHeader = String(req.headers.authorization || '');
  const supplied = authHeader.toLowerCase().startsWith('bearer ') ? authHeader.slice(7).trim() : '';
  const a = Buffer.from(expected), b = Buffer.from(supplied);
  if (a.length < 24 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.sendStatus(401);
  const type = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (!['application/gzip', 'application/x-gzip', 'application/octet-stream'].includes(type)) return res.sendStatus(415);
  const dir = path.join(DATA_DIR, 'backups', 'received');
  await fsp.mkdir(dir, { recursive: true, mode: 0o700 });
  const temp = path.join(dir, '.' + crypto.randomBytes(12).toString('hex') + '.part');
  const raw = path.basename(String(req.headers['x-backup-filename'] || 'backup.tar.gz'));
  const name = raw.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100) || 'backup.tar.gz';
  const target = path.join(dir, Date.now() + '-' + name);
  let bytes = 0;
  const limiter = new Transform({ transform(chunk, _encoding, callback) { bytes += chunk.length; callback(bytes > BACKUP_MAX_BYTES ? new Error('backup-too-large') : null, chunk); } });
  try {
    await pipeline(req, limiter, fs.createWriteStream(temp, { flags: 'wx', mode: 0o600 }));
    if (!bytes) throw new Error('empty-backup');
    const listing = await execFileAsync('tar', ['-tzf', temp], { timeout: 3 * 60 * 1000, maxBuffer: 20 * 1024 * 1024 });
    const entries = listing.stdout.split('\n').filter(Boolean);
    if (!entries.length || entries.length > 100000) throw new Error('invalid-archive');
    const roots = new Set(), seen = new Set();
    const allowedRoots = new Set(['.github', '.gitignore', 'backup-automation.js', 'data', 'docs', 'env.example', 'external-file-downloader.js', 'ai-devops.js', 'icon-extract.js', 'install.sh', 'ops', 'package-lock.json', 'package.json', 'public', 'README.md', 'README.fa.md', 'server.js', 'screenshots', 'tests', 'uninstall.sh', 'uploads']);
    for (const entry of entries) {
      if (entry.startsWith('/') || entry.includes('\\\\') || entry.includes('\0')) throw new Error('unsafe-archive-path');
      const cleanEntry = entry.replace(/^(?:\.\/)+/, '').replace(/\/+$/, '');
      if (!cleanEntry) continue;
      const parts = cleanEntry.split('/');
      if (parts.some(part => !part || part === '.' || part === '..') || !allowedRoots.has(parts[0]) || parts.includes('node_modules') || parts.some(part => part === '.env' || part.startsWith('.env.'))) throw new Error('unsafe-archive-path');
      if (seen.has(cleanEntry)) throw new Error('duplicate-archive-path');
      seen.add(cleanEntry);
      roots.add(parts[0]);
    }
    if (!roots.size) throw new Error('invalid-archive-content');
    const verbose = await execFileAsync('tar', ['-tvzf', temp], { timeout: 3 * 60 * 1000, maxBuffer: 20 * 1024 * 1024 });
    let expandedBytes = 0;
    for (const line of verbose.stdout.split('\n').filter(Boolean)) {
      const type = line[0];
      if (type !== '-' && type !== 'd') throw new Error('links-and-special-files-not-allowed');
      const match = line.match(/^[\-d][rwxstST-]{9}\s+\S+\s+(\d+)\s/);
      if (match) expandedBytes += Number(match[1]);
      if (expandedBytes > 50 * 1024 * 1024 * 1024) throw new Error('expanded-backup-too-large');
    }
    await fsp.rename(temp, target);
    // Retain the ten newest verified received archives; never delete an in-progress .part file.
    const previousBackups = await fsp.readdir(dir, { withFileTypes: true });
    const retained = [];
    for (const entry of previousBackups) {
      if (!entry.isFile() || entry.name.startsWith('.') || !entry.name.endsWith('.tar.gz')) continue;
      const full = path.join(dir, entry.name), stat = await fsp.stat(full);
      retained.push({ full, mtime: stat.mtimeMs });
    }
    retained.sort((a, b) => b.mtime - a.mtime);
    await Promise.all(retained.slice(10).map(item => fsp.rm(item.full, { force: true }).catch(error => {
      console.error('old remote backup cleanup failed:', error.message);
    })));
    res.status(201).json({ ok: true, filename: path.basename(target), size: bytes });
  } catch (error) {
    await fsp.rm(temp, { force: true }).catch(() => {});
    res.status(error.message === 'backup-too-large' ? 413 : 400).json({ error: 'فایل بکاپ دریافت نشد یا از سقف مجاز بزرگ‌تر است.' });
  }
});
// فقط صفحه‌ی پیش‌نمایش قالب اجازه دارد داخل قابِ همین سایت (پنل مدیریت) باز شود
app.use((req, res, next) => {
  if ((req.path === '/' && (req.query.tplpreview || req.query.sizeedit)) || (req.path === '/admin.html' && req.query.sizeedit)) res.setHeader('Content-Security-Policy', String(res.getHeader('Content-Security-Policy')).replace("frame-ancestors 'none'", "frame-ancestors 'self'"));
  next();
});
app.use(sameOrigin);
// فشرده‌سازی فایل‌های متنی سایت (یک بار فشرده می‌شوند و در حافظه می‌مانند)
const zlib = require('zlib'), gzCache = new Map();
const GZ_TYPES = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml' };
app.use((req, res, next) => {
  const name = req.path === '/' ? '/index.html' : req.path, ext = path.extname(name);
  if ((req.method !== 'GET' && req.method !== 'HEAD') || !GZ_TYPES[ext] || !/^\/[a-zA-Z0-9_-]+\.[a-z]+$/.test(name) || !req.acceptsEncodings('gzip')) return next();
  const file = path.join(ROOT, 'public', name);
  fs.stat(file, (err, st) => {
    if (err) return next();
    let hit = gzCache.get(file);
    if (!hit || hit.mtime !== st.mtimeMs) { hit = { mtime: st.mtimeMs, body: zlib.gzipSync(fs.readFileSync(file)) }; gzCache.set(file, hit); }
    res.setHeader('Content-Type', GZ_TYPES[ext] + '; charset=utf-8');
    res.setHeader('Content-Encoding', 'gzip'); res.setHeader('Vary', 'Accept-Encoding');
    res.setHeader('Cache-Control', 'no-cache');
    res.send(hit.body);
  });
});
app.use(express.static(path.join(ROOT, 'public'), { maxAge: 0 }));

// --- پشتیبان کامل و بازیابی (فقط مدیر اصلی) ---
const backupLimitMb = Number(process.env.MAX_BACKUP_MB || 20480);
const BACKUP_MAX_BYTES = Math.max(1, Number.isFinite(backupLimitMb) ? backupLimitMb : 20480) * 1024 * 1024;
let backupRestoreInProgress = false;
let manualBackupInProgress = false;
async function makeBackupArchive(archivePath) {
  const allowed = new Set(['.github', '.gitignore', 'backup-automation.js', 'data', 'docs', 'env.example', 'external-file-downloader.js', 'ai-devops.js', 'icon-extract.js', 'install.sh', 'ops', 'package-lock.json', 'package.json', 'public', 'README.md', 'README.fa.md', 'server.js', 'screenshots', 'tests', 'uninstall.sh', 'uploads']);
  const existing = await fsp.readdir(ROOT, { withFileTypes: true });
  const roots = existing.filter(entry => allowed.has(entry.name) && entry.name !== 'node_modules').map(entry => entry.name);
  if (!roots.length) throw new Error('backup-source-empty');
  const args = ['-czf', archivePath, '--exclude=node_modules', '--exclude=.env', '--exclude=.git',
    '--exclude=data/backups', '--exclude=data/sessions.json',
    '--exclude=uploads/partial', '--exclude=uploads/media-tmp',
    '-C', ROOT, ...roots];
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      await execFileAsync('tar', args, { timeout: 15 * 60 * 1000, maxBuffer: 1024 * 1024 });
      const listing = await execFileAsync('tar', ['-tzf', archivePath], { timeout: 3 * 60 * 1000, maxBuffer: 20 * 1024 * 1024 });
      const names = listing.stdout.split('\n').filter(Boolean);
      if (!names.length || names.some(name => name === '.env' || name.startsWith('.env/') || name.split('/').includes('node_modules'))) throw new Error('unsafe-backup-archive');
      return;
    } catch (error) {
      await fsp.rm(archivePath, { force: true }).catch(() => {});
      if (attempt === 5 || !String(error.stderr || '').includes('file changed as we read it')) throw error;
      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }
}
app.get('/api/admin/backup', auth, managerOnly, async (_req, res) => {
  // A manual snapshot must not overlap file replacement, imports, uploads or another backup.
  if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning() ||
      githubAutoUpdater.isRunning() || busy.size || githubImportLocks.size ||
      externalImportLocks.size || githubJobLocks.size || appReplacementLocks.size) {
    return res.status(409).json({ error: 'تا پایان عملیات فعال آپلود، به‌روزرسانی، بکاپ یا بازیابی صبر کنید.' });
  }
  manualBackupInProgress = true;
  let temp;
  try {
    temp = await fsp.mkdtemp(path.join(os.tmpdir(), 'apk-store-backup-'));
    const archive = path.join(temp, 'apk-store-backup-' + new Date().toISOString().replace(/[:.]/g, '-') + '.tar.gz');
    await makeBackupArchive(archive);
    // The archive is now an immutable snapshot; updates may resume during download.
    manualBackupInProgress = false;
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', 'application/gzip');
    res.download(archive, path.basename(archive), async () => {
      if (temp) await fsp.rm(temp, { recursive: true, force: true }).catch(() => {});
    });
  } catch (e) {
    manualBackupInProgress = false;
    console.error('backup creation failed:', e);
    if (temp) await fsp.rm(temp, { recursive: true, force: true }).catch(() => {});
    if (!res.headersSent) res.status(500).json({ error: 'ساخت فایل بکاپ ناموفق بود؛ فضای دیسک و نصب بودن tar را بررسی کن.' });
  }
});

app.post('/api/admin/backup/restore', auth, managerOnly, async (req, res) => {
  if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning()) return res.status(409).json({ error: 'یک عملیات بکاپ یا بازیابی دیگر در حال انجام است.' });
  if (busy.size) return res.status(409).json({ error: 'ابتدا صبر کن آپلودهای فعال تمام شوند.' });
  const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  if (!['application/gzip', 'application/x-gzip', 'application/octet-stream'].includes(contentType)) {
    req.resume(); return res.status(415).json({ error: 'فقط فایل بکاپ tar.gz پذیرفته می‌شود.' });
  }
  const declared = Number(req.headers['content-length'] || 0);
  if (declared > BACKUP_MAX_BYTES) { req.resume(); return res.status(413).json({ error: 'حجم فایل بکاپ از حد مجاز بیشتر است.' }); }
  backupRestoreInProgress = true;
  let temp;
  let archive, extractDir, oldDir;
  let swapped = [];
  try {
    temp = await fsp.mkdtemp(path.join(os.tmpdir(), 'apk-store-restore-'));
    archive = path.join(temp, 'upload.tar.gz');
    extractDir = path.join(temp, 'extract');
    oldDir = path.join(temp, 'previous');
    let receivedBytes = 0;
    const limiter = new Transform({
      transform(chunk, _encoding, callback) {
        receivedBytes += chunk.length;
        if (receivedBytes > BACKUP_MAX_BYTES) return callback(new Error('backup-too-large'));
        callback(null, chunk);
      }
    });
    await pipeline(req, limiter, fs.createWriteStream(archive, { flags: 'wx', mode: 0o600 }));
    if (!receivedBytes) throw new Error('empty-backup');

    const listed = await execFileAsync('tar', ['-tzf', archive], { timeout: 3 * 60 * 1000, maxBuffer: 20 * 1024 * 1024 });
    const entries = listed.stdout.split('\n').filter(Boolean);
    if (!entries.length || entries.length > 100000) throw new Error('bad-entry-count');
    const roots = new Set();
    const allowedRoots = new Set(['.github', '.gitignore', 'backup-automation.js', 'data', 'docs', 'env.example', 'external-file-downloader.js', 'ai-devops.js', 'icon-extract.js', 'install.sh', 'ops', 'package-lock.json', 'package.json', 'public', 'README.md', 'README.fa.md', 'server.js', 'screenshots', 'tests', 'uninstall.sh', 'uploads']);
    for (const entry of entries) {
      if (entry.includes('\0') || entry.includes('\n') || entry.startsWith('/') || entry.includes('\\\\')) throw new Error('unsafe-path');
      const cleanEntry = entry.replace(/\/+$/, '');
      const parts = cleanEntry.split('/');
      if (parts.some(p => !p || p === '.' || p === '..') || !allowedRoots.has(parts[0]) || parts.includes('node_modules')) throw new Error('unexpected-root');
      if (parts[0] === 'uploads' && (parts[1] === 'partial' || parts[1] === 'media-tmp')) throw new Error('unexpected-temporary-upload');
      roots.add(parts[0]);
    }
    if (!roots.size) throw new Error('missing-backup-content');

    const verbose = await execFileAsync('tar', ['-tvzf', archive], { timeout: 3 * 60 * 1000, maxBuffer: 20 * 1024 * 1024 });
    let totalExpanded = 0;
    for (const line of verbose.stdout.split('\n').filter(Boolean)) {
      const type = line[0];
      if (type !== '-' && type !== 'd') throw new Error('links-and-special-files-not-allowed');
      const match = line.match(/^[\-d][rwxstST-]{9}\s+\S+\s+(\d+)\s/);
      if (match) totalExpanded += Number(match[1]);
      if (totalExpanded > 50 * 1024 * 1024 * 1024) throw new Error('expanded-backup-too-large');
    }

    await fsp.mkdir(extractDir, { recursive: true });
    await execFileAsync('tar', ['-xzf', archive, '-C', extractDir, '--no-same-owner', '--no-same-permissions'], { timeout: 15 * 60 * 1000, maxBuffer: 1024 * 1024 });
    if (roots.has('data')) {
      const dataStat = await fsp.lstat(path.join(extractDir, 'data'));
      if (!dataStat.isDirectory() || dataStat.isSymbolicLink()) throw new Error('invalid-backup-layout');
      await fsp.writeFile(path.join(extractDir, 'data', 'sessions.json'), '[]\n', { mode: 0o600 });
    }
    if (roots.has('uploads')) {
      const uploadsStat = await fsp.lstat(path.join(extractDir, 'uploads'));
      if (!uploadsStat.isDirectory() || uploadsStat.isSymbolicLink()) throw new Error('invalid-backup-layout');
      await fsp.mkdir(path.join(extractDir, 'uploads', 'partial'), { recursive: true });
      await fsp.mkdir(path.join(extractDir, 'uploads', 'media-tmp'), { recursive: true });
    }

    // Preserve the existing local and remotely received backup library across the data swap.
    const preservedBackups = path.join(temp, 'preserved-backups');
    let hadPreservedBackups = false;
    try {
      await fsp.cp(path.join(ROOT, 'data', 'backups'), preservedBackups, { recursive: true, errorOnExist: true });
      hadPreservedBackups = true;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }

    // Save a verified pre-restore snapshot before replacing any current files.
    const preRestoreArchive = path.join(temp, 'pre-restore.tar.gz');
    await makeBackupArchive(preRestoreArchive);
    const snapshotStaging = path.join(ROOT, 'backup-store');
    await fsp.mkdir(snapshotStaging, { recursive: true, mode: 0o700 });
    const stagedSnapshot = path.join(snapshotStaging, 'pre-restore.tar.gz');
    await fsp.copyFile(preRestoreArchive, stagedSnapshot);
    await fsp.chmod(stagedSnapshot, 0o600);

    await fsp.mkdir(oldDir);
    for (const name of roots) {
      const current = path.join(ROOT, name), replacement = path.join(extractDir, name), previous = path.join(oldDir, name);
      let hadCurrent = false;
      try { await fsp.rename(current, previous); hadCurrent = true; } catch (error) { if (error.code !== 'ENOENT') throw error; }
      swapped.push({ current, previous, replacement, installed: false, hadCurrent });
      await fsp.rename(replacement, current); swapped[swapped.length - 1].installed = true;
    }
    const backupStore = path.join(ROOT, 'data', 'backups');
    await fsp.mkdir(backupStore, { recursive: true, mode: 0o700 });
    if (hadPreservedBackups) await fsp.cp(preservedBackups, backupStore, { recursive: true, force: false, errorOnExist: false });
    await fsp.rename(stagedSnapshot, path.join(backupStore, 'latest-backup.tar.gz'));
    await fsp.rm(snapshotStaging, { recursive: true, force: true });
    await fsp.rm(oldDir, { recursive: true, force: true });
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, restarting: true, message: 'بازیابی انجام شد؛ برنامه برای بارگذاری اطلاعات جدید راه‌اندازی مجدد می‌شود.' });
    if (process.env.BACKUP_TEST_MODE !== '1') setTimeout(() => process.exit(0), 900);
  } catch (e) {
    console.error('backup restore failed:', e);
    for (const item of swapped.reverse()) {
      try {
        if (item.installed) await fsp.rm(item.current, { recursive: true, force: true });
        if (item.hadCurrent) await fsp.rename(item.previous, item.current);
      } catch (rollbackError) { console.error('backup rollback failed:', rollbackError); }
    }
    if (!res.headersSent) {
      const status = e.message === 'backup-too-large' ? 413 : 400;
      res.status(status).json({ error: e.message === 'backup-too-large' ? 'حجم فایل بکاپ از حد مجاز بیشتر است.' : 'فایل بکاپ نامعتبر یا ناقص است؛ هیچ اطلاعاتی جایگزین نشد.' });
    }
  } finally {
    backupRestoreInProgress = false;
    await fsp.rm(temp, { recursive: true, force: true }).catch(() => {});
  }
});
const backupAutomation = createBackupAutomation({
  root: ROOT,
  maxBytes: BACKUP_MAX_BYTES,
  getConfig: () => backupAutoConfig,
  setConfig: async config => {
    backupAutoConfig = config;
    backupAutoDB.arr.splice(0, backupAutoDB.arr.length, config);
    await backupAutoDB.save();
  },
  isBusy: () => busy.size > 0 || manualBackupInProgress || backupRestoreInProgress || githubAutoUpdater.isRunning() || githubImportLocks.size > 0 || externalImportLocks.size > 0 || githubJobLocks.size > 0 || appReplacementLocks.size > 0
});
function publicBackupAutomationConfig() {
  const c = backupAutoConfig;
  return { enabled: !!c.enabled, hour: Number(c.hour) || 0, minute: Number(c.minute) || 0, second: Number(c.second) || 0, intervalSeconds: Number(c.intervalSeconds) || 86400, includeSite: (c.siteContent || {}).data !== false, includeUploads: (c.siteContent || {}).uploads !== false,
    localEnabled: c.localEnabled !== false,
    siteContent: c.siteContent || { code: true, data: true, uploads: true },
    telegramContent: c.telegramContent || { code: true, data: true, uploads: true },
    remoteContent: c.remoteContent || { code: true, data: true, uploads: true }, remoteServers: (c.remoteServers || []).map(server => ({ id: server.id, name: server.name, url: server.url, content: server.content, keyConfigured: !!server.token })),
    telegramEnabled: !!c.telegramEnabled, remoteEnabled: !!c.remoteEnabled, remoteUrl: c.remoteUrl || '',
    telegramConfigured: !!(c.telegramToken && c.telegramChatId), remoteConfigured: !!c.remoteToken };
}
app.get('/api/admin/backup/automation', auth, managerOnly, (_req, res) => res.json(publicBackupAutomationConfig()));
app.put('/api/admin/backup/automation', auth, managerOnly, async (req, res) => {
  const result = await backupAutomation.update(req.body || {});
  if (result.error) return res.status(400).json({ error: result.error });
  res.json({ ok: true, config: publicBackupAutomationConfig() });
});
app.get('/api/admin/backup/versions', auth, managerOnly, async (_req, res) => {
  try { res.setHeader('Cache-Control', 'no-store'); res.json({ backups: await backupAutomation.listLocal() }); }
  catch (_) { res.status(500).json({ error: 'فهرست نسخه‌های بکاپ خوانده نشد.' }); }
});
app.delete('/api/admin/backup/versions/:filename', auth, managerOnly, async (req, res) => {
  if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning()) return res.status(409).json({ error: 'هنگام اجرای بکاپ یا بازیابی، حذف نسخه مجاز نیست.' });
  try {
    const result = await backupAutomation.deleteLocal(String(req.params.filename || ''));
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, deleted: result.filename, remaining: result.remaining });
  } catch (error) {
    const missing = /پیدا نشد/.test(error.message || '');
    res.status(missing ? 404 : 400).json({ error: error.message || 'حذف بکاپ محلی ناموفق بود.' });
  }
});
app.get('/api/admin/backup/received', auth, managerOnly, async (_req, res) => {
  const dir = path.join(DATA_DIR, 'backups', 'received');
  try {
    await fsp.mkdir(dir, { recursive: true, mode: 0o700 });
    const entries = await fsp.readdir(dir, { withFileTypes: true });
    const backups = [];
    for (const entry of entries) {
      if (!entry.isFile() || entry.name.startsWith('.') || !entry.name.endsWith('.tar.gz')) continue;
      const full = path.join(dir, entry.name), stat = await fsp.stat(full);
      backups.push({ filename: entry.name, size: stat.size, modifiedAt: stat.mtimeMs });
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json({ backups: backups.sort((a, b) => b.modifiedAt - a.modifiedAt) });
  } catch (_) { res.status(500).json({ error: 'فهرست بکاپ‌های دریافتی خوانده نشد.' }); }
});
app.delete('/api/admin/backup/received/:filename', auth, managerOnly, async (req, res) => {
  if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning()) return res.status(409).json({ error: 'هنگام اجرای بکاپ یا بازیابی، حذف نسخه مجاز نیست.' });
  const name = String(req.params.filename || '');
  if (name !== path.basename(name) || !/^\d+-[a-zA-Z0-9._-]+\.tar\.gz$/.test(name)) return res.sendStatus(404);
  const file = path.join(DATA_DIR, 'backups', 'received', name);
  try {
    const stat = await fsp.lstat(file);
    if (!stat.isFile() || stat.isSymbolicLink()) return res.sendStatus(404);
    await fsp.rm(file);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, deleted: name });
  } catch (error) {
    res.status(error.code === 'ENOENT' ? 404 : 500).json({ error: error.code === 'ENOENT' ? 'نسخه بکاپ پیدا نشد.' : 'حذف بکاپ دریافتی ناموفق بود.' });
  }
});
app.get('/api/admin/backup/received/:filename', auth, managerOnly, async (req, res) => {
  const filename = path.basename(String(req.params.filename || ''));
  if (!filename.endsWith('.tar.gz')) return res.sendStatus(404);
  const file = path.join(DATA_DIR, 'backups', 'received', filename);
  try {
    const stat = await fsp.stat(file);
    if (!stat.isFile()) return res.sendStatus(404);
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Content-Type', 'application/gzip');
    res.download(file, filename);
  } catch (_) { res.sendStatus(404); }
});
app.get('/api/admin/backup/versions/:filename', auth, managerOnly, async (req, res) => {
  const filename = path.basename(String(req.params.filename || ''));
  const file = backupAutomation.getLocalPath(filename);
  try {
    const stat = await fsp.stat(file);
    if (!stat.isFile() || !filename.endsWith('.tar.gz')) return res.sendStatus(404);
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Content-Type', 'application/gzip');
    res.download(file, filename);
  } catch (_) { res.sendStatus(404); }
});
app.post('/api/admin/backup/receiver-key', auth, managerOnly, async (_req, res) => {
  const token = require('crypto').randomBytes(32).toString('base64url');
  backupAutoConfig = Object.assign({}, backupAutoConfig, { remoteToken: token });
  backupAutoDB.arr.splice(0, backupAutoDB.arr.length, backupAutoConfig);
  await backupAutoDB.save();
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ok: true, key: token, message: 'این کلید فقط همین یک بار نمایش داده می‌شود؛ آن را در سرور مبدأ ثبت کن.' });
});
app.get('/api/admin/backup/automation/status', auth, managerOnly, (_req, res) => res.json(backupAutomation.getStatus()));
app.post('/api/admin/backup/automation/run', auth, managerOnly, (_req, res) => {
  if (backupAutomation.isRunning()) return res.status(409).json({ error: 'یک عملیات بکاپ هم‌اکنون در حال اجراست.' });
  backupAutomation.run().catch(error => console.error('manual backup failed:', error.message));
  res.status(202).json({ ok: true, started: true });
});
app.post('/api/admin/backup/download', auth, managerOnly, async (_req, res) => {
  if (backupAutomation.isRunning() || manualBackupInProgress || backupRestoreInProgress || busy.size) return res.status(409).json({ error: 'ابتدا عملیات فعال بکاپ، بازیابی یا آپلود را تمام کن.' });
  try {
    const result = await backupAutomation.run({ localOnly: true });
    const saved = result.results && result.results[0];
    if (!saved || !saved.filename) throw new Error('فایل بکاپ محلی ساخته نشد.');
    res.setHeader('Cache-Control', 'no-store, private');
    res.json({ ok: true, filename: saved.filename, url: '/api/admin/backup/versions/' + encodeURIComponent(saved.filename), size: saved.size });
  } catch (error) {
    console.error('manual downloadable backup failed:', error.message);
    if (!res.headersSent) res.status(500).json({ error: error.message || 'ساخت بکاپ برای دانلود ناموفق بود.' });
  }
});
app.use('/wallpapers', (_req, res, next) => { res.setHeader('X-Content-Type-Options', 'nosniff'); next(); }, express.static(WALLPAPER_DIR, { maxAge: '7d', immutable: true, dotfiles: 'deny', index: false }));
app.use('/fonts', (_req, res, next) => { res.setHeader('X-Content-Type-Options', 'nosniff'); next(); }, express.static(FONTS_DIR, { maxAge: '30d', immutable: true, dotfiles: 'deny', index: false }));
app.get('/fonts.css', (_req, res) => {
  res.setHeader('Content-Type', 'text/css; charset=utf-8'); res.setHeader('Cache-Control', 'no-cache');
  res.send(fonts.map(f => '@font-face{font-family:"UF-' + f.id + '";src:url("/fonts/' + f.file + '") format("' + f.fmt + '");font-weight:' + (f.variable ? '100 900' : '400') + ';font-style:normal;font-display:swap}').join('\n') + '\n');
});
app.use('/ads', (_req, res, next) => { res.setHeader('X-Content-Type-Options', 'nosniff'); next(); }, express.static(ADS_DIR, { maxAge: '7d', immutable: true, dotfiles: 'deny', index: false }));

app.use('/logos', (_req, res, next) => { res.setHeader('X-Content-Type-Options', 'nosniff'); next(); }, express.static(LOGO_DIR, { maxAge: '7d', immutable: true, dotfiles: 'deny', index: false }));

// --- عمومی (مشتری‌ها) ---
// اندازه‌های دلخواه هر قالب (گوشی = m، دسکتاپ = d)
// رنگ‌های دلخواه: فقط انتخابگر امن و رنگ شش‌رقمی
const HEX = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const cleanColors = list => (Array.isArray(list) ? list : [])
  .filter(x => x && (x.tpl === '*' || x.tpl === 'default' || TEMPLATE_KEYS.includes(x.tpl)) && typeof x.s === 'string' && /^(@(primary|secondary|bg|surface|text)|[#.a-zA-Z][#.a-zA-Z0-9_\-:() >]{0,150})$/.test(x.s))
  .map(x => ({ g: 'c', tpl: x.tpl, s: x.s, ...(HEX(x.c) ? { c: x.c } : {}), ...(HEX(x.bg) ? { bg: x.bg } : {}) }))
  .filter(x => x.c || x.bg).slice(0, 600);
// چیدمان دلخواه پنل مدیریت
const panelDB = store(path.join(DATA_DIR, 'panel-layout.json'));
app.get('/api/panel-layout', auth, (_req, res) => res.json(panelDB.arr));
app.put('/api/admin/panel-layout', auth, need('panel'), async (req, res) => {
  const num = (v, min, max) => Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : 0;
  const items = (Array.isArray(req.body && req.body.items) ? req.body.items : [])
    .filter(i => i && ['m', 't', 'd'].includes(i.g) && typeof i.s === 'string' && /^[#a-zA-Z][#a-zA-Z0-9_\-:() >]{0,150}$/.test(i.s))
    .slice(0, 200).map(i => ({ g: i.g, s: i.s, x: num(i.x, -1500, 1500), y: num(i.y, -1500, 1500), fs: num(i.fs, 0, 60), w: num(i.w, 0, 1500), h: num(i.h, 0, 1000), ib: !!i.ib }));
  panelDB.arr.splice(0, panelDB.arr.length, ...items, ...cleanColors(req.body && req.body.colors));
  await panelDB.save();
  res.json({ ok: true });
});
app.get('/api/sizes', (_req, res) => res.json(sizesDB.arr[0] || {}));
app.put('/api/admin/sizes', auth, need('template'), async (req, res) => {
  const { template, sizes, texts, order, free, any, colors } = req.body || {};
  if (!TEMPLATE_KEYS.includes(template)) return res.status(400).json({ error: 'قالب نامعتبر است.' });
  const pick = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k, v]) => /^[a-zA-Z]{1,10}(_[a-z]{1,2})?$/.test(k) && Number.isFinite(v) && v >= -1500 && v <= 1500).slice(0, 200));
  const all = { ...(sizesDB.arr[0] || {}), [template]: { m: pick(sizes && sizes.m), d: pick(sizes && sizes.d), t: pick(sizes && sizes.t), s: pick(sizes && sizes.s), l: pick(sizes && sizes.l) } };
  delete all._texts;
  if (Array.isArray(order)) all._order = [...new Set(order)].filter(k => ['hero', 'bt', 'tb', 'list', 'bb'].includes(k));
  if (Array.isArray(free)) all._free = free.filter(m => m && TEMPLATE_KEYS.includes(m.tpl) && ['m', 'd', 't', 's', 'l'].includes(m.g) && typeof m.s === 'string' && /^[#a-zA-Z][#a-zA-Z0-9_\-:() >]{0,150}$/.test(m.s) && [m.x, m.y].every(n => Number.isFinite(n) && Math.abs(n) <= 1500)).slice(0, 200).map(({ tpl, g, s, x, y }) => ({ tpl, g, s, x, y }));
  if (Array.isArray(any)) all._any = any.filter(a => a && typeof a.s === 'string' && /^[#a-zA-Z][#a-zA-Z0-9_\-:() >]{0,150}$/.test(a.s) && typeof a.v === 'string' && a.v.trim()).slice(0, 100).map(a => ({ s: a.s, v: clean(a.v, 200) }));
  if (Array.isArray(colors)) all._colors = cleanColors(colors);
  sizesDB.arr.splice(0, sizesDB.arr.length, all);
  await sizesDB.save();
  res.json(all);
});
// متن‌های دلخواه کل سایت و پنل (مدیر یا معاونِ دارای دسترسی)
const textsDB = store(path.join(DATA_DIR, 'ui-texts.json'));
function uiStrings() {
  const out = new Set();
  const files = ['server.js', ...fs.readdirSync(path.join(ROOT, 'public')).filter(f => /\.(js|html)$/.test(f) && !/^texts?\./.test(f)).map(f => 'public/' + f)];
  for (const f of files) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of src.matchAll(/'((?:[^'\\\n]|\.)*)'|"([^"\n<>]*)"|>([^<>'"\n]+)</g)) {
      const s = (m[1] || m[2] || m[3] || '').trim();
      if (/[\u0600-\u06ff]/.test(s) && !/[<>{}\\]/.test(s) && s.length <= 500) out.add(s);
    }
  }
  return [...out];
}
app.get('/api/ui-texts', (_req, res) => res.json(textsDB.arr[0] || {}));
app.get('/api/admin/ui-texts', auth, need('texts'), (_req, res) => res.json({ list: uiStrings(), map: textsDB.arr[0] || {} }));
app.put('/api/admin/ui-texts', auth, need('texts'), async (req, res) => {
  const map = Object.fromEntries(Object.entries((req.body && req.body.map) || {}).filter(([k, v]) => k.length <= 500 && typeof v === 'string' && v.trim()).slice(0, 1500).map(([k, v]) => [k, clean(v, 500)]));
  textsDB.arr.splice(0, textsDB.arr.length, map);
  await textsDB.save();
  res.json({ ok: true });
});
app.get('/api/site-settings', (_req, res) => res.json(settings));
app.get('/api/banners', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  const now = Date.now();
  res.json(banners.filter(b => bannerLive(b, now)).map(bannerPub));
});
const clickLimiter = rateLimit({ windowMs: 60e3, max: 30, standardHeaders: true, legacyHeaders: false, message: { error: 'تعداد درخواست زیاد است.' } });
app.post('/api/banners/:id/click', clickLimiter, (req, res) => {
  const b = banners.find(x => x.id === req.params.id);
  if (b && bannerLive(b, Date.now())) { b.clicks = (b.clicks || 0) + 1; bannersDB.save().catch(e => console.error('banner click save failed', e)); }
  res.sendStatus(204);
});

// ---------- Operations center: health, analytics, notifications and file audit ----------
const opsEventsFile = path.join(DATA_DIR, 'ops-events.json');
const opsEventsDB = store(opsEventsFile);
const opsEvents = opsEventsDB.arr;
function addOpsEvent(type, title, detail, severity) {
  opsEvents.unshift({ id: rid(), type: clean(type, 32), title: clean(title, 120), detail: clean(detail, 300), severity: ['info', 'warning', 'error', 'success'].includes(severity) ? severity : 'info', at: Date.now() });
  if (opsEvents.length > 500) opsEvents.length = 500;
  opsEventsDB.save().catch(e => console.error('ops event save failed', e));
}

const aiDevops = createAiDevops({ root: ROOT, dataDir: DATA_DIR, secret: SECRET });
app.get('/api/admin/devops/settings', auth, managerOnly, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  res.json(aiDevops.getSettings());
});
app.put('/api/admin/devops/settings', auth, managerOnly, async (req, res) => {
  try { res.setHeader('Cache-Control', 'no-store, private'); res.json(await aiDevops.saveSettings(req.body || {})); }
  catch (error) { res.status(400).json({ error: error.message || 'ذخیره تنظیمات AI ناموفق بود.' }); }
});
app.post('/api/admin/devops/settings/test', auth, managerOnly, async (_req, res) => {
  try { res.json(await aiDevops.testConnection()); }
  catch (error) { res.status(400).json({ error: error.message || 'اتصال AI ناموفق بود.' }); }
});
app.post('/api/admin/devops/repair/generate', auth, managerOnly, async (req, res) => {
  try {
    const result = await aiDevops.generateRepair({ prompt: req.body && req.body.prompt });
    res.status(202).json(result);
  } catch (error) { res.status(400).json({ error: error.message || 'تولید اصلاحیه ناموفق بود.' }); }
});
app.post('/api/admin/devops/repair/discard', auth, managerOnly, async (req, res) => {
  try { res.json(await aiDevops.discardRepair(req.body && req.body.proposalId)); }
  catch (error) { res.status(409).json({ error: error.message || 'رد اصلاحیه ناموفق بود.' }); }
});

app.post('/api/admin/devops/repair/approve', auth, managerOnly, async (req, res) => {
  try {
    const result = await aiDevops.approveRepair(req.body && req.body.proposalId);
    res.json(result);
  } catch (error) { res.status(409).json({ error: error.message || 'انتشار اصلاحیه ناموفق بود.' }); }
});

app.get('/api/admin/devops/status', auth, managerOnly, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  res.json(aiDevops.getStatus());
});
app.get('/api/admin/devops/report', auth, managerOnly, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  res.json({ report: aiDevops.getDiagnosticReport() });
});
app.post('/api/admin/devops/report/clear', auth, managerOnly, async (_req, res) => {
  try {
    const status = await aiDevops.clearHistory();
    res.setHeader('Cache-Control', 'no-store, private');
    res.json({ ok: true, status });
  } catch (error) {
    res.status(409).json({ error: error.message || 'پاک‌سازی گزارش انجام نشد.' });
  }
});
app.post('/api/admin/devops/run', auth, managerOnly, (_req, res) => {
  const result = aiDevops.start();
  if (!result.accepted) return res.status(409).json({ error: 'یک بررسی AI DevOps در حال اجراست.', status: result.status });
  addOpsEvent('ai-devops', 'بررسی هوشمند پروژه آغاز شد', 'اجرای تشخیص در محیط موقت و ایزوله', 'info');
  res.status(202).json(result.status);
});
app.post('/api/admin/devops/stop', auth, managerOnly, (_req, res) => {
  if (!aiDevops.stop()) return res.status(409).json({ error: 'در حال حاضر عملیات فعالی برای توقف وجود ندارد.' });
  res.json({ ok: true, status: aiDevops.getStatus() });
});
app.get('/api/admin/devops/events', auth, managerOnly, (req, res) => {
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders && res.flushHeaders();
  const send = payload => {
    if (!res.writableEnded) res.write('event: update\ndata: ' + JSON.stringify(payload) + '\n\n');
  };
  send({ type: 'snapshot', at: Date.now(), data: aiDevops.getStatus() });
  const unsubscribe = aiDevops.subscribe(send);
  let lastDeploymentSnapshot = '';
  const heartbeat = setInterval(() => {
    if (res.writableEnded) return;
    const status = aiDevops.getStatus();
    const deploymentSnapshot = JSON.stringify({ status: status.status, phase: status.phase, progress: status.progress, proposal: status.proposal && { id: status.proposal.id, status: status.proposal.status }, deployment: status.deployment || null });
    if (deploymentSnapshot !== lastDeploymentSnapshot) {
      lastDeploymentSnapshot = deploymentSnapshot;
      send({ type: 'snapshot', at: Date.now(), data: status });
    } else res.write(': keep-alive\n\n');
  }, 5000);
  res.on('close', () => { clearInterval(heartbeat); unsubscribe(); });
});
app.get('/api/admin/ops/summary', auth, managerOnly, async (_req, res) => {
  let disk = null;
  try {
    const { stdout } = await execFileAsync('df', ['-Pk', ROOT], { timeout: 5000, maxBuffer: 1024 * 1024 });
    const row = stdout.trim().split('\n').slice(-1)[0].trim().split(/\s+/);
    if (row.length >= 6) disk = { totalBytes: Number(row[1]) * 1024, usedBytes: Number(row[2]) * 1024, freeBytes: Number(row[3]) * 1024, usedPercent: Number(String(row[4]).replace('%', '')) };
  } catch (_) {}
  const totalDownloads = apps.reduce((n, a) => n + (Number(a.downloads) || 0), 0);
  const topApps = apps.slice().sort((a, b) => (Number(b.downloads) || 0) - (Number(a.downloads) || 0)).slice(0, 8).map(a => ({ id: a.id, name: a.name, version: a.version || '', downloads: Number(a.downloads) || 0 }));
  const failedJobs = githubJobs.filter(j => j.state === 'failed').slice(0, 10).map(publicGithubJob);
  const activeJobs = githubJobs.filter(j => j.state === 'queued' || j.state === 'running').map(publicGithubJob);
  res.setHeader('Cache-Control', 'no-store, private');
  res.json({
    generatedAt: Date.now(),
    service: { status: 'ok', uptimeSeconds: Math.floor(process.uptime()), node: process.version, pid: process.pid, memory: process.memoryUsage(), load: os.loadavg(), freeMemory: os.freemem(), totalMemory: os.totalmem() },
    disk, catalog: { apps: apps.length, totalDownloads, topApps },
    uploads: { active: sessions.filter(x => x.status === 'uploading').length, partialFiles: fs.readdirSync(PART_DIR).length },
    github: { activeJobs, failedJobs },
    backups: backupAutomation.getStatus()
  });
});
const opsScanDB = store(path.join(DATA_DIR, 'ops-scan-state.json'));
let opsScan = opsScanDB.arr[0] || { id: null, state: 'idle', phase: 'idle', progress: 0, scanned: 0, total: 0, current: '', results: [], startedAt: null, finishedAt: null, message: 'هنوز اسکن اجرا نشده است.' };
let opsScanRunning = false;
if (opsScan.state === 'running' || opsScan.state === 'queued') { opsScan.state = 'failed'; opsScan.phase = 'interrupted'; opsScan.current = ''; opsScan.message = 'سرور هنگام اسکن قبلی متوقف شده بود؛ برای اطمینان اسکن را دوباره اجرا کنید.'; opsScan.finishedAt = Date.now(); }
function publicOpsScan() {
  return { id: opsScan.id, state: opsScan.state, phase: opsScan.phase, progress: opsScan.progress, scanned: opsScan.scanned, total: opsScan.total, current: opsScan.current, results: opsScan.results, startedAt: opsScan.startedAt, finishedAt: opsScan.finishedAt, message: opsScan.message, summary: opsScan.summary || null };
}
async function saveOpsScan() {
  opsScanDB.arr.splice(0, opsScanDB.arr.length, JSON.parse(JSON.stringify(opsScan)));
  await opsScanDB.save();
}
async function runOpsScan() {
  if (opsScanRunning) return;
  opsScanRunning = true;
  const list = apps.slice();
  opsScan.state = 'running'; opsScan.phase = 'preparing'; opsScan.total = list.length;
  opsScan.scanned = 0; opsScan.progress = 0; opsScan.results = []; opsScan.current = '';
  opsScan.message = 'اسکن کامل فایل‌ها روی سرور آغاز شد.';
  try {
    await saveOpsScan();
    for (const appRecord of list) {
      const filename = String(appRecord.file || '');
      opsScan.current = appRecord.name || filename || 'فایل بدون نام';
      opsScan.phase = 'checking-file';
      await saveOpsScan();
      let result;
      try {
        if (!filename || filename !== path.basename(filename) || filename.includes('/') || filename.includes('\\') || filename.includes('\0')) {
          throw new Error('نام یا مسیر فایل ناامن است.');
        }
        const fp = path.resolve(APK_DIR, filename);
        if (!fp.startsWith(path.resolve(APK_DIR) + path.sep)) throw new Error('مسیر فایل خارج از پوشه مجاز است.');
        const st = await fsp.lstat(fp);
        if (!st.isFile() || st.isSymbolicLink()) throw new Error('فایل معمولی نیست یا لینک نمادین است.');
        if (st.size < 1 || st.size > MAX_APK) throw new Error('اندازه فایل خالی یا بیشتر از سقف مجاز است.');
        const ext = String(appRecord.ext || path.extname(filename).slice(1)).toLowerCase();
        if (!ext || ext !== path.extname(filename).slice(1).toLowerCase()) throw new Error('پسوند فایل با نوع ثبت‌شده برنامه مطابقت ندارد.');
        if (!typeOk(ext)) throw new Error('این پسوند در تنظیمات سرور مجاز نیست.');
        const ft = FILE_TYPES[ext];
        if (ft && ft.ok && !ft.ok(await magic(fp))) throw new Error('محتوای واقعی فایل با پسوند آن مطابقت ندارد.');
        opsScan.phase = 'hashing'; await saveOpsScan();
        const digest = await sha256(fp);
        const storedHash = String(appRecord.sha256 || '').replace(/^sha256:/i, '').toLowerCase();
        if (storedHash && !/^[a-f0-9]{64}$/.test(storedHash)) throw new Error('SHA-256 ثبت‌شده در اطلاعات برنامه معتبر نیست.');
        if (storedHash && storedHash !== digest) throw new Error('مغایرت SHA-256: محتوای فایل با هش ثبت‌شده متفاوت است.');
        result = { id: appRecord.id, name: appRecord.name, status: storedHash ? 'ok' : 'warning', message: storedHash ? 'فایل، مسیر، اندازه، نوع محتوا و SHA-256 تأیید شدند.' : 'فایل و نوع آن سالم است؛ هش SHA-256 قبلی در اطلاعات برنامه ثبت نشده بود.', size: st.size, sha256: digest, storedHash: !!storedHash };
      } catch (error) {
        result = { id: appRecord.id, name: appRecord.name, status: 'error', message: String(error.message || 'بررسی فایل ناموفق بود.').slice(0, 220) };
        addOpsEvent('file-scan', 'مشکل در بررسی فایل: ' + (appRecord.name || ''), result.message, 'warning');
      }
      opsScan.results.push(result);
      opsScan.scanned += 1;
      opsScan.progress = opsScan.total ? Math.floor(opsScan.scanned / opsScan.total * 100) : 100;
      opsScan.phase = 'checking-file';
      opsScan.message = 'بررسی ' + opsScan.scanned + ' از ' + opsScan.total + ' فایل کامل شد.';
      await saveOpsScan();
    }
    const summary = { total: opsScan.total, ok: opsScan.results.filter(x => x.status === 'ok').length, warning: opsScan.results.filter(x => x.status === 'warning').length, error: opsScan.results.filter(x => x.status === 'error').length };
    opsScan.summary = summary; opsScan.state = 'completed'; opsScan.phase = 'complete'; opsScan.progress = 100;
    opsScan.current = ''; opsScan.message = 'اسکن کامل شد.'; opsScan.finishedAt = Date.now();
    addOpsEvent('security-scan', 'بررسی سلامت فایل‌ها انجام شد', summary.ok + ' سالم، ' + summary.warning + ' هشدار، ' + summary.error + ' خطا', summary.error ? 'warning' : summary.warning ? 'warning' : 'success');
    await saveOpsScan();
  } catch (error) {
    opsScan.state = 'failed'; opsScan.phase = 'failed'; opsScan.current = ''; opsScan.message = String(error.message || 'خطای اسکن').slice(0, 200); opsScan.finishedAt = Date.now();
    await saveOpsScan().catch(e => console.error('scan status save failed', e));
  } finally { opsScanRunning = false; }
}
app.post('/api/admin/ops/scan', auth, managerOnly, async (_req, res) => {
  // Claim the queue before the first asynchronous write, including concurrent clicks.
  if (opsScanRunning || opsScan.state === 'queued') return res.status(202).json(publicOpsScan());
  opsScan = { id: rid(), state: 'queued', phase: 'queued', progress: 0, scanned: 0, total: apps.length, current: '', results: [], startedAt: Date.now(), finishedAt: null, message: 'اسکن در صف اجرا قرار گرفت.' };
  try {
    await saveOpsScan();
  } catch (error) {
    console.error('scan queue save failed', error);
    opsScan.state = 'failed'; opsScan.phase = 'failed'; opsScan.finishedAt = Date.now();
    opsScan.message = 'ذخیره وضعیت اسکن ناموفق بود.';
    return res.status(500).json({ error: opsScan.message });
  }
  res.status(202).json(publicOpsScan());
  setImmediate(() => runOpsScan());
});
app.get('/api/admin/ops/scan', auth, managerOnly, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  res.json(publicOpsScan());
});

app.get('/api/admin/ops/notifications', auth, managerOnly, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  res.json({ items: opsEvents.slice(0, 100), unread: opsEvents.filter(x => !x.readAt).length });
});
app.post('/api/admin/ops/notifications/read', auth, managerOnly, async (_req, res) => {
  const now = Date.now();
  opsEvents.forEach(x => { if (!x.readAt) x.readAt = now; });
  await opsEventsDB.save();
  res.json({ ok: true, readAt: now });
});

app.get('/api/apps', (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.json(apps.slice().sort((a, b) => b.createdAt - a.createdAt).map(pub));
});
app.get('/preview/:id', (req, res) => {
  const a = apps.find(x => x.id === req.params.id);
  if (!a || !previewable(a)) return res.sendStatus(404);
  const fp = path.join(APK_DIR, a.file);
  if (!fs.existsSync(fp)) return res.sendStatus(404);
  res.setHeader('Content-Type', PREVIEW_MIME[a.ext]);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.sendFile(fp, err => { if (err && !res.headersSent) res.sendStatus(404); });
});
app.get('/icon/:id', (req, res) => {
  const a = apps.find(x => x.id === req.params.id);
  if (!a || !a.icon) return res.sendStatus(404);
  const iconPath = path.join(ICON_DIR, a.icon);
  if (!fs.existsSync(iconPath)) return res.sendStatus(404);
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(iconPath, err => { if (err && !res.headersSent) res.sendStatus(404); });
});
app.get('/download/:id', (req, res) => {
  const a = apps.find(x => x.id === req.params.id);
  if (!a) return res.status(404).send('Not found');
  if (a.pw && !checkDl(a, req.query.t)) return res.status(401).send('این فایل رمز دارد. از صفحه‌ی اصلی سایت رمز را وارد کنید.');
  const filePath = path.join(APK_DIR, a.file);
  if (!fs.existsSync(filePath)) return res.status(404).send('فایل روی سرور پیدا نشد.');
  const rg = req.headers.range;
  if (req.method === 'GET' && (!rg || /^bytes=0-/.test(rg))) { a.downloads = (a.downloads || 0) + 1; appsDB.save().catch(e => console.error('download counter save failed', e)); }
  const ext = a.ext || 'apk';
  const fname = ((a.name + (a.version ? '-' + a.version : '')).replace(/[^\p{L}\p{N}._-]+/gu, '_') || a.id) + '.' + ext;
  res.setHeader('Content-Type', (FILE_TYPES[ext] && FILE_TYPES[ext].mime) || 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.download(filePath, fname, err => {
    if (err && !res.headersSent) res.status(404).send('خطا در ارسال فایل.');
  });
});

// باز کردن قفل فایل رمزدار
const unlockLimiter = rateLimit({ windowMs: 15 * 60e3, max: 15, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false, message: { error: 'تلاش بیش از حد. بعداً دوباره امتحان کنید.' } });
app.post('/api/files/:id/unlock', unlockLimiter, async (req, res) => {
  const a = apps.find(x => x.id === req.params.id);
  if (!a) return res.sendStatus(404);
  if (!a.pw) return res.json({ url: '/download/' + a.id });
  const pw = req.body && typeof req.body.password === 'string' ? req.body.password.slice(0, 200) : '';
  if (!(await bcrypt.compare(pw, a.pw))) return res.status(401).json({ error: 'رمز اشتباه است.' });
  res.json({ url: '/download/' + a.id + '?t=' + encodeURIComponent(makeDl(a)) });
});

// --- ورود / خروج ---
let managerSetupInProgress = false;
const setupLimiter = rateLimit({ windowMs: 15 * 60e3, max: 5, standardHeaders: true, legacyHeaders: false, message: { error: 'تلاش بیش از حد. کمی بعد دوباره امتحان کنید.' } });
app.get('/api/admin/setup-status', (_req, res) => {
  const setupRequired = !usersFileExistedAtStartup && users.length === 0;
  res.setHeader('Cache-Control', 'no-store');
  res.json({ setupRequired });
});
app.post('/api/admin/setup-manager', setupLimiter, async (req, res) => {
  if (usersFileExistedAtStartup || users.length > 0 || managerSetupInProgress) return res.status(409).json({ error: 'حساب مدیر قبلاً ساخته شده است؛ امکان ساخت دوباره وجود ندارد.' });
  const { username, password } = req.body || {};
  if (!validUser(username)) return res.status(400).json({ error: 'نام کاربری باید ۳ تا ۳۲ کاراکتر انگلیسی، عدد یا . _ - باشد.' });
  if (!validPass(password)) return res.status(400).json({ error: 'رمز عبور باید حداقل ۸ کاراکتر و حداکثر ۷۲ بایت باشد.' });
  managerSetupInProgress = true;
  try {
    if (nameTaken(username)) return res.status(409).json({ error: 'این نام کاربری قبلاً استفاده شده است.' });
    const manager = { id: rid(), username, hash: await bcrypt.hash(password, 12), role: 'manager', ver: 1, createdAt: Date.now() };
    users.push(manager);
    try { await usersDB.save(); } catch (error) { users.splice(users.indexOf(manager), 1); throw error; }
    setCookie(res, manager);
    res.status(201).json({ ok: true });
  } finally { managerSetupInProgress = false; }
});
const loginLimiter = rateLimit({ windowMs: 15 * 60e3, max: 10, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false, message: { error: 'تلاش بیش از حد. بعداً دوباره امتحان کنید.' } });
app.post('/api/admin/login', loginLimiter, async (req, res) => {
  res.on('finish', () => { if (res.statusCode === 401) console.warn(new Date().toISOString(), 'failed login from', req.ip); });
  const { username, password } = req.body || {};
  const u = typeof username === 'string' ? users.find(x => x.username.toLowerCase() === username.toLowerCase()) : null;
  const ok = await bcrypt.compare(typeof password === 'string' ? password.slice(0, 200) : '', u ? u.hash : DUMMY_HASH);
  if (!u || !ok) return res.status(401).json({ error: 'نام کاربری یا رمز اشتباه است.' });
  setCookie(res, u); res.json({ ok: true });
});
app.post('/api/admin/logout', async (req, res) => {
  const u = readToken(getCookie(req, 'adm'));
  if (u) { u.ver++; await usersDB.save(); }
  res.clearCookie('adm', { path: '/' }); res.json({ ok: true }); });
app.get('/api/admin/config', auth, (_req, res) => res.json({ exts: Object.keys(FILE_TYPES), all: ALLOW_ALL, maxBytes: MAX_APK }));
app.get('/api/admin/me', auth, (req, res) => res.json(userPub(req.user)));

app.put('/api/admin/media/:id', auth, needAny('upload', 'look', 'ads'), async (req, res) => {
  const p = mediaPath(req.params.id);
  if (!p) { req.resume(); return res.status(400).json({ error: 'bad id' }); }
  try {
    const data = await readBody(req, 512 * 1024);
    const size = await fsp.stat(p).then(s => s.size, () => 0);
    if (Number(req.query.offset) !== size) return res.status(409).json({ size });
    if (size + data.length > 15 * 1024 * 1024) return res.status(413).json({ error: 'حجم فایل حداکثر ۱۵ مگابایت است.' });
    if (!size && (await fsp.readdir(MEDIA_TMP)).length >= 20) return res.status(429).json({ error: 'آپلودهای موقت زیاد است؛ بعداً دوباره امتحان کنید.' });
    await fsp.appendFile(p, data);
    res.json({ size: size + data.length });
  } catch (_) { if (!res.headersSent) res.status(400).json({ error: 'آپلود این بخش انجام نشد.' }); }
});
app.delete('/api/admin/media/:id', auth, needAny('upload', 'look', 'ads'), async (req, res) => {
  const p = mediaPath(req.params.id);
  if (p) await fsp.unlink(p).catch(() => {});
  res.json({ ok: true });
});

app.post('/api/admin/wallpaper', auth, need('look'), (req, res) => handleImageUpload(req, res, WALLPAPER_DIR, '/wallpapers/', 'wallpaper'));
app.post('/api/admin/ad-image', auth, need('ads'), (req, res) => handleImageUpload(req, res, ADS_DIR, '/ads/', 'adImage'));

// کتابخانه‌ی لوگو: همه‌ی لوگوهای آپلودشده نگه داشته می‌شوند
const LOGO_NAME = /^[a-f0-9]{24}\.(jpg|png|webp|gif)$/;
app.get('/api/admin/logos', auth, needAny('look', 'panel'), async (_req, res) => {
  const names = (await fsp.readdir(LOGO_DIR)).filter(f => LOGO_NAME.test(f));
  const items = await Promise.all(names.map(async f => ({ url: '/logos/' + f, at: (await fsp.stat(path.join(LOGO_DIR, f))).mtimeMs })));
  res.json(items.sort((a, b) => b.at - a.at).map(x => x.url));
});
app.delete('/api/admin/logos/:name', auth, need('look'), async (req, res) => {
  const name = req.params.name;
  if (!LOGO_NAME.test(name)) return res.sendStatus(404);
  if ([settings.logoImage, settings.panelLogoImage].includes('/logos/' + name)) return res.status(409).json({ error: 'این لوگو الان روی سایت است؛ اول لوگوی دیگری را ذخیره کن.' });
  await rm(path.join(LOGO_DIR, name));
  res.json({ ok: true });
});
app.post('/api/admin/logo', auth, needAny('look', 'panel'), (req, res) => handleImageUpload(req, res, LOGO_DIR, '/logos/', 'logoImage'));

app.get('/api/admin/settings', auth, needAny(...SET_PERMS), (_req, res) => res.json(settings));
app.put('/api/admin/settings', auth, needAny(...SET_PERMS), async (req, res) => {
  const checked = safeSettings(allowedSettings(req.user, req.body), true);
  if (checked.error) return res.status(400).json({ error: checked.error });
  Object.assign(settings, checked.data);
  settingsDB.arr.splice(0, settingsDB.arr.length, settings);
  await settingsDB.save();
  res.json(settings);
});
app.post('/api/admin/settings/reset', auth, (req, res, next) => SET_PERMS.every(k => can(req.user, k)) ? next() : res.status(403).json({ error: 'برای بازگردانی همه‌ی تنظیمات دسترسی کامل لازم است.' }), async (_req, res) => {
  Object.assign(settings, DEFAULT_SETTINGS);
  settingsDB.arr.splice(0, settingsDB.arr.length, { ...DEFAULT_SETTINGS });
  await settingsDB.save();
  res.json(settings);
});

// --- فونت‌ها (فقط مدیر) ---
app.get('/api/admin/fonts', auth, needAny(...SET_PERMS), (_req, res) => res.json(fonts.map(fontPub)));
app.post('/api/admin/fonts', auth, need('look'), async (req, res) => {
  if (fonts.length >= MAX_FONTS) { req.resume(); return res.status(400).json({ error: 'حداکثر ' + MAX_FONTS + ' فونت می‌توان آپلود کرد. چند فونت را حذف کنید.' }); }
  const name = clean(req.query.name, 60);
  if (!name) { req.resume(); return res.status(400).json({ error: 'نام فونت را وارد کنید.' }); }
  let buf;
  try { buf = await readBody(req, MAX_FONT_BYTES); }
  catch (_) { if (!res.headersSent) res.status(400).json({ error: 'حجم فونت بیشتر از ۸ مگابایت است یا آپلود ناقص ماند.' }); return; }
  const k = fontKind(buf);
  if (!k) return res.status(400).json({ error: 'فایل فونت معتبر نیست؛ فقط WOFF2، WOFF، TTF یا OTF.' });
  try {
    const id = rid(), file = id + '.' + k.ext;
    await fsp.writeFile(path.join(FONTS_DIR, file), buf);
    const rec = { id, name, file, ext: k.ext, fmt: k.fmt, variable: k.variable, size: buf.length, createdAt: Date.now() };
    fonts.push(rec); await fontsDB.save();
    res.json(fontPub(rec));
  } catch (e) { console.error(e); res.status(500).json({ error: 'خطا در ذخیره‌ی فونت روی سرور.' }); }
});
app.delete('/api/admin/fonts/:id', auth, need('look'), async (req, res) => {
  const i = fonts.findIndex(x => x.id === req.params.id);
  if (i < 0) return res.sendStatus(404);
  const [f] = fonts.splice(i, 1);
  await rm(path.join(FONTS_DIR, f.file));
  if (settings.font === 'custom:' + f.id) { settings.font = DEFAULT_SETTINGS.font; settingsDB.arr.splice(0, settingsDB.arr.length, settings); await settingsDB.save(); }
  await fontsDB.save();
  res.json({ ok: true, settings });
});

// --- بنرهای تبلیغاتی (فقط مدیر) ---
app.post('/api/admin/banner-image', auth, need('ads'), (req, res) => handleImageUpload(req, res, ADS_DIR, '/ads/', 'image'));
app.get('/api/admin/banners', auth, need('ads'), (_req, res) => res.json(banners));
app.post('/api/admin/banners', auth, need('ads'), async (req, res) => {
  if (banners.length >= MAX_BANNERS) return res.status(400).json({ error: 'حداکثر ' + MAX_BANNERS + ' بنر می‌توان ساخت. چند بنر قدیمی را حذف کنید.' });
  const c = cleanBanner(req.body);
  if (c.error) return res.status(400).json({ error: c.error });
  const now = Date.now();
  const b = { id: rid(), ...c.data, clicks: 0, createdAt: now, updatedAt: now };
  banners.push(b); await bannersDB.save();
  res.json(b);
});
app.put('/api/admin/banners/:id', auth, need('ads'), async (req, res) => {
  const b = banners.find(x => x.id === req.params.id);
  if (!b) return res.sendStatus(404);
  const c = cleanBanner(req.body, b);
  if (c.error) return res.status(400).json({ error: c.error });
  Object.assign(b, c.data, { updatedAt: Date.now() });
  await bannersDB.save();
  res.json(b);
});
app.post('/api/admin/banners/:id/move', auth, need('ads'), async (req, res) => {
  const i = banners.findIndex(x => x.id === req.params.id);
  if (i < 0) return res.sendStatus(404);
  const dir = req.body && req.body.dir === 'up' ? -1 : req.body && req.body.dir === 'down' ? 1 : 0;
  if (!dir) return res.status(400).json({ error: 'جهت جابه‌جایی نامعتبر است.' });
  let j = i + dir;
  while (j >= 0 && j < banners.length && banners[j].placement !== banners[i].placement) j += dir;
  if (j >= 0 && j < banners.length) { const t = banners[i]; banners[i] = banners[j]; banners[j] = t; await bannersDB.save(); }
  res.json(banners);
});
app.delete('/api/admin/banners/:id', auth, need('ads'), async (req, res) => {
  const i = banners.findIndex(x => x.id === req.params.id);
  if (i < 0) return res.sendStatus(404);
  banners.splice(i, 1); await bannersDB.save();
  res.json({ ok: true });
});

// --- کاربران (فقط مدیر) ---
app.get('/api/admin/users', auth, need('users'), (_req, res) => res.json(users.map(userPub)));
app.post('/api/admin/users', auth, need('users'), async (req, res) => {
  const body = req.body || {};
  const { username, password } = body;
  if (!validUser(username)) return res.status(400).json({ error: 'نام کاربری: ۳ تا ۳۲ کاراکتر انگلیسی/عدد/._-' });
  if (!validPass(password)) return res.status(400).json({ error: 'رمز عبور باید حداقل ۸ کاراکتر و حداکثر ۷۲ بایت باشد.' });
  if (nameTaken(username)) return res.status(409).json({ error: 'این نام کاربری قبلاً استفاده شده است.' });
  const u = { id: rid(), username, hash: await bcrypt.hash(password, 12), role: 'deputy', perms: grant(req.user, body.perms || DEF_PERMS), ver: 1, createdAt: Date.now() };
  users.push(u); await usersDB.save(); res.json(userPub(u));
});
app.put('/api/admin/users/:id', auth, need('users'), async (req, res) => {
  const t = users.find(x => x.id === req.params.id);
  if (!t) return res.sendStatus(404);
  if (!mayManage(req.user, t)) return res.status(403).json({ error: 'اجازه‌ی تغییر این حساب را ندارید.' });
  const { username, password, perms } = req.body || {};
  let changed = false, permsChanged = false;
  if (username !== undefined && username !== t.username) {
    if (!validUser(username)) return res.status(400).json({ error: 'نام کاربری: ۳ تا ۳۲ کاراکتر انگلیسی/عدد/._-' });
    if (nameTaken(username, t.id)) return res.status(409).json({ error: 'این نام کاربری قبلاً استفاده شده است.' });
    t.username = username; changed = true;
  }
  if (password) {
    if (!validPass(password)) return res.status(400).json({ error: 'رمز عبور باید حداقل ۸ کاراکتر و حداکثر ۷۲ بایت باشد.' });
    t.hash = await bcrypt.hash(password, 12); changed = true;
  }
  if (perms !== undefined) {
    if (t.role !== 'deputy') return res.status(400).json({ error: 'مدیر همیشه همه‌ی دسترسی‌ها را دارد.' });
    t.perms = grant(req.user, perms); permsChanged = true;
  }
  if (changed) t.ver++;
  if (changed || permsChanged) await usersDB.save();
  if (changed && t.id === req.user.id) setCookie(res, t);
  res.json(userPub(t));
});
app.delete('/api/admin/users/:id', auth, need('users'), async (req, res) => {
  const i = users.findIndex(x => x.id === req.params.id);
  if (i < 0) return res.sendStatus(404);
  if (users[i].role === 'manager') return res.status(400).json({ error: 'مدیر اصلی قابل حذف نیست.' });
  if (!mayManage(req.user, users[i])) return res.status(403).json({ error: 'اجازه‌ی حذف این حساب را ندارید.' });
  users.splice(i, 1); await usersDB.save(); res.json({ ok: true });
});

function cleanGithubSource(input) {
  if (!input || typeof input !== 'object') return null;
  const repo = githubAppUpdater.parseGitHubRepo(input.repo);
  const assetPattern = String(input.assetPattern || '').trim();
  if (assetPattern.length > 100 || /[\\/]/.test(assetPattern)) throw new Error('الگوی نام فایل حداکثر ۱۰۰ نویسه و بدون مسیر باشد.');
  const channel = input.channel === 'beta' ? 'beta' : 'stable';
  return { repo: 'https://github.com/' + repo.fullName, assetPattern, channel, autoUpdate: input.autoUpdate !== false };
}

// --- آپلود تکه‌ای ---
const AUTO_ICON_EXT = ['apk', 'exe'];
const partPath = id => path.join(PART_DIR, id + '.part');
const iconPart = s => path.join(PART_DIR, s.id + '.icon' + s.icon);
const received = id => { try { return fs.statSync(partPath(id)).size; } catch (_) { return 0; } };
const busy = new Set();
const sessPub = s => ({ id: s.id, name: s.name, version: s.version, filename: s.filename, total: s.total, received: received(s.id), owner: s.ownerName, createdAt: s.createdAt, replace: !!s.replaceId, replaceId: s.replaceId || null });
function getSess(req, res) {
  const s = sessions.find(x => x.id === req.params.id);
  if (!s || (s.owner !== req.user.id && req.user.role !== 'manager')) { res.status(404).json({ error: 'آپلود پیدا نشد.' }); return null; }
  return s;
}
async function dropSession(s) {
  const i = sessions.indexOf(s); if (i > -1) sessions.splice(i, 1);
  await rm(partPath(s.id)); if (s.icon) await rm(iconPart(s));
  await sessDB.save();
}

app.get('/api/admin/uploads', auth, need('upload'), (req, res) =>
  res.json(sessions.filter(s => s.owner === req.user.id || req.user.role === 'manager').map(sessPub)));

app.post('/api/admin/uploads', auth, need('upload'), async (req, res) => {
  const b = req.body || {};
  const name = clean(b.name, 80), version = clean(b.version, 30), filename = clean(b.filename, 200), total = Number(b.total);
  if (!name) return res.status(400).json({ error: 'نام الزامی است.' });
  if (!typeOk(extOf(filename))) return res.status(400).json({ error: ALLOW_ALL ? 'فایل باید پسوند معتبر داشته باشد (مثلاً .zip).' : 'این نوع فایل مجاز نیست. مجاز: ' + Object.keys(FILE_TYPES).join(', ') });
  if (!Number.isInteger(total) || total < 1) return res.status(400).json({ error: 'حجم فایل نامعتبر است.' });
  if (total > MAX_APK) return res.status(413).json({ error: 'حجم فایل بیشتر از حد مجاز است.' });
  if (sessions.length >= 30) return res.status(429).json({ error: 'آپلودهای نیمه‌تمام زیاد است؛ چند مورد را لغو کنید.' });
  let replaceId = null;
  if (b.replaceId !== undefined && b.replaceId !== null && b.replaceId !== '') {
    if (!can(req.user, 'edit')) return res.status(403).json({ error: 'مدیر دسترسی ویرایش را به شما نداده است.' });
    const target = apps.find(x => x.id === b.replaceId);
    if (!target) return res.status(404).json({ error: 'فایلی که می‌خواهید جایگزین کنید پیدا نشد.' });
    if (appReplacementLocks.has(target.id)) return res.status(409).json({ error: 'این برنامه در حال به‌روزرسانی است؛ کمی بعد دوباره تلاش کنید.' });
    if (sessions.some(x => x.replaceId === target.id)) return res.status(409).json({ error: 'برای این فایل یک جایگزینی نیمه‌تمام وجود دارد. اول آن را ادامه دهید یا لغو کنید.' });
    replaceId = target.id;
  }
  let githubSource = null;
  if (b.githubSource && req.user.role !== 'manager') return res.status(403).json({ error: 'تنظیم منبع GitHub فقط برای مدیر اصلی مجاز است.' });
  if (b.githubSource) { try { githubSource = cleanGithubSource(b.githubSource); } catch (error) { return res.status(400).json({ error: error.message }); } }
  const wantPw = !replaceId && typeof b.password === 'string' && b.password !== '' ? b.password : null;
  if (wantPw) {
    if (!can(req.user, 'password')) return res.status(403).json({ error: 'مدیر دسترسی گذاشتن رمز را به شما نداده است.' });
    if (!validFilePw(wantPw)) return res.status(400).json({ error: 'رمز دانلود باید حداقل ۴ کاراکتر و حداکثر ۷۲ بایت باشد.' });
  }
  const s = { id: rid(), owner: req.user.id, ownerName: req.user.username, name, version, desc: cleanMultiline(b.desc, 1000), filename, total, icon: null, pwHash: wantPw ? await bcrypt.hash(wantPw, 10) : null, replaceId, createdAt: Date.now(), githubSource };
  await fsp.writeFile(partPath(s.id), '');
  sessions.push(s); await sessDB.save();
  res.json({ id: s.id, offset: 0 });
});

app.get('/api/admin/uploads/:id', auth, need('upload'), (req, res) => { const s = getSess(req, res); if (s) res.json(sessPub(s)); });

app.put('/api/admin/uploads/:id/chunk', auth, need('upload'), (req, res) => {
  const s = getSess(req, res); if (!s) return req.resume();
  const cur = received(s.id), offset = Number(req.query.offset), len = Number(req.headers['content-length']);
  const reject = (code, body) => { res.status(code).json(body); req.resume(); };
  if (busy.has(s.id)) return reject(409, { error: 'busy' });
  if (!Number.isInteger(offset) || offset !== cur) return reject(409, { error: 'offset', offset: cur });
  if (!Number.isInteger(len) || len <= 0 || len > CHUNK_MAX || cur + len > s.total) return reject(400, { error: 'اندازه‌ی تکه نامعتبر است.' });
  busy.add(s.id);
  const bufs = []; let n = 0, finished = false;
  const release = () => busy.delete(s.id);
  req.on('data', d => { n += d.length; if (n > len) { release(); req.destroy(); } else bufs.push(d); });
  req.on('error', release);
  req.on('close', () => { if (!finished) release(); });
  req.on('end', async () => {
    finished = true;
    try {
      if (n !== len) { release(); return res.status(400).json({ error: 'تکه ناقص بود.' }); }
      await fsp.appendFile(partPath(s.id), Buffer.concat(bufs));
      release(); res.json({ offset: cur + len });
    } catch (e) { release(); console.error(e); res.status(500).json({ error: 'خطای نوشتن روی دیسک.' }); }
  });
});

app.put('/api/admin/uploads/:id/icon', auth, need('upload'), async (req, res) => {
  const s = getSess(req, res); if (!s) return req.resume();
  try {
    const buf = await readBody(req, 2 * 1024 * 1024);
    const ext = imgExt(buf);
    if (!ext) return res.status(400).json({ error: 'آیکون باید png/jpg/webp و حداکثر ۲ مگابایت باشد.' });
    if (s.icon) await rm(iconPart(s));
    s.icon = ext; await fsp.writeFile(iconPart(s), buf); await sessDB.save();
    res.json({ ok: true });
  } catch (_) { if (!res.headersSent) res.status(400).json({ error: 'آیکون باید png/jpg/webp و حداکثر ۲ مگابایت باشد.' }); }
});

app.post('/api/admin/uploads/:id/finish', auth, need('upload'), async (req, res) => {
  const s = getSess(req, res); if (!s) return;
  if (busy.has(s.id)) return res.status(409).json({ error: 'در حال پردازش است.' });
  busy.add(s.id);
  try {
    if (received(s.id) !== s.total) return res.status(400).json({ error: 'آپلود هنوز کامل نشده است.' });
    const target = s.replaceId ? apps.find(x => x.id === s.replaceId) : null;
    if (target && appReplacementLocks.has(target.id)) return res.status(409).json({ error: 'این برنامه در حال به‌روزرسانی است؛ آپلود نیمه‌تمام حفظ شد.' });
    if (s.replaceId && !target) { await dropSession(s); return res.status(404).json({ error: 'فایلی که می‌خواستید جایگزین کنید دیگر وجود ندارد؛ آپلود لغو شد.' }); }
    const ext = extOf(s.filename), ft = FILE_TYPES[ext] || (typeOk(ext) ? {} : null);
    if (!ft) { await dropSession(s); return res.status(400).json({ error: 'نوع فایل مجاز نیست.' }); }
    if (ft.ok && !ft.ok(await magic(partPath(s.id)))) { await dropSession(s); return res.status(400).json({ error: 'محتوای فایل با پسوند .' + ext + ' نمی‌خواند؛ آپلود لغو شد.' }); }
    const hash = await sha256(partPath(s.id));
    await fsp.rename(partPath(s.id), path.join(APK_DIR, s.id + '.' + ext));
    let iconName = null, iconBg = null;
    if (s.icon) {
      iconName = s.id + s.icon; await fsp.rename(iconPart(s), path.join(ICON_DIR, iconName));
    } else if (AUTO_ICON_EXT.includes(ext)) {
      const ic = await extractIcon(path.join(APK_DIR, s.id + '.' + ext), ext);
      if (ic) { iconName = s.id + ic.ext; iconBg = ic.bg || null; await fsp.writeFile(path.join(ICON_DIR, iconName), ic.buf); }
    }
    if (target) {
      const oldFile = target.file, oldIcon = target.icon;
      Object.assign(target, { name: s.name, version: s.version, desc: s.desc, file: s.id + '.' + ext, ext, size: s.total, sha256: hash, iconTried: true, updatedAt: Date.now() });
      if (iconName) { target.icon = iconName; target.iconBg = iconBg; }
      const si = sessions.indexOf(s); if (si > -1) sessions.splice(si, 1);
      await Promise.all([appsDB.save(), sessDB.save()]);
      if (oldFile && oldFile !== target.file) await rm(path.join(APK_DIR, oldFile));
      if (iconName && oldIcon && oldIcon !== iconName) await rm(path.join(ICON_DIR, oldIcon));
      return res.json(pub(target));
    }
    const rec = { id: s.id, name: s.name, version: s.version, desc: s.desc, file: s.id + '.' + ext, ext, icon: iconName, iconBg, iconTried: true, size: s.total, sha256: hash, downloads: 0, createdAt: Date.now(), by: s.ownerName, pw: s.pwHash || null, pwv: 1, ...(s.githubSource ? { githubSource: s.githubSource } : {}) };
    apps.push(rec);
    const idx = sessions.indexOf(s);
    if (idx > -1) sessions.splice(idx, 1);
    await Promise.all([appsDB.save(), sessDB.save()]);
    res.json(pub(rec));
  } catch (e) { console.error(e); res.status(500).json({ error: 'خطای سرور.' }); }
  finally { busy.delete(s.id); }
});


// --- به‌روزرسانی خودکار برنامه‌های متصل به GitHub ---
const appReplacementLocks = new Set();
async function replaceAppFromGithubUnlocked(appRecord, downloadedPath, version, asset, metadata = {}) {
  const current = apps.find(item => item.id === appRecord.id);
  if (!current || current !== appRecord) throw new Error('برنامه هنگام به‌روزرسانی تغییر کرده یا حذف شده است.');
  if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning()) throw new Error('به دلیل اجرای بکاپ یا بازیابی، به‌روزرسانی خودکار موقتاً متوقف شد.');
  if (sessions.some(session => session.replaceId === current.id)) throw new Error('برای این برنامه یک جایگزینی دستی نیمه‌تمام وجود دارد؛ ابتدا آن را تعیین تکلیف کن.');
  const ext = String(current.ext || '').toLowerCase();
  const ft = FILE_TYPES[ext] || (typeOk(ext) ? {} : null);
  if (!ft) throw new Error('نوع فایل برنامه دیگر مجاز نیست.');
  const stat = await fsp.stat(downloadedPath);
  if (!stat.isFile() || stat.size < 1 || stat.size > MAX_APK) throw new Error('اندازه فایل دریافتی معتبر نیست.');
  if (ft.ok && !ft.ok(await magic(downloadedPath))) throw new Error('محتوای فایل با پسوند برنامه مطابقت ندارد.');
  const hash = await sha256(downloadedPath);
  if (asset.digest && (!/^sha256:[a-f0-9]{64}$/i.test(String(asset.digest)) || hash !== String(asset.digest).replace(/^sha256:/i, '').toLowerCase())) throw new Error('تأیید SHA-256 فایل پیش از نصب ناموفق بود.');
  if (ext === 'apk') {
    const currentAbis = await githubAppUpdater.inspectApkAbis(path.join(APK_DIR, current.file));
    const incomingAbis = await githubAppUpdater.inspectApkAbis(downloadedPath);
    if (!githubAppUpdater.sameAbiSet(currentAbis, incomingAbis)) throw new Error('معماری APK جدید با نسخه فعلی مطابقت ندارد؛ جایگزینی لغو شد.');
  }
  const oldFile = current.file, oldIcon = current.icon;
  if (!oldFile) throw new Error('فایل فعلی برای جایگزینی پیدا نشد.');
  const oldPath = path.join(APK_DIR, oldFile);
  await fsp.access(oldPath);
  const newId = rid(), newFile = newId + '.' + ext, newPath = path.join(APK_DIR, newFile);
  let newIcon = null, newIconBg = null;
  const before = Object.assign({}, current);
  try {
    await fsp.copyFile(downloadedPath, newPath, fs.constants.COPYFILE_EXCL);
    if (AUTO_ICON_EXT.includes(ext)) {
      const icon = await extractIcon(newPath, ext);
      if (icon) {
        newIcon = newId + icon.ext;
        newIconBg = icon.bg || null;
        await fsp.writeFile(path.join(ICON_DIR, newIcon), icon.buf, { flag: 'wx', mode: 0o600 });
      }
    }
    Object.assign(current, { file: newFile, version, size: stat.size, sha256: hash, updatedAt: Date.now(), ...(metadata.name ? { name: metadata.name } : {}), ...(metadata.desc !== undefined ? { desc: metadata.desc } : {}), ...(asset.digest ? { githubLastUpdatedAt: new Date().toISOString(), githubLastError: '' } : { remoteLastUpdatedAt: new Date().toISOString() }) });
    if (newIcon) { current.icon = newIcon; current.iconBg = newIconBg; }
    await appsDB.save();
  } catch (error) {
    Object.keys(current).forEach(key => delete current[key]);
    Object.assign(current, before);
    await appsDB.save().catch(() => {});
    await rm(newPath);
    if (newIcon) await rm(path.join(ICON_DIR, newIcon));
    throw error;
  }
  await rm(oldPath);
  if (newIcon && oldIcon && oldIcon !== newIcon) await rm(path.join(ICON_DIR, oldIcon));
  console.log('GitHub app updated:', current.name, before.version, '->', version, '(no GitHub app backup created)');
}
async function replaceAppFromGithub(appRecord, downloadedPath, version, asset, metadata = {}) {
  const id = appRecord && appRecord.id;
  if (!id) throw new Error('شناسه برنامه برای جایگزینی معتبر نیست.');
  if (appReplacementLocks.has(id)) throw new Error('برای این برنامه یک عملیات جایگزینی دیگر در حال اجراست.');
  appReplacementLocks.add(id);
  try { return await replaceAppFromGithubUnlocked(appRecord, downloadedPath, version, asset, metadata); }
  finally { appReplacementLocks.delete(id); }
}

const SMART_UPDATE_SETTINGS_FILE = path.join(DATA_DIR, 'smart-update-settings.json');
const SMART_UPDATE_GITHUB_TOKEN_FILE = path.join(DATA_DIR, 'smart-update-github-token.json');
function readSmartUpdateGithubToken(){try{const d=JSON.parse(fs.readFileSync(SMART_UPDATE_GITHUB_TOKEN_FILE,'utf8'));return typeof d.token==='string'?d.token:'';}catch(_){return '';}}
async function writeSmartUpdateGithubToken(token){const temp=SMART_UPDATE_GITHUB_TOKEN_FILE+'.tmp-'+process.pid;await fsp.writeFile(temp,JSON.stringify({token,updatedAt:new Date().toISOString()}),{mode:0o600,flag:'wx'});await fsp.rename(temp,SMART_UPDATE_GITHUB_TOKEN_FILE);await fsp.chmod(SMART_UPDATE_GITHUB_TOKEN_FILE,0o600).catch(()=>{});}
const SMART_UPDATE_DEFAULTS = { enabled: true, mode: 'hybrid', intervalMinutes: 60, channel: 'stable', maxConcurrent: 1, retryLimit: 2, startupScan: true, cleanupEnabled: true, cleanupIntervalSeconds: 21600, tempRetentionSeconds: 21600 };
const smartUpdateSettingsDB = store(SMART_UPDATE_SETTINGS_FILE);
function normalizeSmartUpdateSettings(input) {
  const value = input && typeof input === 'object' ? input : {};
  const allowedIntervals = [15, 30, 60, 180, 360, 720, 1440, 10080];
  const interval = Number(value.intervalMinutes);
  return {
    enabled: value.enabled !== false,
    mode: ['manual', 'hybrid', 'auto'].includes(value.mode) ? value.mode : SMART_UPDATE_DEFAULTS.mode,
    intervalMinutes: allowedIntervals.includes(interval) ? interval : SMART_UPDATE_DEFAULTS.intervalMinutes,
    channel: value.channel === 'beta' ? 'beta' : 'stable',
    maxConcurrent: Math.max(1, Math.min(3, Number(value.maxConcurrent) || 1)),
    retryLimit: Math.max(0, Math.min(5, Number(value.retryLimit) || 2)),
    startupScan: value.startupScan !== false,
    cleanupEnabled: value.cleanupEnabled !== false,
    cleanupIntervalSeconds: Math.max(10, Math.min(31536000, Math.round(Number(value.cleanupIntervalSeconds) || ([1, 3, 6, 12, 24].includes(Number(value.cleanupIntervalHours)) ? Number(value.cleanupIntervalHours) * 3600 : 21600)))),
    tempRetentionSeconds: Math.max(10, Math.min(31536000, Math.round(Number(value.tempRetentionSeconds) || ([1, 6, 24, 168].includes(Number(value.tempRetentionHours)) ? Number(value.tempRetentionHours) * 3600 : 21600))))
  };
}
let smartUpdateSettings = normalizeSmartUpdateSettings(smartUpdateSettingsDB.arr[0] || SMART_UPDATE_DEFAULTS);
const githubAutoUpdater = createAutomaticGithubUpdates({
  apps, maxBytes: MAX_APK, replaceApp: replaceAppFromGithub, smartSettings: smartUpdateSettings,
  getGitHubToken: readSmartUpdateGithubToken,
  getAppFile: appRecord => path.join(APK_DIR, appRecord.file),
  persistApp: () => appsDB.save(),
  intervalMs: Math.max(1, Math.min(168, Number(process.env.GITHUB_APP_UPDATE_INTERVAL_HOURS) || 6)) * 60 * 60 * 1000,
  onStatus: status => { try { fs.writeFileSync(path.join(DATA_DIR, 'github-auto-update-status.json'), JSON.stringify(status, null, 2), { mode: 0o600 }); } catch (error) { console.error('GitHub update status write:', error); } }
});
app.get('/api/admin/smart-update/github-token',auth,managerOnly,(_req,res)=>{res.setHeader('Cache-Control','no-store, private');res.json({configured:Boolean(readSmartUpdateGithubToken())});});
app.put('/api/admin/smart-update/github-token',auth,managerOnly,async(req,res)=>{const token=typeof(req.body||{}).token==='string'?req.body.token.trim():'';if(!token||token.length>512||!/^(github_pat_[A-Za-z0-9_]+|gh[pousr]_[A-Za-z0-9]{20,}|[A-Fa-f0-9]{40})$/.test(token))return res.status(400).json({error:'قالب GitHub Token معتبر نیست.'});try{await writeSmartUpdateGithubToken(token);res.setHeader('Cache-Control','no-store, private');res.json({ok:true,configured:true});}catch(_){res.status(500).json({error:'ذخیره امن GitHub Token ناموفق بود.'});}});
app.delete('/api/admin/smart-update/github-token',auth,managerOnly,async(_req,res)=>{try{await fsp.unlink(SMART_UPDATE_GITHUB_TOKEN_FILE).catch(e=>{if(e.code!=='ENOENT')throw e;});res.setHeader('Cache-Control','no-store, private');res.json({ok:true,configured:false});}catch(_){res.status(500).json({error:'حذف GitHub Token ناموفق بود.'});}});
app.get('/api/admin/smart-update/settings', auth, managerOnly, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  res.json({ settings: smartUpdateSettings, status: githubAutoUpdater.getStatus() });
});
app.put('/api/admin/smart-update/settings', auth, managerOnly, async (req, res) => {
  const next = normalizeSmartUpdateSettings(req.body || {});
  smartUpdateSettings = next;
  smartUpdateSettingsDB.arr.splice(0, smartUpdateSettingsDB.arr.length, next);
  try {
    await smartUpdateSettingsDB.save();
    githubAutoUpdater.configure(next);
    res.setHeader('Cache-Control', 'no-store, private');
    res.json({ ok: true, settings: next, status: githubAutoUpdater.getStatus() });
  } catch (error) {
    res.status(500).json({ error: 'ذخیره تنظیمات به‌روزرسانی هوشمند ناموفق بود.' });
  }
});
app.post('/api/admin/smart-update/cleanup', auth, managerOnly, async (_req, res) => {
  try {
    const cleanup = await githubAutoUpdater.cleanupNow();
    res.setHeader('Cache-Control', 'no-store, private');
    res.json({ ok: true, cleanup });
  } catch (error) {
    res.status(500).json({ error: 'پاک‌سازی فایل‌های موقت ناموفق بود.' });
  }
});
app.get('/api/admin/github-auto-updates/status', auth, managerOnly, (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  res.json(githubAutoUpdater.getStatus());
});
app.post('/api/admin/github-auto-updates/run', auth, managerOnly, async (_req, res) => {
  if (!smartUpdateSettings.enabled) return res.status(409).json({ error: 'موتور به‌روزرسانی هوشمند غیرفعال است.' });
  if (githubAutoUpdater.isRunning()) return res.status(409).json({ error: 'بررسی خودکار هم‌اکنون در حال اجراست.' });
  res.status(202).json({ ok: true, message: 'بررسی همه برنامه‌های متصل به GitHub در صف اجرا قرار گرفت.' });
  githubAutoUpdater.runNow().catch(error => console.error('GitHub automatic update:', error));
});

app.delete('/api/admin/uploads/:id', auth, need('upload'), async (req, res) => {
  const s = getSess(req, res); if (!s) return;
  await dropSession(s); res.json({ ok: true });
});

// انتشار مستقیم برنامه جدید از GitHub؛ بدون آپلود فایل از مرورگر
const githubImportLocks = new Set();
app.post('/api/admin/apps/from-github', auth, need('upload'), managerOnly, async (req, res) => {
  const body = req.body || {};
  const name = clean(body.name, 80);
  const desc = cleanMultiline(body.desc, 1000);
  const extension = String(body.extension || '').trim().replace(/^\./, '').toLowerCase();
  if (!name) return res.status(400).json({ error: 'نام برنامه الزامی است.' });
  if (!/^[a-z0-9]{1,15}$/.test(extension)) return res.status(400).json({ error: 'پسوند فایل معتبر نیست.' });
  if (!typeOk(extension)) return res.status(400).json({ error: 'این پسوند در تنظیمات فروشگاه مجاز نیست.' });
  let source;
  try {
    source = cleanGithubSource({ repo: body.repo, assetPattern: body.assetPattern, channel: body.channel, autoUpdate: body.autoUpdate });
  } catch (error) { return res.status(400).json({ error: error.message }); }
  const lockKey = source.repo.toLowerCase() + ':' + name.toLowerCase();
  if (githubImportLocks.has(lockKey)) return res.status(409).json({ error: 'درخواست دریافت همین برنامه در حال اجراست.' });
  if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning()) return res.status(409).json({ error: 'تا پایان عملیات بکاپ یا بازیابی صبر کنید.' });
  if (busy.size) return res.status(409).json({ error: 'ابتدا عملیات فایل‌های فعال را تمام کنید.' });
  const password = typeof body.password === 'string' && body.password ? body.password : null;
  if (password && (!can(req.user, 'password') || !validFilePw(password))) return res.status(400).json({ error: 'رمز دانلود معتبر نیست یا اجازه تنظیم آن را ندارید.' });
  githubImportLocks.add(lockKey);
  let tempDir = null, storedFile = null, storedIcon = null;
  try {
    const repoInfo = githubAppUpdater.parseGitHubRepo(source.repo);
    const latest = await githubAppUpdater.getLatestRelease(repoInfo, undefined, source.channel, { token: readSmartUpdateGithubToken() });
    const asset = githubAppUpdater.selectReleaseAsset(latest.release.assets, extension, source.assetPattern);
    if (!/^sha256:[a-f0-9]{64}$/i.test(String(asset.digest || ''))) throw new Error('GitHub برای فایل انتخاب‌شده checksum معتبر SHA-256 ارائه نکرده است.');
    if (!Number.isSafeInteger(Number(asset.size)) || Number(asset.size) < 1 || Number(asset.size) > MAX_APK) throw new Error('حجم فایل انتشار از سقف مجاز فروشگاه بیشتر است.');
    const ft = FILE_TYPES[extension] || (typeOk(extension) ? {} : null);
    if (!ft) throw new Error('نوع فایل دیگر در فروشگاه مجاز نیست.');
    tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'apk-store-github-import-'));
    const downloaded = path.join(tempDir, 'incoming.' + extension);
    await githubAppUpdater.downloadReleaseAsset(asset, downloaded, MAX_APK, undefined, undefined, { token: readSmartUpdateGithubToken() });
    const stat = await fsp.stat(downloaded);
    if (!stat.isFile() || stat.size !== Number(asset.size) || stat.size < 1 || stat.size > MAX_APK) throw new Error('اندازه فایل دریافتی معتبر نیست.');
    const hash = await sha256(downloaded);
    if (hash !== String(asset.digest).slice(7).toLowerCase()) throw new Error('تأیید SHA-256 فایل دانلودشده ناموفق بود.');
    if (ft.ok && !ft.ok(await magic(downloaded))) throw new Error('محتوای فایل با پسوند انتخاب‌شده مطابقت ندارد.');
    if (extension === 'apk') await githubAppUpdater.inspectApkAbis(downloaded);
    const id = rid();
    storedFile = id + '.' + extension;
    const destination = path.join(APK_DIR, storedFile);
    await fsp.copyFile(downloaded, destination, fs.constants.COPYFILE_EXCL);
    let icon = null, iconBg = null;
    if (AUTO_ICON_EXT.includes(extension)) {
      const extracted = await extractIcon(destination, extension);
      if (extracted) {
        icon = id + extracted.ext; iconBg = extracted.bg || null;
        await fsp.writeFile(path.join(ICON_DIR, icon), extracted.buf, { flag: 'wx', mode: 0o600 });
        storedIcon = icon;
      }
    }
    const rec = {
      id, name, version: latest.version, desc, file: storedFile, ext: extension,
      icon, iconBg, iconTried: true, size: stat.size, sha256: hash,
      downloads: 0, createdAt: Date.now(), by: req.user.username,
      pw: password ? await bcrypt.hash(password, 10) : null, pwv: 1,
      githubSource: source, githubLastCheckedAt: new Date().toISOString()
    };
    apps.push(rec);
    try { await appsDB.save(); }
    catch (error) { const index = apps.findIndex(item => item.id === id); if (index >= 0) apps.splice(index, 1); throw error; }
    res.status(201).json(pub(rec));
  } catch (error) {
    if (storedFile) await rm(path.join(APK_DIR, storedFile));
    if (storedIcon) await rm(path.join(ICON_DIR, storedIcon));
    res.status(502).json({ error: String(error.message || 'دریافت و انتشار از GitHub ناموفق بود.').slice(0, 240) });
  } finally {
    if (tempDir) await fsp.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    githubImportLocks.delete(lockKey);
  }

});

// --- Live server-side jobs for publishing a new app from GitHub ---
const GITHUB_IMPORT_JOB_FILE = path.join(DATA_DIR, 'github-import-jobs.json');
let githubImportJobs = [];
try {
  const saved = JSON.parse(fs.readFileSync(GITHUB_IMPORT_JOB_FILE, 'utf8'));
  if (Array.isArray(saved)) githubImportJobs = saved.map(job => job && (job.state === 'queued' || job.state === 'running')
    ? { ...job, state: 'failed', phase: 'failed', message: 'اجرای قبلی با راه‌اندازی مجدد سرور متوقف شد؛ درخواست را دوباره اجرا کنید.', finishedAt: Date.now(), updatedAt: Date.now() }
    : job);
} catch (_) {}
async function saveGithubImportJobs() {
  const tmp = GITHUB_IMPORT_JOB_FILE + '.tmp-' + process.pid;
  await fsp.writeFile(tmp, JSON.stringify(githubImportJobs.slice(-100), null, 2), { mode: 0o600 });
  await fsp.rename(tmp, GITHUB_IMPORT_JOB_FILE);
}
if (githubImportJobs.some(job => job && job.state === 'failed' && String(job.message || '').includes('راه‌اندازی مجدد سرور'))) {
  saveGithubImportJobs().catch(error => console.error('GitHub import jobs could not be saved:', error));
}
function publicGithubImportJob(job) {
  return {
    id: job.id, name: job.name, state: job.state, phase: job.phase,
    progress: job.progress || 0, downloaded: job.downloaded || 0, total: job.total || 0,
    message: job.message || '', version: job.version || null, assetName: job.assetName || null,
    createdAt: job.createdAt, updatedAt: job.updatedAt, finishedAt: job.finishedAt || null
  };
}
async function runGithubImportJob(job) {
  const lockKey = job.repo.toLowerCase() + ':' + job.name.toLowerCase();
  if (githubImportLocks.has(lockKey)) return;
  githubImportLocks.add(lockKey);
  let tempDir = null, storedFile = null, storedIcon = null, lastPersist = 0, persistChain = Promise.resolve();
  const update = (phase, progress, message, extra) => {
    Object.assign(job, { phase, progress, message, updatedAt: Date.now() }, extra || {});
    const now = Date.now();
    if (now - lastPersist >= 500 || progress >= 100) {
      lastPersist = now;
      persistChain = persistChain.then(() => saveGithubImportJobs()).catch(error => console.error('GitHub import progress save failed:', error));
    }
  };
  try {
    job.state = 'running'; update('checking', 3, 'در حال اتصال به GitHub و بررسی آخرین انتشار…');
    await persistChain;
    if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning()) throw new Error('تا پایان عملیات بکاپ یا بازیابی صبر کنید.');
    if (busy.size) throw new Error('ابتدا عملیات فایل‌های فعال را تمام کنید.');
    const repoInfo = githubAppUpdater.parseGitHubRepo(job.repo);
    const latest = await githubAppUpdater.getLatestRelease(repoInfo, undefined, job.channel, { token: readSmartUpdateGithubToken() });
    const asset = githubAppUpdater.selectReleaseAsset(latest.release.assets, job.extension, job.assetPattern);
    if (!/^sha256:[a-f0-9]{64}$/i.test(String(asset.digest || ''))) throw new Error('GitHub برای فایل انتخاب‌شده checksum معتبر SHA-256 ارائه نکرده است.');
    if (!Number.isSafeInteger(Number(asset.size)) || Number(asset.size) < 1 || Number(asset.size) > MAX_APK) throw new Error('حجم فایل انتشار از سقف مجاز فروشگاه بیشتر است.');
    const ft = FILE_TYPES[job.extension] || (typeOk(job.extension) ? {} : null);
    if (!ft) throw new Error('نوع فایل دیگر در تنظیمات فروشگاه مجاز نیست.');
    job.version = latest.version; job.assetName = asset.name; job.total = Number(asset.size);
    update('downloading', 12, 'انتشار پیدا شد؛ آماده‌سازی دریافت مستقیم روی سرور…');
    tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'apk-store-github-import-'));
    const downloaded = path.join(tempDir, 'incoming.' + job.extension);
    update('downloading', 18, 'در حال دانلود فایل از GitHub…');
    await githubAppUpdater.downloadReleaseAsset(asset, downloaded, MAX_APK, undefined, (received, total) => {
      const ratio = total > 0 ? Math.min(1, received / total) : 0;
      update('downloading', 18 + Math.floor(ratio * 54), 'در حال دانلود فایل از GitHub…', { downloaded: received, total: total || job.total });
    }, { token: readSmartUpdateGithubToken() });
    const stat = await fsp.stat(downloaded);
    if (!stat.isFile() || stat.size !== Number(asset.size) || stat.size < 1 || stat.size > MAX_APK) throw new Error('اندازه فایل دریافتی معتبر نیست.');
    update('verifying', 76, 'دانلود کامل شد؛ در حال بررسی SHA-256 و سلامت فایل…', { downloaded: stat.size, total: stat.size });
    const hash = await sha256(downloaded);
    if (hash !== String(asset.digest).slice(7).toLowerCase()) throw new Error('تأیید SHA-256 فایل دانلودشده ناموفق بود.');
    if (ft.ok && !ft.ok(await magic(downloaded))) throw new Error('محتوای فایل با پسوند انتخاب‌شده مطابقت ندارد.');
    if (job.extension === 'apk') await githubAppUpdater.inspectApkAbis(downloaded);
    update('installing', 88, 'اعتبارسنجی کامل شد؛ در حال آماده‌سازی انتشار در فروشگاه…');
    const id = rid();
    storedFile = id + '.' + job.extension;
    const destination = path.join(APK_DIR, storedFile);
    await fsp.copyFile(downloaded, destination, fs.constants.COPYFILE_EXCL);
    let icon = null, iconBg = null;
    if (AUTO_ICON_EXT.includes(job.extension)) {
      update('installing', 92, 'در حال استخراج آیکون برنامه…');
      const extracted = await extractIcon(destination, job.extension);
      if (extracted) {
        icon = id + extracted.ext; iconBg = extracted.bg || null;
        await fsp.writeFile(path.join(ICON_DIR, icon), extracted.buf, { flag: 'wx', mode: 0o600 });
        storedIcon = icon;
      }
    }
    update('publishing', 97, 'در حال ثبت اطلاعات و انتشار فایل در فروشگاه…');
    const rec = {
      id, name: job.name, version: latest.version, desc: job.desc, file: storedFile, ext: job.extension,
      icon, iconBg, iconTried: true, size: stat.size, sha256: hash,
      downloads: 0, createdAt: Date.now(), by: job.username,
      pw: job.passwordHash || null, pwv: 1,
      githubSource: { repo: job.repo, assetPattern: job.assetPattern, channel: job.channel, autoUpdate: job.autoUpdate },
      githubLastCheckedAt: new Date().toISOString()
    };
    apps.push(rec);
    try { await appsDB.save(); }
    catch (error) { const index = apps.findIndex(item => item.id === id); if (index >= 0) apps.splice(index, 1); throw error; }
    job.appId = id;
    job.state = 'completed'; update('complete', 100, 'فایل با موفقیت دانلود، بررسی و در فروشگاه منتشر شد.');
    job.finishedAt = Date.now();
  } catch (error) {
    job.state = 'failed'; update('failed', job.progress || 0, String(error.message || 'دریافت و انتشار از GitHub ناموفق بود.').slice(0, 240));
    job.finishedAt = Date.now();
    if (storedFile) await rm(path.join(APK_DIR, storedFile));
    if (storedIcon) await rm(path.join(ICON_DIR, storedIcon));
  } finally {
    if (tempDir) await fsp.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    githubImportLocks.delete(lockKey);
    await persistChain.catch(() => {});
    await saveGithubImportJobs().catch(error => console.error('GitHub import final state save failed:', error));
  }
}
app.post('/api/admin/apps/from-github/jobs', auth, need('upload'), managerOnly, async (req, res) => {
  const body = req.body || {};
  const name = clean(body.name, 80), desc = cleanMultiline(body.desc, 1000);
  const extension = String(body.extension || '').trim().replace(/^\\./, '').toLowerCase();
  if (!name) return res.status(400).json({ error: 'نام برنامه الزامی است.' });
  if (!/^[a-z0-9]{1,15}$/.test(extension) || !typeOk(extension)) return res.status(400).json({ error: 'پسوند فایل معتبر نیست.' });
  let source;
  try { source = cleanGithubSource({ repo: body.repo, assetPattern: body.assetPattern, channel: body.channel, autoUpdate: body.autoUpdate }); }
  catch (error) { return res.status(400).json({ error: error.message }); }
  const lockKey = source.repo.toLowerCase() + ':' + name.toLowerCase();
  if (githubImportLocks.has(lockKey)) return res.status(409).json({ error: 'درخواست دریافت همین برنامه در حال اجراست.' });
  if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning() || busy.size) return res.status(409).json({ error: 'تا پایان عملیات فعال سایت یا بکاپ و بازیابی صبر کنید.' });
  const password = typeof body.password === 'string' && body.password ? body.password : null;
  if (password && (!can(req.user, 'password') || !validFilePw(password))) return res.status(400).json({ error: 'رمز دانلود معتبر نیست یا اجازه تنظیم آن را ندارید.' });
  let passwordHash = null;
  try { if (password) passwordHash = await bcrypt.hash(password, 10); }
  catch (_) { return res.status(500).json({ error: 'آماده‌سازی رمز دانلود ناموفق بود.' }); }
  const active = githubImportJobs.find(job => job && job.repo === source.repo && job.name.toLowerCase() === name.toLowerCase() && (job.state === 'queued' || job.state === 'running'));
  if (active) return res.status(202).json(publicGithubImportJob(active));
  const job = {
    id: rid(), name, desc, repo: source.repo, assetPattern: source.assetPattern || '',
    channel: source.channel, autoUpdate: source.autoUpdate !== false, extension,
    passwordHash, username: req.user.username, state: 'queued', phase: 'queued',
    progress: 0, downloaded: 0, total: 0, message: 'در صف دریافت و انتشار از GitHub قرار گرفت.',
    createdAt: Date.now(), updatedAt: Date.now(), finishedAt: null
  };
  githubImportJobs.push(job); githubImportJobs = githubImportJobs.slice(-100);
  await saveGithubImportJobs();
  res.status(202).json(publicGithubImportJob(job));
  setImmediate(() => runGithubImportJob(job));
});
app.get('/api/admin/github/import-jobs/:id', auth, managerOnly, (req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  const job = githubImportJobs.find(item => item && item.id === req.params.id);
  if (!job) return res.sendStatus(404);
  res.json(publicGithubImportJob(job));
});

// دریافت مستقیم فایل از میزبان‌های HTTPS عمومی؛ بدون عبور فایل از مرورگر
const externalImportLocks = new Set();
function validateRemoteImport(body, requireVersion) {
  const name = clean(body.name, 80), version = clean(body.version, 30);
  const extension = String(body.extension || '').trim().replace(/^\./, '').toLowerCase();
  if (!name) throw new Error('نام برنامه الزامی است.');
  if (requireVersion && !version) throw new Error('نسخه برنامه را وارد کنید.');
  if (!/^[a-z0-9]{1,15}$/.test(extension) || !typeOk(extension)) throw new Error('پسوند فایل معتبر نیست یا در فروشگاه مجاز نیست.');
  const url = externalFileDownloader.validateExternalUrl(body.url);
  const expectedSha256 = externalFileDownloader.normalizeExpectedSha256(body.sha256);
  return { name, version, extension, url, expectedSha256, desc: cleanMultiline(body.desc, 1000) };
}
app.post('/api/admin/apps/from-url', auth, need('upload'), managerOnly, async (req, res) => {
  let input;
  try { input = validateRemoteImport(req.body || {}, true); }
  catch (error) { return res.status(400).json({ error: error.message }); }
  const lockKey = input.url.toString();
  if (externalImportLocks.has(lockKey)) return res.status(409).json({ error: 'دریافت همین لینک در حال اجراست.' });
  if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning() || githubAutoUpdater.isRunning() || busy.size || githubImportLocks.size) return res.status(409).json({ error: 'تا پایان عملیات فعال آپلود، به‌روزرسانی، بکاپ یا بازیابی صبر کنید.' });
  const password = typeof req.body.password === 'string' && req.body.password ? req.body.password : null;
  if (password && (!can(req.user, 'password') || !validFilePw(password))) return res.status(400).json({ error: 'رمز دانلود معتبر نیست یا اجازه تنظیم آن را ندارید.' });
  externalImportLocks.add(lockKey);
  let tempDir = null, storedFile = null, storedIcon = null;
  try {
    tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'apk-store-url-import-'));
    const downloaded = path.join(tempDir, 'incoming');
    const info = await externalFileDownloader.downloadExternalFile(input.url.toString(), downloaded, MAX_APK, input.expectedSha256, input.extension);
    if (extOf(info.filename) !== input.extension) throw new Error('پسوند فایل دریافتی با پسوند انتخاب‌شده (.' + input.extension + ') مطابقت ندارد.');
    const ft = FILE_TYPES[input.extension] || {};
    if (ft.ok && !ft.ok(await magic(downloaded))) throw new Error('محتوای فایل با پسوند انتخاب‌شده مطابقت ندارد.');
    if (input.extension === 'apk') await githubAppUpdater.inspectApkAbis(downloaded);
    const id = rid(); storedFile = id + '.' + input.extension;
    const destination = path.join(APK_DIR, storedFile);
    await fsp.copyFile(downloaded, destination, fs.constants.COPYFILE_EXCL);
    let icon = null, iconBg = null;
    if (AUTO_ICON_EXT.includes(input.extension)) {
      const extracted = await extractIcon(destination, input.extension);
      if (extracted) {
        icon = id + extracted.ext; iconBg = extracted.bg || null; storedIcon = icon;
        await fsp.writeFile(path.join(ICON_DIR, icon), extracted.buf, { flag: 'wx', mode: 0o600 });
      }
    }
    const record = {
      id, name: input.name, version: input.version, desc: input.desc,
      file: storedFile, ext: input.extension, icon, iconBg, iconTried: true,
      size: info.size, sha256: info.sha256, downloads: 0, createdAt: Date.now(),
      by: req.user.username, pw: password ? await bcrypt.hash(password, 10) : null, pwv: 1
    };
    apps.push(record);
    try { await appsDB.save(); }
    catch (error) { const index = apps.findIndex(item => item.id === id); if (index >= 0) apps.splice(index, 1); throw error; }
    res.status(201).json(pub(record));
  } catch (error) {
    if (storedFile) await rm(path.join(APK_DIR, storedFile));
    if (storedIcon) await rm(path.join(ICON_DIR, storedIcon));
    res.status(502).json({ error: String(error.message || 'دریافت و انتشار از لینک مستقیم ناموفق بود.').slice(0, 240) });
  } finally {
    if (tempDir) await fsp.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    externalImportLocks.delete(lockKey);
  }
});
app.post('/api/admin/apps/:id/url/update', auth, need('upload'), managerOnly, async (req, res) => {
  const appRecord = apps.find(item => item.id === req.params.id);
  if (!appRecord) return res.sendStatus(404);
  let input;
  try { input = validateRemoteImport({ ...(req.body || {}), extension: appRecord.ext }, true); }
  catch (error) { return res.status(400).json({ error: error.message }); }
  if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning() || githubAutoUpdater.isRunning() || githubJobLocks.has(appRecord.id)) return res.status(409).json({ error: 'تا پایان عملیات به‌روزرسانی، بکاپ یا بازیابی صبر کنید.' });
  if (sessions.some(session => session.replaceId === appRecord.id)) return res.status(409).json({ error: 'برای این برنامه آپلود جایگزینی نیمه‌تمام وجود دارد.' });
  if (appReplacementLocks.has(appRecord.id)) return res.status(409).json({ error: 'این برنامه در حال به‌روزرسانی است.' });
  if (externalImportLocks.has(appRecord.id)) return res.status(409).json({ error: 'به‌روزرسانی این برنامه در حال اجراست.' });
  externalImportLocks.add(appRecord.id);
  let tempDir = null;
  try {
    tempDir = await fsp.mkdtemp(path.join(APK_DIR, '.remote-update-'));
    const downloaded = path.join(tempDir, 'incoming.' + appRecord.ext);
    const info = await externalFileDownloader.downloadExternalFile(input.url.toString(), downloaded, MAX_APK, input.expectedSha256, input.extension);
    if (extOf(info.filename) !== String(appRecord.ext).toLowerCase()) throw new Error('پسوند فایل دریافتی با فایل فعلی مطابقت ندارد.');
    const ft = FILE_TYPES[appRecord.ext] || {};
    if (ft.ok && !ft.ok(await magic(downloaded))) throw new Error('محتوای فایل با پسوند برنامه فعلی مطابقت ندارد.');
    if (String(appRecord.ext).toLowerCase() === 'apk') {
      const oldAbis = await githubAppUpdater.inspectApkAbis(path.join(APK_DIR, appRecord.file));
      const newAbis = await githubAppUpdater.inspectApkAbis(downloaded);
      if (!githubAppUpdater.sameAbiSet(oldAbis, newAbis)) throw new Error('معماری APK جدید با نسخه فعلی مطابقت ندارد؛ جایگزینی لغو شد.');
    }
    await replaceAppFromGithub(appRecord, downloaded, input.version, { digest: 'sha256:' + info.sha256 }, { name: input.name, desc: input.desc });
    res.json(pub(appRecord));
  } catch (error) {
    res.status(502).json({ error: String(error.message || 'جایگزینی از لینک مستقیم ناموفق بود.').slice(0, 240) });
  } finally {
    if (tempDir) await fsp.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    externalImportLocks.delete(appRecord.id);
  }
});

app.get('/api/admin/apps/:id/github/source', auth, managerOnly, (req, res) => {
  const appRecord = apps.find(x => x.id === req.params.id);
  if (!appRecord) return res.sendStatus(404);
  res.setHeader('Cache-Control', 'no-store, private');
  res.json({ githubSource: appRecord.githubSource ? { repo: appRecord.githubSource.repo, assetPattern: appRecord.githubSource.assetPattern || '', autoUpdate: appRecord.githubSource.autoUpdate !== false, channel: appRecord.githubSource.channel === 'beta' ? 'beta' : 'stable' } : null });
});
// --- Smart App Update Engine: بررسی انتشار و جایگزینی امن فایل هر برنامه ---
app.get('/api/admin/apps/:id/github/check', auth, managerOnly, async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  const appRecord = apps.find(x => x.id === req.params.id);
  if (!appRecord) return res.sendStatus(404);
  try {
    if (!appRecord.githubSource || !appRecord.githubSource.repo) return res.status(400).json({ error: 'ابتدا مخزن GitHub این برنامه را ثبت کنید.' });
    const repoInfo = githubAppUpdater.parseGitHubRepo(appRecord.githubSource.repo);
    const latest = await githubAppUpdater.getLatestRelease(repoInfo, undefined, appRecord.githubSource.channel, { token: readSmartUpdateGithubToken() });
    const targetAbis = String(appRecord.ext || '').toLowerCase() === 'apk' ? await githubAppUpdater.inspectApkAbis(path.join(APK_DIR, appRecord.file)) : null;
    const asset = targetAbis ? githubAppUpdater.selectApkAssetForAbis(latest.release.assets, targetAbis, appRecord.githubSource.assetPattern) : githubAppUpdater.selectReleaseAsset(latest.release.assets, appRecord.ext, appRecord.githubSource.assetPattern);
    const comparison = githubAppUpdater.compareVersions(appRecord.version, latest.version);
    if (comparison === null) return res.status(400).json({ error: 'نسخه فعلی برنامه معتبر نیست؛ ابتدا نسخه را در مشخصات برنامه اصلاح کنید.' });
    res.json({
      ok: true, appId: appRecord.id, appName: appRecord.name,
      currentVersion: appRecord.version || '', latestVersion: latest.version,
      updateAvailable: comparison < 0, upToDate: comparison === 0,
      releaseName: String(latest.release.name || latest.release.tag_name || '').slice(0, 160),
      releaseUrl: String(latest.release.html_url || ''), publishedAt: latest.release.published_at || null,
      assetName: asset.name, assetSize: Number(asset.size), assetId: asset.id, assetDigest: String(asset.digest || ''), architectures: targetAbis
    });
  } catch (error) {
    res.status(502).json({ error: String(error.message || 'بررسی انتشار GitHub ناموفق بود.').slice(0, 240) });
  }
});

// --- Server-side durable GitHub update jobs: no browser file transfer ---
const GITHUB_JOB_FILE = path.join(DATA_DIR, 'github-update-jobs.json');
let githubJobs = [];
try {
  const savedJobs = JSON.parse(fs.readFileSync(GITHUB_JOB_FILE, 'utf8'));
  if (Array.isArray(savedJobs)) {
    githubJobs = savedJobs.map(job => job && (job.state === 'queued' || job.state === 'running')
      ? { ...job, state: 'failed', phase: 'failed', progress: 0, message: 'اجرای قبلی با راه‌اندازی مجدد سرور متوقف شد؛ درخواست را دوباره اجرا کنید.', finishedAt: Date.now(), updatedAt: Date.now() }
      : job);
  }
} catch (_) {}
const githubJobLocks = new Set();
async function saveGithubJobs() {
  const tmp = GITHUB_JOB_FILE + '.tmp-' + process.pid;
  await fsp.writeFile(tmp, JSON.stringify(githubJobs.slice(-100), null, 2), { mode: 0o600 });
  await fsp.rename(tmp, GITHUB_JOB_FILE);
}
if (githubJobs.some(job => job && job.phase === 'failed' && String(job.message || '').includes('راه‌اندازی مجدد سرور'))) saveGithubJobs().catch(error => console.error('stale GitHub update jobs could not be saved:', error));
function publicGithubJob(job) {
  return { id: job.id, appId: job.appId, appName: job.appName, state: job.state, phase: job.phase, progress: job.progress || 0, downloaded: job.downloaded || 0, total: job.total || 0, message: job.message || '', version: job.version || null, assetName: job.assetName || null, createdAt: job.createdAt, updatedAt: job.updatedAt, finishedAt: job.finishedAt || null };
}
async function runGithubUpdateJob(job) {
  if (githubJobLocks.has(job.appId)) return;
  githubJobLocks.add(job.appId);
  let tempDir = null;
  try {
    job.state = 'running'; job.phase = 'checking'; job.message = 'در حال بررسی انتشار GitHub روی سرور…'; job.updatedAt = Date.now();
    await saveGithubJobs();
    const appRecord = apps.find(x => x.id === job.appId);
    if (!appRecord || !appRecord.githubSource || !appRecord.githubSource.repo) throw new Error('برنامه یا منبع GitHub دیگر در دسترس نیست.');
    if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning()) throw new Error('به دلیل اجرای بکاپ یا بازیابی، عملیات متوقف شد.');
    if (sessions.some(session => session.replaceId === appRecord.id)) throw new Error('برای این برنامه آپلود جایگزینی دستی نیمه‌تمام وجود دارد.');
    const repoInfo = githubAppUpdater.parseGitHubRepo(appRecord.githubSource.repo);
    const latest = await githubAppUpdater.getLatestRelease(repoInfo, undefined, appRecord.githubSource.channel, { token: readSmartUpdateGithubToken() });
    const comparison = githubAppUpdater.compareVersions(appRecord.version, latest.version);
    if (comparison === null) throw new Error('نسخه فعلی برنامه معتبر نیست.');
    if (comparison >= 0) {
      job.state = 'completed'; job.phase = 'complete'; job.progress = 100; job.message = 'برنامه از آخرین انتشار انتخاب‌شده جدیدتر یا هم‌نسخه است.';
      job.finishedAt = Date.now(); job.updatedAt = Date.now(); await saveGithubJobs(); return;
    }
    const ext = String(appRecord.ext || '').toLowerCase();
    const targetAbis = ext === 'apk' ? await githubAppUpdater.inspectApkAbis(path.join(APK_DIR, appRecord.file)) : null;
    const asset = targetAbis ? githubAppUpdater.selectApkAssetForAbis(latest.release.assets, targetAbis, appRecord.githubSource.assetPattern) : githubAppUpdater.selectReleaseAsset(latest.release.assets, ext, appRecord.githubSource.assetPattern);
    if (!/^sha256:[a-f0-9]{64}$/i.test(String(asset.digest || ''))) throw new Error('GitHub برای این فایل SHA-256 معتبر ارائه نکرده است.');
    if (!Number.isSafeInteger(Number(asset.size)) || Number(asset.size) < 1 || Number(asset.size) > MAX_APK) throw new Error('حجم فایل از سقف مجاز سرور بیشتر است.');
    job.phase = 'downloading'; job.progress = 5; job.version = latest.version; job.assetName = asset.name; job.message = 'سرور در حال دریافت مستقیم فایل از GitHub است…'; job.updatedAt = Date.now(); await saveGithubJobs();
    tempDir = await fsp.mkdtemp(path.join(APK_DIR, '.github-job-'));
    const downloaded = path.join(tempDir, 'incoming.' + ext);
    let lastProgressSave = 0, progressSave = Promise.resolve();
    await githubAppUpdater.downloadReleaseAsset(asset, downloaded, MAX_APK, undefined, (received, total) => {
      const ratio = total > 0 ? Math.min(1, received / total) : 0;
      job.phase = 'downloading'; job.progress = 5 + Math.floor(ratio * 65);
      job.downloaded = received; job.total = total || Number(asset.size);
      job.message = 'دریافت فایل از GitHub: ' + Math.floor(ratio * 100) + '٪';
      job.updatedAt = Date.now();
      if (Date.now() - lastProgressSave > 500 || received >= total) {
        lastProgressSave = Date.now();
        progressSave = progressSave.then(() => saveGithubJobs()).catch(error => console.error('GitHub update progress save failed:', error));
      }
    }, { token: readSmartUpdateGithubToken() });
    await progressSave;
    job.phase = 'verifying'; job.progress = 75; job.message = 'بررسی SHA-256، نوع فایل و معماری روی سرور…'; job.updatedAt = Date.now(); await saveGithubJobs();
    const actualDigest = await sha256(downloaded);
    if (actualDigest !== String(asset.digest).slice(7).toLowerCase()) throw new Error('تأیید SHA-256 فایل ناموفق بود.');
    const ft = FILE_TYPES[ext] || (typeOk(ext) ? {} : null);
    if (!ft || (ft.ok && !ft.ok(await magic(downloaded)))) throw new Error('محتوای فایل با پسوند برنامه مطابقت ندارد.');
    if (targetAbis) {
      const incomingAbis = await githubAppUpdater.inspectApkAbis(downloaded);
      if (!githubAppUpdater.sameAbiSet(targetAbis, incomingAbis)) throw new Error('معماری APK جدید با نسخه فعلی مطابقت ندارد.');
    }
    job.phase = 'installing'; job.progress = 90; job.message = 'در حال جایگزینی امن فایل روی سرور…'; job.updatedAt = Date.now(); await saveGithubJobs();
    await replaceAppFromGithub(appRecord, downloaded, latest.version, asset);
    job.state = 'completed'; job.phase = 'complete'; job.progress = 100; job.message = 'به‌روزرسانی روی سرور کامل شد؛ فایل موقت حذف خواهد شد.';
    job.finishedAt = Date.now(); job.updatedAt = Date.now(); await saveGithubJobs();
  } catch (error) {
    job.state = 'failed'; job.phase = 'failed'; job.message = String(error.message || 'خطای عملیات سرور').slice(0, 240);
    job.finishedAt = Date.now(); job.updatedAt = Date.now();
    await saveGithubJobs().catch(() => {});
  } finally {
    if (tempDir) await fsp.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    githubJobLocks.delete(job.appId);
  }
}
app.post('/api/admin/apps/:id/github/update-jobs', auth, managerOnly, async (req, res) => {
  const appRecord = apps.find(x => x.id === req.params.id);
  if (!appRecord) return res.sendStatus(404);
  const active = githubJobs.find(j => j.appId === appRecord.id && (j.state === 'queued' || j.state === 'running'));
  if (active) return res.status(202).json(publicGithubJob(active));
  const job = { id: rid(), appId: appRecord.id, appName: appRecord.name, state: 'queued', phase: 'queued', progress: 0, message: 'در صف اجرای سرور قرار گرفت.', createdAt: Date.now(), updatedAt: Date.now() };
  githubJobs.push(job); githubJobs = githubJobs.slice(-100);
  await saveGithubJobs();
  res.status(202).json(publicGithubJob(job));
  setImmediate(() => runGithubUpdateJob(job));
});
app.get('/api/admin/github/update-jobs/:id', auth, managerOnly, (req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  const job = githubJobs.find(j => j.id === req.params.id);
  if (!job) return res.sendStatus(404);
  res.json(publicGithubJob(job));
});

app.get('/api/admin/apps/:id/github/download', auth, managerOnly, async (req, res) => {
  const appRecord = apps.find(x => x.id === req.params.id);
  if (!appRecord) return res.sendStatus(404);
  try {
    if (!appRecord.githubSource || !appRecord.githubSource.repo) return res.status(400).json({ error: 'منبع GitHub ثبت نشده است.' });
    const repoInfo = githubAppUpdater.parseGitHubRepo(appRecord.githubSource.repo);
    const latest = await githubAppUpdater.getLatestRelease(repoInfo, undefined, appRecord.githubSource.channel, { token: readSmartUpdateGithubToken() });
    const targetAbis = String(appRecord.ext || '').toLowerCase() === 'apk' ? await githubAppUpdater.inspectApkAbis(path.join(APK_DIR, appRecord.file)) : null;
    const asset = targetAbis ? githubAppUpdater.selectApkAssetForAbis(latest.release.assets, targetAbis, appRecord.githubSource.assetPattern) : githubAppUpdater.selectReleaseAsset(latest.release.assets, appRecord.ext, appRecord.githubSource.assetPattern);
    const comparison = githubAppUpdater.compareVersions(appRecord.version, latest.version);
    if (comparison === null || comparison >= 0) return res.status(409).json({ error: 'نسخه جدیدتری برای جایگزینی وجود ندارد.' });
    const maxBytes = Number(MAX_APK) || 1024 * 1024 * 1024;
    if (Number(asset.size) > maxBytes) return res.status(413).json({ error: 'حجم فایل انتشار از سقف مجاز سرور بیشتر است.' });
    if (!/^sha256:[a-f0-9]{64}$/i.test(String(asset.digest || ''))) throw new Error('GitHub برای این فایل checksum معتبر SHA-256 ارائه نکرده است.');
    const tempDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'apk-store-manual-github-'));
    const tempFile = path.join(tempDir, asset.name);
    try {
      await githubAppUpdater.downloadReleaseAsset(asset, tempFile, maxBytes, undefined, undefined, { token: readSmartUpdateGithubToken() });
      const actualDigest = await sha256(tempFile);
      if (actualDigest !== String(asset.digest).slice(7).toLowerCase()) throw new Error('تأیید SHA-256 فایل دانلودشده ناموفق بود.');
      if (targetAbis) {
        const downloadedAbis = await githubAppUpdater.inspectApkAbis(tempFile);
        if (!githubAppUpdater.sameAbiSet(targetAbis, downloadedAbis)) throw new Error('معماری APK دریافتی با معماری برنامه فعلی مطابقت ندارد؛ فایل تحویل داده نشد.');
      }
      res.setHeader('X-Asset-SHA256', String(asset.digest).slice(7).toLowerCase());
      res.setHeader('X-APK-ABIS', targetAbis ? targetAbis.join(',') : '');
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Length', String(asset.size));
      res.setHeader('Content-Disposition', 'attachment; filename="' + encodeURIComponent(asset.name) + '"');
      await new Promise((resolve, reject) => res.sendFile(tempFile, error => error ? reject(error) : resolve()));
    } finally {
      await fsp.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  } catch (error) {
    if (!res.headersSent) res.status(502).json({ error: String(error.message || 'دریافت فایل از GitHub ناموفق بود.').slice(0, 240) });
    else res.destroy(error);
  }
});

// --- مدیریت برنامه‌ها ---
app.put('/api/admin/apps/:id', auth, need('edit'), async (req, res) => {
  const a = apps.find(x => x.id === req.params.id);
  if (!a) return res.sendStatus(404);
  const b = req.body || {};
  const name = clean(b.name, 80), version = clean(b.version, 30);
  if (!name) return res.status(400).json({ error: 'نام الزامی است.' });
  let githubSource;
  if (Object.prototype.hasOwnProperty.call(b, 'githubSource') && req.user.role !== 'manager') return res.status(403).json({ error: 'تنظیم منبع GitHub فقط برای مدیر اصلی مجاز است.' });
  if (b.githubSource === null) githubSource = null;
  else if (b.githubSource !== undefined) {
    try { githubSource = cleanGithubSource(b.githubSource); }
    catch (error) { return res.status(400).json({ error: error.message }); }
  }
  Object.assign(a, { name, version, desc: cleanMultiline(b.desc, 1000) });
  if (b.githubSource === null) delete a.githubSource;
  else if (githubSource) a.githubSource = githubSource;
  await appsDB.save(); res.json(pub(a));
});
app.put('/api/admin/apps/:id/password', auth, need('password'), async (req, res) => {
  const a = apps.find(x => x.id === req.params.id);
  if (!a) return res.sendStatus(404);
  const pw = req.body && req.body.password;
  if (!validFilePw(pw)) return res.status(400).json({ error: 'رمز دانلود باید حداقل ۴ کاراکتر و حداکثر ۷۲ بایت باشد.' });
  a.pw = await bcrypt.hash(pw, 10); a.pwv = (a.pwv || 0) + 1;
  await appsDB.save(); res.json(pub(a));
});
app.delete('/api/admin/apps/:id/password', auth, need('password'), async (req, res) => {
  const a = apps.find(x => x.id === req.params.id);
  if (!a) return res.sendStatus(404);
  a.pw = null; a.pwv = (a.pwv || 0) + 1;
  await appsDB.save(); res.json(pub(a));
});
app.delete('/api/admin/apps/:id', auth, need('delete'), async (req, res) => {
  const i = apps.findIndex(x => x.id === req.params.id);
  if (i < 0) return res.sendStatus(404);
  if (appReplacementLocks.has(req.params.id)) return res.status(409).json({ error: 'تا پایان جایگزینی فایل، حذف برنامه امکان‌پذیر نیست.' });
  const [a] = apps.splice(i, 1);
  await rm(path.join(APK_DIR, a.file)); if (a.icon) await rm(path.join(ICON_DIR, a.icon));
  for (const s of sessions.filter(x => x.replaceId === a.id && !busy.has(x.id))) await dropSession(s); // آپلود جایگزینیِ نیمه‌تمامِ این فایل بی‌صاحب نماند
  await appsDB.save(); res.json({ ok: true });
});

// --- پاکسازی آپلودهای رهاشده ---
async function cleanup() {
  const limit = Date.now() - PARTIAL_DAYS * 86400e3;
  for (const s of sessions.slice()) {
    let t = s.createdAt; try { t = fs.statSync(partPath(s.id)).mtimeMs; } catch (_) {}
    if (t < limit && !busy.has(s.id)) await dropSession(s);
  }
  const keep = new Set(sessions.flatMap(s => [s.id + '.part', s.icon ? s.id + '.icon' + s.icon : '']));
  for (const f of fs.readdirSync(PART_DIR)) if (!keep.has(f)) await rm(path.join(PART_DIR, f));
}

// تصاویر آپلودشده‌ای که هیچ‌جا استفاده نشده‌اند (مثلاً تصویر جایگزین‌شده) بعد از چند روز پاک می‌شوند
const IMAGE_ORPHAN_DAYS = 7;
async function cleanupImages() {
  const used = new Set();
  const add = u => { if (typeof u === 'string' && u.startsWith('/')) used.add(path.basename(u)); };
  add(settings.wallpaper); add(settings.adImage); banners.forEach(b => add(b.image));
  const limit = Date.now() - IMAGE_ORPHAN_DAYS * 86400e3;
  for (const dir of [WALLPAPER_DIR, ADS_DIR]) {
    let files = []; try { files = await fsp.readdir(dir); } catch (_) {}
    for (const f of files) {
      if (used.has(f)) continue;
      try { const st = await fsp.stat(path.join(dir, f)); if (st.isFile() && st.mtimeMs < limit) await rm(path.join(dir, f)); } catch (_) {}
    }
  }
}
const sweep = () => { cleanup().catch(e => console.error('cleanup', e)); cleanupImages().catch(e => console.error('cleanupImages', e)); };
sweep(); setInterval(sweep, 3600e3).unref();

async function backfillIcons() {
  let n = 0;
  for (const a of apps.slice()) {
    if (a.icon || a.iconTried || !AUTO_ICON_EXT.includes(a.ext)) continue;
    a.iconTried = true;
    const ic = await extractIcon(path.join(APK_DIR, a.file), a.ext);
    if (ic && apps.includes(a)) { a.icon = a.id + ic.ext; a.iconBg = ic.bg || null; await fsp.writeFile(path.join(ICON_DIR, a.icon), ic.buf); n++; }
  }
  await appsDB.save();
  if (n) console.log('آیکون ' + n + ' برنامه‌ی قدیمی استخراج شد.');
}
// Read the actual installed version; prefer the deployment manifest over repository metadata.
async function getInstalledAppVersion() {
  const manifestPath = path.join(ROOT, 'apkstore-custom-build.json');
  try {
    const manifest = JSON.parse(await fsp.readFile(manifestPath, 'utf8'));
    if (manifest && manifest.channelId === 'apk-store-custom-site-v1' && /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(String(manifest.version || ''))) return String(manifest.version);
  } catch (_) {}
  try {
    const pkg = JSON.parse(await fsp.readFile(path.join(ROOT, 'package.json'), 'utf8'));
    if (/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(String(pkg.version || ''))) return String(pkg.version);
  } catch (_) {}
  return 'نامشخص';
}
function compareAppVersions(current, latest) {
  return githubAppUpdater.compareVersions(current, latest);
}
app.get('/api/admin/update/check', auth, managerOnly, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  const currentVersion = await getInstalledAppVersion();
  try {
    // Reuse the shared authenticated/anonymous GitHub client: it applies the
    // optional server-side token, short-lived cache, request queue and rate-limit
    // cooldown. This endpoint must not bypass the common GitHub API controls.
    const latest = await githubAppUpdater.getLatestRelease(
      'https://github.com/Mahdibr77/apk-store',
      undefined,
      'stable',
      { token: readSmartUpdateGithubToken() }
    );
    const release = latest.release;
    const latestVersion = latest.version;
    const tag = String(release.tag_name || '');
    if (!/^v\d+\.\d+\.\d+$/.test(tag) || release.draft || release.prerelease) throw new Error('آخرین انتشار رسمی پایدار معتبر نیست.');
    const assets = Array.isArray(release.assets) ? release.assets.map(asset => asset.name) : [];
    const archiveName = 'APK-Store-' + latestVersion + '.zip';
    const checksumName = archiveName.replace(/\.zip$/, '.sha256');
    if (!assets.includes(archiveName) || !assets.includes(checksumName)) throw new Error('فایل نصب یا checksum نسخه منتشرشده کامل نیست.');
    const order = currentVersion === 'نامشخص' ? null : compareAppVersions(currentVersion, latestVersion);
    if (order === null && currentVersion !== 'نامشخص') throw new Error('مقایسه نسخه نصب‌شده ممکن نشد.');
    res.json({
      ok: true, currentVersion, latestVersion,
      updateAvailable: currentVersion === 'نامشخص' || order < 0,
      upToDate: order === 0,
      installedNewer: order > 0,
      releaseUrl: String(release.html_url || 'https://github.com/Mahdibr77/apk-store/releases/latest'),
      publishedAt: release.published_at || null,
      checkedAt: new Date().toISOString()
    });
  } catch (error) {
    res.status(502).json({ error: 'بررسی نسخه جدید انجام نشد: ' + String(error.message || 'خطای ارتباط').slice(0, 220), currentVersion });
  }
});
// ---------- به‌روزرسانی امن برنامه (فقط مدیر اصلی) ----------
const UPDATE_STATUS_FILE = '/var/lib/apk-store-updater/status.json';
app.get('/api/admin/update/status', auth, managerOnly, async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, private');
  try {
    const status = JSON.parse(await fsp.readFile(UPDATE_STATUS_FILE, 'utf8'));
    return res.json(Object.assign({}, status, { currentVersion: await getInstalledAppVersion() }));
  } catch (_) {
    return res.json({ state: 'idle', message: 'وضعیت به‌روزرسانی هنوز ثبت نشده است.', version: '', currentVersion: await getInstalledAppVersion() });
  }
});
app.post('/api/admin/update', auth, managerOnly, async (req, res) => {
  if (manualBackupInProgress || backupRestoreInProgress || backupAutomation.isRunning()) return res.status(409).json({ error: 'تا پایان عملیات بکاپ یا بازیابی برای به‌روزرسانی صبر کنید.' });
  if (busy.size) return res.status(409).json({ error: 'ابتدا آپلودهای فعال را تمام کنید.' });
  try {
    await execFileAsync('/usr/bin/sudo', ['-n', '/usr/local/sbin/apk-store-update', '--start'], { timeout: 10000, maxBuffer: 64 * 1024 });
    res.status(202).json({ ok: true, message: 'درخواست به‌روزرسانی ثبت شد.' });
  } catch (error) {
    console.error('updater launch failed:', error);
    res.status(503).json({ error: 'راه‌انداز به‌روزرسانی نصب یا پیکربندی نشده است. نصب‌کننده را به‌روزرسانی کنید.' });
  }
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'پیدا نشد.' }));
app.use((err, _req, res, _next) => {
  if (res.headersSent) return;
  const st = Number(err && (err.status || err.statusCode)) || 500;
  const code = st >= 400 && st < 600 ? st : 500;
  if (code >= 500) console.error(err);
  res.status(code).json({ error: code === 413 ? 'حجم درخواست زیاد است.' : code < 500 ? 'درخواست نامعتبر است.' : 'خطای سرور.' });
});
// Bind only to loopback: Nginx is the sole public entry point.
app.listen(PORT, '127.0.0.1', () => { console.log('APK Store running on http://localhost:' + PORT + '  (admin: /admin.html)'); backfillIcons().catch(e => console.error('backfill', e)); githubAutoUpdater.start(); });