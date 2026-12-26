<p align="center">
  <a href="README.md">🇬🇧 English</a> &nbsp;|&nbsp; <a href="README.fa.md">🇮🇷 فارسی</a>
</p>

<h1 align="center">📦 APK Store</h1>

<h3 align="center" dir="ltr">A self-hosted file download store with a Persian admin panel</h3>

<p align="center">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-20%2B-339933?logo=nodedotjs&logoColor=white">
  <img alt="nginx" src="https://img.shields.io/badge/nginx-SSL-009639?logo=nginx&logoColor=white">
  <img alt="OS" src="https://img.shields.io/badge/Ubuntu%20%7C%20Debian-supported-E95420?logo=ubuntu&logoColor=white">
</p>

<p align="center" dir="ltr">Upload and share files, design your site and panel, give deputies their own access, and install it all with <b>one command</b>.</p>

---

<h2 dir="ltr">🚀 Install in one command</h2>

<p dir="ltr"><b>⚡ Quick install</b> <sub>(the installer asks everything else)</sub></p>

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo bash
```

<p dir="ltr"><b>🌐 With a domain</b> <sub>(automatic SSL with Let's Encrypt)</sub></p>

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo DOMAIN=example.com EMAIL=you@example.com bash
```

<p dir="ltr"><b>🇬🇧 English prompts</b></p>

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo UI_LANG=en bash
```

<p dir="ltr"><sub>Requires Ubuntu or Debian · run as root or with sudo · for SSL, point your DNS to the server and open ports 80 and 443</sub></p>

<p align="center" dir="ltr">
  <b>What the installer looks like</b><br>
  <img src="screenshots/install-terminal.png" alt="Installer output" width="100%">
</p>

<h2 dir="ltr">✨ Features</h2>

<table dir="ltr">
<tr>
<td width="50%" valign="top" dir="ltr"><h4 dir="ltr">📁 Files</h4>Resumable uploads, live progress and speed, download passwords, SHA-256</td>
<td width="50%" valign="top" dir="ltr"><h4 dir="ltr">🎨 Appearance</h4>78 templates, dark / light / auto theme, custom logo, fonts and colors</td>
</tr>
<tr>
<td width="50%" valign="top" dir="ltr"><h4 dir="ltr">📐 Live editor</h4>Move, resize and recolor elements by touch or mouse</td>
<td width="50%" valign="top" dir="ltr"><h4 dir="ltr">⬇️ Download button</h4>200 designs, 10 live animations, click and tap effects</td>
</tr>
<tr>
<td width="50%" valign="top" dir="ltr"><h4 dir="ltr">👥 Deputies</h4>Permissions per section and a strong password generator</td>
<td width="50%" valign="top" dir="ltr"><h4 dir="ltr">📢 Promotion</h4>Banners, ad page and Telegram support button</td>
</tr>
<tr>
<td width="50%" valign="top" dir="ltr"><h4 dir="ltr">📝 Texts</h4>Change the wording of the site and the panel</td>
<td width="50%" valign="top" dir="ltr"><h4 dir="ltr">🔒 Security</h4>Hashed passwords, login rate limiting, security headers</td>
</tr>
</table>

<h2 dir="ltr">📱 Screenshots</h2>

<table align="center">
<tr>
<td align="center" valign="top" width="50%"><img src="screenshots/user.jpg" width="300" alt="User site"><br><b dir="ltr">User site</b></td>
<td align="center" valign="top" width="50%"><img src="screenshots/admin.jpg" width="300" alt="Admin panel"><br><b dir="ltr">Admin panel</b></td>
</tr>
</table>

<h2 dir="ltr">🧭 The installer asks</h2>

<ol dir="ltr">
<li dir="ltr"><b>Language:</b> English or Farsi written in Latin letters.</li>
<li dir="ltr"><b>Domain:</b> Press Enter to use the server IP.</li>
<li dir="ltr"><b>Email:</b> Optional, only with a domain (for SSL).</li>
<li dir="ltr"><b>Manager account:</b> Username and a password of at least 8 characters. Required.</li>
</ol>

<blockquote dir="ltr">⚠️ Without a domain the connection is <b>not encrypted</b>. Use a domain for real use, and point its DNS to the server first (ports 80 and 443).</blockquote>

<h2 dir="ltr">📖 Full tutorial</h2>

<details open>
<summary dir="ltr"><b>1️⃣ Prepare the server</b></summary>

<ul dir="ltr">
<li dir="ltr">A fresh Ubuntu or Debian server with root access.</li>
<li dir="ltr">With a domain: create an <b>A record</b> pointing to the server IP.</li>
<li dir="ltr">Open ports <b>80</b> and <b>443</b>.</li>
</ul>

</details>

<details open>
<summary dir="ltr"><b>2️⃣ Install</b></summary>

<ul dir="ltr">
<li dir="ltr">Connect by SSH and run the quick-install command.</li>
<li dir="ltr">Choose the language, then enter the domain (or press Enter).</li>
<li dir="ltr">Create the manager username and password.</li>
<li dir="ltr">At the end, the site and panel addresses are printed.</li>
</ul>

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo bash
```

