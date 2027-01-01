<p align="center">
  <a href="README.md">🇬🇧 English</a> &nbsp;|&nbsp; <a href="README.fa.md">🇮🇷 فارسی</a>
</p>

<h1 align="center">📦 APK Store</h1>
<h3 align="center">A self-hosted file download store with a Persian admin panel</h3>

<p align="center">
  <img alt="Node.js" src="https://img.shields.io/badge/Node.js-24%2B-339933?logo=nodedotjs&logoColor=white">
  <img alt="nginx" src="https://img.shields.io/badge/nginx-SSL-009639?logo=nginx&logoColor=white">
  <img alt="OS" src="https://img.shields.io/badge/Ubuntu%20%7C%20Debian-supported-E95420?logo=ubuntu&logoColor=white">
</p>

Upload and share files, customize your download site, manage deputy accounts and permissions, and run everything on your own Ubuntu or Debian server.


## Contents

- [Features](#-features)
- [Installation](#-install)
- [Installer steps](#-what-the-installer-does)
- [SSH disconnection](#-if-your-ssh-session-disconnects)
- [Backup and restore](#-backup-and-restore-from-the-admin-panel)
- [Uninstall](#-uninstall)
- [Admin panel](#-open-the-admin-panel)
- [Update and domain](#-update-or-resume-installation)
- [Useful commands](#-useful-commands)
- [Troubleshooting](#-troubleshooting)
- [Screenshots, contributing and license](#-screenshots)

---

## 🎬 Video training course

The bilingual course outline, narration script, and recording checklist are available here:
- [English course and production script](docs/VIDEO_TUTORIAL.en.md)
- [Persian course and production script](docs/VIDEO_TUTORIAL.fa.md)

**Video status:** The final narrated MP4 is not included yet. The guides deliberately require real screen recordings for admin workflows; repository screenshots are not presented as live demonstrations.

## ✨ Features

| Area | What you get |
|---|---|
| 📁 File management | Resumable uploads, live progress and speed, download passwords, SHA-256, file replacement |
| 🎨 Appearance | 78 templates, dark / light / automatic theme, custom logo, fonts and colors |
| 📐 Live editor | Move, resize and recolor page elements using touch or mouse |
| ⬇️ Download button | 200 designs, 10 animations, click and tap effects |
| 👥 Deputy accounts | Separate permissions for each admin section |
| 📢 Promotion | Banners, advertisement page and Telegram support button |
| 📝 Content | Edit the text shown on the public site and admin panel |
| 🔒 Security | Hashed passwords, login rate limiting, security headers and a restricted service account |

## 🚀 Install

### Requirements

- Ubuntu or Debian server.
- Root access (or an account with `sudo`).
- A domain pointing to the server is recommended.
- For HTTPS, ports **80** and **443** must be reachable from the internet.

### One-command installation

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo bash
```

The installer asks for the interface language, domain and optional email for the SSL certificate. Create the manager account the first time you open the admin panel.

<details>
<summary>Other installation options</summary>

### Install with a domain

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo DOMAIN=example.com EMAIL=you@example.com bash
```

Replace `example.com` and the email address with your own values. Make sure the domain's DNS A record points to your server before running the command.

### English installer prompts

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo UI_LANG=en bash
```

### Install a specific release

For production systems, you can pin the installer to a release tag instead of tracking `main`:

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo REF=refs/tags/v2.0.0 bash
```

### Install from a release ZIP (without fetching source from main)

1. Download the `APK-Store-<version>.zip` asset from the [latest GitHub Release](https://github.com/Mahdibr77/apk-store/releases/latest) and place it on your server in a temporary directory. The archive includes `install.sh`, the application source, and the installation guides.

2. Verify the archive using the SHA256 asset attached to the same release (use the exact versioned filenames you downloaded):

```bash
sha256sum -c APK-Store-<version>.sha256
```

3. Extract the ZIP into a temporary directory and run the installer included in that archive:

```bash
sudo apt-get update && sudo apt-get install -y unzip
mkdir -p ~/apk-store-release
unzip APK-Store-<version>.zip -d ~/apk-store-release
cd ~/apk-store-release
sudo bash ./install.sh
```

The installer detects that it is running beside the bundled `server.js` and uses the extracted release files. It does not need to download application source from the `main` branch. For a fresh install, follow the prompts for language, domain and SSL. For an existing installation, take an independent backup first; the installer preserves existing application data and creates a backup of data and `.env` before updating.

**Important:** The release ZIP is an application installer package, not a backup of your live site data. Do not extract it directly over the active application directory. Do not delete `data/`, `uploads/` or `.env`. If transferring the ZIP from your computer, use SFTP/SCP, then run the commands above from the directory where you extracted it.

### HTTP warning

If you leave the domain empty, the site uses the server IP over HTTP. The manager password and login cookie will not be encrypted in transit. Use this only on a trusted network; HTTPS with a domain is strongly recommended for public servers.

</details>

## 🧭 What the installer does

1. Collects the language, domain and optional email.
2. Updates the APT package index and installed packages (at most once every 24 hours), then installs missing prerequisites, nginx and Node.js 24 when required.
3. Downloads the application into `/var/www/apk-store`.
4. Installs Node.js dependencies. On first visit to `/admin.html`, the website guides you through creating the manager account once.
5. Creates a restricted Linux service account and the `apk-store` systemd service.
6. Configures nginx and attempts to obtain a free Let's Encrypt certificate when a domain is supplied.
7. Checks that the application responds locally.

The installer writes its full log to:

```text
/var/log/apk-store-install.log
```

## 🔌 If your SSH session disconnects

After the installer has collected the required answers, it continues in the background if the SSH connection drops. Reconnect and run the same install command again:

- If installation is still running, the command follows its log.
- If a stage was interrupted, the installer can resume from the saved stage markers.
- Completed stages are skipped.

For an additional layer of protection, you can run the installer inside `tmux`:

```bash
sudo apt-get update
sudo apt-get install -y tmux
tmux new -s apk-store
```

After reconnecting:

```bash
tmux attach -t apk-store
```

## 💾 Backup and restore from the admin panel

The main manager can download a full `tar.gz` backup or upload a previous backup from **Backup and Restore** in the admin panel. It includes settings, manager/deputy accounts, the app catalog, uploaded APK/EXE/ZIP files, icons, fonts, images, and `.env`. In-progress uploads and login sessions are intentionally excluded.

**Security warning:** backups contain sensitive data, including the session secret and password hashes. Store them securely and never share them publicly. Restoring replaces current application data, invalidates login sessions, and automatically restarts the app. Only the main manager can create or restore backups. The default backup upload limit is 20 GB and can be changed with `MAX_BACKUP_MB` in `.env`.

Use a backup created by this project. Invalid archives, unsafe paths, and symbolic or hard links are rejected without replacing current data.

## 💾 Automated backup delivery

The manager-only **Backup and Restore** panel can run scheduled backups with a configurable interval from 30 seconds to 30 days. Select site data/configuration and uploaded files independently, trigger a backup immediately, and monitor the operation status in the panel.

Delivery options:
- **Telegram:** enter a Telegram Bot Token and Chat ID. The bot sends the generated `tar.gz` document using Telegram's Bot API. Bot API document delivery is limited here to 50 MB per archive. This does not export or read historical Telegram chat messages.
- **Direct server transfer:** configure the destination's HTTPS endpoint `https://destination.example/api/backup/receive`. Set the same shared secret in the sender's remote token and the destination's backup settings. Received archives are stored under `data/backups/received/`; they are not automatically restored.

A backup can include site data plus `.env`, uploaded files, or both. The restore endpoint supports these partial archives as well as existing full backups. Restoring replaces only the sections present in the archive. Backups contain sensitive credentials and password hashes; protect Telegram tokens, shared secrets and downloaded archives. The scheduler runs inside the application process and therefore pauses while the service is stopped; it resumes after startup.

## 🗑️ Uninstall

Run the same installer command and choose one of the removal options:

- **Remove application only:** removes the APK Store files, uploaded data, manager accounts, service and its nginx site. Node.js, nginx and prerequisites remain.
- **Full removal:** also purges packages recorded as newly installed by this installer. Packages shared with other enabled nginx sites are kept. No `apt autoremove` is run, to avoid removing unrelated packages.

Both options ask for confirmation before deleting anything. Back up `data/`, `uploads/` and `.env` first if you may need them later. Existing TLS certificates and unrelated nginx sites are not deleted.

## 🔐 Open the admin panel

After installation, open:

```text
https://your-domain/admin.html
```

If you installed without a domain, use:

```text
http://YOUR_SERVER_IP/admin.html
```

On a fresh installation, create the manager username and password directly on this page. This setup screen is available only once; later visits show the normal sign-in form.

## 🖼️ Screenshots

### Command-line installation preview

<img src="https://raw.githubusercontent.com/Mahdibr77/apk-store/main/docs/screenshots/install-en.svg" width="100%" alt="APK Store English command-line installer preview">

> This is an illustrative terminal preview. The current Farsi installer option uses Finglish rather than Persian script.




<p align="center">
  <img src="screenshots/user.jpg" width="45%" alt="Public download site">
  <img src="screenshots/admin.jpg" width="45%" alt="Persian admin panel">
</p>

## 🔄 Update or resume installation

Run the same installation command again. The installer detects an existing installation, keeps the existing application data and manager account, and updates the application files. A backup of `data/` and `.env` is created before updating.

Do not delete `/var/www/apk-store/data`, `/var/www/apk-store/uploads` or `.env` when updating; these contain your data and configuration.

The in-panel updater does **not** create a user backup before installation. It keeps a temporary copy of the previous application code only for rollback if installation or the health check fails. Data, uploads, and `.env` are left in place. If you want a full backup, create one manually from the Backup section before updating.
## 🌐 Add or change a domain later

```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo DOMAIN=example.com bash
```

Make sure the domain points to the server and ports 80 and 443 are open.

## 🧰 Useful commands

```bash
# Service status
systemctl status apk-store

# Recent application logs
journalctl -u apk-store -n 50 --no-pager

# Follow logs live
journalctl -u apk-store -f

# Restart the application
systemctl restart apk-store

# Check nginx configuration
nginx -t
```

Application directory:

```text
/var/www/apk-store
```

Back up these items regularly:

- `data/`
- `uploads/`
- `.env`

Example backup:

```bash
tar -czf ~/apk-store-backup.tar.gz -C /var/www/apk-store data uploads .env
```

## ⚙️ Smart Update Center

The manager-only **Smart Updates** tab is a separate control center for the GitHub release scanner. It does not replace the existing manual upload, edit, file-replacement, or backup sections.

### Engine modes

- **Manual:** disables scheduled scans. A manager can start a scan from the Smart Updates tab.
- **Hybrid (default):** checks configured GitHub app sources on a schedule and reports newer releases in the panel; it does not replace installed files.
- **Automatic:** checks on a schedule and uses the existing GitHub download, SHA-256 verification, compatibility checks, and app replacement pipeline when a newer release is found.

### Settings

- **Engine switch:** when disabled, scheduled scans and the manual scan action are both blocked.
- **Check interval:** 15 minutes, 30 minutes, 1 hour, 3 hours, 6 hours, 12 hours, daily, or weekly. Used by Hybrid and Automatic modes.
- **Default release channel:** Stable or Beta. An app-specific channel setting takes precedence.
- **Concurrent checks:** 1–3 apps at a time; the default is 1 to limit server and network load.
- **GitHub metadata retries:** 0–5 retries for temporary read-only release lookup failures, with bounded backoff.
- **Startup scan:** optionally run an initial scan 45 seconds after service startup.

Settings are saved on the server in `data/smart-update-settings.json` and restored when the service restarts. Only the main manager can view or change them. The panel shows scan progress, last results, detected releases, successful updates, failures, and the next scheduled check.

**Backup scope:** GitHub-based app replacement—whether initiated by Smart Update or manually—does not create a separate backup of the previous app file. The site's own Backup and Restore features remain fully available, including manual and scheduled site backups, remote delivery and restoration; they are not removed or changed.

**Compatibility note:** The Smart Update Center controls the existing GitHub app updater. It does not update APK Store itself, alter the server installer, or publish a GitHub Release.

## 🛠 Troubleshooting

| Problem | What to check |
|---|---|
| Site does not open | Run `systemctl status apk-store nginx` and check the server firewall |
| SSL certificate failed | Verify the DNS A record and inbound ports 80 / 443, then rerun the installer |
| Application service fails | Run `journalctl -u apk-store -n 100 --no-pager` |
| nginx fails to start | Run `nginx -t` to identify configuration errors |
| Upload limit is too low | Review `MAX_FILE_MB` in `.env`, then restart the service |

## 🤝 Contributing

Bug reports and pull requests are welcome. When reporting an issue, include the relevant error output while removing passwords, tokens, domain credentials and other secrets.

## 📄 License

See the [LICENSE](LICENSE) file.



## AI DevOps Control Center

The manager-only AI DevOps panel supports isolated diagnostics, optional AI configuration, repair proposals, source diffs, staging tests, manager approval, backups and automatic rollback on post-deploy test failure.

### Optional AI setup

Normal diagnostics and tests work without an API key. To enable AI analysis and repair, enter the API key and model identifier in the manager panel under **AI settings**, then test the connection. No AI-specific `.env` variables are required.

The API key is encrypted with AES-256-GCM using a key derived from `SESSION_SECRET`, and stored with restrictive file permissions under `data/`. The raw key is never returned to the browser. Rotating `SESSION_SECRET` makes previously encrypted AI settings unreadable; remove and re-enter the API key after secret rotation.

### Repair and deployment workflow

- AI proposals may edit only existing runtime files in the explicit allowlist: `server.js`, selected Node modules, and the admin assets under `public/`.
- User data, uploads, `.env`, dependency manifests, tests, installer scripts and deployment workers are excluded from AI edits.
- Changes are first applied in a temporary staging workspace. The panel displays a diff and runs the project test suite before manager approval.
- Frontend-only repairs are backed up and applied with post-change tests.
- Backend repairs are queued for a separate root-owned worker. It revalidates the path allowlist and SHA-256 hashes, creates backups, atomically replaces files, restarts the systemd service, then runs an HTTP health check and the project test suite.
- Failures after replacement trigger automatic restoration and a service restart. An incomplete restore is reported distinctly as `rollback-failed`.
- Standard GitHub updates and AI deployments share a system-wide deployment lock so they cannot overlap.

### Server installation prerequisite

The server must have the release containing `ops/apk-store-ai-deploy`. The installer and standard updater install this worker as root and grant the service account only the fixed `--start` command through sudoers. After this change is released, update through the project's normal updater or installer to install the worker; do not run it manually as root.

The worker rejects paths outside its fixed allowlist and does not permit AI edits to dependency manifests, installer scripts, user data or secrets. This workflow deploys an approved repair to the server; it does not by itself create a new GitHub Release.


### Multiple AI providers

AI DevOps can use one active provider at a time: OpenAI Responses API, Anthropic Claude Messages API, or Google Gemini generateContent API (including keys created in Google AI Studio). Select the provider in the manager panel, enter that provider's model ID and API key, save, and run its connection test. Each provider's key and model are stored independently in the encrypted settings file; switching providers does not overwrite other providers' credentials. Leaving the API key field blank preserves the selected provider's saved key. Clearing a key affects only the selected provider.

The default model identifiers are editable suggestions, not guarantees of account access. Use a model ID currently enabled for the relevant API project. AI remains optional, and normal diagnostics/tests continue when no provider is configured.


### Smart Update Center interface improvements

- The Smart Update Engine remains in its own dedicated manager-panel section, separate from file upload, editing, and replacement workflows.
- The interface now uses a dedicated hero, setting cards, modern toggle controls, an engine-status banner, and structured scan-report cards.
- Responsive layouts for mobile and desktop, visible keyboard focus, and reduced-motion support have been added.
- Existing control IDs, APIs, scheduling, and engine behavior are preserved. This visual update does not remove or replace the website backup features or workflows.


### Live GitHub download and replacement progress

- Publishing a new app from GitHub in the Upload section now runs as a server-side job with its own tracking ID; job status remains queryable after a page refresh.
- The interface reports download progress from actual received bytes, followed by SHA-256 and file-type/ABI verification, icon preparation, and final store publication.
- GitHub release replacement in the Edit dialog also displays real byte-level download progress and each verification/replacement phase.
- Progress panels are responsive on mobile and desktop. The current file remains available until the new asset passes validation and safe replacement completes.
- Manual uploads, resumable upload queues, and all website backup and restore capabilities remain intact.


## Latest release: v2.2.9

This release adds live server-side progress for GitHub imports and replacements, including byte-level download progress, integrity verification, and publication stages in both the Upload and Edit sections.


## Version 2.2.16 — Granular Deputy Permissions

The manager can independently grant or withhold deputy access to backup and recovery, the APK-Store updater, Smart Update settings, GitHub app operations, server health and scanning, and AI DevOps. Existing deputy permissions are preserved; newly introduced capabilities are disabled by default. Access is enforced by the server as well as hidden from the deputy panel when not granted.
