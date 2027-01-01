'use strict';

const fs = require('fs');
const path = require('path');
const { Readable, Transform } = require('stream');
const { pipeline } = require('stream/promises');


const APK_ABIS = ['arm64-v8a', 'armeabi-v7a', 'armeabi', 'x86_64', 'x86', 'mips64', 'mips'];

async function inspectApkAbis(filePath) {
  const handle = await fs.promises.open(filePath, 'r');
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size < 22) throw new Error('فایل APK برای بررسی معماری معتبر نیست.');
    const tailLength = Math.min(stat.size, 22 + 65535);
    const tail = Buffer.alloc(tailLength);
    let tailRead = 0;
    while (tailRead < tailLength) {
      const part = await handle.read(tail, tailRead, tailLength - tailRead, stat.size - tailLength + tailRead);
      if (!part.bytesRead) throw new Error('خواندن انتهای فایل APK کامل نشد.');
      tailRead += part.bytesRead;
    }
    let eocd = -1;
    for (let i = tail.length - 22; i >= 0; i--) {
      if (tail.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('ساختار ZIP فایل APK قابل بررسی نیست.');
    const entries = tail.readUInt16LE(eocd + 10);
    const centralSize = tail.readUInt32LE(eocd + 12);
    const centralOffset = tail.readUInt32LE(eocd + 16);
    if (entries === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) throw new Error('ساختار ZIP64 برای تشخیص معماری این APK پشتیبانی نمی‌شود.');
    if (centralSize > 64 * 1024 * 1024 || centralOffset + centralSize > stat.size) throw new Error('فهرست فایل‌های APK خارج از محدوده معتبر است.');
    const central = Buffer.alloc(centralSize);
    let centralRead = 0;
    while (centralRead < centralSize) {
      const part = await handle.read(central, centralRead, centralSize - centralRead, centralOffset + centralRead);
      if (!part.bytesRead) throw new Error('خواندن فهرست APK کامل نشد.');
      centralRead += part.bytesRead;
    }
    const found = new Set();
    let offset = 0;
    for (let i = 0; i < entries; i++) {
      if (offset + 46 > central.length || central.readUInt32LE(offset) !== 0x02014b50) throw new Error('فهرست فایل‌های APK خراب یا ناقص است.');
      const nameLength = central.readUInt16LE(offset + 28);
      const extraLength = central.readUInt16LE(offset + 30);
      const commentLength = central.readUInt16LE(offset + 32);
      if (offset + 46 + nameLength + extraLength + commentLength > central.length) throw new Error('نام فایل در فهرست APK ناقص است.');
      const name = central.toString('utf8', offset + 46, offset + 46 + nameLength);
      const match = name.match(/^lib\/([^/]+)\//);
      if (match && APK_ABIS.includes(match[1])) found.add(match[1]);
      offset += 46 + nameLength + extraLength + commentLength;
    }
    // APKs without native libraries are architecture-independent (universal).
    return found.size ? Array.from(found).sort() : ['universal'];
  } finally {
    await handle.close();
  }
}

function selectApkAssetForAbis(assets, targetAbis, pattern) {
  const abis = Array.isArray(targetAbis) ? targetAbis.slice().sort() : [];
  if (!abis.length) throw new Error('معماری APK فعلی قابل تشخیص نیست؛ برای جلوگیری از جایگزینی اشتباه، به‌روزرسانی خودکار متوقف شد.');
  const extAssets = (Array.isArray(assets) ? assets : []).filter(a => a && typeof a.name === 'string' && path.extname(a.name).slice(1).toLowerCase() === 'apk');
  let candidates;
  if (pattern) {
    const needle = String(pattern).trim().toLowerCase();
    if (!needle || needle.length > 100) throw new Error('الگوی نام فایل معتبر نیست.');
    candidates = extAssets.filter(a => a.name.toLowerCase().includes(needle));
  } else if (abis.length > 1) {
    candidates = extAssets.filter(a => /(^|[._-])universal([._-]|$)/i.test(a.name));
  } else {
    const abi = abis[0];
    const abiPattern = new RegExp('(^|[._-])' + abi + '([._-]|$)', 'i');
    candidates = extAssets.filter(a => abiPattern.test(a.name));
  }
  if (!candidates.length) throw new Error('در انتشار جدید، APK متناظر با معماری ' + abis.join(', ') + ' پیدا نشد.');
  if (candidates.length > 1) throw new Error('چند APK با معماری هدف پیدا شد؛ الگوی نام فایل را دقیق‌تر وارد کنید.');
  return selectReleaseAsset(candidates, 'apk');
}

function sameAbiSet(left, right) {
  const a = Array.isArray(left) ? left.slice().sort() : [];
  const b = Array.isArray(right) ? right.slice().sort() : [];
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function parseGitHubRepo(input) {
  if (typeof input !== 'string') throw new Error('آدرس مخزن GitHub معتبر نیست.');
  let url;
  try { url = new URL(input.trim()); } catch (_) { throw new Error('آدرس مخزن GitHub معتبر نیست.'); }
  if (url.protocol !== 'https:' || url.hostname.toLowerCase() !== 'github.com' || url.username || url.password || url.search || url.hash) {
    throw new Error('فقط آدرس عمومی https://github.com/owner/repository پذیرفته می‌شود.');
  }
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length !== 2) throw new Error('آدرس باید دقیقاً شامل مالک و نام مخزن باشد.');
  const owner = parts[0], name = parts[1].replace(/[.]git$/i, '');
  if (!/^[A-Za-z0-9-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(name)) throw new Error('نام مالک یا مخزن معتبر نیست.');
  return { owner, name, fullName: owner + '/' + name };
}

function compareVersions(a, b) {
  const parse = value => {
    const m = String(value || '').replace(/^v/i, '').match(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/);
    if (!m) return null;
    const pre = m[4] ? m[4].split('.') : null;
    if (pre && pre.some(id => /^\d+$/.test(id) && id.length > 1 && id[0] === '0')) return null;
    return { core: m.slice(1, 4).map(BigInt), pre };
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
    if (xn && yn) return BigInt(x.pre[i]) < BigInt(y.pre[i]) ? -1 : 1;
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

let githubApiBlockedUntil = 0;
let githubApiQueue = Promise.resolve();
const githubReleaseCache = new Map();
function githubApiError(response, body, channel) {
 const status=Number(response.status)||0,message=String(body&&body.message||''),h=response.headers;
 const remaining=h&&h.get?h.get('x-ratelimit-remaining'):null,reset=h&&h.get?Number(h.get('x-ratelimit-reset')):0,retry=h&&h.get?Number(h.get('retry-after')):0;
 const rateLimited=(status===403||status===429)&&(remaining==='0'||/rate limit|abuse detection|secondary rate/i.test(message)||status===429);
 const error=new Error(rateLimited?'محدودیت درخواست GitHub فعال شده است. بررسی نسخه‌ها تا پایان زمان محدودیت متوقف شد.':status===403?'GitHub دسترسی API را رد کرد (403). مجوز مخزن یا توکن را بررسی کنید. پاسخ: '+(message||'بدون توضیح'):status===404?'مخزن یا انتشار GitHub پیدا نشد (404). برای مخزن خصوصی، توکن با دسترسی خواندن Contents و Metadata ثبت کنید.':status===401?'GitHub Token نامعتبر یا منقضی شده است (401). توکن را در تنظیمات بررسی کنید.':'دریافت '+(channel==='beta'?'انتشارهای آزمایشی':'آخرین انتشار پایدار')+' GitHub ناموفق بود (HTTP '+status+'). '+message);
 error.status=status;error.rateLimited=rateLimited;error.retryAfterMs=rateLimited?(retry>0?retry*1000:remaining==='0'&&reset>0?Math.max(1000,(reset-Math.floor(Date.now()/1000))*1000):60000):0;return error;
}
function isGithubRateLimited(){return Date.now()<githubApiBlockedUntil;}
function queueGithubApiRequest(task){const next=githubApiQueue.then(task,task);githubApiQueue=next.catch(()=>{});return next;}
async function getLatestRelease(repo,fetchImpl,channel,options={}){
 const parsed=typeof repo==='string'?parseGitHubRepo(repo):repo,request=fetchImpl||fetch,selectedChannel=channel==='beta'?'beta':'stable',token=typeof options.token==='string'?options.token.trim():'';
 const crypto=require('crypto'),tokenKey=token?crypto.createHash('sha256').update(token).digest('hex'):'anonymous';
 const cacheKey=String(parsed.fullName||(parsed.owner+'/'+parsed.name)).toLowerCase()+':'+selectedChannel+':'+tokenKey;
 const cached=githubReleaseCache.get(cacheKey);if(cached&&cached.expiresAt>Date.now())return cached.value;
 return queueGithubApiRequest(async()=>{
  const fresh=githubReleaseCache.get(cacheKey);if(fresh&&fresh.expiresAt>Date.now())return fresh.value;
  if(isGithubRateLimited()){const error=new Error('درخواست‌های GitHub موقتاً متوقف شده‌اند؛ پس از پایان محدودیت دوباره بررسی کنید.');error.status=429;error.rateLimited=true;error.retryAfterMs=githubApiBlockedUntil-Date.now();throw error;}
  const baseUrl='https://api.github.com/repos/'+encodeURIComponent(parsed.owner)+'/'+encodeURIComponent(parsed.name),headers={Accept:'application/vnd.github+json','User-Agent':'APK-Store-Smart-App-Updater','X-GitHub-Api-Version':'2022-11-28'};
  if(token)headers.Authorization='Bearer '+token;
  const endpoint=selectedChannel==='stable'?'/releases/latest':'/releases?per_page=30';
  const response=await request(baseUrl+endpoint,{headers,signal:AbortSignal.timeout(20000)});
  if(!response.ok){let body={};try{body=await(response.clone?response.clone():response).json();}catch(_){}const error=githubApiError(response,body,selectedChannel);if(error.rateLimited)githubApiBlockedUntil=Math.max(githubApiBlockedUntil,Date.now()+error.retryAfterMs);throw error;}
  let releases=await response.json();if(selectedChannel==='stable')releases=[releases];else{if(!Array.isArray(releases))throw new Error('پاسخ انتشارهای GitHub معتبر نیست.');releases=releases.filter(release=>release&&!release.draft);}
  const eligible=releases.filter(release=>release&&!release.draft&&(selectedChannel==='stable'?!release.prerelease:release.prerelease)&&/^v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(String(release.tag_name||'')));
  if(!eligible.length)throw new Error(selectedChannel==='beta'?'نسخه آزمایشی معتبر در GitHub پیدا نشد.':'انتشار پایدار معتبر در GitHub پیدا نشد.');
  eligible.sort((a,b)=>compareVersions(String(b.tag_name).replace(/^v/,''),String(a.tag_name).replace(/^v/,''))||new Date(b.published_at||b.created_at||0)-new Date(a.published_at||a.created_at||0));
  const release=eligible[0],value={release,version:String(release.tag_name).replace(/^v/,'')};githubReleaseCache.set(cacheKey,{value,expiresAt:Date.now()+60000});return value;
});
}

async function downloadReleaseAsset(asset, destination, maxBytes, fetchImpl, onProgress, options = {}) {
  const request = fetchImpl || fetch;
  if (Number(asset.size) > maxBytes) throw new Error('حجم فایل انتشار از سقف مجاز سرور بیشتر است.');
  const assetUrl = new URL(asset.browser_download_url);
  const downloadHeaders = { Accept: 'application/octet-stream', 'User-Agent': 'APK-Store-Smart-App-Updater' };
  if (options.token && assetUrl.hostname === 'github.com') downloadHeaders.Authorization = 'Bearer ' + options.token;
  const response = await request(asset.browser_download_url, {
    headers: downloadHeaders,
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
      if (typeof onProgress === 'function') {
        try { onProgress(received, Number(asset.size) || declared || 0); } catch (_) {}
      }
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

module.exports = { parseGitHubRepo, compareVersions, selectReleaseAsset, inspectApkAbis, selectApkAssetForAbis, sameAbiSet, getLatestRelease, downloadReleaseAsset, githubApiError, isGithubRateLimited };
