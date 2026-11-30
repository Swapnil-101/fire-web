# Saffron Shield

A lightweight fire and life safety website with a real JSON content manager. Plain HTML, CSS and JavaScript, original SVG artwork, system fonts, and a Node.js server using only built-in modules. No npm dependencies, database service or build step.

## Start the website

Install Node.js 20 or newer. Open Terminal in this folder and run:

```sh
npm start
```

Open http://127.0.0.1:3000 for the website, or http://127.0.0.1:3000/admin for the content manager. Keep the Terminal running while using the website. Opening an HTML file directly will not run the JSON API or admin panel.

### First administrator setup

1. Start the server and open http://127.0.0.1:3000/admin on the same computer.
2. Sign in with the temporary default password provided during local account setup. On a fresh installation, the server generates a random temporary password and prints it in the terminal. No username or admin ID is required.
3. Enter the current temporary password and choose your own new password of at least 12 characters.

The default password is for **first-time local setup only**. It is blocked for remote connections, forwarded/proxied requests, and servers bound to a non-loopback interface. Until you change it, the session can only change the password or sign out; content and enquiries remain locked. After changing it, the default password stops working, including after a server restart. Existing administrator passwords are preserved when upgrading. Choose a new password different from the temporary one. No actual administrator password is committed to this repository; local account hashes are stored in the ignored `data/admin.json` file.

For a fresh installation, you may supply your own temporary password with the `ADMIN_INITIAL_PASSWORD` environment variable before first sign-in. Use at least 12 characters, keep it out of Git, and replace it at first login. Existing accounts are never reset by this variable. Without this variable, a fresh installation generates a new random temporary password each time the server starts until the first successful sign-in creates the local account.

For a fresh hosted installation, `/admin` instead asks for the randomly generated **first-time admin setup code** printed in the server terminal. Use it to choose a personal password directly. Do not try to use the public default password on a hosted website.

Passwords are salted and hashed with scrypt. Admin sessions use HttpOnly, SameSite cookies, expire after 8 hours, and end when the server restarts. The account menu lets you change the password.

If you forget the password, stop the server, remove only `data/admin.json`, and restart. Complete local default sign-in or use the new terminal setup code. Existing content and enquiries remain intact. This operation requires access to the server files.

## Manage content

The admin panel edits the business identity, accent colour, hero, about section, services, products, industries, process, FAQs, contact details, footer and search metadata. Add, remove and reorder collection items. At least one item must remain in each collection. Select **Save changes** to publish edits to all visitors. There is no browser-only localStorage content store.

**View website** shows the last saved content. Unsaved edits stay in the current admin page until saved or the page closes. The admin panel warns before leaving a draft. Simultaneous edits from another admin window are detected to avoid overwriting newer content.

**Import & export** downloads the current content, including draft edits, as JSON. Imported files are validated and remain a draft until saved. The server also retains the last 10 content backups in `data/backups/`. To restore one, import it in the admin panel and save.

For product or hero images, provide an HTTPS image URL in the admin panel, or add an optimised WebP/JPG/PNG/SVG image to `public/assets/` and enter `/assets/your-file.webp`. The supplied local illustrations are used by default. The original logo is in `public/assets/logo.svg`; replace it to change the logo artwork. Changing the accent colour does not recolour the original SVG artwork. Use small optimised images to preserve fast loading.

## Enquiries

Website enquiries are validated and saved in `data/inquiries.json`. View, search, filter, update status, export or delete them in the admin panel. The form includes consent, a bot honeypot and per-IP rate limiting. Status choices are New, In progress and Closed.

**Email notifications are not configured.** Check the admin panel for enquiries. Call and WhatsApp links use +91 816 997 7177. The address is Kandivali West, Mumbai. No email address, unverified certifications, customer counts or testimonials have been invented.

Enquiries contain personal information. Restrict server access, back up the data directory securely and remove records you no longer need. The public website contains an enquiry privacy notice. The enquiry form is for business requests and is not an emergency dispatch service.

## Files

```text
public/
  index.html         Website HTML shell
  styles.css         Responsive theme and animations
  app.js             JSON-driven website and enquiry form
  admin.html         Admin HTML shell
  admin.css          Responsive admin layout
  admin.js           Content and enquiry management
  model.mjs          Shared content schema and validation
  assets/
    logo.svg         Original shield and flame logo
    protection.svg   Original fire extinguisher illustration
data/
  content.json       All editable website content
  admin.json         Created at first sign-in/setup; private password hash
  inquiries.json     Created on first enquiry; private
  backups/           Created when saving content; private
server.mjs           Static server, authentication and JSON API
tests/               Integration and validation checks
```

Only `public/` is served as static files. Private data files and backups cannot be downloaded from the public website. Content fields are rendered as plain escaped text, and the server validates imported content. Saves use atomic file replacement.

## Hosting

This project was created locally and has not been published. Use a Node.js host with **persistent writable disk** for `data/`, one running application instance, and an HTTPS reverse proxy. A static-only host can’t run this admin panel or save enquiries. Ephemeral/serverless disks will lose content; do not use them with this file-based backend.

Example environment when running behind an HTTPS proxy:

```sh
HOST=0.0.0.0 PORT=3000 COOKIE_SECURE=true npm start
```

The proxy must preserve the original Host header for same-origin validation. Bind to `127.0.0.1` when the reverse proxy runs on the same host; expose `0.0.0.0` only when your hosting setup requires it. Set `COOKIE_SECURE=true` only when the browser connects over HTTPS; local HTTP requires the default setting. Complete first administrator setup before making the website public. The setup code is printed only in the server terminal. The temporary default login is disabled when bound to `0.0.0.0`; either set a personal password locally before deployment or use the terminal setup code on a fresh hosted installation.

Run a single process: enquiry files and content saves are designed for one Node.js instance. Rate limits and sessions are held in memory. The website uses no external scripts, fonts, analytics or image CDN. Text and SVG assets are served with gzip when the browser supports it. Animations respect reduced-motion preferences.

## Verify

```sh
npm test
```

Tests run against an isolated temporary copy. They cover authentication, public/private boundaries, server-side validation, content persistence, concurrent-edit protection, enquiry lifecycle, backups and password changes without changing live content.

Business-category reference: https://safehandfire.com/ . Saffron Shield uses original branding and copy; the reference company's credentials and customer claims were not reused.
