# Kids Tasks

A calm, Kindle-style picture-first routine checklist PWA designed for young kids who are still learning to read, starting with a bedtime routine for **Emerson** and **Eden**.

## Features

- **Picture-First Checklist:** Large, tappable warm storybook illustrations so kids recognize every bedtime step without needing to read.
- **1-Tap Kid Switcher:** Switch instantly between **Emerson** and **Eden** right at the top of the screen—each child keeps their own independent checkmarks.
- **Starter Routines:**
  - **Bedtime (9 Steps):** Pick up toys, Go potty, Put on pajamas, Take medicine *(gut pill & droppers — pause/hide anytime in Admin)*, Floss teeth, Brush teeth, Nose spray, Tongue workout *(myofunctional therapy)*, Pick a book.
  - **House Chores (7 Steps):** Sweep the floor, Mop the floor, Wipe baseboards, Fold clothes, Help with dishes, Pick up bedroom, Pick up living room.
- **Manual Reset Only:** Progress never disappears automatically—tap **Reset** whenever you are ready to start fresh.
- **Fireworks Celebration:** Checking off the final step launches a colorful on-screen fireworks display with an optional gentle celebration chime (and a **Fireworks!** replay button).
- **Parent Admin (`#admin`):** Customize steps for **All Kids** or individually per child (**Emerson** / **Eden**) with 1-tap kid toggles on every step, independent per-child step ordering, custom photo upload or built-in storybook artwork gallery, multi-routine support, optional hold-to-unlock Parent Lock, and JSON Export/Import backups.
- **Kindle Calm Display (`Aa`):** Switch live between **Paper**, **Sepia**, and **Night** themes, plus Text Size and Line Spacing.
- **Installable Offline PWA:** Works offline on phones and tablets with an adaptive star-and-checkmark icon centered inside the safe zone for both Android circles and iPhone rounded squares.

## How to Use

1. Open **Checklist** (`#checklist`) and tap **Emerson** or **Eden** at the top.
2. Let your child tap each picture card as they finish that step.
3. Enjoy the **Fireworks** when all steps are checked!
4. Tap **Reset** (or **Start Over**) whenever you are ready to clear checkmarks for the next evening.
5. Open **Admin** (`#admin`) to pause temporary steps (tap **Shown / Hidden** on **Take medicine** when the 28-day cleanse finishes), reorder steps, or add new routines later.

## Local Development

Never open `index.html` over `file://` (Service Workers and `fetch()` require HTTP). Double-click `serve.cmd` on Windows, or run:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\serve.ps1
```

Then open `http://localhost:8080/` in your browser.

## Backup & Future Firebase Sync

Kids Tasks runs **Local-Only (Firebase-Ready)** right now—all data stays on your device in `localStorage` and can be exported or imported anytime via **Admin → Backup & Restore**. Because every UI view talks exclusively to `window.AppDB` (`js/db.js`), Firebase Firestore + Google Sign-In can be plugged in later without rewriting the interface.

## Installing on Phone or Tablet

- **iPhone / iPad (Safari):** Tap the **Share** button, then choose **Add to Home Screen**.
- **Android (Chrome):** Tap the menu (`⋮`), then choose **Install app** or **Add to Home screen**.
- **Updates:** Tap the **Update** button in the bottom-right footer anytime to safely check for and load the latest version.
