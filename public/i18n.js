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
    'رمز دانلود «':'Download password for “','»':'”','رمز باید حداقل ۴ کاراکتر باشد.':'Password must contain at least 4 characters.'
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
    'به‌روزرسانی با موفقیت نصب و نسخه نهایی تأیید شد.':'The update was installed successfully and the final version was verified.'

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
    'ذخیره رمز دانلود ناموفق بود: ':'Could not save download password: '

  };
  var originalText = new WeakMap();
  var originalAttr = new WeakMap();
  var observer = null;
  var pending = new Set();
  var scheduled = false;
  var SKIP = 'script,style,pre,code,textarea,input,[contenteditable="true"],[data-no-translate]';

  function exactTranslate(value) {
    if (!value || !/[\u0600-\u06FF]/.test(value)) return value;
    var trimmed = value.trim();
    if (Object.prototype.hasOwnProperty.call(fa, trimmed)) return value.replace(trimmed, fa[trimmed]);
    var patterns = [
      [/^در حال تهیه بکاپ؛ (\\d+)٪ تکمیل شده است\\.$/, 'Backup in progress; $1% complete.'],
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
      [/^در حال آپلود فونت (.+)$/, 'Uploading font $1'],
      [/^در حال ثبت درخواست نصب نسخه (.+)$/, 'Submitting update request for version $1']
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
      if (!originalText.has(node)) originalText.set(node, node.nodeValue);
      var source = originalText.get(node);
      var next = english ? exactTranslate(source) : source;
      if (node.nodeValue !== next) node.nodeValue = next;
    });

    var elements = root.nodeType === 1 ? [root] : [];
    if (root.querySelectorAll) elements = elements.concat(Array.prototype.slice.call(root.querySelectorAll('*')));
    elements.forEach(function (el) {
      if (el.matches && el.matches(SKIP)) return;
      ['placeholder', 'title', 'aria-label', 'alt'].forEach(function (attr) {
        if (!el.hasAttribute || !el.hasAttribute(attr)) return;
        var saved = originalAttr.get(el) || {};
        if (!Object.prototype.hasOwnProperty.call(saved, attr)) saved[attr] = el.getAttribute(attr);
        originalAttr.set(el, saved);
        var source = saved[attr];
        var next = english ? exactTranslate(source) : source;
        if (el.getAttribute(attr) !== next) el.setAttribute(attr, next);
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
    if (observer) observer.observe(document.body, { childList: true, subtree: true });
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
      if (document.documentElement.lang !== 'en') return;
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
        Array.prototype.forEach.call(record.addedNodes, scheduleVisit);
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });

    var saved = 'fa';
    try { saved = localStorage.getItem(KEY) || 'fa'; } catch (_) {}
    apply(saved === 'en' ? 'en' : 'fa');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
}());
