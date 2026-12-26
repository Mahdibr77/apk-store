<p align="center">
  <a href="README.md">🇬🇧 English</a> &nbsp;|&nbsp; <a href="README.fa.md">🇮🇷 فارسی</a>
</p>

<h1 align="center">📦 APK Store</h1>

<h3 align="center" dir="rtl">فروشگاه دانلود فایل روی سرور خودت، با پنل مدیریت فارسی</h3>

<p align="center">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white">
  <img alt="nginx" src="https://img.shields.io/badge/nginx-SSL-009639?logo=nginx&logoColor=white">
  <img alt="OS" src="https://img.shields.io/badge/Ubuntu%20%7C%20Debian-supported-E95420?logo=ubuntu&logoColor=white">
</p>

<p align="center" dir="rtl">فایل آپلود و منتشر کن، ظاهر سایت و پنل را طراحی کن، به معاون‌ها دسترسی بده و همه‌چیز را با <b>یک دستور</b> نصب کن.</p>

---

<h2 dir="rtl">🚀 نصب در یک دستور</h2>

<p dir="rtl"><b>⚡ نصب سریع</b> <sub>(بقیه‌ی چیزها رو نصب‌کننده ازت می‌پرسه)</sub></p>

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo bash
```

<p dir="rtl"><b>🌐 با دامنه</b> <sub>(SSL خودکار با Let's Encrypt)</sub></p>

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo DOMAIN=example.com EMAIL=you@example.com bash
```

<p dir="rtl"><b>🇬🇧 نصب با زبان انگلیسی</b></p>

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo UI_LANG=en bash
```

<p dir="rtl"><sub>مخصوص Ubuntu و Debian · با دسترسی root یا sudo · برای SSL، DNS دامنه باید به سرور اشاره کنه و پورت‌های 80 و 443 باز باشن</sub></p>

<p align="center" dir="rtl">
  <b>ظاهر نصب‌کننده</b><br>
  <img src="screenshots/install-terminal-fa.png" alt="خروجی نصب‌کننده" width="100%">
</p>

<h2 dir="rtl">✨ امکانات</h2>

<table dir="rtl">
<tr>
<td width="50%" valign="top" dir="rtl"><h4 dir="rtl">📁 فایل‌ها</h4>آپلود با ادامه پس از قطعی، نمایش زنده‌ی پیشرفت و سرعت، رمز دانلود و کد SHA-256</td>
<td width="50%" valign="top" dir="rtl"><h4 dir="rtl">🎨 ظاهر</h4>۷۸ قالب، تم تاریک، روشن و خودکار، لوگو، فونت و رنگ دلخواه</td>
</tr>
<tr>
<td width="50%" valign="top" dir="rtl"><h4 dir="rtl">📐 ویرایشگر زنده</h4>جابه‌جایی، تغییر اندازه و رنگ اجزا با لمس یا ماوس</td>
<td width="50%" valign="top" dir="rtl"><h4 dir="rtl">⬇️ دکمه‌ی دانلود</h4>۲۰۰ طرح، ۱۰ حرکت زنده و افکت کلیک و لمس</td>
</tr>
<tr>
<td width="50%" valign="top" dir="rtl"><h4 dir="rtl">👥 معاون‌ها</h4>دسترسی جداگانه برای هر بخش و تولید رمز قوی</td>
<td width="50%" valign="top" dir="rtl"><h4 dir="rtl">📢 تبلیغات</h4>بنر، صفحه‌ی تبلیغ و دکمه‌ی پشتیبانی تلگرام</td>
</tr>
<tr>
<td width="50%" valign="top" dir="rtl"><h4 dir="rtl">📝 متن‌ها</h4>تغییر متن‌های سایت و پنل</td>
<td width="50%" valign="top" dir="rtl"><h4 dir="rtl">🔒 امنیت</h4>رمزهای هش‌شده، محدودیت تلاش ورود و سرآیندهای امنیتی</td>
</tr>
</table>

<h2 dir="rtl">📱 نمونه‌ی محیط</h2>

<table align="center">
<tr>
<td align="center" valign="top" width="50%"><img src="screenshots/user.jpg" width="300" alt="پنل کاربر"><br><b dir="rtl">پنل کاربر</b></td>
<td align="center" valign="top" width="50%"><img src="screenshots/admin.jpg" width="300" alt="پنل مدیریت"><br><b dir="rtl">پنل مدیریت</b></td>
</tr>
</table>

<h2 dir="rtl">🧭 سؤال‌های نصب‌کننده</h2>

<ol dir="rtl">
<li dir="rtl"><b>زبان:</b> انگلیسی، یا فارسی با حروف انگلیسی.</li>
<li dir="rtl"><b>دامنه:</b> اگر دامنه نداری، Enter بزن تا با IP سرور بالا بیاید.</li>
<li dir="rtl"><b>ایمیل:</b> اختیاری است و فقط با دامنه پرسیده می‌شود (برای SSL).</li>
<li dir="rtl"><b>حساب مدیر:</b> نام کاربری و رمز حداقل ۸ کاراکتری. اجباری است.</li>
</ol>

<blockquote dir="rtl">⚠️ بدون دامنه ارتباط <b>رمزنگاری نمی‌شود</b>. برای استفاده‌ی واقعی دامنه بگذار و اول DNS آن را به سرور وصل کن (پورت‌های ۸۰ و ۴۴۳).</blockquote>

<h2 dir="rtl">📖 آموزش کامل</h2>

<details open>
<summary dir="rtl"><b>1️⃣ آماده کردن سرور</b></summary>

<ul dir="rtl">
<li dir="rtl">یک سرور خام Ubuntu یا Debian با دسترسی root.</li>
<li dir="rtl">اگر دامنه داری، یک <b>رکورد A</b> بساز که به IP سرور اشاره کند.</li>
<li dir="rtl">پورت‌های <b>۸۰</b> و <b>۴۴۳</b> باز باشند.</li>
</ul>

</details>

<details open>
<summary dir="rtl"><b>2️⃣ نصب</b></summary>

<ul dir="rtl">
<li dir="rtl">با SSH وصل شو و دستور نصب سریع را بزن.</li>
<li dir="rtl">زبان را انتخاب کن و دامنه را وارد کن (یا Enter بزن).</li>
<li dir="rtl">نام کاربری و رمز مدیر را بساز.</li>
<li dir="rtl">در پایان، آدرس سایت و پنل نشان داده می‌شود.</li>
</ul>

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo bash
```

