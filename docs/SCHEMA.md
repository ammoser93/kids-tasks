# Data Model & Storage Schema (`SCHEMA.md`)

All UI views talk exclusively through the async `window.AppDB` adapter (`js/db.js`). Phase 1 persists in `localStorage` with full JSON Export/Import; a future Firebase upgrade can swap `js/db.js` to Firestore `onSnapshot` using these exact collection shapes without rewriting the UI.

---

## Collections

### 1. `profiles` (Kids)
Each child has their own profile and independent task completion state.

```json
{
  "id": "kid_emerson",
  "name": "Emerson",
  "color": "#3B5368",
  "sortOrder": 0,
  "createdAt": "2026-12-18T00:00:00.000Z",
  "updatedAt": "2026-12-18T00:00:00.000Z"
}
```
Starter seed profiles:
- `kid_emerson` — **Emerson**
- `kid_eden` — **Eden**

*(Fully editable in `#admin`: rename, reorder, add/remove profiles.)*

---

### 2. `routines`
Top-level task groups. Starts with **Bedtime**; structured so **Morning**, **After School**, or **Chores** can be added anytime in `#admin`.

```json
{
  "id": "routine_bedtime",
  "name": "Bedtime",
  "subtitle": "Evening checklist before sleep",
  "icon": "moon",
  "sortOrder": 0,
  "active": true,
  "createdAt": "2026-12-18T00:00:00.000Z",
  "updatedAt": "2026-12-18T00:00:00.000Z"
}
```

---

### 3. `tasks`
Individual picture-first steps belonging to a routine.

```json
{
  "id": "task_pick_up_toys",
  "routineId": "routine_bedtime",
  "title": "Pick up toys",
  "hint": "Put toys away in the basket",
  "image": "./assets/tasks/pick-up-toys.jpg",
  "imageDataUrl": "",
  "sortOrder": 0,
  "sortOrderByProfile": {},
  "enabled": true,
  "profileIds": [],
  "createdAt": "2026-12-18T00:00:00.000Z",
  "updatedAt": "2026-12-18T00:00:00.000Z"
}
```
Notes:
- `image`: Path to a built-in generated storybook illustration (`./assets/tasks/*.jpg`) or a built-in fallback icon key.
- `imageDataUrl`: Optional parent-uploaded custom photo (canvas-compressed JPEG `<= 500 KB` so it stays safely under Firestore's 1 MB document limit). Takes priority over `image` if non-empty.
- `profileIds`: Empty array `[]` means the step applies to **all kids** (when `enabled !== false`); otherwise restricts the step to the listed kid IDs.
- `sortOrderByProfile`: Optional `{ [profileId]: number }` map storing per-child custom step ordering (falls back to `sortOrder` when unset).

---

### 4. `progress`
Tracks per-kid, per-routine completion state (manual reset only — never auto-cleared overnight).

Document key: `${profileId}__${routineId}` (e.g., `kid_emerson__routine_bedtime`)

```json
{
  "id": "kid_emerson__routine_bedtime",
  "profileId": "kid_emerson",
  "routineId": "routine_bedtime",
  "completedTaskIds": ["task_pick_up_toys", "task_go_potty"],
  "celebrated": false,
  "lastResetAt": "2026-12-18T21:00:00.000Z",
  "updatedAt": "2026-12-18T21:15:00.000Z"
}
```

---

### 5. `settings`
App-wide preferences synced via `AppDB` (theme/font preferences also stay in local `localStorage` for instant zero-flash load).

```json
{
  "id": "app_settings",
  "activeProfileId": "kid_emerson",
  "activeRoutineId": "routine_bedtime",
  "soundEnabled": true,
  "parentLock": false,
  "updatedAt": "2026-12-18T21:00:00.000Z"
}
```

---

## Portable Backup Bundle (`exportAllData()` / `restoreBackup()`)

```json
{
  "schemaVersion": 1,
  "app": "kids-tasks",
  "exportedAt": "2026-12-18T21:30:00.000Z",
  "profiles": [],
  "routines": [],
  "tasks": [],
  "progress": [],
  "settings": {}
}
```
