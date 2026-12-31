'use strict';

const fs = require('fs');
const path = require('path');
const { Readable, Transform } = require('stream');
const { pipeline } = require('stream/promises');

function parseGitHubRepo(input) {
  if (typeof input !== 'string') throw new Error('آدرس مخزن GitHub معتبر نیست.');
  let url;
  try { url = new URL(input.trim()); } catch (_) { throw new Error('آدرس مخزن GitHub معتبر نیست.'); }
  if (url.protocol !== 'https:' || url.hostname.toLowerCase() !== 'github.com' || url.username || url.password || url.search || url.hash) {
    throw new Error('فقط آدرس عمومی https://github.com/owner/repository پذیرفته می‌شود.');
  }
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length !== 2) throw new Error('آدرس باید دقیقاً شامل مالک و نام مخزن باشد.');
  const owner = parts[0], name = parts[1].replace(/\.git$/i, '');
  if (!/^[A-Za-z0-9-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(name)) throw new Error('نام مالک یا مخزن معتبر نیست.');
  return { owner, name, fullName: owner + '/' + name };
}

function compareVersions(a, b) {
  const parse = value => {
    const m = String(value || '').replace(/^v/i, '').match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/);
    return m ? { core: m.slice(1, 4).map(Number), pre: m[4] ? m[4].split('.') : null } : null;
  };
  const x = parse(a), y = parse(b);
  if (!x || !y) return null;
  for (let i = 0; i < 3; i++) if (x.core[i] !== y.core[i]) return x.core[i] < y.core[i] ? -1 : 1;
  if (!x.pre && !y.pre) return 0;
  if (!x.pre) return 1;
  if (!y.pre) return -1;
  for (let i = 0; i < Math.min(x.pre.length, y.pre.length); i++) {
    if (x.pre[i] === y.pre[i]) continue;
    const xn = /^\d+$/.test(x.pre[i]), yn = /^\d+$/.test(y.pre[i]);
    if (xn && yn) return Number(x.pre[i]) < Number(y.pre[i]) ? -1 : 1;
    if (xn !== yn) return xn ? -1 : 1;
    return x.pre[i] < y.pre[i] ? -1 : 1;
  }
  return Math.sign(x.pre.length - y.pre.length);
}

function selectReleaseAsset(assets, extension, pattern) {
  const ext = String(extension || '').toLowerCase().replace(/^\./, '');
  if (!/^[a-z0-9]{1,15}$/.test(ext)) throw new Error('پسوند فایل برنامه معتبر نیست.');
  let candidates = (Array.isArray(assets) ? assets : []).filter(a => a && typeof a.name === 'string' && a.name.length <= 180 && !a.name.includes('/') && !a.name.includes('\\') && !Array.from(a.name).some(ch => ch.charCodeAt(0) < 32) && path.extname(a.name).slice(1).toLowerCase() === ext);
  if (pattern) {
    const needle = String(pattern).trim().toLowerCase();
    if (!needle || needle.length > 100) throw new Error('الگوی نام فایل معتبر نیست.');
    candidates = candidates.filter(a => a.name.toLowerCase().includes(needle));
  }
  if (!candidates.length) throw new Error('در آخرین انتشار GitHub فایل .' + ext + ' سازگار پیدا نشد.');
  if (candidates.length > 1) throw new Error('چند فایل .' + ext + ' پیدا شد؛ الگوی نام فایل را در تنظیمات منبع وارد کنید.');
  const asset = candidates[0];
  if (!Number.isSafeInteger(Number(asset.size)) || Number(asset.size) < 1) throw new Error('اندازه فایل انتشار معتبر نیست.');
  if (!/^https:\/\/github\.com\//i.test(String(asset.browser_download_url || ''))) throw new Error('لینک فایل انتشار خارج از GitHub است.');
  return asset;
}

async function getLatestRelease(repo, fetchImpl) {
  const parsed = typeof repo === 'string' ? parseGitHubRepo(repo) : repo;
  const request = fetchImpl || fetch;
  const response = await request('https://api.github.com/repos/' + encodeURIComponent(parsed.owner) + '/' + encodeURIComponent(parsed.name) + '/releases/latest', {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'APK-Store-Smart-App-Updater' },
    signal: AbortSignal.timeout(20000)
  });
  if (!response.ok) throw new Error('دریافت آخرین انتشار GitHub ناموفق بود (HTTP ' + response.status + ').');
  const release = await response.json();
  const tag = String(release.tag_name || '');
  if (!/^v?\d+\.\d+\.\d+$/.test(tag) || release.draft || release.prerelease) throw new Error('آخرین انتشار پایدار مخزن معتبر نیست.');
  return { release, version: tag.replace(/^v/, '') };
}

async function downloadReleaseAsset(asset, destination, maxBytes, fetchImpl) {
  const request = fetchImpl || fetch;
  if (Number(asset.size) > maxBytes) throw new Error('حجم فایل انتشار از سقف مجاز سرور بیشتر است.');
  const response = await request(asset.browser_download_url, {
    headers: { Accept: 'application/octet-stream', 'User-Agent': 'APK-Store-Smart-App-Updater' },
    redirect: 'follow',
    signal: AbortSignal.timeout(120000)
  });
  if (!response.ok || !response.body) throw new Error('دانلود فایل انتشار ناموفق بود (HTTP ' + response.status + ').');
  const finalUrl = new URL(response.url || asset.browser_download_url);
  if (!(finalUrl.hostname === 'github.com' || finalUrl.hostname.endsWith('.githubusercontent.com'))) throw new Error('مسیر نهایی دانلود خارج از دامنه‌های معتبر GitHub است.');
  const declared = Number(response.headers.get('content-length') || 0);
  if (declared > maxBytes) throw new Error('حجم فایل دانلودی از سقف مجاز سرور بیشتر است.');
  let received = 0;
  const limiter = new Transform({
    transform(chunk, _encoding, callback) {
      received += chunk.length;
      if (received > maxBytes) return callback(new Error('حجم فایل دانلودی از سقف مجاز سرور بیشتر است.'));
      callback(null, chunk);
    }
  });
  try {
    await pipeline(Readable.fromWeb(response.body), limiter, fs.createWriteStream(destination, { flags: 'wx', mode: 0o600 }));
    if (!received || received !== Number(asset.size)) throw new Error('حجم فایل دانلودشده با اندازه اعلام‌شده GitHub مطابقت ندارد.');
    return received;
  } catch (error) {
    await fs.promises.unlink(destination).catch(() => {});
    throw error;
  }
}

module.exports = { parseGitHubRepo, compareVersions, selectReleaseAsset, getLatestRelease, downloadReleaseAsset };
