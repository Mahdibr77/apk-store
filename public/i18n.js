(function () {
  'use strict';
  var KEY = 'apk-store-language-v1';
  var fa = {
    'مدیریت فروشگاه':'Store Management','فروشگاه فایل':'File Store','ساخت حساب مدیر اصلی':'Create Main Admin Account',
    'برای اولین ورود، نام کاربری و رمز عبور مدیر را خودت تعیین کن. این مرحله فقط یک‌بار انجام می‌شود.':'On your first visit, create the main administrator username and password. This step appears only once.',
    'نام کاربری مدیر':'Admin username','رمز عبور':'Password','تکرار رمز عبور':'Confirm password','ساخت حساب مدیر':'Create Admin Account',
    'ورود به پنل مدیریت':'Admin Panel Login','برای ادامه، اطلاعات حساب مدیر یا معاون را وارد کن.':'Enter your manager or deputy account details to continue.',
    'نام کاربری':'Username','ورود':'Sign in','پنل کاری':'Workspace','همه‌چیز برای مدیریت فایل‌ها و کاربران در یک‌جا.':'Everything you need to manage files and users in one place.',
    'سیستم فعال':'System online','آپلود فایل جدید':'Upload New File','نام *':'Name *','نسخه (اختیاری)':'Version (optional)','توضیحات':'Description',
    'رمز دانلود (اختیاری — خالی = بدون رمز)':'Download password (optional — leave empty for no password)',
    '🎲 تولید رمز':'🎲 Generate password','🎲 تولید رمز قوی':'🎲 Generate strong password','📋 کپی':'📋 Copy','فایل *':'File *',
    'آیکون (اختیاری — برای APK و EXE خودکار گرفته می‌شود)':'Icon (optional — extracted automatically for APK and EXE)',
    'شروع آپلود':'Start upload','می‌توانی چند فایل را همزمان آپلود کنی (حداکثر ۳ فایل هم‌زمان، بقیه در صف می‌مانند). اگر اینترنت قطع شود، آپلود خودکار از همان‌جا ادامه پیدا می‌کند.':'You can upload multiple files at once (up to 3 concurrent uploads; the rest are queued). If the connection drops, the upload resumes automatically.',
    'آپلودهای نیمه‌تمام':'Incomplete uploads','فایل‌های منتشرشده':'Published files','مدیریت معاون‌ها':'Manage Deputies',
    'تعریف و تنظیم دسترسی‌ها':'Create accounts and configure permissions','+ افزودن معاون':'+ Add Deputy','قالب پنل مدیریت':'Admin Panel Theme',
    'ظاهر پنل، جدا از سایت کاربر.':'Customize the admin panel independently from the public site.',
    '📐 ویرایش زنده‌ی قالب پنل':'📐 Live Panel Editor','قالب پنل':'Panel theme','اسم قالب را بنویس…':'Search themes…',
    'جستجو':'Search','لوگوی پنل (روی یکی بزن)':'Panel logo (select one)','بدون لوگوی جدا':'Use no separate logo',
    'ذخیره‌ی ظاهر پنل':'Save Panel Appearance','دکمه‌ی دانلود':'Download Button','۲۰۰ طرح. روی هر دکمه بزن تا پیش‌نمایش، رنگ و حرکتش را تنظیم کنی.':'200 designs. Select a button to customize its preview, color, and animation.',
    'قبلی':'Previous','بعدی':'Next','پیش‌فرض قالب':'Theme default','افکت دکمه‌ی دانلود':'Download button effects',
    '👆 موقع کلیک':'👆 On click','🖱 لمس / ماوس':'🖱 Touch / mouse','🎲 شانسی':'🎲 Random','📱 گوشی':'📱 Phone','💻 کامپیوتر':'💻 Desktop',
    'افکت روشن باشد':'Enable effect','دانلود فایل ↓':'Download file ↓','✔ اعمال و ذخیره':'✔ Apply and save','همین برای هر دو':'Use for both','↺ اولیه':'↺ Reset',
    'ویرایش همه‌ی متن‌ها':'Edit All Text','متن را جستجو کن و متن جدید را زیرش بنویس. خالی یعنی متن اصلی.':'Search for text and enter its replacement below. Leave empty to use the original text.',
    'جستجوی متن…':'Search text…','فقط تغییرداده‌شده‌ها':'Modified only','ذخیره':'Save','دسترسی‌ها':'Permissions',
    'نگهداری و امنیت سیستم':'System maintenance and security','مرکز به‌روزرسانی APK STORE':'APK STORE Update Center',
    'نسخه نصب‌شده را ببین؛ با یک دکمه نسخه رسمی را بررسی کن و در صورت وجود نسخه جدید، پس از تأیید، نصب و بکاپ را آغاز کن.':'Check the installed version and look for an official release. If an update is available, confirm to back up and install it.',
    'بررسی دوباره نسخه جدید':'Check for updates again','نسخه فعلی روی این سرور':'Current version on this server','نصب‌شده':'Installed',
    'نسخه‌ای که همین حالا در حال اجراست':'Version currently running','بررسی انتشار رسمی':'Check official release',
    'آخرین نسخه پایدار از GitHub بررسی می‌شود؛ در صورت وجود نسخه جدید، پس از تأیید نصب خواهد شد.':'Check GitHub for the latest stable release. If a newer version is available, it will be installed after confirmation.',
    'بررسی و نصب بروزرسانی':'Check and Install Update','آخرین نسخه منتشرشده':'Latest published version','بررسی‌شده':'Checked',
    'نسخه نصب‌شده':'Installed version','نسخه منتشرشده':'Published version','برای مشاهده آخرین وضعیت، بررسی نسخه جدید را بزن.':'Check for updates to see the latest status.',
    'مشاهده انتشار رسمی در GitHub ↗':'View official GitHub release ↗','پیش از نصب، نسخه پشتیبان تهیه می‌شود. در زمان نصب ممکن است سایت برای مدت کوتاهی در دسترس نباشد؛ پنل پس از راه‌اندازی مجدد وضعیت را بررسی می‌کند.':'A backup is created before installation. The site may be briefly unavailable during the update; the panel checks its status after restart.',
    'مرکز امنیت و نگهداری':'Security and Maintenance Center','مدیریت بکاپ و بازیابی':'Backup & Restore',
    'ساخت نسخه پشتیبان، زمان‌بندی خودکار، انتقال امن و بازیابی اطلاعات را از یکجا مدیریت کن.':'Manage backups, scheduling, secure transfers, and data restoration in one place.',
    'بکاپ شامل کد برنامه و پنل، اطلاعات و تنظیمات و فایل‌های آپلودی است.':'A backup includes the application and panel code, data, settings, and uploaded files.',
    'عملیات سریع':'QUICK ACTIONS','دریافت و بازیابی':'Download & Restore','یک نسخه کامل دریافت کن یا فایل بکاپ قبلی را برگردان.':'Download a full backup or restore a previous backup.',
    'دریافت بکاپ کامل':'Download Full Backup','ساخت و دریافت نسخه پشتیبان فعلی':'Create and download a backup of the current system',
    'انتخاب فایل بکاپ':'Select Backup File','فایل با پسوند tar.gz یا tgz':'tar.gz or tgz archive','فایل انتخاب‌شده':'Selected file',
    'فایل بکاپ انتخاب نشده است.':'No backup file selected.','↻ بازیابی بکاپ':'↻ Restore Backup','بکاپ خودکار روزانه':'Daily Automatic Backup',
    'اجرای منظم بکاپ در ساعت مشخص‌شده بر اساس زمان سرور.':'Run backups regularly at the specified server time.',
    'فعال‌سازی بکاپ خودکار':'Enable automatic backup','هر روز در زمان تعیین‌شده اجرا شود.':'Run every day at the configured time.',
    'ساعت':'Hour','دقیقه':'Minute','ثانیه':'Second','محدوده مجاز: ساعت ۰ تا ۲۳ و دقیقه و ثانیه ۰ تا ۵۹.':'Valid range: hours 0–23, minutes and seconds 0–59.',
    'مقصد ذخیره‌سازی':'Backup destination','محل نگهداری نسخه‌ها':'Storage destinations','ذخیره محلی یا ارسال بکاپ به تلگرام.':'Store backups locally or send them to Telegram.',
    'ذخیره روی همین سایت':'Store on this server','نگهداری آخرین نسخه روی سرور':'Keep the latest backup on the server','محلی':'Local',
    'ارسال به تلگرام':'Send to Telegram','ارسال فایل به گفت‌وگوی تعیین‌شده':'Send the archive to the specified chat',
    'شناسه عددی چت':'Numeric chat ID','برای حفظ توکن فعلی خالی بگذار':'Leave blank to keep the current token',
    'توکن فقط روی سرور نگهداری می‌شود و به مرورگر بازگردانده نمی‌شود.':'The token is stored on the server and is never sent back to the browser.',
    'محتوای بکاپ سایت':'Website backup contents','محتوای ارسالی به تلگرام':'Contents sent to Telegram',
    'کد برنامه و پنل مدیریت':'Application and admin panel code','اطلاعات و تنظیمات برنامه':'Application data and settings','فایل‌های آپلودشده':'Uploaded files',
    'آرشیو':'ARCHIVE','نسخه‌های ذخیره‌شده':'Saved Backups','فهرست بکاپ‌های این سرور و نسخه‌های دریافت‌شده از سرورهای دیگر.':'Backups stored on this server and archives received from other servers.',
    'در حال دریافت فهرست بکاپ‌ها…':'Loading backup list…','انتقال بین سرورها':'SERVER TRANSFER','دریافت و ارسال امن':'Secure Send & Receive',
    'برای دریافت بکاپ روی این سرور، کلید یک‌بارنمایش بساز؛ سپس مشخصات سرور مقصد را در مبدأ ثبت کن.':'Generate a one-time key on the receiving server, then configure the destination details on the sending server.',
    'کلید دریافت این سرور':'This server’s receiving key','این قسمت را روی سروری باز کن که قرار است بکاپ را دریافت کند. کلید فقط یک بار نمایش داده می‌شود؛ آن را کپی و در مبدأ ثبت کن.':'Open this section on the server that will receive the backup. The key is shown only once; copy it and configure it on the sender.',
    'ساخت کلید دریافت یک‌بارنمایش':'Generate one-time receiving key','ثبت سرور مقصد':'Add destination server','نام دلخواه سرور مقصد':'Destination server name',
    'مثلاً سرور دوم':'e.g. Secondary server','آدرس دامنه مقصد (HTTPS)':'Destination URL (HTTPS)','کلید دریافت ساخته‌شده در مقصد':'Receiving key generated on destination',
    'کلید یک‌بارنمایش مقصد':'Destination one-time key','کد برنامه و پنل':'Application and panel code','اطلاعات و تنظیمات':'Data and settings',
    'فایل‌های آپلودی':'Uploaded files','＋ ثبت این سرور مقصد':'＋ Add this destination','هنوز سروری ثبت نشده است.':'No destination server has been added.',
    'اعمال تنظیمات و اجرای بکاپ':'Save Settings & Run Backup','پس از تغییر زمان‌بندی، مقصد یا محتوای بکاپ، تنظیمات را ذخیره کن.':'Save settings after changing the schedule, destination, or backup contents.',
    'ذخیره تنظیمات بکاپ':'Save Backup Settings','▶ اجرای بکاپ همین الان':'▶ Run Backup Now',
    'وضعیت بکاپ خودکار هنوز دریافت نشده است.':'Automatic backup status has not been loaded yet.',
    'بنرهای تبلیغاتی':'Promotional Banners','تبلیغات':'Advertising','پشتیبانی تلگرام':'Telegram Support','مشاهده سایت ↗':'View Site ↗',
    'خروج':'Sign out','بستن':'Close','انصراف':'Cancel','حذف':'Delete','ویرایش':'Edit','افزودن':'Add','اعمال':'Apply',
    'ذخیره تغییرات':'Save Changes','جایگزینی فایل':'Replace File','انتخاب فایل جدید':'Choose New File',
    'ضربه بزن یا فایل را اینجا رها کن':'Tap or drop a file here','آیکون جدید (اختیاری)':'New icon (optional)',
    'برای APK و EXE اگر آیکون ندهی، خودکار از خود فایل گرفته می‌شود.':'For APK and EXE, the icon is extracted automatically if none is provided.',
    'توقف':'Pause','ادامه':'Resume','لغو آپلود':'Cancel Upload','حذف فایل انتخاب‌شده':'Remove selected file',
    'رمز جدید':'New password','رمز بعد از ذخیره دیگر قابل دیدن نیست؛ اول کپی‌اش کن.':'The password cannot be viewed after saving; copy it first.',
    'ذخیره رمز':'Save Password','حذف رمز':'Remove Password','دسترسی‌های این معاون:':'Deputy permissions:',
    'انتخاب همه':'Select all','آپلود و انتشار فایل':'Upload and publish files','ویرایش اطلاعات فایل':'Edit file details',
    'حذف فایل منتشرشده':'Delete published files','تنظیم یا حذف رمز دانلود':'Set or remove download passwords',
    'تغییر قالب سایت':'Change site theme','ظاهر، لوگو و فونت':'Appearance, logo, and fonts','تبلیغات و بنرها':'Ads and banners',
    'ویرایش متن‌ها':'Edit text','قالب و لوگوی پنل':'Panel theme and logo','پشتیبانی تلگرام':'Telegram support',
    'آپلود فایل':'Upload files','ویرایش فایل':'Edit file','حذف فایل':'Delete file','رمز دانلود':'Download password',
    'قالب سایت':'Site theme','مدیر':'Manager','معاون':'Deputy','نامشخص':'Unknown','در حال دریافت…':'Loading…',
    'خطا':'Error','موفق':'Success','ناموفق':'Failed','آماده':'Ready','در حال اجرا':'Running','به‌روز':'Up to date',
    'نسخه جدید موجود است':'Update available','نسخه نصب‌شده جدیدتر است':'Installed version is newer',
    'نسخه جدیدتر منتشر شده است. با تأیید شما، ابتدا بکاپ تهیه و سپس نصب آغاز می‌شود.':'A newer version is available. After your confirmation, a backup will be created before installation.',
    'نسخه نصب‌شده شما آخرین نسخه پایدار منتشرشده است.':'Your installed version is the latest stable release.',
    'نسخه جدید نصب و پس از راه‌اندازی مجدد تأیید شد.':'The update was installed and verified after restart.',
    'بازیابی انجام شد.':'Restore completed.','بازیابی ناموفق بود.':'Restore failed.','تنظیمات بکاپ ذخیره شد.':'Backup settings saved.',
    'عملیات بکاپ شروع شد؛ وضعیت و پیشرفت به‌صورت زنده به‌روزرسانی می‌شود.':'Backup started. Status and progress will update live.',
    'آدرس مقصد باید HTTPS باشد.':'The destination URL must use HTTPS.','نام، دامنه HTTPS و کلید دریافت معتبر مقصد را وارد کن.':'Enter a name, HTTPS destination URL, and valid receiving key.',
    'نام را وارد کنید.':'Enter a name.','فایل را انتخاب کنید.':'Choose a file.','این فایل خالی است.':'This file is empty.',
    'اتصال برقرار نشد.':'Connection failed.','اتصال قطع شد':'Connection lost','اتصال برقرار نیست':'Not connected',
    'نشست منقضی شد؛ دوباره وارد شوید تا خودکار ادامه پیدا کند':'Session expired. Sign in again to resume automatically.',
    'در حال بررسی نسخه رسمی…':'Checking the official release…','در حال دریافت آخرین انتشار پایدار از GitHub…':'Fetching the latest stable release from GitHub…',
    'بررسی کامل شد؛ برنامه به‌روز است.':'Check complete; the application is up to date.',
    'نصب لغو شد؛ نسخه فعلی تغییری نکرد.':'Installation cancelled; the current version was not changed.',
    'پیش‌نمایش قالب':'Theme preview','بستن پیش‌نمایش':'Close preview','بدون لوگوی جدا':'No separate logo',
    'تم: انتخاب سایت':'Theme: Site default','تم: تاریک':'Theme: Dark','تم: روشن':'Theme: Light','تم: خودکار':'Theme: Auto',
    'برای تغییر پوسته کلیک کن؛ این انتخاب فقط روی همین مرورگر ذخیره می‌شود.':'Click to change the theme; this choice is saved in this browser only.',
    'دانلود':'Download','حجم':'Size','نسخه':'Version','جدید':'New','به‌روز شد':'Updated',
    'نمایش SHA-256':'Show SHA-256','خطای غیرمنتظره':'Unexpected error','دریافت فایل':'Download file',
    'برگشت به پیش‌فرض':'Reset to default','✔ اعمال روی سایت':'✔ Apply to site','برگشت پنل به حالت اصلی':'Reset panel to original',
    'روی یک جزء بزن، بعد آن را بکش.':'Select an element, then drag it.','🎨 رنگ کل صفحه':'🎨 Page background color',
    'پیش‌فرض قالب':'Theme default','افزودن معاون':'Add Deputy','ویرایش فایل':'Edit file',
    'نام فایل را وارد کنید':'Enter a file name','لطفاً صبر کنید...':'Please wait...'
  };
  var words = [
    ['مدیریت','Management'],['فایل‌ها','Files'],['فایل','File'],['آپلود','Upload'],['انتشار','Publish'],['نسخه','Version'],['توضیحات','Description'],
    ['ذخیره','Save'],['حذف','Delete'],['ویرایش','Edit'],['جستجو','Search'],['قالب','Theme'],['ظاهر','Appearance'],['لوگو','Logo'],['فونت','Font'],
    ['کاربر','User'],['کاربران','Users'],['مدیر','Manager'],['معاون','Deputy'],['دسترسی','Permission'],['دسترسی‌ها','Permissions'],
    ['تبلیغات','Ads'],['بنر','Banner'],['پشتیبانی','Support'],['بکاپ','Backup'],['بازیابی','Restore'],['خودکار','Automatic'],['روزانه','Daily'],
    ['تلگرام','Telegram'],['سرور','Server'],['انتقال','Transfer'],['امن','Secure'],['ساعت','Hour'],['دقیقه','Minute'],['ثانیه','Second'],
    ['نام کاربری','Username'],['رمز عبور','Password'],['رمز','Password'],['انتخاب','Select'],['فایل جدید','New file'],['فایل‌ها','Files'],
    ['فعال','Active'],['غیرفعال','Disabled'],['روشن','On'],['خاموش','Off'],['وضعیت','Status'],['در حال','In progress'],['دریافت','Download'],
    ['ارسال','Send'],['مقصد','Destination'],['محلی','Local'],['ذخیره‌سازی','Storage'],['سایت','Site'],['پنل','Panel'],['اصلی','Main'],
    ['تغییر','Change'],['اعمال','Apply'],['بازگشت','Back'],['بعدی','Next'],['قبلی','Previous'],['بستن','Close'],['انصراف','Cancel'],
    ['خطا','Error'],['موفق','Success'],['ناموفق','Failed'],['آماده','Ready'],['جدید','New'],['کامل','Full'],['سریع','Quick'],
    ['افزودن','Add'],['ساخت','Create'],['نمایش','View'],['مشاهده','View'],['دانلود','Download'],['صفحه','Page'],['جایگزینی','Replacement'],
    ['شروع','Start'],['پایان','Finish'],['توقف','Pause'],['ادامه','Resume'],['فقط','Only'],['همه','All'],['اختیاری','Optional'],
    ['فعال‌سازی','Enable'],['انتخاب‌شده','Selected'],['ذخیره‌شده','Saved'],['منتشرشده','Published'],['جدیدتر','Newer'],['فعلی','Current']
  ];
  words.sort(function(a,b){return b[0].length-a[0].length;});
  var originalText = new WeakMap(), originalAttr = new WeakMap(), observer, busy = false;
  function translate(s) {
    if (!s || !/[\u0600-\u06FF]/.test(s)) return s;
    var trimmed = s.trim();
    if (fa[trimmed]) return s.replace(trimmed, fa[trimmed]);
    var out = s;
    words.forEach(function (p) { out = out.split(p[0]).join(p[1]); });
    return out;
  }
  function visit(root) {
    if (!root) return;
    var nodes = [], n;
    if (root.nodeType === 3) nodes.push(root);
    else {
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while ((n = walker.nextNode())) nodes.push(n);
    }
    nodes.forEach(function (node) {
      if (!originalText.has(node)) originalText.set(node, node.nodeValue);
      var source = originalText.get(node);
      var next = document.documentElement.lang === 'en' ? translate(source) : source;
      if (node.nodeValue !== next) node.nodeValue = next;
    });
    var els = root.nodeType === 1 ? [root] : [];
    if (root.querySelectorAll) els = els.concat(Array.prototype.slice.call(root.querySelectorAll('*')));
    els.forEach(function (el) {
      ['placeholder','title','aria-label','alt'].forEach(function (attr) {
        if (!el.hasAttribute || !el.hasAttribute(attr)) return;
        var key = attr;
        var saved = originalAttr.get(el) || {};
        if (!(key in saved)) saved[key] = el.getAttribute(key);
        originalAttr.set(el, saved);
        var source = saved[key], next = document.documentElement.lang === 'en' ? translate(source) : source;
        if (el.getAttribute(key) !== next) el.setAttribute(key, next);
      });
    });
  }
  function apply(lang) {
    var en = lang === 'en';
    if (observer) observer.disconnect();
    document.documentElement.lang = en ? 'en' : 'fa';
    document.documentElement.dir = en ? 'ltr' : 'rtl';
    document.body.classList.toggle('apk-lang-en', en);
    try { localStorage.setItem(KEY, en ? 'en' : 'fa'); } catch (_) {}
    visit(document.body);
    Array.prototype.forEach.call(document.querySelectorAll('.apk-language-toggle'), function (b) {
      b.textContent = en ? '🇮🇷 فارسی' : '🇬🇧 English';
      b.setAttribute('aria-label', en ? 'Switch language to Persian' : 'تغییر زبان به انگلیسی');
    });
    if (observer) observer.observe(document.body, { childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['placeholder','title','aria-label','alt'] });
  }
  function init() {
    var hosts = [];
    ['.login-brand', '.admin-top-actions'].forEach(function (sel) {
      var host = document.querySelector(sel);
      if (host) hosts.push(host);
    });
    if (!hosts.length) {
      var publicHeader = document.querySelector('.header-actions');
      if (publicHeader) hosts.push(publicHeader);
    }
    if (!hosts.length) hosts.push(document.body);
    hosts.forEach(function (host) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'apk-language-toggle in-header';
      btn.addEventListener('click', function () { apply(document.documentElement.lang === 'en' ? 'fa' : 'en'); });
      host.appendChild(btn);
    });
    observer = new MutationObserver(function (records) {
      if (busy) return;
      records.forEach(function (r) {
        if (r.type === 'childList') Array.prototype.forEach.call(r.addedNodes, function (n) { if (n.nodeType === 1 || n.nodeType === 3) visit(n); });
        else if (r.type === 'characterData') {
          var node = r.target;
          if (!originalText.has(node)) originalText.set(node, node.nodeValue);
          if (document.documentElement.lang === 'en') node.nodeValue = translate(originalText.get(node));
        } else if (r.type === 'attributes') visit(r.target);
      });
    });
    observer.observe(document.body, { childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['placeholder','title','aria-label','alt'] });
    var saved = 'fa'; try { saved = localStorage.getItem(KEY) || 'fa'; } catch (_) {}
    apply(saved === 'en' ? 'en' : 'fa');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
}());
