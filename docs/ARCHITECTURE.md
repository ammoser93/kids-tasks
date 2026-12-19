# Technical Architecture & Starter Blueprint (`ARCHITECTURE.md`)

> Zero-build, free-to-host Progressive Web App architecture using plain HTML/CSS/JavaScript, GitHub Pages, and an optional plug-and-play Firebase backend (with local-first fallback).

---

## 1. Core Stack & Hosting Philosophy

- **Frontend:** Plain HTML5, CSS3 (custom properties), and vanilla JavaScript (classic `<script>` tags with IIFE modules attaching to `window.*` — zero npm build step, zero bundler, zero framework churn).
- **Routing:** Lightweight client-side hash router (`#home`, `#items`, `#item/:id`, `#admin`, `#guide`) — works identically on GitHub Pages subpaths (`username.github.io/repo-name/`) and `localhost` with zero 404 config.
- **Hosting:** **Free public GitHub repository + GitHub Pages** deploying directly from the `main` branch (root `/`).
  - **No CI/CD `.yml` workflow files required** — GitHub Pages serves static files directly and processes `version.json` automatically via Jekyll front matter.
- **PWA:** Installable on iOS & Android (`manifest.webmanifest`, `sw.js`, PNG app icons, `apple-touch-icon.png`, dynamic `theme-color`).

---

## 2. Clean Folder Structure

Keep the repository root minimal (only essential entry, PWA, config, and launcher files):

```text
<repo-root>/
├── index.html                  # App shell, top bar, mobile bottom bar, modals, script tags
├── sw.js                       # Network-first Service Worker (`no-cache`) + APP_SHELL cache list
├── manifest.webmanifest        # PWA manifest (icons, display: standalone, theme/bg colors)
├── version.json                # (Optional) Jekyll front matter linking footer version to GitHub commit
├── README.md                   # Single-source documentation (also rendered in-app at #guide)
├── serve.cmd                   # Windows 1-click local dev server launcher (CRLF)
├── .gitignore                  # Ignore local scratch/imports/secrets/OS files
├── firebase.json               # (Only when Firebase enabled) Firestore/Storage rules pointers
├── .firebaserc                 # (Only when Firebase enabled) Firebase project alias
├── assets/
│   └── icons/                  # icon.svg, icon-192.png, icon-512.png, apple-touch-icon.png
├── css/
│   ├── tokens.css              # Paper / Sepia / Night palettes + root font/spacing tokens
│   └── styles.css              # Layout, components, mobile breakpoints
├── js/
│   ├── version.js              # Release metadata (`v1.0`, `updatedAt`, `notes`) for footer & update check
│   ├── firebase-config.js      # Public Firebase Web SDK config (or null/stub when local-only)
│   ├── db.js                   # Unified async data adapter (localStorage OR Firebase Firestore)
│   ├── sample-data.js          # Optional starter/demo seed records
│   ├── guide.js                # Fetches & renders ./README.md inside the app at #guide
│   ├── admin.js                # (Optional) Collapsible Admin / Backup & Restore page
│   └── app.js                  # State, hash router, theme/Aa controller, view rendering
├── docs/
│   ├── DESIGN.md               # Kindle design system specification
│   ├── ARCHITECTURE.md         # This technical blueprint
│   ├── SCHEMA.md               # App-specific data model & collection definitions
│   └── TODO.md                 # Living feature roadmap
├── firebase/                   # (When Firebase enabled)
│   ├── firestore.rules         # Security rules (public read-only + admins/{email} writes)
│   └── storage.rules           # Optional storage rules
└── scripts/
    ├── serve.ps1               # Zero-dependency PowerShell HTTP server serving repo root
    └── google-drive-backup.gs  # (Optional) Free weekly Google Apps Script Drive backup
```

---

## 3. Storage Adapter Pattern: Local-First & Firebase-Ready (`js/db.js`)

Whether the app starts **Local-Only** or with **Firebase**, all UI code talks **only** to a single async module (`window.AppDB`) and never touches `localStorage` or `firebase.firestore()` directly.

### Standard Adapter Contract
```js
window.AppDB = {
  mode: "local", // "local" | "firebase"
  init(),
  onAuthChange(cb),          // Local mode: immediately returns { user: { local: true }, isAdmin: true }
  signInWithGoogle(),        // Firebase mode only
  signOut(),                 // Firebase mode only

  // Live subscriptions (return an unsubscribe function)
  subscribeItems(onData, onError),
  subscribeSettings(onData, onError),

  // CRUD & Batch operations (async Promises)
  saveItem(item),
  deleteItem(id),
  batchImportItems(items),

  // Full portable backups (works in BOTH local & Firebase modes!)
  exportAllData(),           // Returns { exportedAt, version, items, settings, ... }
  restoreBackup(bundle),     // Merge-restores JSON snapshot cleanly
};
```

### Why This Works So Well
- **Starting Local-Only:** `js/db.js` persists JSON collections in `localStorage` (notifying subscribers on every write), AND ships with **1-click JSON Export / Import** from day one so data is never trapped in one browser.
- **Upgrading to Firebase Later:** Swap `js/db.js` to Firestore `onSnapshot` + Google Sign-In, drop in `js/firebase-config.js`, and import your exported JSON backup straight into Firestore — **zero UI rewrite needed**.

---

## 4. Optional Firebase Backend Blueprint (Free Spark Tier)

