<div align="center">

# MyFocus

### Less planning. More doing.

**A living desktop companion for your deadlines, tasks, and goals.**

Capture anything in seconds. Know what to work on next. Stay focused without leaving your workspace.

[![Release](https://img.shields.io/badge/release-v0.2.0-37694D?style=flat-square)](https://github.com/gaurav160911/MyFocus/releases/tag/v0.2.0)
![Platform](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=flat-square)
![Offline](https://img.shields.io/badge/Offline-first-37694D?style=flat-square)
[![License](https://img.shields.io/badge/license-MIT-64748B?style=flat-square)](LICENSE)

[**Download for Windows**](https://github.com/gaurav160911/MyFocus/releases/download/v0.2.0/MyFocus_0.2.0_x64-setup.exe) · [All releases](https://github.com/gaurav160911/MyFocus/releases) · [Features](#features) · [Build from source](#development)

</div>

---

## Meet MyFocus

Most task managers help you organize work. MyFocus helps you **do the work**.

MyFocus is an offline Windows productivity app that combines a daily planner, an adaptive floating widget, a focus timer, and long-term goal tracking. Its local recommendation engine considers deadlines, priorities and progress to suggest the next task, while a small desktop companion keeps important information visible as you work in other apps.

No account. No cloud dependency. No application telemetry. Your tasks stay on your device.

## MyFocus Alive

**Your icon is more than a shortcut. It is a live status indicator.**

MyFocus Alive adapts the launcher and system tray icon to your current productivity state. As deadlines get closer, the launcher changes appearance and can display a ring indicating remaining time. During focus sessions and breaks, that ring represents the session countdown instead.

| Deadline state | Time remaining |
| :--- | :--- |
| 🟢 Normal | No deadline or 72 hours or more |
| 🔵 Approaching | 24–72 hours |
| 🟡 High | 6–24 hours |
| 🟠 Critical | 1–6 hours |
| 🔴 Imminent | Under one hour |
| ⚠️ Overdue | Deadline has passed |

*Colors above illustrate the urgency concept; the actual appearance depends on your chosen icon style and settings.*

Choose a professional, expressive companion or static appearance. Customize rings, motion and the adaptive tray icon, or explore simulated states in **Settings → Appearance → Adaptive Icon** without changing real tasks or triggering reminders. Hover over the launcher for contextual information when the hover detail feature is enabled.

## A widget that adapts to your workflow

| Mode | Designed for | What you see |
| :--- | :--- | :--- |
| **Collapsed** | Ambient awareness | A 48 × 48 adaptive desktop launcher |
| **Compact** | Working in another app | Task, deadline, progress and timer |
| **Expanded** | Managing your current work | Next subtask, session controls and up to five upcoming tasks |
| **Deep Focus** | Uninterrupted work | Countdown and current actionable step |

All modes share the same task and session state. Switch between the widget and the full application without starting over.

## Features

| Area | What MyFocus offers |
| :--- | :--- |
| Smart focus | Local rule-based task recommendations, explanations and manual focus overrides |
| Daily planning | An intentional Today plan with up to three pending tasks, plus Inbox and Later |
| Quick Capture | Global shortcut, supported natural-language deadline parsing and keyboard-first saving |
| Focus sessions | 15, 25, 45 or 60 minutes, custom 1–180 minute durations, pause, resume and five-minute breaks |
| Task management | Notes, deadlines, four priorities, editable subtasks, snooze, wake and reschedule |
| Recurring work | Daily, weekday and weekly repetition with fresh checklists |
| Checklist templates | Reuse a checklist when creating new tasks |
| Long-term goals | Milestones, linked tasks, progress and active/completed/archived views |
| History | Review completed tasks, archive them or reopen them |
| Windows reminders | Deadline warnings, optional sound, delivery status and actionable notifications |
| Personalization | Graphite & Sage themes, adaptive icons, widget opacity and reduced motion |
| Desktop integration | Always-on-top preference, configurable shortcuts, tray, startup and saved widget position |
| Data ownership | Local persistence, JSON export, restore preview and undo restore |

## Get started

### 1. Install MyFocus

The v0.2.0 Windows x64 release includes two installer formats:

| Installer | Download |
| :--- | :--- |
| Windows setup (EXE) | [MyFocus_0.2.0_x64-setup.exe](https://github.com/gaurav160911/MyFocus/releases/download/v0.2.0/MyFocus_0.2.0_x64-setup.exe) |
| Windows Installer (MSI) | [MyFocus_0.2.0_x64_en-US.msi](https://github.com/gaurav160911/MyFocus/releases/download/v0.2.0/MyFocus_0.2.0_x64_en-US.msi) |

Requires Windows 10 or 11 and Microsoft Edge WebView2 Runtime. See the [release page](https://github.com/gaurav160911/MyFocus/releases/tag/v0.2.0) for release information. The repository may contain changes newer than the packaged installers.

### 2. Capture a task

Press **Ctrl + N** and type something like:

```text
Submit assignment tomorrow 5pm
```

Review the detected deadline. Press **Enter** to save to Inbox or **Ctrl + Enter** to save and focus immediately. Press **Esc** to dismiss.

Quick Capture currently recognizes supported English `today` and `tomorrow` date phrases and time formats.

### 3. Plan, focus, finish

1. Add up to three important pending tasks to Today.
2. Let MyFocus recommend a task, or select one manually.
3. Start a focus session and work through the next subtask.
4. Complete the task when the work is done. Linked goals update and recurring tasks generate their next occurrence automatically.

## Keyboard shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + Space` | Show or hide MyFocus (default global shortcut) |
| `Ctrl + N` | Open Quick Capture (default global shortcut) |
| `Enter` | Save to Inbox in Quick Capture |
| `Ctrl + Enter` | Save and focus in Quick Capture |
| `Esc` | Dismiss Quick Capture |

Global shortcuts can be rebound in Settings. MyFocus reports registration conflicts rather than silently replacing working shortcuts.

## How recommendations work

MyFocus uses a deterministic, local recommendation engine — no external AI service is required.

- Awake, pending tasks are evaluated according to the current planning state.
- Overdue tasks and near deadlines receive priority; pending subtask deadlines can also influence urgency.
- Task priority and checklist progress help rank candidates within a deadline band.
- A 12-point switch margin reduces unnecessary recommendation changes within a band.
- An active session takes precedence, followed by manual focus and then automatic selection.

Urgent tasks outside Today can surface separately. The full focus card explains why the current task was selected.

## Design

The **Graphite & Sage** design system uses warm ivory or graphite surfaces, restrained green accents, native Windows typography, readable deadline indicators and purposeful motion. The desktop shell provides Daily, Inbox, Long-term, History and Settings views.

Both application and Windows reduced-motion preferences are respected. The same interface language extends from the tiny launcher to the full desktop workspace.

<!-- Screenshot showcase intentionally omitted until sharp, cursor-free product screenshots are available.
     Recommended future assets: a full-width Daily dashboard PNG, a two-column widget showcase,
     and Quick Capture / Long-term screenshots. Capture at native resolution without the pointer.
     Do not link nonexistent image files or present design mockups as production screenshots. -->

## Privacy and data ownership

MyFocus stores application state locally using WebView storage. There is no remote database, account system, cloud sync or application telemetry.

- Export your tasks, goals and settings as a portable JSON backup.
- Preview and confirm a restore before replacing local state.
- Undo a restore using the previous local snapshot.
- Keep existing records when loading supported older backup schemas.

**Note:** exported JSON files are readable by anyone who has access to them. Keep backups somewhere safe. Closing the window hides MyFocus to the tray; fully quitting the process stops reminder delivery until it runs again.

## Technology stack

![React](https://img.shields.io/badge/React-18.3.1-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tauri](https://img.shields.io/badge/Tauri-1.x-242424?style=flat-square&logo=tauri&logoColor=FFC131)
![Rust](https://img.shields.io/badge/Rust-native-242424?style=flat-square&logo=rust&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite&logoColor=white)

| Layer | Implementation |
| :--- | :--- |
| UI | React, TypeScript, CSS custom properties |
| State | React Context and reducer |
| Desktop | Tauri 1.x, Rust, WebView2 |
| Windows integration | Windows APIs and native toast notifications |
| Persistence | Local WebView storage, JSON backup, schema v3 |
| Build and tests | Vite, Cargo, Vitest |

## Architecture

```mermaid
flowchart LR
    UI[React views] --> State[AppProvider]
    State --> Reducer[State reducer]
    State --> Services[Focus, urgency, progress, workflow]
    State --> Storage[(Local storage)]
    State <-->|Commands and events| Native[Tauri / Rust]
    Native --> Windows[Windows desktop APIs]
```

A shared React state tree powers the launcher, widget, full application and Quick Capture. The provider coordinates state, clocks, persistence and native commands, while separate services handle application rules.

<details>
<summary><strong>Repository structure</strong></summary>

```text
MyFocus/
├── src/
│   ├── components/        # Desktop views and UI controls
│   ├── context/           # Shared state and reducer
│   ├── models/            # TypeScript data models
│   ├── services/          # Focus, urgency, workflow and persistence
│   ├── App.tsx            # Application and window presentation
│   ├── App.css            # Graphite & Sage styling
│   └── main.tsx           # React entry point
├── src-tauri/
│   ├── src/
│   │   ├── main.rs        # Native runtime and tray
│   │   ├── desktop.rs     # Windows geometry and shortcuts
│   │   └── reminders.rs   # Native notification delivery
│   ├── Cargo.toml
│   └── tauri.conf.json
├── package.json
├── DESIGN.md
└── LICENSE
```

</details>

## Development

### Prerequisites

- Windows 10 or 11
- Node.js 18 or later and npm
- Rust toolchain
- Microsoft C++ Build Tools with the **Desktop development with C++** workload
- Microsoft Edge WebView2 Runtime

### Run locally

```powershell
git clone https://github.com/gaurav160911/MyFocus.git
cd MyFocus
npm ci
npm run tauri dev
```

For frontend-only development:

```powershell
npm run dev
```

The development frontend runs at `http://localhost:1420`. Native tray, shortcuts and desktop behavior require the Tauri process.

### Test and build

```powershell
npm test
npm run build
cargo check --locked --manifest-path src-tauri/Cargo.toml
npm run tauri build
```

Installer bundles are generated under `src-tauri/target/release/bundle/` by default.

## Quality and roadmap

The v0.2.0 project report records 73 passing frontend tests during the redesign, 21 additional adaptive-icon frontend tests and four Windows-native tests. It also records successful frontend and locked Rust checks, Windows x64 packaging and a native walkthrough of the core workflows. These are reported verification results, not live CI status.

Areas for further verification and improvement:

- Clean installation and in-place upgrades on Windows 10 and 11.
- Installed notification action activation, tray menu actions and startup at sign-in.
- Mixed-DPI monitor moves, sleep/resume and foreground restoration.
- Larger task histories, recovery snapshots and broader date-phrase support.

## Contributing

Suggestions, bug reports and pull requests are welcome. When reporting an issue, include your MyFocus version, Windows version, steps to reproduce and expected behavior. Avoid sharing personal tasks or backup data.

Please preserve offline operation, backward-compatible data handling and the focus-first design philosophy. Run the relevant tests before submitting changes.

[Report an issue](https://github.com/gaurav160911/MyFocus/issues) · [Design notes](DESIGN.md)

## License

MyFocus is open source under the [MIT License](LICENSE).

---

<div align="center">

**MyFocus — Less planning. More doing.**

Built for people who want to spend less time managing work and more time completing it.

[Download MyFocus](https://github.com/gaurav160911/MyFocus/releases) · [View source](https://github.com/gaurav160911/MyFocus)

</div>
