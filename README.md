<div align="center">

# MyFocus

### Less planning. More doing.

A private, offline Windows desktop companion that helps you choose what matters next, stay ahead of deadlines, and actually get things done.

[![Release](https://img.shields.io/github/v/release/gaurav160911/MyFocus?style=flat-square&color=37694D)](https://github.com/gaurav160911/MyFocus/releases) [![Windows](https://img.shields.io/badge/Windows-10%20%7C%2011-0078D4?style=flat-square)](#download) [![Offline](https://img.shields.io/badge/Offline-first-37694D?style=flat-square)](#privacy--data) [![License](https://img.shields.io/badge/License-MIT-37694D?style=flat-square)](LICENSE) [![Tauri](https://img.shields.io/badge/Tauri-1.x-FFC131?style=flat-square&logo=tauri&logoColor=black)](#development)

[**Download for Windows**](https://github.com/gaurav160911/MyFocus/releases/latest) · [Explore features](#features) · [Screenshots](#screenshots) · [Build from source](#development)

<br>

<img src="assets/screenshots/daily.png" alt="MyFocus Daily workspace in Graphite and Sage dark mode" width="920">

*One recommended task. A manageable daily plan. A clear next step.*

</div>

---

## Why MyFocus?

A long task list tells you everything you could do. MyFocus helps you decide what to do **now**.

Keep a small floating companion on your desktop, capture tasks without interrupting your work, and let a local recommendation engine prioritize deadlines, task priority and progress. Start a focus session, work through your next actionable step, and complete tasks directly from the widget.

No accounts. No cloud dependency. No application telemetry. Your work stays on your computer.

## What is new in v0.3.0?

| Update | What it does for you |
| --- | --- |
| **MyFocus Alive** | The launcher changes its symbol, expression, and color to show deadlines, focus sessions, breaks, and completed work. |
| **Deadline and session rings** | A thin ring shows time left before a deadline. It switches to your session or break countdown while that timer is active. |
| **Icon personalization studio** | Choose an appearance, adjust colors and motion, and preview all supported states with a simulated deadline. |
| **Launcher hover preview** | See the task in focus, the nearest actionable deadline, task progress, and any active countdown while another app stays in focus. |
| **Completion feedback** | Finishing a subtask briefly shows a checkmark and updates the next step. Completing a task or today's plan produces a short success state. |
| **Consistent desktop indicators** | The launcher, widget, full app, and adaptive Windows tray use the same state. Windows can also show a taskbar overlay where supported. |
| **Transparent launcher fix** | The space outside the rounded icon is transparent over other windows and the desktop. WebView2 starts with a transparent background to reduce white flashes. |
| **Additional verification** | The feature adds tests for urgency, rings, completion, preferences, preview isolation, and native tooltip behavior. |

The existing task planner, Quick Capture, goals, recurring tasks, templates, reminders, and backup tools are included in this release too.

## Meet MyFocus Alive

**Your desktop icon is more than a launcher. It communicates the state of your work.**

MyFocus Alive uses a shared adaptive icon resolver across the floating launcher, application status indicator and adaptive Windows tray icon. The launcher responds to deadlines and focus activity, with a ring representing remaining deadline, focus-session or break time.

| Deadline state | Time remaining |
| --- | --- |
| Normal | No deadline or at least 72 hours |
| Approaching | 24 to under 72 hours |
| High | 6 to under 24 hours |
| Critical | 1 to under 6 hours |
| Imminent | Under 1 hour, not overdue |
| Overdue | Deadline has passed |

Under **Settings → Appearance → Adaptive Icon**, choose from three icon appearances, configure rings and motion, access hover details, and preview simulated icon states without changing actual tasks or deadlines.

### Choose how your icon looks

Open **Settings → Appearance → Adaptive Icon**.

| Appearance | How it works |
| --- | --- |
| **Professional** | A geometric focus symbol changes its status marks and colors. |
| **Companion** | An original MyFocus companion changes its expression with the same work and timer states. |
| **Static** | Keeps the standard MyFocus symbol. |

You can enable or disable adaptive icons, colors, deadline rings, focus and break rings, animations, the adaptive tray icon, and the launcher hover preview. Choose **Restore default preferences** to reset these icon settings.

### Understand the ring and hover preview

Choose a deadline warning window of **1, 6, 24, or 72 hours**, or **Automatic**. A fixed window starts showing its ring when the nearest actionable deadline enters that period. The ring decreases toward the due time. Automatic adjusts the scale across urgency levels and keeps the change continuous as the deadline approaches.

MyFocus also considers deadlines outside Today and deadlines on unfinished subtasks. Completed, archived, and snoozed tasks are excluded from the actionable deadline check. Rescheduling a task changes the ring to match its new deadline. This indicator leaves your selected focus task in place.

During a focus session or break, the ring follows that timer. An imminent or overdue task can still appear as a small urgency badge. Pausing preserves the remaining time. Switching views uses the same session and countdown.

Hover over the launcher to see the current focus task, nearest actionable deadline, remaining time, urgency, task progress, and active session countdown. If another task has the nearest deadline, the preview identifies it separately. The Windows tooltip appears without taking focus from the app you are using.

### Preview states and control motion

The studio can preview **Normal, Approaching, High urgency, Critical, Imminent, Overdue, Active focus, Active break, Subtask completed, Task completed, Daily plan completed, Snoozed, and No tasks**. Move the simulated deadline slider to watch the expression, color, and ring change. Previewing these examples leaves real tasks and reminders untouched.

Turn on **Breathe during breaks** for a slow, gentle movement while a break runs. It stops when the break pauses or finishes. Both the app's Reduce motion setting and the Windows reduced-motion preference disable icon motion.

### Rounded launcher with transparent surroundings

The v0.3.0 launcher is frameless and has transparent space outside its rounded silhouette. The fix covers the HTML canvas, its surrounding containers, and WebView2's initial background. The full application's background still follows your selected theme. Clicking, dragging, and expanding the launcher use the existing widget controls.

## Four ways to focus

Switch between four widget presentations without resetting your focus session. All views share the same task, progress and timer state.

| Launcher | Compact | Expanded | Deep Focus |
| :---: | :---: | :---: | :---: |
| <img src="assets/screenshots/launcher.png" alt="Collapsed desktop launcher" width="48"> | <img src="assets/screenshots/compact-widget.png" alt="Compact widget" width="220"> | <img src="assets/screenshots/expanded-widget.png" alt="Expanded widget" width="220"> | <img src="assets/screenshots/deep-focus.png" alt="Deep Focus countdown" width="220"> |
| 48 × 48 launcher | Task, deadline, progress and timer | Next step, controls and upcoming tasks | Countdown and current step |

Compact is 268 logical pixels wide; Expanded and Deep Focus are 324 pixels wide. Height adapts to content within native bounds.

## Download

MyFocus v0.3.0 targets **64-bit Windows 10 and Windows 11** with Microsoft Edge WebView2 Runtime.

| Package | Download |
| --- | --- |
| Windows setup (.exe) — recommended | [Download EXE](https://github.com/gaurav160911/MyFocus/releases/download/v0.3.0/My.Focus_0.3.0_x64-setup.exe) |
| Windows Installer (.msi) | [Download MSI](https://github.com/gaurav160911/MyFocus/releases/download/v0.3.0/My.Focus_0.3.0_x64_en-US.msi) |
| Release information | [v0.3.0 release notes](https://github.com/gaurav160911/MyFocus/releases/tag/v0.3.0) |

1. Download one installer and follow its instructions.
2. Launch MyFocus.
3. Press **Ctrl+N** to capture your first task.

The published installers are unsigned; Windows may show an unknown-publisher warning. Export your data from Settings before upgrading. Clean-install and in-place upgrade verification on both Windows versions remains a follow-up item.

> The current release is **v0.3.0**. It includes MyFocus Alive, its personalization studio, and the transparent floating launcher fix. The application continues to use data schema 3 for existing tasks, goals, and settings.

## Features

### Focus and execution

- **Smart recommendations:** local, deterministic task ranking based on deadlines, priority and progress, with explanations and manual overrides.
- **Deep Focus:** 15-, 25-, 45- and 60-minute presets, custom sessions from 1–180 minutes, pause, resume, continue and five-minute breaks.
- **Actionable subtasks:** edit step titles, deadlines and priorities; complete the next step from the desktop app or widget.
- **Next Up:** preview up to five upcoming tasks in the expanded widget.

### Capture and organize

- **Quick Capture:** keyboard-first task entry with supported English deadline phrases and a preview before saving.
- **Today:** choose up to three pending tasks for an intentional daily plan.
- **Inbox and Later:** triage new work, defer tasks and surface urgent items outside the active plan.
- **Task management:** notes, deadlines, four priorities, checklists, goal links, snooze, wake, complete, archive, reopen and delete.
- **Recurring tasks:** repeat daily, on weekdays or weekly with fresh checklists.
- **Checklist templates:** reuse common workflows.

### Stay ahead of deadlines and reach bigger goals

- **Deadline awareness:** six urgency levels, live deadline labels and rescheduling shortcuts (+1h, +3h, Tonight, Tomorrow).
- **Windows reminders:** configurable early warnings, final-hour and overdue notifications, optional sound, snooze and open-task actions.
- **Long-term goals:** target dates, milestones and linked daily tasks with calculated progress; Active, Completed and Archived views.
- **History and archive:** keep completed work accessible without cluttering the daily workspace or losing goal contributions.

### Designed for Windows

- Graphite & Sage light and dark appearances, plus system theme.
- Resizable workspace, collapsible sidebar, widget opacity and always-on-top preferences.
- Configurable global shortcuts, tray controls and optional startup at Windows sign-in.
- Monitor-aware widget positioning and DPI-aware restoration.
- Reduced-motion support and urgency indicators that do not rely solely on color.
- Local storage, portable JSON backups, restore preview and undo.

## Screenshots

These screenshots show the current app interface with sample tasks. They are captured at double resolution as PNGs, with the pointer and click highlights out of frame. The settings capture uses the browser preview, where native desktop controls are inactive.

### Graphite & Sage workspace

| Dark appearance | Light appearance |
| :---: | :---: |
| <img src="assets/screenshots/daily.png" alt="Daily workspace in dark mode" width="480"> | <img src="assets/screenshots/daily-light.png" alt="Daily workspace in light mode" width="480"> |

### Capture in seconds

<div align="center">
<img src="assets/screenshots/quick-capture.png" alt="Quick Capture with deadline preview" width="444">
</div>

Type `Submit assignment tomorrow 5pm` and review the parsed deadline. Press **Enter** to save to Inbox or **Ctrl+Enter** to save and focus immediately.

### Plan today. Build for tomorrow.

| Inbox | Long-term goals |
| :---: | :---: |
| <img src="assets/screenshots/inbox.png" alt="Inbox task review" width="480"> | <img src="assets/screenshots/long-term.png" alt="Long-term goals and milestones" width="480"> |

<details>
<summary>More screenshots — task editor, history, settings, narrow layout and empty state</summary>

<br>

| Task editor | History |
| :---: | :---: |
| <img src="assets/screenshots/task-editor.png" alt="Task editor" width="480"> | <img src="assets/screenshots/history.png" alt="Completion history" width="480"> |

| Settings | Narrow workspace |
| :---: | :---: |
| <img src="assets/screenshots/settings.png" alt="Application settings" width="480"> | <img src="assets/screenshots/daily-narrow.png" alt="Daily workspace in a narrow window" width="480"> |

<img src="assets/screenshots/empty-state.png" alt="MyFocus empty state" width="680">

</details>

## Getting started

| Shortcut | Action |
| --- | --- |
| `Ctrl` + `Space` | Show or hide MyFocus |
| `Ctrl` + `N` | Open Quick Capture |
| `Enter` (in Quick Capture) | Save to Inbox |
| `Ctrl` + `Enter` (in Quick Capture) | Save and focus |
| `Esc` (in Quick Capture) | Dismiss |

Global shortcuts can be rebound in Settings.

**Daily workflow:** Capture a task → review Inbox → add it to Today → start a focus session → complete the next step → finish the task and move on.

Closing the window hides MyFocus to the system tray. Choose **Quit My Focus** from the tray menu to exit completely. Reminders require the application to be running.

## How recommendations work

MyFocus uses a rule-based engine, not an LLM. It considers awake, pending tasks, prioritizes deadline bands, scores priority and checklist progress within a band, and applies a 12-point switching margin to avoid unnecessary changes between similarly ranked tasks. Pending subtask deadlines can influence parent-task urgency.

An active focus session takes precedence over manual focus, which takes precedence over automatic selection. When a Today plan is active, automatic selection draws from that plan; urgent outside-plan tasks can still surface separately.

Read [DESIGN.md](DESIGN.md), the [focus service](src/services/focusService.ts) and the [urgency service](src/services/urgencyService.ts) for implementation details.

## Privacy & data

MyFocus stores tasks, goals, settings and session state in local WebView storage. Widget positions are stored locally too. There is no remote database, cloud synchronization, account requirement or application telemetry.

Export a portable JSON backup, preview and confirm an import, or undo a restore using the previous local snapshot. The current data schema is version 3, with migration support for older data. Exported JSON is not encrypted; keep backups somewhere you trust.

## Development

### Technology stack

| Layer | Technology |
| --- | --- |
| Desktop runtime | Tauri 1.x / Rust / WebView2 |
| Frontend | React 18.3.1 / TypeScript 5.9.3 |
| Build | Vite 5.4.21 / npm / Cargo |
| Styling | CSS design tokens / Graphite & Sage |
| State | React Context / useReducer / local services |
| Tests | Vitest 1.6.1 / Rust-native tests |
| Native integration | Windows APIs / WinRT notifications |

### Build from source

Prerequisites: Windows 10 or 11, Node.js 18+, Rust, Microsoft C++ Build Tools (Desktop development with C++ workload), and WebView2 Runtime.

```powershell
git clone https://github.com/gaurav160911/MyFocus.git
cd MyFocus
npm ci
npm run tauri dev
```

For frontend-only development, run `npm run dev` and open `http://localhost:1420`. Native window, tray and notification behavior requires Tauri.

### Test and package

```powershell
npm test
npm run build
cargo check --locked --manifest-path src-tauri/Cargo.toml
npm run tauri build
```

The final command produces configured installer bundles under `src-tauri/target/release/bundle/`.

### Architecture

```mermaid
flowchart LR
    UI["React UI: widget, daily, goals, settings, capture"] --> Context["AppProvider: shared clock and state"]
    Context --> Reducer["Reducer"]
    Context --> Services["Local services"]
    Context --> Storage["Local storage / JSON"]
    Context <-->|Commands and events| Native["Tauri / Rust"]
    Native --> OS["Windows / WebView2"]
```

One native main window and one React state tree serve the widget, full application and temporary Quick Capture surface.

| Path | Responsibility |
| --- | --- |
| [`src/App.tsx`](src/App.tsx) | Application and presentation mode selection |
| [`src/App.css`](src/App.css) | Design tokens, layout, appearance and motion |
| [`src/components/`](src/components/) | Screens, widgets, editors and shared controls |
| [`src/context/`](src/context/) | State, reducer, clock and effects |
| [`src/models/`](src/models/) | Data models and schema |
| [`src/services/`](src/services/) | Focus, urgency, progress, persistence and workflows |
| [`src-tauri/src/`](src-tauri/src/) | Native windows, shortcuts, tray and reminders |
| [`work/screenshots/`](work/screenshots/) | Windows UI screenshots |

## Verification & roadmap

The v0.3.0 release records **94 passing frontend tests across seven suites**, successful TypeScript and Vite builds, a Rust release build, and both Windows x64 installers. Four Windows-native tests cover tooltip edge placement, no-activation styling and cleanup, and Windows icon creation. Native QA also exercised deadline and session rings, hover details, preview isolation, completion feedback, saved preferences, and theme switching. The transparent launcher was inspected over light, dark, and colorful backgrounds. Remaining platform checks are listed below.

Remaining priorities:

- Verify clean installation and in-place upgrade on Windows 10 and 11.
- Verify installed toast action activation, tray actions, startup at sign-in and foreground restoration.
- Exercise mixed-DPI monitors, remaining viewport sizes, and real sleep/resume.
- Test larger histories and evaluate additional recovery snapshots.
- Expand English capture grammar only where reliable parsing and preview are possible.

See [PROJECT_REPORT.md](PROJECT_REPORT.md) for detailed verification and current limitations. Native features remain Windows-specific; reminders do not run when MyFocus is fully quit.

## Contributing

Bug reports and focused improvements are welcome. Open an [issue](https://github.com/gaurav160911/MyFocus/issues) with reproduction steps, Windows version, MyFocus version, and screenshots when relevant. Keep pull requests scoped, preserve existing behavior and run the relevant tests. Do not include private task data in issue attachments.

## License

Released under the [MIT License](LICENSE).

---

<div align="center">

**MyFocus — Productivity that lives on your desktop.**

If MyFocus helps you stay focused, consider starring the [repository](https://github.com/gaurav160911/MyFocus).

</div>