When Firebase is enabled:
- **SDK:** Firebase Compat CDN (`firebase-app-compat.js`, `firebase-auth-compat.js`, `firebase-firestore-compat.js`) — no bundler required.
- **Offline Support:** Call `db.enablePersistence({ synchronizeTabs: true }).catch(() => {})` so the PWA still reads/works when Wi-Fi drops.
- **Security Model (Safe for Public Git Repos):**
  - **Zero personal emails, secrets, or private IDs in tracked Git files.**
  - Note: Firebase Web API keys (`firebase-config.js`) are public client identifiers by design; real security is enforced by `firebase/firestore.rules`.
  - **Recommended Household/Personal Rule Pattern:**
    - `admins/{email}` — Private allowlist (readable only by the signed-in user checking their own email doc; writable only by existing admins; seed the first admin doc once in Firebase Console).
    - Public collections (`items`, `settings`, etc.) — `allow read: if true;` (or `allow read: if isAdmin();` if the app should be 100% private) and `allow write: if isAdmin();` where `isAdmin()` checks `request.auth != null && request.auth.token.email_verified == true && exists(/databases/$(database)/documents/admins/$(request.auth.token.email.lower()))`.
- **Batch & Size Guards:**
  - Chunk Firestore batch writes at `<= 400` ops (Firestore limit is 500).
  - Compress any user-uploaded photos in-browser via `<canvas>` to JPEG and guard against Firestore's 1 MB per-document limit (cap encoded image data at ~700 KB / doc at ~950 KB).

---

## 5. PWA, Caching, Semantic Versioning (`v1.1`) & One-Tap Update

### Service Worker (`sw.js`)
- Use a **network-first** strategy with `{ cache: "no-cache" }` on both `install` pre-caching (`new Request(url, { cache: "no-cache" })`) and same-origin `fetch()` calls so HTTP browser caches never serve stale files when online, while still falling back to cache offline.
- Register the Service Worker with `{ updateViaCache: "none" }` and call `reg.update()` on load.
- Listen to `controllerchange` to auto-reload on new SW activation **only** when the user is NOT actively editing a dirty form.
- **Mandatory Rule:** Bump `CACHE_NAME` in `sw.js` and `version` (`v1.x`) + `updatedAt` in `js/version.js` whenever cached files change.

### Semantic Version Metadata (`js/version.js`) & Safe One-Tap `Update` Button
Keep human-readable release metadata in `js/version.js` (included in `APP_SHELL` and loaded before `app.js`):
```js
window.APP_BUILD_INFO = {
  version: "v1.0", // Semantic bumps: v1.0, v1.1, v1.2, v2.0
  updatedAt: "Dec 11, 2026 · 11:45 AM",
  notes: "Short release summary",
};
```
Render `${version} · ${updatedAt}` alongside a compact **`Update`** button inside a **clean single-line quiet footer** (keeping labels concise on narrow phones so it fits on one line above the bottom nav):
1. **Offline-Safe Probe First:** Clicking **`Update`** fetches `./js/version.js?t=${Date.now()}` with `{ cache: "no-store" }`. If offline, it leaves the offline cache untouched, flashes **`Offline`**, and shows a quiet toast (`Offline — using saved app`).
2. **Cache-Busting Refresh:** When online, saves the current version in `sessionStorage`, clears `caches`, unregisters Service Workers, and reloads with `?updated=<timestamp>` (then strips `?updated=` from the URL bar via `history.replaceState`).
3. **Post-Update Toast:** On reload, compares `sessionStorage`'s previous version with the loaded `version` and shows a subtle Kindle toast (`Updated to v1.2` or `Up to date (v1.1)`).
4. **Optional GitHub Commit Link (`version.json`):** Include a Jekyll-processed `version.json` at repo root so clicking the version label on GitHub Pages opens the exact deployed commit on GitHub.

---

## 6. Local Development, Single-Source Guide & Backups

- **Local Dev Server (`serve.cmd` + `scripts/serve.ps1`):** Never test via `file://` (breaks Service Workers, `fetch()`, and Firebase Google Sign-In). Include a zero-dependency PowerShell HTTP server bound to `http://localhost:8080/` with proper MIME types and a Windows CRLF `serve.cmd` launcher (`if errorlevel 1 pause` so errors stay visible).
- **Single-Source Docs (`README.md` → `#guide`):** Render `./README.md` directly inside the app at `#guide` (with smooth jump links and copy buttons on code blocks) so GitHub documentation and in-app help never drift out of sync.
- **Automated Free Backups (Optional for Public-Read Firebase Apps):** A small Google Apps Script (`scripts/google-drive-backup.gs`) on a weekly time trigger can fetch your public Firestore REST API documents and save rotating timestamped JSON snapshots into Google Drive for free (keeping the latest 4).

---

## 7. Quick Checklist for Every Feature

- [ ] Works cleanly on a `375px` mobile viewport (DevTools Device Mode) and desktop
- [ ] Respects Paper, Sepia, and Night CSS tokens (no hardcoded light-only hex colors)
- [ ] Zero personal emails or secrets in Git
- [ ] `node --check` passes on all edited `.js` files
- [ ] `CACHE_NAME` bumped in `sw.js` and `version` (`v1.x`) + `updatedAt` bumped in `js/version.js`
- [ ] `README.md` and `docs/TODO.md` updated
