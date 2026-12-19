# Design System — Kindle E-Reader PWA (`DESIGN.md`)

> Reusable design specification for building calm, mobile-first Progressive Web Apps with a Kindle Paperwhite / Scribe aesthetic.  
> Customize the Brand Mark, Accent Color (optional), and Pages table for your specific app.

---

## 1. Design Philosophy: "Kindle E-Reader Calm"

The interface takes inspiration from a **Kindle Paperwhite / Scribe e-reader** — matte warm paper surfaces, soft charcoal ink, crisp hairline borders, high-legibility typography, and minimal chrome.

### Core Principles
1. **No Stark White / Black Glare:** Use matte warm paper backgrounds (`#F6F2E9`) and soft charcoal ink (`#1F1D1A`) rather than pure `#FFFFFF` / `#000000`.
2. **Typography & Whitespace First:** Establish hierarchy through serif/sans pairing, scale, and breathing room instead of heavy shadows, neon colors, or noisy gradients.
3. **Hairline Structure:** Thin `1px` rules (`--rule` / `--rule-strong`) separate rows, cards, and sections cleanly.
4. **Quiet Chrome:** One slim top bar (brand mark, nav links, Account/Status, and `Aa` Display Settings) on desktop; a thumb-friendly fixed bottom navigation bar on phones (`< 760px`).
5. **Mobile-First Ergonomics:** Design every toolbar, filter bar, modal, and form for 375px–430px phones first, with `>= 40px–44px` tap targets and zero horizontal page overflow.

---

## 2. Color Palettes (`css/tokens.css`)

All themes are driven by CSS custom properties on `html[data-theme]`, switchable live via the **`Aa`** popover and saved in `localStorage`. Also dynamically sync `<meta name="theme-color">` so mobile browser status bars match the active theme.

### Theme A: Paper *(Default — Daylight E-Ink)*
| Token | Value | Role |
| :--- | :--- | :--- |
| `--bg-page` | `#F6F2E9` | Main matte paper canvas |
| `--bg-page-translucent` | `rgba(246, 242, 233, 0.93)` | Translucent sticky header / mobile nav |
| `--bg-surface` | `#FDFBF7` | Cards, panels, modals, popovers |
| `--bg-subtle` | `#ECE6D9` | Recessed fills, tags, pills, hover states |
| `--ink-primary` | `#1F1D1A` | Primary headings & body text |
| `--ink-secondary` | `#5C554B` | Subtitles, labels, descriptions |
| `--ink-muted` | `#8A8175` | Metadata, hints, footer, checked items |
| `--rule` | `#D9D1C3` | Hairline dividers & card borders |
| `--rule-strong` | `#BFB5A4` | Active borders & input outlines |
| `--accent` | `#8C4A32` | Primary accent *(swap freely per app, e.g. forest, slate, terracotta)* |
| `--accent-hover` | `#733B27` | Hover state for primary buttons |
| `--accent-soft` | `#F1E3DC` | Soft wash for active pills & highlights |
| `--status-ok` / `--status-ok-bg` | `#46664C` / `#E7EFE8` | Positive / In Stock / Complete |
| `--status-low` / `--status-low-bg` | `#9A6B26` / `#F5EBD8` | Warning / Low / Attention |
| `--status-out` / `--status-out-bg` | `#9E3E33` / `#F4E2DF` | Out / Destructive / Error |

### Theme B: Sepia *(Warm Evening)*
- `--bg-page: #EFE5D1`, `--bg-surface: #F7EFE0`, `--bg-subtle: #E3D5BC`
- `--ink-primary: #2B2218`, `--ink-secondary: #635443`, `--ink-muted: #8E7C67`
- `--rule: #D3C2A6`, `--rule-strong: #B6A07E`, `--accent: #854128`, `--accent-soft: #E9D5C5`

### Theme C: Night *(Dark E-Ink)*
- `--bg-page: #191816`, `--bg-surface: #22201D`, `--bg-subtle: #2C2925`
- `--ink-primary: #E6E0D5`, `--ink-secondary: #A79E90`, `--ink-muted: #766F64`
- `--rule: #36322C`, `--rule-strong: #524B42`, `--accent: #CE886A`, `--accent-soft: #362822`

---

## 3. Typography & Live `Aa` Controls

