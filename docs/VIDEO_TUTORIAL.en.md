# APK Store Training Course — English

> Status: This file is the production outline and tutorial script. The final MP4 video has not yet been generated or added to the repository. No mock UI is presented as a real product screen.

## Production brief
- Language: English
- Aspect ratio: 16:9
- Target output: 1920×1080
- Style: polished software training, clear zooms and control highlights, English captions, and voice-over
- Reference: current default branch and latest release. Verify the installed version before recording.

## Chapters
1. APK Store overview
2. Ubuntu/Debian prerequisites and installation
3. First login and main manager setup
4. Uploading and managing files
5. Templates, logo, fonts, and live editor
6. Banners, advertising, and support
7. Deputy accounts and permissions
8. Full backup and restore
9. Scheduled backups, Telegram delivery, and HTTPS transfer
10. Checking and installing updates
11. Server maintenance commands
12. Troubleshooting and safety checklist

## Narration and visual direction

### 1. Introduction
**Voice-over:** Welcome to the APK Store training course. We will cover installing a self-hosted file store, managing files, customizing the public site, controlling admin permissions, protecting data with backups, and updating the application.

**Visuals:** Project logo, public website, and repository screenshots. Label repository screenshots as genuine project screenshots.

### 2. Requirements and installation
**Voice-over:** APK Store requires an Ubuntu or Debian server and root or sudo access. A domain pointing to the server is recommended. Ports 80 and 443 must be reachable for HTTPS certificate issuance.

**Show this command:**
```bash
curl -fsSL https://raw.githubusercontent.com/Mahdibr77/apk-store/main/install.sh | sudo bash
```

**Voice-over:** Run the installer on the server and answer its prompts for language, domain, and optional SSL certificate email. Keep an independent backup of important data before making production changes.

### 3. First login and manager setup
**Voice-over:** Open your domain followed by `/admin.html`. On a fresh installation, create the main manager username and password. This setup screen is shown only once. Keep the credentials private.

**Visuals:** Record the actual setup and login flow. Blur all credentials.

### 4. File management
**Voice-over:** Enter the file name, version, and description, then select the file to upload. The panel provides an upload queue, progress, and speed information, and supports resuming interrupted uploads. Manage published files from the same panel.

**Visuals:** Record the real file picker, upload queue, progress, and published-file list. Use a harmless test file.

### 5. Site appearance
**Voice-over:** In appearance settings, choose a site template and customize the logo, fonts, colors, and editable text. The live editor supports moving and resizing elements with a mouse or touch. Save your changes and verify the public site.

**Visuals:** Record the actual template gallery, preview, and save action.

### 6. Banners and support
**Voice-over:** Manage promotional banners and support settings in their respective sections. Check each image, destination link, and display position before publishing.

**Visuals:** Create a sample banner, preview it, and verify it on the public site.

### 7. Deputy accounts and permissions
**Voice-over:** Create deputy accounts to delegate work. Grant only the permissions required for each role, and avoid unnecessary access.

**Visuals:** Record creating a deputy and changing permissions with test accounts only.

### 8. Backup and restore
**Voice-over:** The main manager can create a backup or restore a previous archive from Backup and Restore. Backups may contain sensitive configuration and password hashes, so protect them like credentials. Restore replaces current data. Create an independent backup first and use only a valid archive from this project.

**Visuals:** Record the actual backup download and file selection. Demonstrate restore only in a disposable test environment, never on a production server.

### 9. Scheduled backups and transfer
**Voice-over:** Configure the backup schedule in the relevant panel. Telegram delivery requires a Bot Token and Chat ID; this implementation limits each Telegram archive to 50 MB. Direct server transfer requires an HTTPS destination and a valid shared secret. A received archive is stored, not automatically restored.

**Visuals:** Mask tokens and shared secrets completely. Demonstrate transfer with test data.

### 10. Updating the application
**Voice-over:** The updater compares the installed version with the latest stable release. Take a backup before installing an update and monitor the operation status. Publishing code to GitHub alone does not update an installed server; use the supported installer or panel update flow.

**Visuals:** Show the installed version and check result. Perform a real update only on a test server or during a planned maintenance window.

### 11. Maintenance commands

**Service status:**
```bash
systemctl status apk-store
```

**Recent logs:**
```bash
journalctl -u apk-store -n 50 --no-pager
```

**Nginx validation:**
```bash
nginx -t
```

**Voice-over:** Start troubleshooting by checking service status and logs. Remove passwords, tokens, private hostnames, and other sensitive values before sharing diagnostic output.

### 12. Closing checklist
**Voice-over:** Before every major upgrade, create an independent backup, verify the archive, announce the maintenance window, and test panel login, the public site, uploads, and backup operations after the update. Thank you for taking this course.

## Recording and editing checklist
- [ ] Record the real product interface for each admin workflow; do not fabricate UI screens.
- [ ] Blur passwords, Telegram tokens, shared keys, private domains, and user data.
- [ ] Use test data; never demonstrate restore on a production server.
- [ ] Record and review the English narration and technical pronunciation.
- [ ] Add and proofread English captions.
- [ ] Export MP4 using H.264 video, AAC audio, and 1080p resolution.
- [ ] Verify links, application version, and that every screen matches the actual release being taught.

## Project resources
- [GitHub repository](https://github.com/Mahdibr77/apk-store)
- [Persian installation and usage guide](../README.fa.md)
- [Admin panel screenshot](../screenshots/admin.jpg)
- [Public site screenshot](../screenshots/user.jpg)
- [GitHub releases](https://github.com/Mahdibr77/apk-store/releases)
