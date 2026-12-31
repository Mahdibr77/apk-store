(function () {
  'use strict';
  var KEY = 'apk-store-language-v1';
  var fa = {
    'مدیریت فروشگاه':'Store Management','فروشگاه فایل':'File Store','ساخت حساب مدیر اصلی':'Create Main Admin Account',
    'برای اولین ورود، نام کاربری و رمز عبور مدیر را خودت تعیین کن. این مرحله فقط یک‌بار انجام می‌شود.':'On your first visit, create the main administrator username and password. This step appears only once.',
    'نام کاربری مدیر':'Admin username','رمز عبور':'Password','تکرار رمز عبور':'Confirm password','ساخت حساب مدیر':'Create Admin Account',
    'ورود به پنل مدیریت':'Admin Panel Login','برای ادامه، اطلاعات حساب مدیر یا معاون را وارد کن.':'Enter your manager or deputy account details to continue.',
    'نام کاربری':'Username','ورود':'Sign in','پنل کاری':'Workspace','همه‌چیز برای مدیریت فایل‌ها و کاربران در یک‌جا.':'Everything you need to manage files and users in one place.',
    'سیستم فعال':'System online','آپلود فایل جدید':'Upload New File','انتشار از لینک مستقیم سایت دیگر':'Publish from another website URL',
    'نسخه *':'Version *','۱. آپلود فایل از دستگاه':'1. Upload file from device','فایل را از گوشی یا رایانه انتخاب و ارسال کن.':'Choose a file from your phone or computer and upload it.',
    'آپلود تکه‌ای، توقف و ادامه و بازیابی پس از قطع اتصال فعال است.':'Chunked upload, pause, resume, and recovery after connection loss are supported.',
    '۲. دریافت از لینک':'2. Fetch from URL','آدرس فایل را بده تا سرور خودش دریافت کند.':'Provide the file URL and the server will fetch it.',
    'آدرس دانلود فایل (HTTPS) *':'Direct download URL (HTTPS) *','لینک مستقیم دانلود (HTTPS)':'Direct download URL (HTTPS)','پسوند فایل *':'File extension *','دریافت، بررسی و انتشار فایل':'Fetch and publish from URL','دریافت و انتشار فایل':'Fetch and publish from URL',
    'فایل مستقیماً روی سرور دریافت می‌شود؛ مرورگر لازم نیست آن را دانلود و دوباره آپلود کند. لینک صفحه ورود یا صفحه وب به‌جای فایل پذیرفته نمی‌شود.':'The server downloads the file directly; your browser does not need to download and re-upload it. Login pages and webpages are not accepted as file downloads.',
    '۳. اتصال به GitHub':'3. Connect to GitHub','پسوند فایل انتشار (مثلاً apk یا exe)':'Release file extension (e.g. apk or exe)',
    'جایگزینی از لینک مستقیم سایت دیگر':'Replace from another website URL',
    'لینک مستقیم دانلود (HTTPS)':'Direct download URL (HTTPS)',
    'SHA-256 (اختیاری)':'SHA-256 (optional)',
    '۶۴ رقم هگزادسیمال':'64 hexadecimal characters',
    'فایل روی سرور دریافت می‌شود؛ لینک باید عمومی و مستقیم باشد و به صفحه وب یا فرم ورود نرسد.':'The server fetches the file; use a public direct link, not a webpage or login form.',
    'دریافت و انتشار از لینک مستقیم':'Fetch and publish from URL',
    'دریافت و جایگزینی از لینک':'Fetch and replace from URL',
    'سرور در حال دریافت و اعتبارسنجی فایل است…':'The server is downloading and validating the file…',
    'سرور در حال دریافت فایل و بررسی سلامت آن است؛ فایل فعلی تا پایان بررسی در دسترس می‌ماند…':'The server is downloading and verifying the file; the current file remains available until validation finishes…',
    'دریافت و منتشر شد.':'Downloaded and published.',
    'دریافت از لینک مستقیم ناموفق بود.':'Direct URL download failed.',
    'نسخه برنامه را وارد کنید.':'Enter the app version.',
    'پسوند فایل را وارد کنید.':'Enter the file extension.',
    'لینک مستقیم دانلود را وارد کنید.':'Enter the direct download URL.',
    'فایل با موفقیت جایگزین شد؛ نسخه ':'File replaced successfully; version ',
    'نام *':'Name *','نسخه (اختیاری)':'Version (optional)','توضیحات':'Description',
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
    'نام فایل را وارد کنید':'Enter a file name','لطفاً صبر کنید...':'Please wait...',
    'وضعیت راه‌اندازی دریافت نشد.':'Setup status could not be loaded.',
    'نام کاربری باید ۳ تا ۳۲ کاراکتر انگلیسی، عدد یا . _ - باشد.':'Username must be 3–32 characters and contain only English letters, numbers, dots, underscores, or hyphens.',
    'رمز باید حداقل ۸ کاراکتر و حداکثر ۷۲ بایت باشد.':'Password must be at least 8 characters and no more than 72 bytes.',
    'تکرار رمز عبور با رمز اصلی یکسان نیست.':'The password confirmation does not match.',
    'دریافت نشد':'Could not load','خطا در بررسی':'Check failed','نسخه نصب‌شده جدیدتر است':'Installed version is newer',
    'به‌روز هستید':'You are up to date','دریافت نشد':'Could not load','خطا در بررسی':'Check failed',
    'در حال بررسی نسخه رسمی…':'Checking the official release…','با موفقیت نصب شد':'Installed successfully',
    'در حال دریافت آخرین انتشار پایدار از GitHub…':'Fetching the latest stable release from GitHub…',
    'شماره نسخه جدید از مخزن رسمی دریافت نشد.':'Could not retrieve the new version number from the official repository.',
    'نصب لغو شد؛ نسخه فعلی تغییری نکرد.':'Installation cancelled; the current version was not changed.',
    'اول یک جزء را انتخاب کن.':'Select an element first.','پیش‌نمایش است؛ برای ثبت «اعمال» را بزن.':'This is a preview. Select Apply to save.',
    'قالبی پیدا نشد':'No themes found','پهن‌تر':'Wider','پنل به حالت اصلی برگشت.':'The panel has been reset.',
    'همه‌ی جابه‌جایی‌ها و اندازه‌های پنل پاک شود؟':'Reset all panel positions and sizes?',
    'خطا در آپلود؛ «ادامه» را بزنید.':'Upload error. Select Resume to continue.',
    'اتصال قطع شد؛ «ادامه» را بزنید.':'Connection lost. Select Resume to continue.',
    'در حال بررسی روی سرور...':'Verifying on the server…','✓ آپلود کامل شد':'✓ Upload completed',
    'سرور فایل را نپذیرفت':'The server rejected the file','اتصال به سرور برقرار نشد.':'Could not connect to the server.',
    'آپلود لغو شد.':'Upload cancelled.','هنوز محتوای تبلیغ را ذخیره نکرده‌ای':'You have not saved the ad content yet.',
    'این پنجره تا ':'This window will close in ',' ثانیه دیگر خودکار بسته می‌شود.':' seconds.',
    'لطفاً صبر کنید...':'Please wait...','رمز کپی شد.':'Password copied.','کپی نشد؛ رمز را دستی کپی کن.':'Copy failed; copy the password manually.',
    'اول یک رمز بنویس یا تولید کن.':'Enter or generate a password first.',
    'رمز باید حداقل ۴ کاراکتر باشد.':'Password must contain at least 4 characters.',
    'رمز دانلود با موفقیت ذخیره شد.':'Download password saved successfully.',
    'رمز دانلود ناموفق بود:':'Could not save download password:',
    'رمز این فایل حذف شود؟ بعد از آن هر کسی می‌تواند دانلود کند؟':'Remove this file password? Anyone will be able to download it afterward.',
    'این فایل رمز دارد. برای تغییر، رمز جدید را بنویسید یا «حذف رمز» را بزنید.':'This file is password-protected. Enter a new password or select Remove Password.',
    'این فایل رمز ندارد. برای قفل کردن یک رمز بنویسید (۴ تا ۱۰۰ کاراکتر).':'This file has no password. Enter one to protect it (4–100 characters).',
    'فایل‌ها':'Files','ظاهر، لوگو و فونت':'Appearance, logo, and fonts','هویت سایت و لوگو':'Site identity and logo',
    'پس‌زمینه، فونت و چیدمان':'Background, fonts, and layout','صفحه‌ی تبلیغ':'Advertising page',
    'صفحه‌های قالب':'Template pages','جستجوی قالب: نئون، ردیفی، تاریک…':'Search themes: neon, rows, dark…',
    'جستجوی حالت دکمه':'Search button styles','جستجوی متن':'Search text','جستجوی قالب':'Search themes',
    'جستجوی قالب…':'Search themes…','جستجوی قالب: نئون، ردیفی، تاریک…':'Search themes: neon, rows, dark…',
    'گوشی کوچک':'Small phone','گوشی':'Phone','گوشی بزرگ':'Large phone','آیپد':'iPad','لپ‌تاپ':'Laptop','دسکتاپ':'Desktop',
    'اول یک جزء را انتخاب کن.':'Select an element first.','پیش‌فرض پنل':'Panel default',
    'انتخاب شد: ':'Selected: ','✋ حالت جابه‌جایی':'✋ Move mode','👆 حالت باز کردن برگه‌ها':'👆 Open tabs mode',
    'روی پنل اعمال شد.':'Applied to the panel.','پنل به حالت اصلی برگشت.':'Panel restored to its original state.',
    'تبلیغ':'Advertisement','بستن بنر':'Close banner','بنر ':'Banner ',
    '⏸ توقف':'⏸ Pause','▶ ادامه':'▶ Resume','✕ لغو':'✕ Cancel',
    'خطا':'Error','مدیر':'Administrator','معاون':'Deputy','نامشخص':'Unknown','در حال دریافت…':'Loading…',
    'رمز دانلود «':'Download password for “','»':'”','رمز باید حداقل ۴ کاراکتر باشد.':'Password must contain at least 4 characters.',
    'انتخاب محتوای نسخه پشتیبان':'Choose backup contents',
    'پیش از نصب نسخه جدید، مشخص کن کدام بخش‌ها در فایل بکاپ قرار بگیرند.':'Choose which parts should be included in the backup before installing the new version.',
    'کد برنامه و پنل':'Application and admin panel code',
    'فایل‌های برنامه، رابط کاربری و اسکریپت‌ها':'Application files, user interface, and scripts',
    'اطلاعات و تنظیمات':'Data and settings',
    'حساب‌ها، داده‌ها و تنظیمات ذخیره‌شده':'Accounts, data, and saved settings',
    'فایل‌های آپلودشده':'Uploaded files',
    'APKها، تصاویر، فونت‌ها و فایل‌های کاربران':'APKs, images, fonts, and user-uploaded files',
    'تنظیمات محرمانه سرور (.env)':'Sensitive server settings (.env)',
    'شامل کلیدها و رمزهای سرور؛ آرشیو فقط با دسترسی محدود نگهداری می‌شود.':'Contains server keys and passwords. The archive is stored with restricted permissions.',
    'برای امکان بازیابی کامل، پیشنهاد می‌شود همه موارد انتخاب‌شده باقی بمانند. فایل بکاپ حاوی اطلاعات محرمانه است.':'For a complete recovery, keep all items selected. The backup may contain confidential information.',
    'تهیه بکاپ انتخابی و نصب نسخه جدید':'Back up selected items and install the update',
    'حداقل یک بخش برای بکاپ انتخاب کن.':'Select at least one backup category.',
    'در حال ثبت درخواست تهیه بکاپ و نصب نسخه':'Submitting backup and update request for version',
    'نسخه نصب‌شده از آخرین انتشار رسمی جدیدتر است؛ نیازی به نصب نیست.':'The installed version is newer than the latest official release. No update is needed.',
    'نسخه نصب‌شده شما آخرین نسخه پایدار منتشرشده است.':'Your installed version is the latest stable release.',
    'درخواست نصب ثبت شد؛ در حال آماده‌سازی بکاپ و نصب…':'Update request accepted. Preparing the backup and installation…',
    'بررسی نسخه ناموفق بود.':'Version check failed.',
    'شروع به‌روزرسانی ناموفق بود.':'Could not start the update.',
    'نسخه جدیدتر منتشر شده است. با تأیید شما، ابتدا بکاپ تهیه و سپس نصب آغاز می‌شود.':'A newer version is available. After confirmation, the selected backup will be created before installation.',
    'در حال دریافت آخرین انتشار پایدار از GitHub…':'Fetching the latest stable release from GitHub…',
    'بررسی کامل شد؛ برنامه به‌روز است.':'Check complete; the application is up to date.',
    'بررسی کامل شد؛ نسخه نصب‌شده از آخرین انتشار رسمی جدیدتر است.':'Check complete; the installed version is newer than the latest official release.',
    'در حال تهیه نسخه پشتیبان پیش از نصب':'Creating the pre-installation backup',
    'پیشرفت پردازش اطلاعات':'Backup progress',
    'نسخه فعلی روی این سرور':'Current version on this server',
    'نسخه‌ای که همین حالا در حال اجراست':'Version currently running',
    'بررسی انتشار رسمی':'Check official release',
    'آخرین نسخه پایدار از GitHub بررسی می‌شود؛ در صورت وجود نسخه جدید، پس از تأیید نصب خواهد شد.':'The latest stable release is checked on GitHub. If an update is available, you can review backup options before installation.',
    'بررسی و نصب بروزرسانی':'Check for updates',
    'آخرین نسخه منتشرشده':'Latest published version',
    'نسخه نصب‌شده':'Installed version',
    'نسخه منتشرشده':'Published version',
    'برای مشاهده آخرین وضعیت، بررسی نسخه جدید را بزن.':'Select Check for updates to see the latest status.',
    'مشاهده انتشار رسمی در GitHub ↗':'View official GitHub release ↗',
    'در حال دریافت نسخه نصب‌شده…':'Loading installed version…',
    'پیش از نصب، نسخه پشتیبان تهیه می‌شود. در زمان نصب ممکن است سایت برای مدت کوتاهی در دسترس نباشد؛ پنل پس از راه‌اندازی مجدد وضعیت را بررسی می‌کند.':'A backup is created before installation. The site may be briefly unavailable during the update. The panel checks the service after it restarts.',
    'BACKUP BEFORE UPDATE':'BACKUP BEFORE UPDATE',
    'نسخه جدید ':'New version ',
    ' پیدا شد. محتوای بکاپ را انتخاب کن و سپس نصب را شروع کن.':' found. Choose backup contents, then start the installation.',
    'حداقل یک بخش معتبر برای بکاپ انتخاب کنید.':'Select at least one valid backup category.',
    'به‌روزرسانی دیگری در حال اجراست.':'Another update is already running.',
    'نصب موجود یا فایل تنظیمات پیدا نشد.':'Existing installation or configuration file was not found.',
    'در حال بررسی آخرین نسخه پایدار...':'Checking the latest stable release…',
    'دریافت اطلاعات نسخه از GitHub ناموفق بود.':'Could not retrieve release information from GitHub.',
    'اطلاعات نسخه یا فایل‌های انتشار معتبر نیستند.':'Release information or release assets are invalid.',
    'نسخه فعلی شما آخرین نسخه است؛ نیازی به به‌روزرسانی نیست.':'Your current version is up to date. No update is needed.',
    'نسخه نصب‌شده از آخرین انتشار جدیدتر است؛ نیازی به نصب نیست.':'The installed version is newer than the latest release. No installation is needed.',
    'مقایسه نسخه نصب‌شده با نسخه انتشار ممکن نشد.':'Could not compare the installed and released versions.',
    'دانلود بسته ناموفق بود.':'Failed to download the update package.',
    'دریافت امضای هش ناموفق بود.':'Failed to download the checksum file.',
    'فایل SHA256 معتبر نیست.':'The SHA-256 checksum file is invalid.',
    'اعتبارسنجی SHA256 ناموفق بود.':'SHA-256 verification failed.',
    'در حال اعتبارسنجی محتویات بسته...':'Validating package contents…',
    'ساختار، کانال سفارشی یا نسخه بسته انتشار معتبر نیست.':'The release package structure, channel, or version is invalid.',
    'فایل‌های ضروری بسته انتشار وجود ندارند.':'Required release package files are missing.',
    'در حال تهیه بکاپ مستقل پیش از نصب...':'Creating a separate backup before installation…',
    'تهیه بکاپ ناموفق بود.':'Backup creation failed.',
    'اعتبارسنجی بکاپ پیش از نصب ناموفق بود.':'Pre-installation backup validation failed.',
    'در حال نصب فایل‌ها و وابستگی‌ها...':'Installing application files and dependencies…',
    'نصب وابستگی‌ها ناموفق بود؛ نسخه قبلی بازیابی شد.':'Dependency installation failed. The previous version was restored.',
    'در حال راه‌اندازی مجدد سرویس...':'Restarting the service…',
    'راه‌اندازی مجدد ناموفق بود؛ نسخه قبلی بازیابی شد.':'Service restart failed. The previous version was restored.',
    'بررسی سلامت ناموفق بود؛ نسخه قبلی بازیابی شد. بکاپ: ':'Health check failed. The previous version was restored. Backup: ',
    'نسخه نصب‌شده با نسخه مقصد تطابق ندارد؛ نسخه قبلی بازیابی شد.':'The installed version does not match the target version. The previous version was restored.',
    'به‌روزرسانی با موفقیت نصب و نسخه نهایی تأیید شد.':'The update was installed successfully and the final version was verified.',

    'آپلود فایل':'Upload file','ویرایش فایل':'Edit file','حذف فایل':'Delete file','رمز دانلود':'Download password',
    'قالب سایت':'Site theme','ظاهر، لوگو و فونت':'Appearance, logo, and fonts','تبلیغات و بنر':'Ads and banners',
    'پشتیبانی':'Support','مدیریت معاون‌ها':'Manage deputies','ویرایش متن‌ها':'Edit text','قالب و لوگوی پنل':'Panel theme and logo',
    'دکمه‌ی دانلود':'Download button','خطا':'Error','مدیر':'Administrator','معاون':'Deputy','(همه‌ی فرمت‌ها)':'(All formats)',
    'وضعیت راه‌اندازی دریافت نشد.':'Could not retrieve setup status.','نامشخص':'Unknown','در حال دریافت…':'Loading…',
    'دریافت نشد':'Not available','خطا در بررسی':'Check failed','نسخه جدید موجود است':'Update available',
    'نسخه نصب‌شده جدیدتر است':'Installed version is newer','به‌روز هستید':'You are up to date',
    'آخرین بررسی: ':'Last checked: ','آماده':'Ready','در حال اجرا':'Running','موفق':'Success','به‌روز':'Up to date','ناموفق':'Failed',
    ' بایت':' bytes','کیلوبایت':'KB','مگابایت':'MB','گیگابایت':'GB','ترابایت':'TB',' از ':' of ',
    'با موفقیت نصب شد':'Installed successfully','نسخه جدید نصب و پس از راه‌اندازی مجدد تأیید شد.':'The new version was installed and verified after restart.',
    'بررسی کامل شد؛ نسخه نصب‌شده از آخرین انتشار رسمی جدیدتر است.':'Check complete. The installed version is newer than the latest official release.',
    'بررسی کامل شد؛ برنامه به‌روز است.':'Check complete. The application is up to date.',
    'شماره نسخه جدید از مخزن رسمی دریافت نشد.':'Could not retrieve the new version number from the official repository.',
    'نصب لغو شد؛ نسخه فعلی تغییری نکرد.':'Installation cancelled. The current version was not changed.',
    'درخواست نصب ثبت شد؛ در حال آماده‌سازی بکاپ و نصب…':'Update request accepted. Preparing backup and installation…',
    'بررسی یا شروع بروزرسانی ناموفق بود.':'Could not check for or start the update.',
    'فایل بکاپ انتخاب نشده است.':'No backup file selected.',
    'هشدار: تمام اطلاعات فعلی برنامه با اطلاعات داخل این بکاپ جایگزین می‌شود. قبل از ادامه مطمئنی؟':'Warning: All current application data will be replaced by the contents of this backup. Are you sure you want to continue?',
    'در حال بررسی و بازیابی بکاپ؛ صفحه را نبند...':'Checking and restoring the backup. Do not close this page…',
    'بازیابی ناموفق بود.':'Restore failed.','بازیابی انجام شد.':'Restore completed.','دریافت فایل':'Download file',
    'بازیابی روی این سرور':'Restore on this server','در حال دریافت و بازیابی بکاپ…':'Downloading and restoring backup…',
    'دریافت بکاپ ناموفق بود.':'Backup download failed.','بازیابی انجام شد؛ سرور در حال راه‌اندازی مجدد است.':'Restore completed. The server is restarting.',
    'بکاپ‌های محلی':'Local backups','بکاپ‌های دریافت‌شده از سرور مبدأ':'Backups received from source server',
    'فهرست نسخه‌های ذخیره‌شده دریافت نشد.':'Could not load the list of saved backups.',
    'هنوز سروری ثبت نشده است.':'No server has been added yet.','حذف':'Delete',
    'نام، دامنه HTTPS و کلید دریافت معتبر مقصد را وارد کن.':'Enter a name, HTTPS destination URL, and valid receiving key.',
    'آدرس مقصد باید HTTPS باشد.':'The destination URL must use HTTPS.','توکن ربات تلگرام':'Telegram bot token',
    'ذخیره تنظیمات بکاپ انجام نشد: ':'Could not save backup settings: ','تنظیمات بکاپ ذخیره شد.':'Backup settings saved.',
    'تنظیمات بکاپ با موفقیت ذخیره شد.':'Backup settings saved successfully.',
    'عملیات بکاپ شروع شد؛ وضعیت و پیشرفت به‌صورت زنده به‌روزرسانی می‌شود.':'Backup started. Status and progress will update live.',
    'در صف':'Queued','در حال آپلود':'Uploading','منتظر اتصال':'Waiting for connection','متوقف شده':'Paused',
    'در حال بررسی و انتشار':'Verifying and publishing',' ثانیه':' seconds',' دقیقه':' minutes',' ساعت':' hours',' و ':' and ',
    '⏸ توقف':'⏸ Pause','▶ ادامه':'▶ Resume','↻ تلاش مجدد همین الان':'↻ Retry now','✖ لغو کامل':'✖ Cancel completely',
    ' مانده':' remaining',' · زمان: ':' · Time: ','جایگزینی: ':'Replacing: ','ارسال‌شده':'Uploaded','کل حجم':'Total size',
    'سرعت':'Speed','باقی‌مانده':'Remaining','فایل‌ها':'Files','پیشرفت کل':'Overall progress',
    'نشست منقضی شد؛ دوباره وارد شوید تا خودکار ادامه پیدا کند':'Session expired. Sign in again to resume automatically.',
    'اینترنت قطع است':'Internet connection is offline','اتصال برقرار نیست':'Not connected','آپلود روی سرور پیدا نشد.':'Upload not found on the server.',
    'خطای سرور':'Server error','اتصال قطع شد':'Connection lost','خطای غیرمنتظره':'Unexpected error',
    'آپلود لغو شد.':'Upload cancelled.','نام را وارد کنید.':'Enter a name.','فایل را انتخاب کنید.':'Select a file.',
    'این فایل خالی است.':'This file is empty.','این نوع فایل مجاز نیست. مجاز: ':'This file type is not allowed. Allowed: ',
    'رمز دانلود باید حداقل ۴ کاراکتر باشد.':'Download password must be at least 4 characters.',
    'آیکون باید حداکثر ۲ مگابایت باشد.':'The icon must be no larger than 2 MB.','خطا در آیکون':'Icon error',
    'اتصال به سرور برقرار نشد.':'Could not connect to the server.','لغو':'Cancel',
    'ذخیره تغییرات':'Save changes','✅ جایگزین شد':'✅ Replaced','در حال بررسی و انتشار…':'Verifying and publishing…',
    'منتظر اتصال… ':'Waiting for connection… ','در صف آپلود…':'Queued for upload…','در حال آپلود… ':'Uploading… ',
    'در حال آماده‌سازی…':'Preparing…','در حال ذخیره…':'Saving…','⬆ آپلود و جایگزینی':'⬆ Upload and replace',
    'ویرایش بنر':'Edit banner','بنر جدید':'New banner','تصویر آپلود شد. برای ثبت نهایی «ذخیره بنر» را بزن.':'Image uploaded. Select Save Banner to finish.',
    'حداقل یکی از عنوان، متن یا تصویر را وارد کن.':'Enter at least a title, text, or image.',
    'تاریخ پایان باید بعد از تاریخ شروع باشد.':'The end date must be after the start date.',
    'تغییرات تبلیغ ذخیره شد.':'Ad changes saved.','تبلیغ جدید ذخیره شد.':'New ad saved.',
    'رمز کپی شد.':'Password copied.','کپی نشد؛ رمز را دستی کپی کن.':'Copy failed. Copy the password manually.',
    'اول یک رمز بنویس یا تولید کن.':'Enter or generate a password first.',
    'رمز را همین حالا کپی کن؛ بعد از ذخیره دیگر دیده نمی‌شود.':'Copy the password now. It will not be shown again after saving.',
    'این فایل رمز دارد. برای تغییر، رمز جدید را بنویسید یا «حذف رمز» را بزنید.':'This file is password-protected. Enter a new password or select Remove Password.',
    'این فایل رمز ندارد. برای قفل کردن یک رمز بنویسید (۴ تا ۱۰۰ کاراکتر).':'This file is not password-protected. Enter a password (4–100 characters) to protect it.',
    'رمز باید حداقل ۴ کاراکتر باشد.':'Password must be at least 4 characters.',
    'رمز دانلود با موفقیت ذخیره شد.':'Download password saved successfully.',
    'ذخیره رمز دانلود ناموفق بود: ':'Could not save download password: ',

    'کلاسیک شیشه‌ای':'Classic Glass','تاریک · شیشه‌ای · شبکه‌ای':'Dark · Glass · Grid',
    'همان ظاهر پیش‌فرض: کارت‌های شیشه‌ای با درخشش ملایم روی زمینه‌ی تیره.':'The default look: glass cards with a subtle glow on a dark background.',
    'اپ‌استور':'App Store','روشن · لیستی · تمیز':'Light · List · Clean',
    'سبک فروشگاه‌های اپلیکیشن: لیست مرتب، آیکون گرد بزرگ و دکمه‌ی «دریافت» کپسولی.':'An app-store style layout with an organized list, large round icons, and pill-shaped download buttons.',
    'متریال (گوگل‌پلی)':'Material (Google Play)','روشن · کارت‌های برجسته':'Light · Elevated cards',
    'کارت‌های گرد با سایه‌ی ملایم، رنگ‌های ملایم بنفش و دکمه‌های «تونال» به سبک Material.':'Rounded cards with soft shadows, subtle purple colors, and Material-style tonal buttons.',
    'بنتو':'Bento','تاریک · کاشی‌های نامتقارن':'Dark · Asymmetric tiles',
    'چیدمان کاشی‌ای مدرن؛ اولین فایل بزرگ‌تر و برجسته نمایش داده می‌شود و بقیه در کاشی‌های رنگی.':'A modern tile layout: the first file is larger and emphasized, with the remaining files in colored tiles.',
    'نئون سایبر':'Cyber Neon','خیلی تیره · درخشان':'Very dark · Glowing',
    'زمینه‌ی تقریباً مشکی با خطوط شبکه، کادرهای نئونی درخشان و دکمه‌های توخالی.':'An almost-black background with grid lines, glowing neon borders, and outlined buttons.',
    'شفق قطبی':'Aurora','تاریک · گرادیان متحرک · شیشه‌ای':'Dark · Animated gradient · Glass',
    'پس‌زمینه‌ی شفق رنگارنگ و متحرک پشت کارت‌های شیشه‌ای، با عنوان گرادیانی.':'A colorful animated aurora background behind glass cards, with a gradient heading.',
    'مینیمال سفید':'White Minimal','روشن · خطی · ساده':'Light · Linear · Simple',
    'سفید و سیاه با خطوط نازک و تایپوگرافی درشت؛ بدون سایه و گرادیان.':'Black and white with thin lines and bold typography, without shadows or gradients.',
    'نئوبروتالیسم':'Neubrutalism','روشن · حاشیه‌ی ضخیم · رنگارنگ':'Light · Thick borders · Colorful',
    'حاشیه‌های ضخیم مشکی، سایه‌ی سخت و رنگ‌های تخت و شاد؛ بازیگوش و متفاوت.':'Thick black borders, hard shadows, and bright flat colors; playful and distinctive.',
    'مارکت سبز':'Green Market','مارکت آبی':'Blue Market','فیروزه و طلا':'Turquoise & Gold',
    'ویترین ورقی':'Sliding Showcase','روزنامه':'Newspaper','ترمینال':'Terminal','صفحه‌ی گوشی':'Phone Home Screen',
    'خط زمان':'Timeline','بلیت سینما':'Movie Ticket','دو ستونه':'Two Columns','داشبورد ریلی':'Rail Dashboard',
    'موج گرادیان':'Gradient Wave','بلوک‌های رنگی':'Color Blocks','نقشه‌ی مهندسی':'Blueprint','گالری طاقی':'Arch Gallery',
    'حباب آب‌نباتی':'Candy Bubbles','سوئیسی قرمز':'Red Swiss','دسکتاپ نوستالژی':'Retro Desktop','تخته‌ی یادداشت':'Notice Board',
    'سینمای تاریک':'Dark Cinema','شیشه‌ی یخی':'Frosted Glass','غروب':'Sunset','جنگل':'Forest','یاس بنفش':'Lilac',
    'صدف کرم':'Cream Shell','اقیانوس':'Ocean','انار':'Pomegranate','زغالی مینیمال':'Charcoal Minimal',
    'نعنایی':'Mint','شب پرستاره':'Starry Night','بروتال شبکه‌ای':'Brutal Grid','بروتال ردیفی':'Brutal Rows',
    'بروتال ورقی':'Brutal Slides','بروتال آبشاری':'Brutal Masonry','بروتال ویژه‌دار':'Brutal Featured',
    'بروتال زیگزاگ':'Brutal Zigzag','بروتال کاشی آیکون':'Brutal Icon Tiles','بروتال ستون کناری':'Brutal Sidebar',
    'نئون شیشه‌ای شبکه‌ای':'Neon Glass Grid','نئون شیشه‌ای ردیفی':'Neon Glass Rows','نئون شیشه‌ای ورقی':'Neon Glass Slides',
    'نئون شیشه‌ای آبشاری':'Neon Glass Masonry','نئون شیشه‌ای ویژه‌دار':'Neon Glass Featured',
    'نئون شیشه‌ای زیگزاگ':'Neon Glass Zigzag','نئون شیشه‌ای کاشی آیکون':'Neon Glass Icon Tiles',
    'نئون شیشه‌ای ستون کناری':'Neon Glass Sidebar','کاغذ قدیمی شبکه‌ای':'Vintage Paper Grid',
    'کاغذ قدیمی ردیفی':'Vintage Paper Rows','کاغذ قدیمی ورقی':'Vintage Paper Slides','کاغذ قدیمی آبشاری':'Vintage Paper Masonry',
    'کاغذ قدیمی ویژه‌دار':'Vintage Paper Featured','کاغذ قدیمی زیگزاگ':'Vintage Paper Zigzag',
    'کاغذ قدیمی کاشی آیکون':'Vintage Paper Icon Tiles','کاغذ قدیمی ستون کناری':'Vintage Paper Sidebar',
    'ترمینال رترو شبکه‌ای':'Retro Terminal Grid','ترمینال رترو ردیفی':'Retro Terminal Rows','ترمینال رترو ورقی':'Retro Terminal Slides',
    'ترمینال رترو آبشاری':'Retro Terminal Masonry','ترمینال رترو ویژه‌دار':'Retro Terminal Featured',
    'ترمینال رترو زیگزاگ':'Retro Terminal Zigzag','ترمینال رترو کاشی آیکون':'Retro Terminal Icon Tiles',
    'ترمینال رترو ستون کناری':'Retro Terminal Sidebar','خمیری پاستلی شبکه‌ای':'Pastel Clay Grid',
    'خمیری پاستلی ردیفی':'Pastel Clay Rows','خمیری پاستلی ورقی':'Pastel Clay Slides','خمیری پاستلی آبشاری':'Pastel Clay Masonry',
    'خمیری پاستلی ویژه‌دار':'Pastel Clay Featured','خمیری پاستلی زیگزاگ':'Pastel Clay Zigzag',
    'خمیری پاستلی کاشی آیکون':'Pastel Clay Icon Tiles','خمیری پاستلی ستون کناری':'Pastel Clay Sidebar',
    'سبک بروتال با چیدمان شبکه‌ای.':'Brutalist style with a grid layout.','سبک بروتال با چیدمان ردیفی.':'Brutalist style with a row layout.',
    'سبک بروتال با چیدمان ورقی.':'Brutalist style with a sliding layout.','سبک بروتال با چیدمان آبشاری.':'Brutalist style with a masonry layout.',
    'سبک بروتال با چیدمان ویژه‌دار.':'Brutalist style with featured items.','سبک بروتال با چیدمان زیگزاگ.':'Brutalist style with a zigzag layout.',
    'سبک بروتال با چیدمان کاشی آیکون.':'Brutalist style with icon tiles.','سبک بروتال با چیدمان ستون کناری.':'Brutalist style with a sidebar layout.',
    'موبایل و دسکتاپ':'Mobile and desktop','واکنش‌گرا و مرتب.':'Responsive and organized.',
    'گوشی کوچک':'Small phone','گوشی':'Phone','گوشی بزرگ':'Large phone','آیپد':'iPad','لپ‌تاپ':'Laptop','دسکتاپ':'Desktop',
    'عنصر دلخواه':'Custom element','متن این عنصر':'Element text','⬅ چپ':'⬅ Left','➡ راست':'➡ Right','⬆ بالا':'⬆ Up','⬇ پایین':'⬇ Down',
    'راست':'Right','وسط':'Center','چپ':'Left','بزرگ‌تر':'Larger','کوچک‌تر':'Smaller','⬆ بالاتر':'⬆ Move up','⬇ پایین‌تر':'⬇ Move down',
    'قالبی با این نام پیدا نشد':'No theme with this name was found.','پیش‌فرض برگشت؛ برای ثبت «اعمال» را بزن.':'Defaults restored. Select Apply to save.',
    'روی سایت اعمال شد.':'Applied to the website.','متنی پیدا نشد':'No text found','ذخیره شد.':'Saved.',
    'تم: انتخاب سایت':'Theme: Site default','تم: تاریک':'Theme: Dark','تم: روشن':'Theme: Light','تم: خودکار':'Theme: Automatic',
    'برای تغییر پوسته کلیک کن؛ این انتخاب فقط روی همین مرورگر ذخیره می‌شود.':'Click to change the theme. This preference is saved only in this browser.',
    'پشتیبانی تلگرام':'Telegram support','هنوز محتوای تبلیغ را ذخیره نکرده‌ای':'You have not saved the advertisement content yet.',
    'بستن خودکار':'Auto close','بستن تبلیغ ✕':'Close ad ✕','🔒 دانلود با رمز':'🔒 Password-protected download',
    
    'آپلود: ':'Upload: ',' · به‌روزرسانی: ':' · Updated: ',
    'روشن · لیستی':'Light · List','لیست مرتب و خلوت با دکمه‌ی نصب سبز، به سبک مارکت‌های ایرانی.':'A clean, organized list with a green install button, inspired by Iranian app stores.',
    'روشن · کارت‌های فشرده':'Light · Compact cards','کارت‌های سفید و جمع‌وجور وسط‌چین؛ مناسب وقتی فایل زیاد داری.':'Compact, centered white cards, ideal for large file collections.',
    'تاریک · شیک':'Dark · Elegant','سرمه‌ای عمیق با فیروزه‌ای و خط طلایی، با حال‌وهوای کاشی ایرانی.':'Deep navy with turquoise and gold accents, inspired by Persian tilework.',
    'پوستری · ورق‌زدن افقی':'Poster · Horizontal carousel','هر فایل یک پوستر بزرگ است و با کشیدن به چپ و راست ورق می‌خورد.':'Each file appears as a large poster. Swipe left or right to browse.',
    'کاغذی · ستونی':'Paper · Columns','صفحه‌ی اول روزنامه: سرتیتر درشت، ستون‌ها و خط‌های جداکننده.':'A newspaper front page with bold headlines, columns, and dividers.',
    'هکری · خط فرمان':'Hacker · Command line','صفحه‌ی سیاه با متن سبز و فهرستی شبیه خط فرمان.':'A black screen with green text and a command-line-style file list.',
    'آیکونی · خیلی خلوت':'Icon-based · Minimal','فایل‌ها مثل آیکون‌های صفحه‌ی اصلی گوشی کنار هم می‌نشینند.':'Files are arranged like icons on a phone home screen.',
    'تازه‌ها · عمودی':'Recent · Vertical','فایل‌ها روی یک خط عمودی، چپ و راست هم چیده می‌شوند.':'Files are arranged along a vertical timeline, alternating left and right.',
    'بلیت · رنگ گرم':'Ticket · Warm colors','هر فایل یک بلیت است با خط پرفراژ و دکمه در ته‌بلیت.':'Each file looks like a ticket, with a perforated edge and a button at the bottom.',
    'ستون کناری · دسکتاپ':'Sidebar · Desktop','عنوان و لوگو در یک ستون ثابت کنار صفحه و فایل‌ها در ستون دیگر.':'The title and logo stay in a fixed sidebar while files appear in the main column.',
    'حرفه‌ای':'Professional','طراحی مستقل: داشبورد ریلی.':'A distinct rail-dashboard design.','طراحی مستقل: موج گرادیان.':'A distinct gradient-wave design.',
    'طراحی مستقل: بلوک‌های رنگی.':'A distinct color-block design.','طراحی مستقل: نقشه‌ی مهندسی.':'A distinct blueprint-inspired design.',
    'طراحی مستقل: گالری طاقی.':'A distinct arch-gallery design.','طراحی مستقل: حباب آب‌نباتی.':'A distinct candy-bubble design.',
    'طراحی مستقل: سوئیسی قرمز.':'A distinct red Swiss design.','طراحی مستقل: دسکتاپ نوستالژی.':'A distinct nostalgic desktop design.',
    'طراحی مستقل: تخته‌ی یادداشت.':'A distinct notice-board design.','طراحی مستقل: سینمای تاریک.':'A distinct dark-cinema design.',
    'بروتال · روشن':'Brutalist · Light','نئون شیشه‌ای · تاریک':'Neon glass · Dark','کاغذ قدیمی · روشن':'Vintage paper · Light',
    'ترمینال رترو · تاریک':'Retro terminal · Dark','خمیری پاستلی · روشن':'Pastel clay · Light',
    'سبک نئون شیشه‌ای با چیدمان شبکه‌ای.':'Neon glass style with a grid layout.',
    'سبک نئون شیشه‌ای با چیدمان ردیفی.':'Neon glass style with a row layout.',
    'سبک نئون شیشه‌ای با چیدمان ورقی.':'Neon glass style with a sliding layout.',
    'سبک نئون شیشه‌ای با چیدمان آبشاری.':'Neon glass style with a masonry layout.',
    'سبک نئون شیشه‌ای با چیدمان ویژه‌دار.':'Neon glass style with featured items.',
    'سبک نئون شیشه‌ای با چیدمان زیگزاگ.':'Neon glass style with a zigzag layout.',
    'سبک نئون شیشه‌ای با چیدمان کاشی آیکون.':'Neon glass style with icon tiles.',
    'سبک نئون شیشه‌ای با چیدمان ستون کناری.':'Neon glass style with a sidebar layout.',
    'سبک کاغذ قدیمی با چیدمان شبکه‌ای.':'Vintage paper style with a grid layout.',
    'سبک کاغذ قدیمی با چیدمان ردیفی.':'Vintage paper style with a row layout.',
    'سبک کاغذ قدیمی با چیدمان ورقی.':'Vintage paper style with a sliding layout.',
    'سبک کاغذ قدیمی با چیدمان آبشاری.':'Vintage paper style with a masonry layout.',
    'سبک کاغذ قدیمی با چیدمان ویژه‌دار.':'Vintage paper style with featured items.',
    'سبک کاغذ قدیمی با چیدمان زیگزاگ.':'Vintage paper style with a zigzag layout.',
    'سبک کاغذ قدیمی با چیدمان کاشی آیکون.':'Vintage paper style with icon tiles.',
    'سبک کاغذ قدیمی با چیدمان ستون کناری.':'Vintage paper style with a sidebar layout.',
    'سبک ترمینال رترو با چیدمان شبکه‌ای.':'Retro terminal style with a grid layout.',
    'سبک ترمینال رترو با چیدمان ردیفی.':'Retro terminal style with a row layout.',
    'سبک ترمینال رترو با چیدمان ورقی.':'Retro terminal style with a sliding layout.',
    'سبک ترمینال رترو با چیدمان آبشاری.':'Retro terminal style with a masonry layout.',
    'سبک ترمینال رترو با چیدمان ویژه‌دار.':'Retro terminal style with featured items.',
    'سبک ترمینال رترو با چیدمان زیگزاگ.':'Retro terminal style with a zigzag layout.',
    'سبک ترمینال رترو با چیدمان کاشی آیکون.':'Retro terminal style with icon tiles.',
    'سبک ترمینال رترو با چیدمان ستون کناری.':'Retro terminal style with a sidebar layout.',
    'سبک خمیری پاستلی با چیدمان شبکه‌ای.':'Pastel clay style with a grid layout.',
    'سبک خمیری پاستلی با چیدمان ردیفی.':'Pastel clay style with a row layout.',
    'سبک خمیری پاستلی با چیدمان ورقی.':'Pastel clay style with a sliding layout.',
    'سبک خمیری پاستلی با چیدمان آبشاری.':'Pastel clay style with a masonry layout.',
    'سبک خمیری پاستلی با چیدمان ویژه‌دار.':'Pastel clay style with featured items.',
    'سبک خمیری پاستلی با چیدمان زیگزاگ.':'Pastel clay style with a zigzag layout.',
    'سبک خمیری پاستلی با چیدمان کاشی آیکون.':'Pastel clay style with icon tiles.',
    'سبک خمیری پاستلی با چیدمان ستون کناری.':'Pastel clay style with a sidebar layout.',
    'باریک‌تر':'Narrower','بلندتر':'Taller','کوتاه‌تر':'Shorter',' (پیش‌فرض)':' (Default)',
    'روی هر چیزی در پیش‌نمایش بزن تا انتخاب شود، بعد همان را بکش تا جابه‌جا شود. دایره‌ی آبی را بکش تا بزرگ و کوچک شود.':'Select an item in the preview, then drag it to move. Drag the blue handle to resize it.',
    '↺ پیش‌فرض این':'↺ Reset this','B ضخیم':'B Bold','↺ ترتیب اصلی':'↺ Original order',' (فعال)':' (Active)',
    'مشاهده':'View','بستن خودکار (':'Auto close (','بستن ✕':'Close ✕','بستن (':'Close (',' ثانیه)':' seconds)',
    'لطفاً ':'Please ',' ثانیه صبر کنید...':' seconds…','👁 پیش‌نمایش قالب ':'👁 Preview theme ',
    ' — هنوز روی سایت اعمال نشده است':' — not yet applied to the website',' فایل':' files','دانلود فایل  ↓':'Download file ↓',
    ' نصب شود؟ ابتدا از ':' install? First, back up ',' بخش انتخاب‌شده بکاپ تهیه می‌شود.':' selected categories.',
    'در حال ثبت درخواست تهیه بکاپ و نصب نسخه ':'Submitting the backup and installation request for version ',
    'آپلودهای در حال انجام متوقف می‌شوند (بعداً از «آپلودهای نیمه‌تمام» ادامه می‌دهی). خارج می‌شوی؟':'Active uploads will be paused (you can resume them later from Incomplete Uploads). Sign out?',
    ' تا چند لحظه دیگر صفحه تازه می‌شود.':' The page will refresh in a few moments.',
    'هنوز بکاپ محلی ذخیره نشده است.':'No local backup has been saved yet.',
    'هنوز بکاپی از سرور دیگری دریافت نشده است.':'No backup has been received from another server yet.',
    ' · کلید ثبت شده':' · Key configured',' · کلید ثبت نشده':' · Key not configured',
    ' · اجرای بعدی: ':' · Next run: ','توکن ثبت شده است؛ برای حفظ آن خالی بگذار':'Token is configured; leave blank to keep it.',
    'کلید ثبت شده است؛ برای حفظ آن خالی بگذار':'Key is configured; leave blank to keep it.',
    'کلید مشترک حداقل ۲۴ کاراکتر':'Shared key must be at least 24 characters.',
    'زمان گذشته':'Elapsed time','سرعت کل':'Overall speed','؛ بعد از چند بار تلاش وصل نشد. «ادامه» را بزنید.':'Could not reconnect after several attempts. Select Resume.',
    ' — تلاش بعدی تا ':' — next retry in ','این آپلود روی سرور پیدا نشد (لغو یا پاک شده است).':'This upload was not found on the server (it may have been cancelled or deleted).',
    'انتشار فایل بیش از حد طول کشید؛ بعداً «ادامه» را بزنید.':'Publishing took too long. Select Resume later.',
    'همگام‌سازی با سرور ناموفق بود. «ادامه» را بزنید.':'Server synchronization failed. Select Resume.',
    'خطای سرور (':'Server error (','خطا (':'Error (','آپلود «':'Upload “','» کاملاً لغو و فایل نیمه‌کاره حذف شود؟':'” completely and delete the partial file?',
    'حجم فایل بیشتر از حد مجاز (': 'File size exceeds the allowed limit (',') است.':') .',
    'فایل باید پسوند داشته باشد (مثلاً .zip).':'The file must have an extension (for example, .zip).',
    'رمز «':'Password “','\u2069 — همین حالا یادداشتش کن.':'\u2069 — write it down now.',
    '🔄 جایگزینی: ':'🔄 Replacing: ','٪ (':'% (',' · توسط ':' · by ',
    '▶ ادامه (انتخاب همان فایل)':'▶ Resume (select the same file)','این آپلود نیمه‌تمام حذف شود؟':'Delete this incomplete upload?',
    'این فایل با فایل اصلی یکی نیست (حجم اصلی: ':'This file does not match the original (original size: ',
    '). همان فایل قبلی را انتخاب کنید.':'). Select the original file again.',
    'نام این فایل («':'This file name (“','») با فایل اصلی («':'”) differs from the original (“',
    '») فرق دارد. مطمئنی همان فایل است؟':'”). Are you sure this is the same file?',
    '▶ ادامه‌ی آپلود (':'▶ Resume upload (','٪)':'%)','ویرایش «':'Edit “',' دانلود':' downloads',
    'آپلود جایگزینی در پس‌زمینه ادامه دارد؛ پیشرفتش را در «صف آپلود» بالای صفحه ببین.':'The replacement upload continues in the background. Track its progress in the Upload Queue above.',
    '⚠️ پسوند فایل جدید (.':'⚠️ The new file extension (. ',') با فایل فعلی (.':') differs from the current file (. ',
    ') فرق دارد؛ نوع فایل در سایت هم تغییر می‌کند.':'). The file type shown on the site will also change.',
    'نام الزامی است.':'Name is required.','اطلاعات فایل با موفقیت ذخیره شد.':'File details saved successfully.',
    'جایگزینی نیمه‌تمام قبلی حذف شود تا با فایل جدید شروع کنی؟':'Delete the previous incomplete replacement and start with the new file?',
    'جایگزینی قبلی لغو شد؛ حالا فایل جدید را انتخاب کن.':'The previous replacement was cancelled. Select the new file now.',
    '۱۰۰٪':'100%','✅ فایل با موفقیت جایگزین شد.':'✅ File replaced successfully.',
    'آپلود لغو شد یا روی سرور پیدا نشد.':'Upload was cancelled or not found on the server.',
    'خطا در دریافت لیست فایل‌ها':'Could not load the file list','هنوز برنامه‌ای منتشر نشده است.':'No applications have been published yet.',
    'نوع':'Type','رمز':'Password','🔒 دارد':'🔒 Protected','ندارد':'Not protected','🔒 تغییر/حذف رمز':'🔒 Change/remove password',
    '🔓 گذاشتن رمز':'🔓 Set password','» و فایل آن برای همیشه حذف شود؟':'” and permanently delete its file?',
    'شما':'You','دسترسی:':'Permission:','تغییر نام کاربری / رمز':'Change username / password',
    'آیفون':'iPhone','اندروید':'Android','آیفون کوچک':'Small iPhone','پیش‌نمایش موبایل قالب ':'Mobile theme preview ',
    '✕ بستن':'✕ Close','✓ انتخاب‌شده':'✓ Selected','اعمال دوباره‌ی رنگ‌های قالب':'Reapply theme colors',
    '✔ انتخاب این قالب':'✔ Select this theme','👁 پیش‌نمایش':'👁 Preview','📱 موبایل':'📱 Mobile',
    '» روی فرم اعمال شد. برای فعال شدن برای مشتری‌ها «ذخیره تنظیمات» را بزن (رنگ‌ها و گوشه‌ها را همین پایین می‌توانی تغییر بدهی).':'” applied to the form. Select Save Settings to publish it for customers. You can adjust colors and corners below.',
    'وزیرمتن (پیش‌فرض)':'Vazirmatn (Default)','فونت خود دستگاه':'System font','ساحل (Sahel)':'Sahel',
    'شبنم (Shabnam)':'Shabnam','صمیم (Samim)':'Samim','یکان (Yekan)':'Yekan','ایران‌سنس (IRANSans)':'IRANSans',
    'بی‌نازنین (B Nazanin)':'B Nazanin','فونت‌های آپلودشده (روی همه‌ی دستگاه‌ها کار می‌کند)':'Uploaded fonts (work on all devices)',
    'فونت‌های داخلی (فقط اگر روی دستگاه کاربر نصب باشند)':'System fonts (only if installed on the user’s device)',
    'هنوز فونتی آپلود نکرده‌ای. فونت‌های «داخلی» فقط روی دستگاه‌هایی که آن فونت را دارند دیده می‌شوند.':'No fonts uploaded yet. System fonts are visible only on devices where they are installed.',
    ' · فونت متغیر (چندوزنی)':' · Variable font (multiple weights)',' · تک‌وزن':' · Single weight','✔ انتخاب':'✔ Select',
    'فونت «':'Font “','» حذف شود؟ اگر الان فونت سایت است، به فونت پیش‌فرض برمی‌گردد.':'” will be deleted. If it is currently used by the site, the default font will be restored.',
    'فونت حذف شد.':'Font deleted.','اول فایل فونت را انتخاب کن (WOFF2، WOFF، TTF یا OTF).':'Select a font file first (WOFF2, WOFF, TTF, or OTF).',
    'فقط فایل WOFF2، WOFF، TTF یا OTF قبول می‌شود.':'Only WOFF2, WOFF, TTF, or OTF files are accepted.',
    'حجم فونت نباید بیشتر از ۸ مگابایت باشد.':'Font size must not exceed 8 MB.',
    'در حال آپلود فونت...':'Uploading font…','آپلود فونت ناموفق بود.':'Font upload failed.',
    'اول یک تصویر انتخاب کن.':'Select an image first.','حجم تصویر نباید بیشتر از ۱۵ مگابایت باشد.':'Image size must not exceed 15 MB.',
    'در حال آپلود تصویر روی سرور...':'Uploading image to the server…','آپلود ناموفق بود.':'Upload failed.',
    'در حال ذخیره...':'Saving…','تنظیمات با موفقیت ذخیره شد.':'Settings saved successfully.',
    'تنظیمات سایت با موفقیت ذخیره شد.':'Site settings saved successfully.','همه تنظیمات ظاهری، تبلیغات و پشتیبانی به حالت پیش‌فرض برگردد؟':'Reset all appearance, advertising, and support settings to defaults?',
    'در حال بازگردانی...':'Restoring…','تنظیمات به حالت پیش‌فرض برگشت.':'Settings restored to defaults.',
    'بالای لیست فایل‌ها':'Top of file list','پایین لیست فایل‌ها':'Bottom of file list',
    'غیرفعال':'Disabled','منتظر شروع':'Waiting to start','منقضی شده':'Expired','در حال نمایش':'Visible',
    'هنوز بنری نساخته‌ای. با «+ بنر جدید» شروع کن.':'No banners yet. Start by selecting “+ New Banner”.',
    'بالاتر':'Move up','پایین‌تر':'Move down','غیرفعال کردن':'Disable','فعال کردن':'Enable',
    'این بنر برای همیشه حذف شود؟':'Permanently delete this banner?','خودکار':'Automatic',
    'با پر کردن عنوان، متن یا تصویر، پیش‌نمایش بنر اینجا نمایش داده می‌شود.':'A banner preview will appear here when you enter a title, text, or image.',
    'تصویر آپلود شد. برای ثبت نهایی «ذخیره بنر» را بزن.':'Image uploaded. Select Save Banner to finish.',
    'حداقل یکی از عنوان، متن یا تصویر را وارد کن.':'Enter at least a title, text, or image.',
    'تغییرات تبلیغ ذخیره شد.':'Advertising changes saved.','تبلیغ جدید ذخیره شد.':'New advertisement saved.',
    'رمز را همین حالا کپی کن؛ بعد از ذخیره دیگر دیده نمی‌شود.':'Copy the password now. It will not be shown again after saving.',

    '<span aria-hidden="true">↻</span> در حال انجام بروزرسانی…':'<span aria-hidden="true">↻</span> Updating…',
    '<span aria-hidden="true">↻</span> بررسی نسخه جدید':'<span aria-hidden="true">↻</span> Check for updates',
    '<span aria-hidden="true">↻</span> در حال بررسی نسخه رسمی…':'<span aria-hidden="true">↻</span> Checking official release…',
    '<span aria-hidden="true">↻</span> بررسی و نصب بروزرسانی':'<span aria-hidden="true">↻</span> Check for updates',
    'اطلاعات و کد فعلی این سرور با بکاپ دریافتی جایگزین می‌شود. قبل از ادامه، نسخه فعلی به‌صورت خودکار ذخیره خواهد شد. ادامه می‌دهی؟':'The current data and code on this server will be replaced by the received backup. A snapshot of the current version will be saved automatically first. Continue?',
    '۰٪':'0%','رمز عبور (حداقل ۸ کاراکتر)':'Password (at least 8 characters)',
    'رمز جدید (خالی = بدون تغییر)':'New password (leave blank to keep unchanged)',
    ' — مدیر':' — Manager',' (متغیر)':' (Variable)','نمونه: این یک متن فارسی است ۱۲۳۴۵۶۷۸۹۰':'Example: This is a Persian text 1234567890',
    'تصویر آپلود و به‌عنوان پس‌زمینه ثبت شد. برای ذخیره سایر تغییرات، دکمه «ذخیره تنظیمات» را بزنید.':'Image uploaded and set as the background. Select Save Settings to save the remaining changes.',
    'پس‌زمینه در فرم پاک شد؛ برای اعمال، «ذخیره تنظیمات» را بزنید.':'Background removed from the form. Select Save Settings to apply.',
    'لوگو آپلود شد. برای اعمال، «ذخیره تنظیمات» را بزنید.':'Logo uploaded. Select Save Settings to apply.',
    'تصویر تبلیغ آپلود شد. برای ذخیره نهایی تغییرات دکمه «ذخیره تنظیمات» را بزنید.':'Advertisement image uploaded. Select Save Settings to save the changes.',
    'تصویر تبلیغ در فرم پاک شد؛ برای اعمال، «ذخیره تنظیمات» را بزنید.':'Advertisement image removed from the form. Select Save Settings to apply.',
    'همه تنظیمات ظاهری، تبلیغات و پشتیبانی به حالت پیش‌فرض برگردد؟ فایل‌ها و کاربران حذف نمی‌شوند.':'Reset all appearance, advertising, and support settings to defaults? Files and users will not be deleted.',
    'بنر تصویری':'Image banner',' کلیک':' clicks',
    'رمز این فایل حذف شود؟ بعد از آن هر کسی می‌تواند دانلود کند.':'Remove this file password? Afterward, anyone will be able to download it.',

    'در حال انجام بروزرسانی…':'Updating…',
    'بررسی نسخه جدید':'Check for updates',
    'در حال بررسی نسخه رسمی…':'Checking official release…',
    'بررسی و نصب بروزرسانی':'Check for updates',
    'معاون «':'Deputy “','» حذف شود؟':'” will be deleted?',
    'قالب «':'Theme “','» انتخاب شد؛ برای اعمال روی سایت «ذخیره تنظیمات» را بزن.':'” selected. Select Save Settings to apply it to the website.',
    '» آپلود و انتخاب شد؛ برای اعمال روی سایت «ذخیره تنظیمات» را بزن.':'” uploaded and selected. Select Save Settings to apply it to the website.',
    'فایل فعلی: ':'Current file: ',' · از ':' · From ',' · تا ':' · Until ',
    'اتصال به GitHub برای به‌روزرسانی خودکار':'Connect GitHub for automatic updates',
    'آدرس مخزن GitHub (اختیاری)':'GitHub repository URL (optional)',
    'الگوی نام فایل (اختیاری)':'Filename pattern (optional)',
    'نوع انتشار':'Release channel','پایدار (پیشنهادی)':'Stable (recommended)','آزمایشی (Beta / Pre-release)':'Beta / Pre-release','پایدار به‌صورت پیش‌فرض انتخاب شده؛ نسخه آزمایشی ممکن است باگ یا تغییرات ناتمام داشته باشد.':'Stable is selected by default; beta releases may contain bugs or unfinished changes.','بررسی و نصب خودکار نسخه‌های پایدار جدید':'Automatically check and install new stable releases',
    'با ثبت مخزن، سامانه هر ۶ ساعت انتشار پایدار را بررسی می‌کند. فایل فقط پس از تطبیق پسوند، اندازه، نوع محتوا و SHA-256 جایگزین می‌شود.':'After linking a repository, the system checks stable releases every 6 hours. A file is replaced only after its extension, size, content type, and SHA-256 are verified.',
    'بررسی خودکار GitHub پس از راه‌اندازی سرویس فعال می‌شود.':'Automatic GitHub checks start when the service launches.',
    'به‌روزرسانی هوشمند از GitHub':'Smart updates from GitHub',
    'ذخیره منبع':'Save source',
    'بررسی و بروزرسانی دستی':'Check and update manually',
    'در حال دریافت تنظیمات منبع…':'Loading source settings…',
    'منبع GitHub ذخیره شد.':'GitHub source saved.',
    'منبع GitHub حذف شد.':'GitHub source removed.',
    'بررسی خودکار GitHub: ':'Automatic GitHub check: ',
    ' · بررسی‌شده: ':' · Checked: ',
    ' · به‌روزرسانی موفق: ':' · Successful updates: ',
    ' · خطا: ':' · Errors: ',
    ' · آخرین اجرا: ':' · Last run: ',
    ' · اجرای بعدی: ':' · Next run: ',
    'هنوز اجرا نشده':'Not run yet',
    'پس از راه‌اندازی':'After startup',
    'وضعیت بررسی خودکار دریافت نشد: ':'Could not load automatic check status: ',
    'بررسی همه برنامه‌های متصل به GitHub در صف اجرا قرار گرفت.':'A scan of all GitHub-linked apps has been queued.',
    'بررسی خودکار هم‌اکنون در حال اجراست.':'An automatic scan is already running.',
    'بخش‌های پنل':'Panel sections',
    '⬆ آپلود':'⬆ Upload','📁 فایل‌ها':'📁 Files','🎨 قالب':'🎨 Theme','🖌 ظاهر و لوگو':'🖌 Design & logo',
    '📢 تبلیغات':'📢 Ads','💬 پشتیبانی':'💬 Support','👥 معاون‌ها':'👥 Deputies','📝 متن‌ها':'📝 Text',
    '🧩 قالب پنل':'🧩 Panel theme','⬇ دکمه‌ی دانلود':'⬇ Download button','🛡 مدیریت بکاپ':'🛡 Backups',
    '🔄 به‌روزرسانی':'🔄 Updates','🩺 سلامت و اسکن':'🩺 Health & scan',
    '🌓 خودکار':'🌓 Auto','☀️ روشن':'☀️ Light','🌙 تاریک':'🌙 Dark','نسخه‌ی پنل: ۶':'Panel version: 6',
    'مرکز پایش':'Monitoring','سلامت و امنیت فایل‌ها':'File health & security','تازه‌سازی':'Refresh',
    'وضعیت سرور و آمار فروشگاه':'Server health & store statistics','در حال دریافت وضعیت سرور…':'Loading server status…',
    'وضعیت سرویس':'Service status','برنامه‌ها':'Apps','مجموع دانلودها':'Total downloads',
    'فضای دیسک':'Disk usage','آزاد':'free','حافظه آزاد':'Available memory',
    'آپلود فعال':'Active uploads','کارهای فعال GitHub':'Active GitHub jobs','خطاهای GitHub':'Failed GitHub jobs',
    'اسکن سلامت و یکپارچگی':'File integrity scan','پیشرفت اسکن فایل‌ها':'File scan progress',
    'هنوز اسکن اجرا نشده است.':'No scan has run yet.','شروع اسکن کامل':'Start full scan',
    'این اسکن مسیر، اندازه، نوع و هش فایل‌ها را بررسی می‌کند و جایگزین آنتی‌ویروس نیست.':'This scan checks the path, size, type and hash of each file. It does not scan for malware.',
    'نتیجه بررسی فایل‌ها':'Scan results','فیلتر نتایج اسکن':'Filter scan results',
    'همه':'All','سالم':'Passed','هشدار':'Warning','در این دسته فایلی نیست.':'No files match this filter.',
    'پس از اجرای اسکن، جزئیات هر فایل اینجا نمایش داده می‌شود.':'File details will appear here after the scan.',
    'نتیجه‌ای برای نمایش وجود ندارد.':'No results yet.','برنامه‌های پربازدید':'Most downloaded apps',
    'هنوز برنامه‌ای ثبت نشده است.':'No apps yet.','اعلان‌های اخیر':'Recent notifications',
    'علامت‌گذاری به‌عنوان خوانده‌شده':'Mark all as read','اعلانی ثبت نشده است.':'No notifications yet.',
    'برنامه بدون نام':'Unnamed app','فایل بدون نام':'Unnamed file','کپی SHA-256':'Copy SHA-256',
    '✓  کد SHA-256 کپی شد.':'✓  SHA-256 copied.','!  کد را انتخاب کردم. آن را دستی کپی کنید.':'!  Select Copy to copy the highlighted hash.',
    'در حال اسکن':'Scanning','در صف اجرا':'Queued','تکمیل شد':'Completed','در حال بررسی':'Checking',
    'اسکن در حال اجرا…':'Scanning…','اجرای دوباره اسکن':'Scan again',
    'درخواست شروع اسکن به سرور ارسال می‌شود…':'Requesting a scan…',
    'اسکن کامل فایل‌ها روی سرور آغاز شد.':'The server has started scanning files.',
    'اسکن در صف اجرا قرار گرفت.':'The scan is queued.','اسکن کامل شد.':'Scan complete.',
    'سرور هنگام اسکن قبلی متوقف شده بود؛ برای اطمینان اسکن را دوباره اجرا کنید.':'The server stopped during the last scan. Run it again.',
    'بررسی سلامت فایل‌ها انجام شد':'File integrity scan complete',
    'فایل، مسیر، اندازه، نوع محتوا و SHA-256 تأیید شدند.':'File, path, size, content type and SHA-256 verified.',
    'فایل و نوع آن سالم است؛ هش SHA-256 قبلی در اطلاعات برنامه ثبت نشده بود.':'File and type verified. No previous SHA-256 was recorded for comparison.',
    'نام یا مسیر فایل ناامن است.':'Unsafe filename or path.',
    'مسیر فایل خارج از پوشه مجاز است.':'The file is outside the allowed folder.',
    'فایل معمولی نیست یا لینک نمادین است.':'The file is a symbolic link or is not a regular file.',
    'اندازه فایل خالی یا بیشتر از سقف مجاز است.':'The file is empty or exceeds the size limit.',
    'پسوند فایل با نوع ثبت‌شده برنامه مطابقت ندارد.':'The extension differs from the saved file type.',
    'این پسوند در تنظیمات سرور مجاز نیست.':'This extension is not allowed on the server.',
    'محتوای واقعی فایل با پسوند آن مطابقت ندارد.':'The file contents do not match its extension.',
    'SHA-256 ثبت‌شده در اطلاعات برنامه معتبر نیست.':'The stored SHA-256 is invalid.',
    'مغایرت SHA-256: محتوای فایل با هش ثبت‌شده متفاوت است.':'SHA-256 mismatch. The contents differ from the stored hash.',
    'بررسی فایل ناموفق بود.':'File check failed.','خطای اسکن':'Scan failed.',
    'ذخیره وضعیت اسکن ناموفق بود.':'Could not save the scan status.',
    'تنظیم منبع GitHub فقط برای مدیر اصلی مجاز است.':'Only the main manager can configure GitHub sources.'

  };
  var originalText = new WeakMap();
  var originalAttr = new WeakMap();
  var lastAppliedText = new WeakMap();
  var lastAppliedAttr = new WeakMap();
  var observer = null;
  var pending = new Set();
  var scheduled = false;
  var SKIP = 'script,style,pre,code,textarea,input,[contenteditable="true"],[data-no-translate]';

  function exactTranslate(value, node) {
    // Numeric reports are generated in fa-IR. Keep names and checksums untouched.
    if (node && node.parentElement && node.parentElement.closest('#opsPanel') && /[۰-۹]/.test(value)) {
      value = value.replace(/[۰-۹]/g, function (n) { return String(n.charCodeAt(0) - 0x06F0); })
        .replace(/٬/g, ',').replace(/٪/g, '%');
    }
    if (!value || !/[\u0600-\u06FF]/.test(value)) return value;
    var trimmed = value.trim();
    if (Object.prototype.hasOwnProperty.call(fa, trimmed)) return value.replace(trimmed, fa[trimmed]);
    var patterns = [
      [/^فعال · ([\d,]+) ساعت$/, 'Online · $1 h'],
      [/^([\d,]+)% استفاده$/, '$1% used'],
      [/^([\d,]+) دانلود$/, '$1 downloads'],
      [/^([\d,]+) از ([\d,]+) فایل$/, '$1 of $2 files'],
      [/^بررسی (\d+) از (\d+) فایل کامل شد\.$/, 'Checked $1 of $2 files.'],
      [/^(\d+) سالم، (\d+) هشدار، (\d+) خطا$/, 'Passed $1 · Warnings $2 · Errors $3'],
      [/^مشکل در بررسی فایل: (.+)$/, 'File check failed for $1'],
      [/^دریافت وضعیت اسکن ناموفق بود\. (.+)$/, 'Could not load scan status. $1'],
      [/^شروع اسکن ناموفق بود\. (.+)$/, 'Could not start the scan. $1'],
      [/^!  دریافت وضعیت عملیات ناموفق بود\. (.+)$/, '!  Could not refresh the dashboard. $1'],
      [/^در حال تهیه بکاپ؛ (\d+)٪ تکمیل شده است\.$/, 'Backup in progress; $1% complete.'],
      [/^(.+)» با موفقیت جایگزین شد\.$/, '$1” was replaced successfully.'],
      [/^(.+)» با موفقیت منتشر شد\.$/, '$1” was published successfully.'],
      [/^معاون «(.+)» حذف شود\؟$/, 'Delete deputy “$1”?'],
      [/^قالب «(.+)$/, 'Theme “$1'],
      [/^نسخه (.+)$/, 'Version $1'],
      [/^ذخیره تنظیمات ناموفق بود: (.+)$/, 'Could not save settings: $1'],
      [/^ذخیره تبلیغ ناموفق بود: (.+)$/, 'Could not save advertisement: $1'],
      [/^» انتخاب شد؛ برای اعمال روی سایت «ذخیره تنظیمات» را بزن\.$/, '” selected. Select Save Settings to apply it to the website.'],
      [/^» آپلود و انتخاب شد؛ برای اعمال روی سایت «ذخیره تنظیمات» را بزن\.$/, '” uploaded and selected. Select Save Settings to apply it to the website.'],
      [/^فایل فعلی: (.+)$/, 'Current file: $1'],
      [/^ · از (.+)$/, ' · From $1'],
      [/^ · تا (.+)$/, ' · Until $1'],
      [/^آخرین بررسی: (.+)$/, 'Last checked: $1'],
      [/^در حال ثبت درخواست نصب نسخه (.+)…$/, 'Submitting installation request for version $1…'],
      [/^نسخه (.+) پیدا شد؛ در انتظار تأیید برای تهیه بکاپ و نصب\.$/, 'Version $1 found. Waiting for confirmation to create the backup and install.'],
      [/^نسخه (.+) پیدا شده است\. پیش از نصب، از اطلاعات و فایل‌ها بکاپ تهیه می‌شود\. نصب نسخه جدید را شروع می‌کنی\؟$/, 'Version $1 is available. Data and files will be backed up before installation. Start the update?'],
      [/^آپلود «(.+)» کاملاً لغو و فایل نیمه‌کاره حذف شود\؟$/, 'Cancel upload “$1” completely and delete the partial file?'],
      [/^حجم فایل بیشتر از حد مجاز \((.+)\) است\.$/, 'The file exceeds the maximum allowed size ($1).'],
      [/^خطای سرور \((.+)\)$/, 'Server error ($1)'],
      [/^خطا \((.+)\)$/, 'Error ($1)'],
      [/^فایل فعلی: (.+)$/, 'Current file: $1'],
      [/^(.+) با موفقیت جایگزین شد\.$/, '$1 was replaced successfully.'],
      [/^(.+) با موفقیت منتشر شد\.$/, '$1 was published successfully.'],
      [/^ذخیره تنظیمات ناموفق بود: (.+)$/, 'Could not save settings: $1'],
      [/^ذخیره تنظیمات بکاپ انجام نشد: (.+)$/, 'Could not save backup settings: $1'],
      [/^ذخیره تبلیغ ناموفق بود: (.+)$/, 'Could not save advertisement: $1'],
      [/^رمز دانلود ناموفق بود: (.+)$/, 'Download password operation failed: $1'],
      [/^برنامه «(.+)» با نسخه (.+) دریافت و منتشر شد\.$/, 'App “$1” was fetched and published as version $2.'],
      [/^فایل با موفقیت جایگزین شد؛ نسخه (.+)\.$/, 'File replaced successfully; version $1.'],
      [/^پسوند فایل دریافتی با پسوند انتخاب‌شده \.(.+) مطابقت ندارد\.$/, 'Downloaded file extension does not match the selected .$1 extension.'],
      [/^پسوند فایل دریافتی با فایل فعلی مطابقت ندارد\.$/, 'Downloaded file extension does not match the current file.'],
      [/^محتوای فایل با پسوند انتخاب‌شده مطابقت ندارد\.$/, 'The file contents do not match the selected extension.'],
      [/^جایگزینی از لینک مستقیم ناموفق بود\.$/, 'Replacement from direct URL failed.'],
      [/^در حال آپلود فونت (.+)$/, 'Uploading font $1'],
      [/^در حال ثبت درخواست نصب نسخه (.+)$/, 'Submitting update request for version $1']
    ];
    for (var i = 0; i < patterns.length; i++) {
      if (patterns[i][0].test(trimmed)) return value.replace(trimmed, trimmed.replace(patterns[i][0], patterns[i][1]));
    }
    return value;
  }

  // Reverse the Persian -> English dictionary so English-only UI fragments
  // are also restored when the visitor switches back to Persian.
  var enToFa = Object.create(null);
  Object.keys(fa).forEach(function (key) {
    var value = fa[key];
    if (typeof value === 'string' && value && !Object.prototype.hasOwnProperty.call(enToFa, value)) enToFa[value] = key;
  });
  function exactPersian(value) {
    if (!value) return value;
    var trimmed = value.trim();
    if (Object.prototype.hasOwnProperty.call(enToFa, trimmed)) return value.replace(trimmed, enToFa[trimmed]);
    var patterns = [
      [/^Version (.+)$/, 'نسخه $1'],
      [/^Last checked: (.+)$/, 'آخرین بررسی: $1'],
      [/^Current file: (.+)$/, 'فایل فعلی: $1'],
      [/^Error \\((.+)\\)$/, 'خطا ($1)'],
      [/^Server error \\((.+)\\)$/, 'خطای سرور ($1)']
    ];
    for (var i = 0; i < patterns.length; i++) {
      if (patterns[i][0].test(trimmed)) return value.replace(trimmed, trimmed.replace(patterns[i][0], patterns[i][1]));
    }
    return value;
  }

  function isSkipped(node) {
    var parent = node && (node.nodeType === 1 ? node : node.parentElement);
    return !!(parent && parent.closest && parent.closest(SKIP));
  }

  function visit(root) {
    if (!root || isSkipped(root)) return;
    var nodes = [];
    if (root.nodeType === 3) {
      if (!isSkipped(root)) nodes.push(root);
    } else if (root.nodeType === 1 || root.nodeType === 9 || root.nodeType === 11) {
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: function (node) {
          return isSkipped(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
        }
      });
      var node;
      while ((node = walker.nextNode())) nodes.push(node);
    }

    var english = document.documentElement.lang === 'en';
    nodes.forEach(function (node) {
      var current = node.nodeValue;
      var last = lastAppliedText.get(node);
      if (!originalText.has(node) || (last !== undefined && current !== last)) originalText.set(node, current);
      var source = originalText.get(node);
      var next = english ? exactTranslate(source, node) : exactPersian(source);
      if (current !== next) node.nodeValue = next;
      lastAppliedText.set(node, next);
    });

    var elements = root.nodeType === 1 ? [root] : [];
    if (root.querySelectorAll) elements = elements.concat(Array.prototype.slice.call(root.querySelectorAll('*')));
    elements.forEach(function (el) {
      if (el.matches && el.matches(SKIP)) return;
      ['placeholder', 'title', 'aria-label', 'alt'].forEach(function (attr) {
        if (!el.hasAttribute || !el.hasAttribute(attr)) return;
        var saved = originalAttr.get(el) || {};
        var applied = lastAppliedAttr.get(el) || {};
        var current = el.getAttribute(attr);
        if (!Object.prototype.hasOwnProperty.call(saved, attr) || (Object.prototype.hasOwnProperty.call(applied, attr) && current !== applied[attr])) saved[attr] = current;
        originalAttr.set(el, saved);
        var source = saved[attr];
        var next = english ? exactTranslate(source) : exactPersian(source);
        if (current !== next) el.setAttribute(attr, next);
        applied[attr] = next;
        lastAppliedAttr.set(el, applied);
      });
    });
  }

  function apply(lang) {
    var english = lang === 'en';
    if (observer) observer.disconnect();
    document.documentElement.lang = english ? 'en' : 'fa';
    document.documentElement.dir = english ? 'ltr' : 'rtl';
    document.body.classList.toggle('apk-lang-en', english);
    try { localStorage.setItem(KEY, english ? 'en' : 'fa'); } catch (_) {}
    visit(document.body);
    Array.prototype.forEach.call(document.querySelectorAll('.apk-language-toggle'), function (button) {
      button.textContent = english ? '🇮🇷 فارسی' : '🇬🇧 English';
      button.setAttribute('aria-label', english ? 'Switch language to Persian' : 'تغییر زبان به انگلیسی');
    });
    if (observer) observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label', 'alt']
    });
    document.dispatchEvent(new CustomEvent('apk-store:languagechange', { detail: { language: english ? 'en' : 'fa' } }));
  }

  function scheduleVisit(node) {
    if (!node || (node.nodeType !== 1 && node.nodeType !== 3)) return;
    pending.add(node);
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(function () {
      scheduled = false;
      var batch = Array.from(pending);
      pending.clear();
      batch.forEach(visit);
    });
  }

  function init() {
    var hosts = [];
    ['.login-brand', '.admin-top-actions'].forEach(function (selector) {
      var host = document.querySelector(selector);
      if (host) hosts.push(host);
    });
    if (!hosts.length) {
      var header = document.querySelector('.header-actions');
      if (header) hosts.push(header);
    }
    if (!hosts.length) hosts.push(document.body);

    hosts.forEach(function (host) {
      if (host.querySelector('.apk-language-toggle')) return;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'apk-language-toggle in-header';
      button.addEventListener('click', function () {
        apply(document.documentElement.lang === 'en' ? 'fa' : 'en');
      });
      host.appendChild(button);
    });

    observer = new MutationObserver(function (records) {
      records.forEach(function (record) {
        if (record.type === 'attributes' || record.type === 'characterData') scheduleVisit(record.target);
        else Array.prototype.forEach.call(record.addedNodes, scheduleVisit);
      });
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label', 'alt']
    });

    var saved = 'fa';
    try { saved = localStorage.getItem(KEY) || 'fa'; } catch (_) {}
    apply(saved === 'en' ? 'en' : 'fa');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
}());
