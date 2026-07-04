# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Attendance Manager — a fully offline, cross-platform desktop employee attendance kiosk app (Electron + React + SQLite). Employees clock in/out on a touchscreen kiosk; admins manage employees and records via a PIN-gated admin panel. No network calls anywhere in the app.

## Commands

```bash
npm install          # also runs postinstall: electron-builder install-app-deps (rebuilds better-sqlite3 for Electron's Node ABI)
npm run dev           # Vite dev server + Electron together (concurrently); app loads http://localhost:5173
npm run dev:vite      # Vite dev server only (renderer, no Electron shell)
npm run build:win     # vite build + electron-builder --win -> dist-electron/Attendance Manager Setup 1.0.0.exe
npm run pack          # vite build + electron-builder --dir (unpacked build for quick testing, no installer)
npm run preview       # preview the built Vite bundle
```

There is no test suite or linter configured in this repo.

In dev mode the window is NOT fullscreen/kiosk — press **F11** to toggle fullscreen, **F12** to open the admin panel (PIN-gated).

## Architecture

**Process split (Electron security model):** the renderer (`src/`) has `nodeIntegration: false` and `contextIsolation: true`, so it never touches Node/SQLite directly. All persistence goes through `electron/preload.js`'s `contextBridge`-exposed `window.electronAPI`, which forwards to `ipcMain.handle` handlers in `electron/main.js`, which call into `electron/database.js`. When adding a new data operation, all three layers need a matching addition: `database.js` (SQLite function) → `main.js` (`ipcMain.handle` channel) → `preload.js` (bridge method) → renderer call site.

**Database (`electron/database.js`):** single `better-sqlite3` connection (WAL mode) opened at `app.getPath('userData')/attendance.db`. Three tables: `employees`, `attendance` (one row per clock-in, `clock_out` nullable), `settings` (key/value — stores `company_name` and bcrypt-hashed `admin_pin`). No schema migration system — table creation is `CREATE TABLE IF NOT EXISTS`, so schema changes must be additive/backward-compatible or handled with manual `ALTER TABLE` guards. Notable business logic lives here, not in the renderer:
- `clockIn`/`clockOut` look up the most recent *open* record (`clock_out IS NULL`) rather than assuming same-day, which is what makes overnight shifts work — clock-out attaches to the original clock-in's date.
- Hours worked is always computed server-side (`calcHours`), never trusted from the renderer.
- Soft delete for employees (`is_active` flag) — deactivated employees are filtered out of `getAllEmployees` by default but retained for historical attendance joins.

**Renderer (`src/`) is a hand-rolled state machine, not a router.** `App.jsx` holds a single `screen` state (`'loading' | 'setup' | 'kiosk' | 'confirm' | 'success'`) and swaps top-level components manually; there's no react-router. The Admin Panel is a separate overlay (`showAdmin` boolean, triggered by F12 or a button) layered on top of whatever screen is active, not part of the `screen` state machine. `screens/` holds the main flow screens; `admin/` holds the five admin panel tabs (Dashboard, Employees, AttendanceLog, Reports, Settings) rendered inside `AdminPanel.jsx`'s own PIN gate + sidebar; `components/` holds shared small pieces (EmployeeCard, PINEntry, LiveClock).

**IPC channel naming convention:** `<domain>:<action>`, e.g. `attendance:clockIn`, `employees:getAll`, `settings:verifyPIN`. Keep new channels consistent with this and add them to all three layers listed above.

**CSV export** happens in the main process (`export:toCSV` handler in `main.js`), not the renderer — it opens a native save dialog and writes the file directly, since the renderer has no filesystem access.

**Packaging:** `better-sqlite3` is a native module; it's excluded from the ASAR archive (`asarUnpack` in `package.json`'s `build` config) so its `.node` binary can be loaded at runtime. Target is Windows NSIS only (`build:win`).
