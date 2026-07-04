# Attendance Manager

A fully offline, cross-platform desktop employee attendance kiosk application built with **Electron + React + SQLite**.

## Features

- 🖥️ **Kiosk Mode** — Full-screen employee punch screen, employees just tap their name
- ⏱️ **Clock In / Clock Out** — Auto-detects whether to show clock in or clock out
- 👥 **Employee Management** — Add, edit, deactivate employees (with soft delete)
- 📊 **Attendance Reports** — Filter by date range, employee, department; export to CSV
- 📅 **Monthly Summaries** — Total days present and hours per employee
- 🔐 **PIN-Protected Admin** — Secure admin panel with bcrypt-hashed 4-digit PIN
- ✏️ **Manual Corrections** — Admin can edit any attendance record
- 💾 **Fully Offline** — SQLite database, no internet required, no cloud sync

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop Shell | Electron 31 |
| UI | React 18 + Vite |
| Styling | Tailwind CSS |
| Database | SQLite (better-sqlite3) |
| PIN Security | bcryptjs |
| Date Formatting | date-fns |

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Windows 10/11 (for .exe packaging)
- Python and Visual C++ build tools (for better-sqlite3 native compilation)

### Development

```bash
# Install dependencies
npm install

# Start dev server (Vite) + Electron
npm run dev
```

> Note: In dev mode, the app is NOT fullscreen. Press F11 to toggle fullscreen. Press F12 to open the admin panel.

### Building the Windows Installer

```bash
# Build React app + package as Windows NSIS installer
npm run build:win
```

Output: `dist-electron/AttendanceManager-Setup-1.0.0.exe`

## First Launch

On first launch, the Setup Wizard will appear:

1. **Step 1** — Enter your company name
2. **Step 2** — Set a 4-digit admin PIN (stored as bcrypt hash)
3. **Step 3** — Add your first employees
4. → Lands on the kiosk screen, ready to use

## Usage

### Employee Punch
1. Employee walks up to the kiosk PC
2. Taps their name card on the screen
3. Taps **CLOCK IN** (green) or **CLOCK OUT** (red) — auto-detected
4. Success screen shows confirmation for 4 seconds
5. Returns to kiosk screen automatically

### Admin Panel
- Click the **Admin** button (top-right corner) or press **F12**
- Enter the admin PIN
- Navigate using the sidebar:
  - **Dashboard** — Today's summary (who's in, who's out, missing clock-outs)
  - **Employees** — Add/edit/deactivate employees
  - **Attendance Log** — Filter/search records, manual edit, export CSV
  - **Reports** — Monthly summary by employee
  - **Settings** — Change company name, change PIN, clear old data

## Database Location

Data is stored in SQLite at:
```
Windows: C:\Users\<username>\AppData\Roaming\AttendanceManager\attendance.db
```

This file persists through app updates and is preserved on uninstall.

## Edge Cases Handled

| Situation | Behavior |
|-----------|---------|
| Clock in twice | Shows "already clocked in" warning |
| Clock out without clock in | Shows "no active clock-in" warning |
| Overnight shift | Clock-out stored with original clock-in date; hours calculated correctly |
| Missing clock-out | Flagged with ⚠️ in attendance log and dashboard |

## Project Structure

```
attendance-app/
├── electron/
│   ├── main.js          # Electron main process, IPC handlers
│   ├── preload.js       # contextBridge (secure IPC bridge)
│   └── database.js      # All SQLite operations
├── src/
│   ├── App.jsx          # Root router (setup → kiosk → confirm → success)
│   ├── main.jsx         # React entry point
│   ├── index.css        # Tailwind + global styles
│   ├── screens/
│   │   ├── SetupWizard.jsx    # First-launch wizard
│   │   ├── KioskScreen.jsx    # Employee punch grid
│   │   ├── PunchConfirm.jsx   # Clock in/out confirmation
│   │   ├── PunchSuccess.jsx   # Success + countdown
│   │   └── AdminPanel.jsx     # Admin shell + PIN gate
│   ├── admin/
│   │   ├── Dashboard.jsx
│   │   ├── Employees.jsx
│   │   ├── AttendanceLog.jsx
│   │   ├── Reports.jsx
│   │   └── Settings.jsx
│   └── components/
│       ├── EmployeeCard.jsx   # Kiosk grid card
│       ├── PINEntry.jsx       # Numeric PIN numpad
│       └── LiveClock.jsx      # Real-time clock
├── assets/
│   └── icon.png / icon.ico
├── package.json
└── vite.config.js
```

## Security

- Admin PIN is stored as a bcrypt hash (cost factor 10) — never plain text
- No network calls anywhere in the application
- Context isolation enabled — renderer cannot access Node.js APIs directly
- All IPC channels use `contextBridge` with explicit allowlists

## Packaging Notes

- `better-sqlite3` is a native Node module — it's built for the target Electron version via `electron-builder install-app-deps` (runs automatically on `npm install`)
- The SQLite `.node` binary is excluded from ASAR archive (`asarUnpack`) so it can be loaded at runtime
- The installer is NSIS-based, supports custom install directory, desktop shortcut, and start menu shortcut

## License

MIT
