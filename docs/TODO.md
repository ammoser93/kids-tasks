# Roadmap (`TODO.md`)

> Living feature roadmap for **Kids Tasks** (Kindle-style zero-build PWA).

---

## Completed — Phase 1 (Bedtime Checklist & Admin MVP)
- [x] **Artwork & Adaptive PWA Emblem**
  - [x] Generated 9 cohesive warm storybook illustrations for the Bedtime routine (`assets/tasks/*.jpg`, optimized 512×512)
  - [x] Designed adaptive-safe circular star + checkmark medallion (`icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`) centered in the inner safe zone for both Android circles and iPhone squircles
- [x] **Kindle PWA Shell & Design System**
  - [x] `index.html`, `css/tokens.css` (Paper / Sepia / Night + Twilight Slate accent `#3B5368`), `css/styles.css`
  - [x] Live `Aa` display settings popover (Theme, Text Size, Line Spacing) + dynamic `<meta name="theme-color">`
  - [x] Slim top bar (desktop) + fixed thumb-friendly mobile bottom navigation (`Tasks`, `Admin`, `Guide`)
  - [x] Quiet single-line footer with `v1.0` metadata (`js/version.js`), `version.json` commit link, and offline-safe one-tap **Update** button
  - [x] Network-first Service Worker (`sw.js`) + `manifest.webmanifest`
- [x] **Local-First, Firebase-Ready Data Layer (`js/db.js`)**
  - [x] Async `window.AppDB` adapter backed by `localStorage` with `profiles`, `routines`, `tasks`, `progress`, and `settings`
  - [x] Starter seed (`js/sample-data.js`): **Emerson** & **Eden** profiles + **Bedtime** routine with 9 picture steps (including temporary **Take medicine** step)
  - [x] Portable JSON Export, Merge-Import, and Replace-Import
- [x] **Kid-Friendly Checklist View (`#checklist`)**
  - [x] 1-tap profile switcher (**Emerson** / **Eden**) with independent per-kid checkmarks
  - [x] Picture-first 2-col (phone) / 3-col (tablet & desktop) task grid with crisp checked overlays
  - [x] Manual **Reset** button (with confirmation) — never auto-resets
  - [x] Full-screen `<canvas>` **Fireworks Celebration** + optional gentle chime + **Fireworks!** replay button
- [x] **Parent Admin View (`#admin`)**
  - [x] Collapsible `<details>` cards (Routine Steps, Routines, Kids Profiles, Reset & Options, Backup & Restore)
  - [x] 1-tap **Shown / Hidden** toggle to pause temporary steps (e.g., 28-day gut cleanse medicine)
  - [x] Add / edit / reorder / delete steps (with confirmation + Undo snackbar)
  - [x] Built-in storybook artwork gallery picker + custom photo upload (auto-compressed `<= 520 KB` JPEG)
  - [x] Optional hold-to-unlock Parent Lock toggle
- [x] **Docs & Local Dev Server**
  - [x] Single-source `README.md` rendered in-app at `#guide` (`js/guide.js`)
  - [x] Zero-dependency Windows local dev server (`serve.cmd` + `scripts/serve.ps1`)

- [x] **House Chores Routine (`v1.1`)**
  - [x] Generated 7 matching warm storybook illustrations (`sweep`, `mop`, `wipe-baseboards`, `fold-clothes`, `dishes`, `pick-up-bedroom`, `pick-up-living-room`)
  - [x] Added non-destructive starter pack migration so existing installed devices receive **House Chores** automatically on update without wiping custom edits or progress

- [x] **Per-Person Task Management in Admin (`v1.2`)**
  - [x] `All Kids` / per-kid (`Emerson`, `Eden`, ...) scope switcher in **Admin → Routine Steps**
  - [x] 1-tap per-kid toggle chips right on every step row (no modal required to turn steps on/off per child)
  - [x] Independent per-kid step ordering (`sortOrderByProfile`) + one-tap reset to shared default order
  - [x] **+ Add for [Kid]** shortcut pre-selects that child when adding a new step

---

## Next — Phase 2 (Future Enhancements)
- [ ] Add more starter routines as needed (e.g., **Morning**, **After School**) with matching storybook illustrations
- [ ] Optional **Firebase Firestore + Google Sign-In** sync across parent phones & kids' tablets (drop into `js/firebase-config.js` & `js/db.js` with `firebase/firestore.rules`)
- [ ] Optional weekly Google Drive backup script (`scripts/google-drive-backup.gs`)
- [ ] Optional gentle bedtime timer or read-aloud voice cue per task