| Role | Font Family | Fallback | Notes |
| :--- | :--- | :--- | :--- |
| **Reading & Titles** | `Literata` | `Georgia, "Iowan Old Style", serif` | Crisp e-reader serif for titles and long-form reading |
| **UI Chrome & Numbers** | `Inter` | `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif` | Navigation, forms, tags, and `tabular-nums` |

### Root Scaling (`html[data-size]` & `html[data-spacing]`)
Use `rem` units across content so changing root `font-size` scales the entire app harmoniously:
- **Text Size:** `compact` (`14.5px`), `standard` (`16.5px`, default), `large` (`19.5px`)
- **Line Spacing:** `compact` (`1.48`), `standard` (`1.66`, default), `relaxed` (`1.88`)
- Keep the `Aa` popover itself in fixed `px` sizes so buttons don't jump while tapping through presets.

---

## 4. Brand Mark & Icons

- **Monogram SVG Badge:** Rounded-square e-ink emblem (`viewBox="0 0 44 44"`) with `--bg-surface` fill, `--rule-strong` border, a small folded-bookmark corner in `--accent`, and a centered serif initial. Reuse the exact same SVG style for `favicon`, `icon-192.png`, `icon-512.png`, and `apple-touch-icon.png`.
- **Navigation Icons:** Thin-stroke (`1.6px`–`1.8px`) monochrome SVGs that inherit `currentColor` across Paper, Sepia, and Night themes.

---

## 5. Signature Mobile-First UI Patterns

Build these patterns in from day one so the app feels polished on phones and desktops alike:

- **Layout Containers:** Reading/list views use `--container-reading: 820px`; card-grid views use `--container-wide: 980px`.
- **Responsive Navigation:**
  - Desktop: Slim `60px` sticky top bar with brand mark, text nav links, Account/Mode button, and `Aa` button.
  - Mobile (`<= 760px`): Top nav links hide; a fixed bottom navigation bar appears with icons + short 1-word labels and `padding-bottom: env(safe-area-inset-bottom, 0px)`. Add matching bottom padding to the footer and any sticky bars so nothing is covered.
- **Mobile-Friendly Filter Toolbars (`<= 640px`):**
  - Search input full-width on row 1.
  - Compact `<select>` dropdowns in a 2-column grid (`grid-template-columns: repeat(2, minmax(0, 1fr))`) with `text-overflow: ellipsis` so long options never overflow narrow viewports.
  - Segmented scope toggles + filter pill strips switch to **single-row horizontal swipe strips** (`flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none;`) on phones so content stays visible above the fold.
  - Whenever filters are active, render a slim **Active Filter Summary Bar** (`Showing X of Y` + removable `×` chips + `Clear all`).
- **Bottom-Sheet Modals on Mobile:** Modals center cleanly on desktop, and dock cleanly to the bottom edge (`border-radius: 12px 12px 0 0` + safe-area bottom padding) on `<= 640px` phones.
- **Mobile-Safe Custom Dropdowns / Autocomplete:**
  - Include a pinned **`Done`** button in the dropdown header (1 tap closes menu + blurs keyboard).
  - Cap mobile dropdown height (`min(195px, 34vh)`) and flip upward (`is-up`) when near the bottom of the viewport so phone keyboards never trap the list.
  - Close on `pointerdown` outside (more reliable than `click` on iOS Safari) and on `Escape`.
- **Collapsible Settings / Admin Cards:** Group maintenance or admin sections in `<details>` cards that **start collapsed** with count badges and a rotating `▸` chevron, remembering open state during active edits and resetting when leaving the page.
- **Sticky Edit Bars & Guards:** Long forms get a slim sticky top `Cancel / Title / Save` bar, an unsaved-changes leave guard (`hashchange` + `beforeunload`), and pause background live-sync re-renders while the form is dirty.
- **Scroll Position Memory:** Save & restore `window.scrollY` in `sessionStorage` for main list pages so returning via Back or mobile swipe-back lands right where the user left off.
- **Quiet One-Line Footer with `v1.x` Version & Update Button:** A muted, single-line footer (`display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; white-space: nowrap;`) keeping app status concise on the left and the version (`v1.1 · Dec 11, 11:45 AM`) + compact **`Update`** button on the right (hiding verbose labels on narrow phones so it stays a clean 1-line strip above the mobile nav). Tapping **`Update`** safely probes online connectivity first (showing an offline toast without wiping cache if offline), clears caches/SW, reloads cleanly, and displays a quiet confirmation toast (`Updated to v1.2` or `Up to date (v1.1)`).
- **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` for any pick/celebration animations.