</details>

<details>
<summary dir="rtl"><b>3️⃣ ورود به پنل</b></summary>

<ul dir="rtl">
<li dir="rtl">آدرس <code dir="ltr">/admin.html</code> سایت را باز کن.</li>
<li dir="rtl">با حسابی که موقع نصب ساختی وارد شو.</li>
</ul>

</details>

<details>
<summary dir="rtl"><b>4️⃣ آپلود فایل</b></summary>

<ul dir="rtl">
<li dir="rtl">برگه‌ی <b>⬆ آپلود</b> را باز کن.</li>
<li dir="rtl">نام و در صورت نیاز نسخه، توضیحات و رمز دانلود را وارد کن.</li>
<li dir="rtl">فایل را انتخاب کن و <b>شروع آپلود</b> را بزن. اگر اینترنت قطع شود، ادامه پیدا می‌کند.</li>
</ul>

</details>

<details>
<summary dir="rtl"><b>5️⃣ طراحی سایت</b></summary>

<ul dir="rtl">
<li dir="rtl"><b>🖌 ظاهر و لوگو</b>: اسم سایت، لوگو، رنگ و فونت.</li>
<li dir="rtl"><b>🎨 قالب</b>: جستجو، پیش‌نمایش و انتخاب قالب؛ برای جابه‌جایی و اندازه، ویرایشگر زنده را باز کن.</li>
<li dir="rtl"><b>⬇ دکمه‌ی دانلود</b>: طرح دکمه و افکت کلیک.</li>
</ul>

</details>

<details>
<summary dir="rtl"><b>6️⃣ افزودن معاون</b></summary>

<ul dir="rtl">
<li dir="rtl">برگه‌ی <b>👥 معاون‌ها</b> را باز کن و <b>افزودن معاون</b> را بزن.</li>
<li dir="rtl">رمز قوی تولید کن و فقط دسترسی‌های لازم را تیک بزن.</li>
</ul>

</details>

<details>
<summary dir="rtl"><b>7️⃣ تبلیغات و پشتیبانی</b></summary>

<ul dir="rtl">
<li dir="rtl"><b>📢 تبلیغات</b> برای بنر و صفحه‌ی تبلیغ.</li>
<li dir="rtl"><b>💬 پشتیبانی</b> برای دکمه‌ی پشتیبانی تلگرام.</li>
</ul>

</details>

<details>
<summary dir="rtl"><b>8️⃣ بکاپ</b></summary>

<ul dir="rtl">
<li dir="rtl">از <code dir="ltr">data</code>، <code dir="ltr">uploads</code> و <code dir="ltr">.env</code> کپی نگه دار:</li>
</ul>

```bash
tar -czf ~/apk-store-backup.tar.gz -C /var/www/apk-store data uploads .env
```

</details>

<h2 dir="rtl">🆘 رفع مشکل</h2>

<table dir="rtl">
<tr><td dir="rtl"><b>سایت باز نمی‌شود</b></td><td dir="rtl">دستور <code dir="ltr">systemctl status apk-store nginx</code> و فایروال را بررسی کن.</td></tr>
<tr><td dir="rtl"><b>خطای SSL</b></td><td dir="rtl">رکورد DNS و پورت‌های ۸۰ و ۴۴۳ را بررسی کن و نصب را دوباره اجرا کن.</td></tr>
<tr><td dir="rtl"><b>خطای سرویس</b></td><td dir="rtl">خروجی <code dir="ltr">journalctl -u apk-store -n 50</code> را بخوان.</td></tr>
<tr><td dir="rtl"><b>فایل خیلی بزرگ</b></td><td dir="rtl">مقدار <code dir="ltr">MAX_FILE_MB</code> را در <code dir="ltr">.env</code> تغییر بده و سرویس را ری‌استارت کن.</td></tr>
</table>

<h2 dir="rtl">🔄 به‌روزرسانی</h2>

<p dir="rtl">همان دستور نصب را دوباره اجرا کن. اطلاعات حفظ می‌شود.</p>

<h2 dir="rtl">🌐 افزودن دامنه بعد از نصب</h2>

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo DOMAIN=example.com bash
```

<h2 dir="rtl">🧰 دستورهای مفید</h2>

```bash
systemctl status apk-store
journalctl -u apk-store -n 50
systemctl restart apk-store
```

<p dir="rtl">مسیر نصب <code dir="ltr">/var/www/apk-store</code> است. از <code dir="ltr">data</code>، <code dir="ltr">uploads</code> و <code dir="ltr">.env</code> بکاپ بگیر.</p>
