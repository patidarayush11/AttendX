<div align="center">

<img src="assets/icon.png" alt="AttendDesk logo" width="120" />

# AttendDesk

**A fully offline employee attendance kiosk for Windows. Electron + React + SQLite.**

Employees clock in and out on a touchscreen kiosk. Admins manage people, leaves, holidays and reports from a PIN-protected panel. No internet, no cloud, no subscription.

[![Download for Windows](https://img.shields.io/badge/Download-Windows%20Installer-635BF6?style=for-the-badge&logo=windows&logoColor=white)](https://github.com/patidarayush11/AttendX/releases/latest/download/AttendDesk-Setup.exe)

[![Latest release](https://img.shields.io/github/v/release/patidarayush11/AttendX?style=flat-square&color=2E6BEA)](https://github.com/patidarayush11/AttendX/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/patidarayush11/AttendX/total?style=flat-square&color=635BF6)](https://github.com/patidarayush11/AttendX/releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat-square)](#license)
[![GitHub stars](https://img.shields.io/github/stars/patidarayush11/AttendX?style=flat-square)](https://github.com/patidarayush11/AttendX/stargazers)

Built by **[Ayush Patidar](https://github.com/patidarayush11)**. [Follow me on GitHub](https://github.com/patidarayush11) for more projects.

</div>

---

<p align="center">
  <img src="docs/screenshots/kiosk.png" alt="AttendDesk kiosk screen" width="900" />
</p>

## Screenshots

### Kiosk

| Tap your name | Clock in | Confirmation |
|:---:|:---:|:---:|
| <img src="docs/screenshots/confirm.png" alt="Employee action menu" /> | <img src="docs/screenshots/punch.png" alt="Clock in screen" /> | <img src="docs/screenshots/success.png" alt="Clock in success with confetti" /> |

### Admin panel

| Dashboard | Attendance log |
|:---:|:---:|
| <img src="docs/screenshots/dashboard.png" alt="Admin dashboard" /> | <img src="docs/screenshots/attendance.png" alt="Attendance log with WFH and leave entries" /> |
| **Monthly reports** | **Leaves & holidays** |
| <img src="docs/screenshots/reports.png" alt="Monthly report with WFH and leave days" /> | <img src="docs/screenshots/leaves.png" alt="Leave request approvals" /> |
| **Task logs** | |
| <img src="docs/screenshots/tasklogs.png" alt="Employee daily task logs" /> | |

<sub>Screenshots use made-up demo data.</sub>

## Download

| Platform | File | |
|----------|------|---|
| Windows 10 / 11 (64-bit) | `AttendDesk-Setup.exe` | **[⬇ Download](https://github.com/patidarayush11/AttendX/releases/latest/download/AttendDesk-Setup.exe)** |

All versions are on the [Releases page](https://github.com/patidarayush11/AttendX/releases).

> **Windows SmartScreen warning:** the installer isn't code-signed yet, so Windows may show *"Windows protected your PC"*. Click **More info → Run anyway** to continue. The app makes no network calls; you can check that in the source.

## Features

### Kiosk (employee side)
- 🖥️ **Full-screen punch screen.** Employees tap their name card to clock in or out.
- ⏱️ **Smart clock in / clock out.** The app works out which one applies, overnight shifts included.
- 🎉 **Animated confirmation.** A success screen with a countdown, then back to the kiosk.
- 📝 **Daily task logs.** Employees write down what they worked on each day.
- 🌴 **Leave requests.** Employees apply for leave, see their balance, and check upcoming public holidays.
- 💤 **Idle auto-return.** After 90 seconds without input the kiosk resets to the home grid.

### Admin panel (PIN protected)
- 📊 **Dashboard.** Who's in, who's out, missing clock-outs, and a clock-in activity sparkline.
- 👥 **Employees.** Add, edit and deactivate employees. Deactivating keeps their history.
- 📋 **Attendance log.** Filter and search, fix records by hand, add **WFH** and **Leave** entries.
- 🗂️ **Task logs.** Read employees' daily work entries.
- 📅 **Leaves & holidays.** Approve leave requests, set leave balances, and manage public holidays.
- 📈 **Monthly reports.** Days present, WFH days, leave days and total hours per employee.
- 📤 **CSV export.** Export attendance and reports for payroll or spreadsheets.
- ⚙️ **Settings.** Company name, company logo, admin PIN, and old-data cleanup.

### Under the hood
- 💾 **Fully offline.** Data lives in a local SQLite database with no internet or cloud sync.
- 🔐 **Secure by default.** The admin PIN is stored as a bcrypt hash and the renderer runs with context isolation.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop shell | Electron 31 |
| UI | React 18 + Vite |
| Styling | Tailwind CSS |
| Database | SQLite (better-sqlite3, WAL mode) |
| PIN security | bcryptjs |
| Dates | date-fns |

## First Launch

On first launch a setup wizard walks you through:

1. **Company name**
2. **A 4-digit admin PIN** (stored as a bcrypt hash)
3. **Your first employees**

After that you land on the kiosk screen.

## Usage

### Employee punch
1. Walk up to the kiosk and tap your name card.
2. Tap **CLOCK IN** (green) or **CLOCK OUT** (red). The app shows the right one.
3. A success screen confirms the punch, then the kiosk comes back.

### Admin panel
- Click **Admin** (top-right) or press **F12**, then enter the PIN.
- Use the sidebar to switch between Dashboard, Employees, Attendance Log, Task Logs, Leaves & Holidays, Reports and Settings.

## Build From Source

### Prerequisites
- Node.js 18+ and npm
- Windows 10/11 (to build the `.exe`)
- Python and Visual C++ Build Tools (to compile `better-sqlite3`)

### Development

```bash
npm install     # also rebuilds better-sqlite3 for Electron
npm run dev     # Vite dev server + Electron
```

> In dev mode the window isn't fullscreen. Press **F11** to toggle fullscreen and **F12** to open the admin panel.

### Build the Windows installer

```bash
npm run build:win
```

The installer is written to `dist-electron/`.

## Data Location

The SQLite database is stored at:

```
C:\Users\<username>\AppData\Roaming\AttendDesk\attendance.db
```

App updates and uninstalls leave this file in place.

## Edge Cases Handled

| Situation | Behavior |
|-----------|---------|
| Clock in twice | Shows an "already clocked in" warning |
| Clock out without clock in | Shows a "no active clock-in" warning |
| Overnight shift | Clock-out attaches to the original clock-in date, and hours are calculated correctly |
| Missing clock-out | Flagged with ⚠️ in the attendance log and dashboard |
| Leave / WFH days | Counted separately from office days in monthly reports |

## Project Structure

```
AttendX/
├── electron/
│   ├── main.js          # Main process, IPC handlers, CSV export
│   ├── preload.js       # contextBridge (secure IPC bridge)
│   └── database.js      # All SQLite operations and business logic
├── src/
│   ├── App.jsx          # Screen state machine (setup → kiosk → confirm → success)
│   ├── screens/         # SetupWizard, Kiosk, PunchConfirm, PunchSuccess,
│   │                    # TaskLogScreen, LeaveScreen, AdminPanel
│   ├── admin/           # Dashboard, Employees, AttendanceLog, TaskLogs,
│   │                    # LeavesAdmin, Reports, Settings
│   └── components/      # EmployeeCard, PINEntry, LiveClock
├── assets/              # App icon (png / ico)
└── package.json
```

## Security

- The admin PIN is stored as a bcrypt hash, never in plain text.
- The app makes **no network calls**.
- Context isolation is on, so the renderer can't reach Node.js APIs directly.
- Every IPC channel goes through an explicit `contextBridge` allowlist.

## Contributing

Issues and pull requests are welcome. If AttendDesk is useful to you, please **⭐ star the repo**. It helps other people find it.

## Author

**Ayush Patidar**: [github.com/patidarayush11](https://github.com/patidarayush11)

## License

MIT
