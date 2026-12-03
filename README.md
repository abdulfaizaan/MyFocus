<div align="center">

# MyFocus

### Less planning. More doing.

**A private, offline Windows desktop companion that helps you decide what to work on next — and actually get it done.**

![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-37694D?style=flat-square)
![Built with Tauri](https://img.shields.io/badge/desktop-Tauri%201.x-37694D?style=flat-square)
![React and TypeScript](https://img.shields.io/badge/frontend-React%20%2B%20TypeScript-37694D?style=flat-square)
![Privacy](https://img.shields.io/badge/privacy-local%20first-37694D?style=flat-square)
[![License: MIT](https://img.shields.io/badge/license-MIT-37694D?style=flat-square)](LICENSE)

[Explore features](#features) · [Getting started](#getting-started) · [Product roadmap](#product-roadmap) · [Development](#development)

</div>

---

## Why MyFocus?

Most task managers help you organize work. MyFocus helps you **choose the next meaningful action**.

Instead of constantly checking a list, opening another browser tab, or deciding what to do next, keep a small focus widget on your desktop. MyFocus recommends a task based on its deadline, priority and progress. Capture new work in seconds, plan an intentional day, start a focus session, and connect everyday actions to long-term goals.

No account. No cloud dependency. No application telemetry. Your work stays on your device.

## A look at MyFocus

<div align="center">
  <img src="assets/daily.png" alt="MyFocus Daily workspace with the recommended focus task and daily plan" width="900" />
  <p><em>Daily workspace — plan less, focus more.</em></p>
</div>

| Floating focus widget | Long-term goals |
| :---: | :---: |
| <img src="assets/widget.png" alt="MyFocus floating task widget" width="300" /> | <img src="assets/long-term.png" alt="MyFocus long-term goals and milestones" width="580" /> |
| Your next action, always within reach. | See how everyday work contributes to bigger ambitions. |

> These repository screenshots show earlier versions of the interface. The premium redesign and adaptive icon concepts are described in the [product roadmap](#product-roadmap).

## Features

### Focus without friction

- **Floating desktop widget:** a compact launcher expands to show the recommended task, deadline, progress, completion controls and up to five upcoming tasks.
- **Smart task recommendations:** a deterministic local engine ranks tasks by deadline urgency, priority and progress. Override the recommendation whenever you want.
- **Focus sessions:** start a 25-minute session or set a custom duration from 1 to 180 minutes. When the session ends, complete the task, continue working or take a five-minute break.
- **Actionable subtasks:** break larger tasks into manageable steps and surface the next unchecked step during a focus session.

### Capture and plan intentionally

- **Quick Capture:** open a lightweight task input from anywhere with a global shortcut. Recognize supported English deadline phrases, preview the result and save to Inbox or focus immediately.
- **Today's plan:** choose up to three pending tasks to keep the day manageable. Urgent items outside the plan can still surface separately.
- **Inbox and Later:** capture work now, organize it when ready, and defer tasks without losing track of them.
- **Task management:** deadlines, four priority levels, notes, checklists, goal links, snoozing, reopening and completion history.
- **Recurring tasks:** repeat daily, on weekdays or weekly, with a fresh checklist for each new occurrence.
- **Checklist templates:** reuse common workflows without rebuilding a checklist every time.

### Stay ahead of deadlines

- **Deadline awareness:** six urgency levels, live deadline labels and clear visual indicators.
- **Quick rescheduling:** move overdue deadlines by one hour, three hours, until tonight or tomorrow.
- **Native Windows reminders:** configurable early warnings, final-hour and overdue reminders, optional sound, and notification actions for snoozing or opening a task.

### Make progress toward bigger goals

- **Long-term goals:** organize ambitions with descriptions, target dates and milestones.
- **Connected progress:** link daily tasks to goals and see their completion contribute to overall progress.
- **Completion archive:** keep the workspace tidy without losing the contribution of archived tasks to linked goals.

### Built for your desktop

- Light and dark themes, widget opacity and always-on-top preferences.
- Global keyboard shortcuts, system tray controls and optional startup at Windows sign-in.
- Monitor-aware widget positioning and DPI-aware restoration.
- Local data storage, portable JSON backups, restore preview and undo restore.

## A typical day with MyFocus

1. Press <kbd>Ctrl</kbd> + <kbd>N</kbd> and type `Submit assignment tomorrow 5pm`.
2. Confirm the detected deadline, then choose **Save to Inbox** or **Save & focus**.
3. Review your Inbox and choose up to three tasks for **Today**.
4. Open the floating widget and start a focus session on the recommended task.
5. Work through its checklist, complete the task and let MyFocus recommend what comes next.
6. Review progress toward your long-term goals.

## How focus recommendations work

MyFocus uses a rule-based engine, not an external AI service. It considers eligible pending tasks, prioritizes deadline bands, scores priority and checklist progress, and uses a switch margin to avoid unnecessary changes between similarly ranked tasks. An active session takes precedence over a manual selection, which in turn takes precedence over automatic recommendations.

The focus card explains why a task has been selected. You remain in control of what to work on.

| Deadline level | Time remaining |
| --- | --- |
| Normal | No deadline or at least 72 hours |
| Approaching | 24 to under 72 hours |
| High | 6 to under 24 hours |
| Critical | 1 to under 6 hours |
| Imminent | Under 1 hour, not yet overdue |
| Overdue | Deadline has passed |

See the [focus service](src/services/focusService.ts), [urgency service](src/services/urgencyService.ts) and [design notes](DESIGN.md) for implementation details.

## Getting started

### System requirements

- Windows 10 or Windows 11
- Microsoft Edge WebView2 Runtime

If a packaged installer is available in the project's distribution channel, use it to install MyFocus. Otherwise, build the application from source using the instructions below.

### Keyboard shortcuts

| Action | Default shortcut |
| --- | --- |
| Show or hide MyFocus | <kbd>Ctrl</kbd> + <kbd>Space</kbd> |
| Quick Capture | <kbd>Ctrl</kbd> + <kbd>N</kbd> |

Both global shortcuts can be changed in Settings. Closing the window hides MyFocus to the system tray; use **Quit My Focus** in the tray menu to exit completely.

## Product roadmap

The next product direction is a **Graphite & Sage** redesign, combining a calm desktop workspace with a distinctive, adaptive floating companion. The following items are proposed upgrades; their implementation and release status must be verified against the actual source before marking them complete.

### MyFocus Alive — the adaptive desktop icon

A signature feature designed to make the launcher communicate urgency at a glance, without requiring the user to open a task list.

| State | Proposed appearance |
| --- | --- |
| Normal | Sage green, calm focus symbol |
| Approaching | Muted teal, clock indicator |
| High urgency | Warm yellow, deadline indicator |
| Critical | Orange, alarm indicator |
| Imminent | Coral red, prominent warning |
| Overdue | Deep red, overdue symbol |
| Active focus | Indigo, session progress ring |
| Break | Soft blue, rest indicator |
| Completion | Brief green checkmark feedback |
| Daily plan complete | Brief golden success appearance |

Planned capabilities include:

- A shrinking deadline ring, repurposed as a countdown during focus sessions and breaks.
- Professional geometric, expressive companion and static icon styles.
- Subtle feedback for critical deadlines, subtask completion and task completion.
- Adaptive Windows tray icons and optional taskbar status overlays where supported.
- An isolated personalization preview with simulated deadlines and icon states.
- A hover preview of the current task and nearest actionable deadline.
- Accessible symbols, reduced-motion support and user-controlled animations.

### Adaptive widget and premium workspace

- [ ] **Four widget modes:** collapsed launcher, compact, expanded and dedicated Deep Focus.
- [ ] **Graphite & Sage:** a cohesive premium design system for light and dark appearances.
- [ ] **Daily workspace:** clearer focus hierarchy, compact task rows and streamlined Inbox and History navigation.
- [ ] **Quick Capture:** a refined, keyboard-first command-palette experience.
- [ ] **Long-term roadmap:** polished milestone and linked-task views.
- [ ] **MyFocus Alive:** adaptive icon, deadline ring, completion feedback and personalization.
- [ ] **Desktop polish:** transparent launcher surroundings, reliable mode transitions and multi-monitor/DPI verification.
- [ ] **Release hardening:** native notification actions, sleep/resume behavior, accessibility and upgrade testing.

The existing [interactive design preview](work/myfocus-design-preview.html) is a separate prototype, not the production application.

## Privacy and data ownership

MyFocus is designed to operate entirely on your device.

| Data practice | MyFocus |
| --- | --- |
| Account required | No |
| Internet required for normal use | No |
| Cloud sync or remote database | None |
| Application telemetry | None |
| Task and goal storage | Local WebView storage |
| Backup format | Portable JSON |

Export your data from Settings before moving to another installation or making major changes. Restore includes a preview and a local undo snapshot. JSON backups are readable by anyone who has access to them, so store them securely. Local storage is not a claim of encryption or protection from other users with access to your Windows profile.

## Development

### Technology stack

| Layer | Technology |
| --- | --- |
| Desktop runtime | Tauri 1.x, Rust, WebView2 |
| Frontend | React 18, TypeScript |
| State management | React Context and `useReducer` |
| Styling | CSS and custom properties |
| Build tooling | Vite, npm, Cargo, Tauri CLI |
| Testing | Vitest |
| Native integration | Windows APIs and WinRT notifications |
| Persistence | WebView local storage and JSON |

### Prerequisites for building

- Windows 10 or 11
- Node.js 18+ (as documented for the project)
- Rust toolchain and Cargo
- Microsoft C++ Build Tools with the **Desktop development with C++** workload
- Microsoft Edge WebView2 Runtime

### Run locally

Open PowerShell in the repository root and run:

```powershell
npm ci
npm run tauri dev
```

For frontend-only development:

```powershell
npm run dev
```

The documented development URL is `http://localhost:1420`. Native window behavior, system tray actions and notifications require the Tauri desktop process.

### Test and build

```powershell
npm test
npm run build
cargo check --locked --manifest-path src-tauri/Cargo.toml
```

Build the Windows application and configured installer bundles:

```powershell
npm run tauri build
```

Default installer bundle output: `src-tauri/target/release/bundle/`.

| Command | Purpose |
| --- | --- |
| `npm ci` | Install dependencies using the lockfile |
| `npm run tauri dev` | Run the native desktop app in development |
| `npm run dev` | Run the browser development server |
| `npm test` | Execute automated tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run build` | Type-check and build frontend assets |
| `npm run tauri build` | Compile and package the desktop application |

### Architecture

```mermaid
flowchart TD
    UI[React interface] --> Provider[AppProvider]
    Provider --> Reducer[State reducer]
    Provider --> Services[Focus, urgency, progress and workflow services]
    Provider --> Storage[(Local storage / JSON backup)]
    Provider <-->|Commands and events| Native[Tauri / Rust]
    Native --> Windows[Windows / WebView2 / WinRT]
```

The application uses one native main window and a shared React state tree. The reducer handles updates, services calculate derived state, and the provider coordinates persistence, timing and native side effects.

### Repository structure

```text
src/
├── components/        # Widget, desktop views, dialogs and controls
├── context/           # App provider, shared state and reducer
├── models/            # Typed task, goal, session and settings models
├── services/          # Focus, urgency, progress, workflow and persistence
├── App.tsx            # Application and window-mode presentation
├── App.css            # Production styles and theme tokens
└── main.tsx           # Frontend entry point
src-tauri/
├── src/
│   ├── main.rs        # Native entry point, tray and window modes
│   ├── desktop.rs     # Positioning, geometry and global shortcuts
│   └── reminders.rs   # Windows notifications and action events
├── Cargo.toml
└── tauri.conf.json
assets/                # Repository screenshots
work/                  # Interactive redesign prototype
DESIGN.md              # Architectural and product decisions
PROJECT_REPORT.md       # Detailed project report
LICENSE                # MIT license
```

## Testing and project status

The December 2, 2026 project report documents **v0.1.1** (data schema v3) and **62 passing tests across five suites**: focus, urgency, progress, persistence and workflow. Earlier checks also covered frontend and Windows Rust builds and a native Quick Capture-to-completion workflow. These are reported baseline results, not a live CI status or verification of subsequent changes.

Important limitations:

- Native reminders require MyFocus to be running; delivery also depends on Windows notification settings and installer identity.
- Packaged notification action clicks, sleep/resume and multi-monitor behavior require further hands-on verification.
- Quick Capture recognizes supported English `today` and `tomorrow` phrases, not unrestricted natural language.
- The application targets Windows; the browser development path is not a replacement for its native features.

See [PROJECT_REPORT.md](PROJECT_REPORT.md) for the full feature and architecture report.

## Contributing

Contributions that improve reliability, accessibility, performance and the focus experience are welcome. Keep changes scoped and avoid adding unnecessary complexity or online dependencies.

Before submitting changes, run the automated tests and frontend build, verify relevant native behavior on Windows, and document any data-model or user-facing changes. For bug reports, include the Windows version, reproduction steps and any relevant screenshots. Avoid including private task or backup data.

## License

MyFocus is licensed under the [MIT License](LICENSE).

---

<div align="center">

**MyFocus** · One meaningful task at a time.

*Less planning. More doing.*

</div>
