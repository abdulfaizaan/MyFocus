# MyFocus project report

| Project detail | Value |
| --- | --- |
| Product | My Focus, an offline Windows desktop focus widget and task planner |
| App version | 0.3.0 |
| Data schema | Version 3 |
| Report date | 3 December 2026 |
| Target platform | Windows 10 and 11 with WebView2 |
| License | [MIT](LICENSE) |

## Contents

1. [Project overview](#1-project-overview)
2. [Features and workflows](#2-features-and-workflows)
3. [User interface and visual design](#3-user-interface-and-visual-design)
4. [Technology stack](#4-technology-stack)
5. [Architecture and source map](#5-architecture-and-source-map)
6. [Core logic](#6-core-logic)
7. [Data, privacy, and recovery](#7-data-privacy-and-recovery)
8. [Windows integration](#8-windows-integration)
9. [Development and packaging](#9-development-and-packaging)
10. [Testing and verification](#10-testing-and-verification)
11. [Limitations and priorities](#11-limitations-and-priorities)

## 1. Project overview

MyFocus reduces the time spent choosing the next task. Its floating widget highlights one recommended task, while the full desktop view supports planning, long-term goals, and settings. The main workflow is to capture an item, decide whether it belongs in today's plan, work on it from the widget, and complete it there.

The recommendation engine uses fixed rules for deadlines, priority, and task progress. Users can override it with **Focus on this** or start a timed session. All task and goal data lives on the device. Moving data between installations uses JSON export and restore.

## 2. Features and workflows

| Feature | Current behavior |
| --- | --- |
| Adaptive widget | Opens from a 48 × 48 launcher. **Compact** shows the task, deadline, progress, and timer. **Expanded** adds the next subtask, session actions, and up to five upcoming tasks. **Deep Focus** emphasizes the timer and current step. |
| MyFocus Alive | The launcher, application status and adaptive tray icon use one icon resolver. The launcher ring shows deadline, focus, or break time. **Settings → Appearance → Adaptive Icon** offers three icon appearances, ring and motion preferences, a hover detail card, and simulated status previews. |
| Quick capture | Open from the tray, app, widget, or global shortcut. Type a title with an optional recognized date phrase. **Enter** saves to Inbox. **Ctrl+Enter** saves and focuses. **Escape** dismisses the panel. |
| Daily planning | **Today** supports up to three pending tasks. **Inbox** holds captured work, and **Later** holds deferred and upcoming work. Urgent items outside the active plan can surface separately. |
| Task management | Create, edit, complete, reopen, archive, or delete tasks. A task can have notes, a deadline, one of four priority levels, subtasks, and a link to one long-term goal. |
| Subtasks | Break a task into a checklist, edit step titles, independent deadlines and priorities, and check off steps from the desktop app or widget. |
| Manual focus and snooze | **Focus on this** overrides automatic ranking. **Use automatic focus** restores the recommendation. **Snooze until tomorrow** makes the task eligible again at 9 a.m. local time, and **Wake task** brings it back earlier. |
| Focus sessions | Start a 15-, 25-, 45-, or 60-minute session or set a custom duration from 1 to 180 minutes. Pause, resume, continue, complete the task, or take a five-minute break. All views share the same session. |
| Recurring tasks | Set a task to repeat daily, on weekdays, or weekly. Completing it creates the next occurrence in **Later** with a fresh checklist. Earlier completions remain in history. |
| Checklist templates | Save a task's checklist as a template and create another task from it. The new task starts in Inbox with unchecked steps. |
| Long-term goals | Create goals with descriptions and optional target dates, add milestones, link daily tasks, and track combined progress. Active, Completed, and Archived views reuse the same records. Deleting a goal detaches its tasks. |
| Deadline tools | Show urgency levels and live deadline labels. Overdue tasks can be rescheduled with **+1h**, **+3h**, **Tonight**, or **Tomorrow**. |
| Windows reminders | Configurable first warning, final-hour and overdue reminders, optional sound, system delivery status, a test notification, and **Snooze 10 min** and **Open task** actions. |
| Completion archive | Moves completed items out of the Daily history section while keeping their contribution to linked goals. Archived tasks can be reopened. |
| Backup and restore | Export JSON, preview an import, confirm replacement, and undo it using a local snapshot. The app surfaces a warning if it cannot save changes. |
| Desktop settings | Change theme, widget opacity, always-on-top behavior, startup at sign-in, shortcut bindings, and reminder preferences. |

### Example workflow

1. Press **Ctrl+N**, type `Submit assignment tomorrow 5pm`, and confirm the deadline preview.
2. Choose **Save to Inbox** to review it later, or **Save & focus** to start from the widget.
3. In the Daily view, expand tasks and choose **Add to Today** to plan up to three items.
4. Start **Focus for 25 min** from the widget and work through the next unchecked subtask.
5. Complete the task. MyFocus recalculates focus and updates its linked goal if it has one.

## 3. User interface and visual design

### Current desktop interface

| Surface | Layout and purpose |
| --- | --- |
| Collapsed logo | A 48 × 48 frameless launcher that opens the widget. |
| Widget | **Compact** is 268 logical pixels wide. **Expanded** and **Deep Focus** are 324 pixels wide. Height adapts to the content within native bounds. |
| Full app | A resizable desktop window that opens at 900 × 640. Its collapsible sidebar links to **Daily**, **Inbox**, **Long-term**, **History**, and **Settings**. |
| Daily | A prominent focus card with its selection reason, urgent items, Today, Inbox, Later, checklist templates, and completion history. |
| Long-term | Goal cards with milestones, linked tasks, progress bars, and target dates. |
| Settings | Groups for appearance, widget behavior, shortcuts, notifications, and data recovery. |
| Capture and editors | A temporary Quick Capture surface, plus in-app dialogs for adding or editing tasks and goals and previewing a restore. |

The Graphite & Sage desktop stylesheet uses Segoe UI Variable or Segoe UI where available, warm ivory or graphite surfaces, and a restrained focus gradient. Urgency uses deadline text and structural cues such as a left rule. Buttons, inputs, view changes, and progress bars have short transitions. The application setting and Windows reduced-motion preference both apply. [Production stylesheet](src/App.css)

| Design token | Light theme | Dark theme |
| --- | --- | --- |
| App background | `#F6F5F0` | `#111416` |
| Panel | `#FFFFFF` | `#1B1F22` |
| Primary text | `#202820` | `#EFF2EF` |
| Main accent | `#37694D` | `#91C8A7` |

Screenshots from an isolated Windows test profile show [Daily in dark mode](work/screenshots/daily-dark.jpg), [Daily in light mode](work/screenshots/daily-light.jpg), [Daily in a narrower window](work/screenshots/daily-narrow.jpg), [Quick Capture](work/screenshots/quick-capture.jpg), [the task editor](work/screenshots/task-editor.jpg), [Inbox](work/screenshots/inbox.jpg), [History](work/screenshots/history.jpg), [Long-term goals](work/screenshots/long-term.jpg), [Settings](work/screenshots/settings.jpg), and [an empty state](work/screenshots/empty-state.jpg). Widget screenshots show the [launcher](work/screenshots/launcher.jpg), [Compact](work/screenshots/compact-widget.jpg), [Expanded](work/screenshots/expanded-widget.jpg), and [Deep Focus](work/screenshots/deep-focus.jpg).

### Design reference

The Graphite & Sage design applies to the production React views, including the widget and Quick Capture. The widget uses the same tasks and session state as the full app.

## 4. Technology stack

Versions below come from the project manifests and lockfiles.

| Layer | Technology | Role |
| --- | --- | --- |
| Desktop runtime | Tauri 1.x, Rust crate locked to 1.8.3 | Hosts the frontend in WebView2 and connects it to native window and tray functions. |
| Frontend | React 18.3.1 and TypeScript 5.9.3 | Renders the UI and defines typed state, commands, and models. |
| State | React Context, `useReducer`, and service functions | Coordinates tasks, goals, notifications, focus, and settings. |
| Styling | Handwritten CSS | Controls theme tokens, layouts, urgency styles, and motion. |
| Build | Vite 5.4.21, npm, Cargo, Tauri CLI | Serves the frontend in development, bundles web assets, and compiles or packages the Windows app. |
| Test runner | Vitest 1.6.1 | Runs deterministic TypeScript tests using a Node environment and in-memory storage. |
| Windows APIs | `windows` 0.62.2, `tauri-winrt-notification` 0.8.1 | Provides window operations and native Windows notifications. |
| Native serialization | Serde and Serde JSON | Serializes native event payloads and the widget position file. |
| App data | WebView local storage and JSON | Stores the app state locally and supports portable backups. |

[JavaScript manifest](package.json) · [JavaScript lockfile](package-lock.json) · [Rust manifest](src-tauri/Cargo.toml) · [Rust lockfile](src-tauri/Cargo.lock)

## 5. Architecture and source map

```mermaid
flowchart LR
    UI["React UI<br/>Widget, Daily, Goals, Settings, Capture"]
    Context["AppProvider<br/>Shared clock and side effects"]
    Reducer["Reducer<br/>Task, goal, and settings updates"]
    Services["Services<br/>Focus, urgency, progress, workflow"]
    Storage["WebView local storage<br/>App state and restore snapshot"]
    Native["Tauri and Rust<br/>Windows, tray, shortcuts, notifications"]
    OS["Windows<br/>WebView2, WinRT, desktop"]
    UI --> Context
    Context --> Reducer
    Context --> Services
    Context --> Storage
    Context <-->|Commands and events| Native
    Native --> OS
```

The app uses one native main window and one React state tree. Changing from the logo to the widget or full app changes the content and window geometry. Quick Capture temporarily uses that same window. The reducer updates state, services derive the next task and progress, and the provider coordinates the clock, storage, and native side effects.

| Source | Responsibility |
| --- | --- |
| [src/main.tsx](src/main.tsx) and [src/App.tsx](src/App.tsx) | React entry point and selection of the widget, full app, or Quick Capture overlay. |
| [src/context/AppContext.tsx](src/context/AppContext.tsx) and [src/context/appReducer.ts](src/context/appReducer.ts) | Shared state, lifecycle effects, persistence, app commands, and reducer actions. |
| [src/models/types.ts](src/models/types.ts) | Tasks, goals, milestones, sessions, plans, templates, settings, and schema version. |
| [src/components/](src/components/) | Desktop views, focus cards, form dialogs, and shared interface controls. |
| [src/services/](src/services/) | Ranking, deadline formatting, progress, recurrence, backup validation, notification rules, and native calls. |
| [src-tauri/src/main.rs](src-tauri/src/main.rs) | Native entry point, tray, window modes, autostart, and command registration. |
| [src-tauri/src/desktop.rs](src-tauri/src/desktop.rs) | Monitor positions, capture window geometry, foreground restoration, and shortcut registration. |
| [src-tauri/src/reminders.rs](src-tauri/src/reminders.rs) | Windows notification status, delivery, and action events. |
| [src-tauri/tauri.conf.json](src-tauri/tauri.conf.json) | Desktop build configuration, bundle identity, webview policy, and native API allowlist. |

## 6. Core logic

### Focus selection

1. Start with pending tasks that are awake. With an active Today plan, automatic focus draws from that plan. Before planning starts, regular tasks are eligible while Inbox and Later are held for review.
2. Rank candidates by deadline band. Overdue tasks come first, followed by tasks due within six hours, other dated tasks, and undated work. The earliest pending subtask deadline can determine the parent task's band.
3. Score tasks within each band. Deadline pressure increases as the due time approaches. Priority contributes up to +24 for Critical and −10 for Low, scaled to 30% in the top two bands. Partly completed checklists get up to six additional points.
4. Apply the **12-point switch margin** within a band. A more urgent band can take over immediately. Ties break using the effective deadline, creation time, and ID.
5. Apply user intent. An active focus session takes precedence, then a manually selected task, then the automatic result. Finishing or snoozing a task releases it.

The full focus card shows why a task is pinned, held by a session, retained in a near tie, or selected automatically. [Focus ranking](src/services/focusService.ts)

### Deadline levels

| Level | Time remaining |
| --- | --- |
| Normal | No deadline, or at least three days |
| Approaching | Under three days |
| High | Under 24 hours |
| Critical | Under six hours |
| Imminent | Under one hour |
| Overdue | The due time has passed |

The app refreshes deadline labels and reminder decisions on a shared 30-second clock and when the window gains focus or changes visibility. The focus timer uses an absolute end timestamp and displays the remaining time in one-second steps. [Urgency rules](src/services/urgencyService.ts) · [Shared state and clock](src/context/AppContext.tsx)

### Progress and recurrence

- A completed task contributes 100%. An open task with subtasks contributes the fraction checked off. An open task without subtasks contributes 0%.
- A goal averages its milestone percentages and linked task percentages equally. For example, a checked milestone and a half-complete linked task give **75%**. Archive keeps linked tasks in that calculation.
- Completing a recurring task creates one successor while that successor exists. The next due time uses local calendar dates, preserves the scheduled hour, and skips weekends for weekday repeats. A new occurrence starts with unchecked subtasks and records its predecessor.

[Progress calculation](src/services/progressService.ts) · [Planning, capture, and recurrence](src/services/workflowService.ts)

### Reminder delivery

The configured first-warning threshold accepts 1 to 48 hours. At the final hour or due time, the current stage takes precedence. After downtime, the app evaluates the current stage and avoids replaying earlier alerts. It records delivery after Windows accepts it. The deduplication key includes the task, deadline, stage, and reminder snooze timestamp, so changing a deadline permits a fresh reminder. Snoozing from a toast delays that reminder by ten minutes without changing the task deadline. [Reminder logic](src/services/notificationService.ts)

## 7. Data, privacy, and recovery

| Data | Location or format |
| --- | --- |
| Active state | WebView local storage key `my-focus:state`. Contains tasks, goals, settings, Today, focus state, sessions, templates, and reminder history. |
| Restore undo | Local key `my-focus:previous-restore`. The current data is saved here before a confirmed replacement. Undo swaps it with the active state. |
| Corrupt state | The load path tries to store unreadable content at `my-focus:state:corrupt` before opening an empty state. |
| Monitor coordinates | `widget-positions.json` in the application's Windows local data directory. |
| User backup | JSON containing the schema version, app state, and an export timestamp. |

Storage reads normalize fields and remove links to unavailable goals. The migration path can fold schema v1 child tasks into subtasks and load older backups into the current model. The restore dialog shows valid task, goal, and template counts before the user confirms. Save failures are exposed in the UI, and Quick Capture keeps its text open when a save fails. [Persistence implementation](src/services/persistenceService.ts)

The app has no account, cloud sync, remote database, or application telemetry. The WebView loads bundled code under a Content Security Policy. Its built-in window API allowlist exposes hide and drag operations, while additional desktop behavior uses registered native commands. Exported JSON is readable by anyone with access to that file. [Desktop configuration](src-tauri/tauri.conf.json)

## 8. Windows integration

| Action or capability | Behavior |
| --- | --- |
| Show or hide | **Ctrl+Space** by default. The tray also offers widget and full-app commands. |
| Quick capture | **Ctrl+N** by default. The app temporarily adjusts window size, brings capture to the foreground, and restores the previous foreground window where Windows permits. |
| Rebinding | The Settings page records new combinations. Native registration reports conflicts or unsupported combinations and keeps an existing binding when replacement fails. |
| Position | The app saves widget offsets by monitor and restores them with DPI scaling and display bounds. |
| Startup | The optional Windows sign-in setting writes the current executable path to the current user's startup registry key. |
| Close and quit | Closing the window hides it to the tray so the app can keep working. **Quit My Focus** exits the process. |
| Single instance | The Tauri single-instance plugin brings the running app forward when another copy is started. |
| Notifications | Native toasts use the app identity registered by the installer. Activating a toast can open the relevant task or snooze its reminder while MyFocus is running. |

## 9. Development and packaging

The repository documents Windows 10 or 11, Node.js 18+, Rust, Microsoft C++ Build Tools with the Desktop development with C++ workload, and WebView2 as prerequisites. Use the project lockfiles to reproduce the dependency set.

```powershell
npm ci
npm run tauri dev
```

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run the frontend at `http://localhost:1420` for browser development. Native desktop behavior requires the Tauri process. |
| `npm test` | Run all frontend and business-logic tests. |
| `npm run test:watch` | Re-run tests during development. |
| `npm run build` | Type-check and build frontend assets into `dist/`. |
| `cargo check --locked --manifest-path src-tauri/Cargo.toml` | Check Rust code with locked dependencies. Run the frontend build first so Tauri can find the assets. |
| `npm run tauri build` | Build the Windows application and configured installer bundles. The default bundle output is `src-tauri/target/release/bundle/`. |

## 10. Testing and verification

`npm test` passed **73 tests across six suites** during the redesign.

| Suite | Tests | Coverage |
| --- | ---: | --- |
| Focus | 19 | Selection, ranking, stability, subtasks, priority, and explanation text. |
| Urgency | 14 | Deadline thresholds, time labels, overdue handling, and inherited urgency. |
| Progress | 9 | Task and milestone percentages, goal weighting, and empty states. |
| Persistence | 9 | Round trips, corrupt data, invalid fields, v1 migration, and orphaned links. |
| Workflow | 11 | Capture parsing, Today limits, ranking and snooze, archive, recurrence, reminder timing, backup undo, and session persistence. |
| Presentation | 11 | Mode selection, timer continuity, pause and resume, older data, reminder preferences, capture keyboard handling, and subtask edits. |

The MyFocus Alive implementation adds 21 frontend tests for icon states, deadline and session rings, completion feedback, preference persistence, and preview isolation. Four Windows-native tests cover monitor-edge placement, no-activation tooltip styling and cleanup, and conversion of shared artwork into a Windows icon.

The clean lockfile install, TypeScript and Vite production build, Rust formatting check, and locked Rust check passed. The 0.2.0 Windows x64 build produced [an MSI](https://github.com/gaurav160911/MyFocus/releases/download/v0.2.0/MyFocus_0.2.0_x64_en-US.msi) and [an EXE installer](https://github.com/gaurav160911/MyFocus/releases/download/v0.2.0/MyFocus_0.2.0_x64-setup.exe). The MSI retained the 0.1.1 upgrade code and declares the new product version.

| Windows smoke check | Observed result |
| --- | --- |
| Widget and timer | The launcher opened Compact and Expanded during the walkthrough. A 25-minute session opened Deep Focus. The paused time stayed the same across widget layouts and the full application. |
| Capture and planning | Ctrl+N opened Quick Capture. It previewed the parsed deadline, Enter saved to Inbox, and Ctrl+Enter saved and focused the task. Inbox tasks could be added to Today. |
| Task and goal lifecycle | The task editor saved a goal link and a recurrence rule. Snooze moved the task to Later, Wake restored it to the recommendation, and completing it produced the next occurrence. Linked goal progress updated. Subtask completion, History, Archive, and reopening were also exercised. |
| Data recovery | Export created a schema 3 JSON file containing the test task and goal. Restoring a synthetic schema 1 file opened a preview and loaded the migrated profile. Undo brought back the previous tasks and settings. |
| Restart and desktop | The Light theme, Expanded widget default, and records survived a process restart. Close hid the window to the tray. A second launch exited and brought back the original process. |
| Visual review | All four widget presentations, both themes, the centered task editor, and the main shell at its default size, at about 810 × 607 logical content pixels, and maximized were inspected. |
| Notifications | Settings reported that Windows accepted the test notification. A separate Windows probe accepted a toast with both action buttons. Installed action activation still needs a test. |

## 11. Limitations and priorities

| Area | Current limitation | Follow-up work |
| --- | --- | --- |
| Native verification | The desktop walkthrough exercised core native behavior in an isolated profile. Tray menu actions, sign-in startup, precise foreground restoration, and installed toast action activation still need verification. | Exercise those scenarios using an installed release in a disposable Windows account. |
| Reminder lifecycle | When the app is fully quit, reminders wait until it runs again. The delivery status can also depend on the installer-registered identity and Windows settings. | Evaluate scheduling outside the running app if reminders during a full quit become a product requirement. |
| Backup and scale | The primary storage is one WebView state snapshot, with one undo snapshot for restore and manual JSON export. Data remains local to that profile. | Test larger histories and add rotating recovery snapshots if storage or recovery starts limiting real use. |
| Quick capture language | Parsing recognizes English `today` and `tomorrow` with supported time formats. | Expand grammar only where it can be previewed and tested reliably. |
| Packaging coverage | The installer bundles were built as x64 artifacts. | Verify a clean install and in-place upgrade on Windows 10 and 11, including existing user data and toast activation. |
| Display coverage | A narrow, default-size, and maximized native window and all widget modes were reviewed. | Check the remaining exact viewport sizes, mixed-DPI monitor moves, and real sleep and resume. |
| Platform scope | Native features are Windows-specific. | Keep the browser development path for frontend iterations. Consider another desktop OS only when native behavior can be tested there. |

For day-to-day project information, see [README.md](README.md). For the decisions behind task state, focus, and Windows behavior, see [DESIGN.md](DESIGN.md).