</details>

<details>
<summary dir="ltr"><b>3️⃣ Sign in</b></summary>

<ul dir="ltr">
<li dir="ltr">Open <code dir="ltr">/admin.html</code> on your site.</li>
<li dir="ltr">Sign in with the account created during install.</li>
</ul>

</details>

<details>
<summary dir="ltr"><b>4️⃣ Upload a file</b></summary>

<ul dir="ltr">
<li dir="ltr">Open <b>⬆ آپلود</b> (Upload).</li>
<li dir="ltr">Enter a name, and optionally a version, description and download password.</li>
<li dir="ltr">Choose the file and press <b>شروع آپلود</b>. If the connection drops, it resumes.</li>
</ul>

</details>

<details>
<summary dir="ltr"><b>5️⃣ Design the site</b></summary>

<ul dir="ltr">
<li dir="ltr"><b>🖌 ظاهر و لوگو</b>: site name, logo, colors, fonts.</li>
<li dir="ltr"><b>🎨 قالب</b>: search, preview and pick a template; open the live editor to move and resize.</li>
<li dir="ltr"><b>⬇ دکمه‌ی دانلود</b>: button design and click effects.</li>
</ul>

</details>

<details>
<summary dir="ltr"><b>6️⃣ Add deputies</b></summary>

<ul dir="ltr">
<li dir="ltr">Open <b>👥 معاون‌ها</b> and press <b>افزودن معاون</b>.</li>
<li dir="ltr">Generate a strong password and tick only the permissions needed.</li>
</ul>

</details>

<details>
<summary dir="ltr"><b>7️⃣ Ads and support</b></summary>

<ul dir="ltr">
<li dir="ltr"><b>📢 تبلیغات</b> for banners and the ad page.</li>
<li dir="ltr"><b>💬 پشتیبانی</b> for the Telegram support button.</li>
</ul>

</details>

<details>
<summary dir="ltr"><b>8️⃣ Back up</b></summary>

<ul dir="ltr">
<li dir="ltr">Keep a copy of <code dir="ltr">data</code>, <code dir="ltr">uploads</code> and <code dir="ltr">.env</code>:</li>
</ul>

```bash
tar -czf ~/apk-store-backup.tar.gz -C /var/www/apk-store data uploads .env
```

</details>

<h2 dir="ltr">🆘 Troubleshooting</h2>

<table dir="ltr">
<tr><td dir="ltr"><b>The site does not open</b></td><td dir="ltr">Check <code dir="ltr">systemctl status apk-store nginx</code> and your firewall.</td></tr>
<tr><td dir="ltr"><b>SSL failed</b></td><td dir="ltr">Check the DNS record and ports 80 / 443, then run the installer again.</td></tr>
<tr><td dir="ltr"><b>Service errors</b></td><td dir="ltr">Read <code dir="ltr">journalctl -u apk-store -n 50</code>.</td></tr>
<tr><td dir="ltr"><b>File too large</b></td><td dir="ltr">Change <code dir="ltr">MAX_FILE_MB</code> in <code dir="ltr">.env</code> and restart.</td></tr>
</table>

<h2 dir="ltr">🔄 Update</h2>

<p dir="ltr">Run the same command again. Your data is kept.</p>

<h2 dir="ltr">🌐 Add a domain later</h2>

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo DOMAIN=example.com bash
```

<h2 dir="ltr">🧰 Useful commands</h2>

```bash
systemctl status apk-store
journalctl -u apk-store -n 50
systemctl restart apk-store
```

<p dir="ltr">Installed in <code dir="ltr">/var/www/apk-store</code>. Back up <code dir="ltr">data</code>, <code dir="ltr">uploads</code> and <code dir="ltr">.env</code>.</p>
