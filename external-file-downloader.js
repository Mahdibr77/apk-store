'use strict';

const dns = require('node:dns').promises;
const net = require('node:net');
const https = require('node:https');
const fs = require('node:fs');
const { Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const crypto = require('node:crypto');

const blocked = new net.BlockList();
[
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24],
  ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24],
  ['224.0.0.0', 4], ['240.0.0.0', 4]
].forEach(([address, prefix]) => blocked.addSubnet(address, prefix, 'ipv4'));
[
  ['::', 128], ['::1', 128], ['::ffff:0:0', 96], ['64:ff9b::', 96],
  ['100::', 64], ['2001:db8::', 32], ['fc00::', 7],
  ['fe80::', 10], ['ff00::', 8]
].forEach(([address, prefix]) => blocked.addSubnet(address, prefix, 'ipv6'));

function isPublicAddress(address) {
  const family = net.isIP(address);
  if (family === 4) {
    const octets = address.split('.').map(Number);
    const [a, b, c] = octets;
    if (octets.length !== 4 || octets.some(value => !Number.isInteger(value) || value < 0 || value > 255)) return false;
    return !(
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 0 && (c === 0 || c === 2)) ||
      (a === 192 && b === 88 && c === 99) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19 || b === 51 && c === 100)) ||
      (a === 203 && b === 0 && c === 113)
    );
  }
  return family === 6 && !blocked.check(address, 'ipv6');
}
function validateExternalUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) throw new Error('آدرس دانلود معتبر نیست.');
  let url;
  try { url = new URL(value.trim()); } catch (_) { throw new Error('آدرس دانلود معتبر نیست.'); }
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443') || url.hash) {
    throw new Error('فقط لینک مستقیم HTTPS روی پورت استاندارد پذیرفته می‌شود؛ لینک دارای نام کاربری یا رمز مجاز نیست.');
  }
  const host = url.hostname.toLowerCase();
  if (net.isIP(host) && !isPublicAddress(host)) throw new Error('آدرس IP مقصد عمومی نیست و برای امنیت سرور مسدود شد.');
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) throw new Error('میزبان این لینک مجاز نیست.');
  return url;
}
async function resolvePublicHost(hostname) {
  const family = net.isIP(hostname);
  const records = family ? [{ address: hostname, family }] : await dns.lookup(hostname, { all: true, verbatim: true });
  if (!records.length || records.some(record => !isPublicAddress(record.address))) throw new Error('آدرس مقصد به IP عمومی معتبر اشاره نمی‌کند؛ درخواست برای امنیت سرور مسدود شد.');
  return records[0];
}
function safeFilename(value) {
  let name = String(value || '').split(/[\\/]/).pop().replace(/[\r\n\0]/g, '').trim();
  try { name = decodeURIComponent(name); } catch (_) {}
  name = name.replace(/[^\p{L}\p{N}._ -]/gu, '_').replace(/^\.+/, '').slice(0, 180);
  return name && name !== '.' && name !== '..' ? name : '';
}
function filenameFromResponse(response, url, expectedExtension) {
  const disposition = String(response.headers['content-disposition'] || '');
  const utf = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  const basic = disposition.match(/filename\s*=\s*"?([^";]+)"?/i);
  let name = (utf ? safeFilename(utf[1]) : basic ? safeFilename(basic[1]) : '') || safeFilename(url.pathname.split('/').pop());
  const ext = String(expectedExtension || '').replace(/^\./, '').toLowerCase();
  if (!name || name === 'download' || name === 'download.bin') name = ext ? 'download.' + ext : 'download.bin';
  else if (ext && !/\.[a-z0-9]{1,15}$/i.test(name)) name += '.' + ext;
  return name;
}
function createPinnedLookup(address) {
  if (!address || typeof address.address !== 'string' || !net.isIP(address.address) ||
      ![4, 6].includes(address.family) || net.isIP(address.address) !== address.family) {
    throw new Error('آدرس IP مقصد برای اتصال معتبر نیست.');
  }
  return (_hostname, options, callback) => {
    const cb = typeof options === 'function' ? options : callback;
    const opts = typeof options === 'function' ? {} : (options || {});
    if (typeof cb !== 'function') throw new Error('تابع بازگشت DNS معتبر نیست.');
    if (opts.all) return cb(null, [{ address: address.address, family: address.family }]);
    return cb(null, address.address, address.family);
  };
}
function requestOnce(url, address, redirectsLeft) {
  return new Promise((resolve, reject) => {
    const options = {
      protocol: 'https:', hostname: url.hostname, port: 443, method: 'GET',
      path: url.pathname + url.search,
      headers: { 'User-Agent': 'APK-Store-External-Downloader/1.0', Accept: 'application/octet-stream,*/*;q=0.8' },
      servername: net.isIP(url.hostname) ? undefined : url.hostname,
      lookup: createPinnedLookup(address),
      timeout: 120000
    };
    const request = https.request(options, response => {
      const status = response.statusCode || 0;
      if ([301, 302, 303, 307, 308].includes(status)) {
        const location = response.headers.location; response.resume();
        if (!location || redirectsLeft <= 0) return reject(new Error('تعداد یا مسیر تغییرمسیرهای لینک دانلود معتبر نیست.'));
        try { return resolve({ redirect: validateExternalUrl(new URL(location, url).toString()) }); }
        catch (error) { return reject(error); }
      }
      if (status < 200 || status >= 300) { response.resume(); return reject(new Error('دریافت فایل از سایت مبدأ ناموفق بود (HTTP ' + status + ').')); }
      resolve({ response, filename: filenameFromResponse(response, url), finalUrl: url });
    });
    request.setTimeout(120000, () => request.destroy(new Error('مهلت دریافت فایل از سایت مبدأ تمام شد.')));
    request.on('error', reject); request.end();
  });
}
async function downloadExternalFile(inputUrl, destination, maxBytes, expectedSha256, expectedExtension) {
  let url = validateExternalUrl(inputUrl), result;
  for (let hop = 0; hop <= 5; hop++) {
    const address = await resolvePublicHost(url.hostname);
    result = await requestOnce(url, address, 5 - hop);
    if (!result.redirect) result.filename = filenameFromResponse(result.response, result.finalUrl, expectedExtension);
    if (!result.redirect) break;
    url = result.redirect;
  }
  if (!result || !result.response) throw new Error('مسیر دانلود بیش از حد تغییر کرد.');
  const response = result.response, declared = Number(response.headers['content-length'] || 0);
  if (declared > maxBytes) { response.destroy(); throw new Error('حجم فایل از سقف مجاز فروشگاه بیشتر است.'); }
  let received = 0;
  const hash = crypto.createHash('sha256');
  const limiter = new Transform({
    transform(chunk, _encoding, callback) {
      received += chunk.length;
      if (received > maxBytes) return callback(new Error('حجم فایل از سقف مجاز فروشگاه بیشتر است.'));
      hash.update(chunk); callback(null, chunk);
    }
  });
  try {
    await pipeline(response, limiter, fs.createWriteStream(destination, { flags: 'wx', mode: 0o600 }));
    if (received < 1 || (declared && received !== declared)) throw new Error('فایل دریافتی خالی یا ناقص است.');
    const digest = hash.digest('hex');
    if (expectedSha256 && digest !== expectedSha256.toLowerCase()) throw new Error('تطبیق SHA-256 فایل با مقدار اعلام‌شده ناموفق بود.');
    return { filename: result.filename, size: received, sha256: digest, finalUrl: result.finalUrl.toString() };
  } catch (error) {
    await fs.promises.unlink(destination).catch(() => {}); throw error;
  }
}
function normalizeExpectedSha256(value) {
  if (value === undefined || value === null || value === '') return null;
  const digest = String(value).trim().replace(/^sha256:/i, '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(digest)) throw new Error('SHA-256 باید دقیقاً ۶۴ رقم هگزادسیمال باشد.');
  return digest;
}
module.exports = { validateExternalUrl, isPublicAddress, safeFilename, filenameFromResponse, normalizeExpectedSha256, createPinnedLookup, downloadExternalFile };
