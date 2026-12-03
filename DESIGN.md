# MyFocus design

## Graphite & Sage

The desktop UI uses centralized color, spacing, type, radius, and motion tokens in [App.css](src/App.css). Graphite and warm ivory define the base surfaces. Sage is used for focus, selected actions, and completion, while deadline labels and borders carry urgency. Only the focus surfaces use a restrained gradient. The app uses the Windows title bar to keep native dragging, maximize, restore, and close-to-tray behavior. Application and Windows reduced-motion preferences both disable decorative transitions.

Daily, Inbox, Long-term, History, and Settings all use the original provider and reducer. Inbox and History are dedicated views of the existing task data. Task editing exposes the existing subtask deadline and priority fields. Goal status views reuse the existing values and leave the progress formula and task links intact. App dialogs use a React portal to keep their position stable during view transitions.

## Task state and recovery

Schema version 3 adds archived completions, Inbox and Later, a daily plan, a pinned task, a focus session, templates, and shortcut settings. Existing tasks retain their original IDs, goal links, and completion state. Older backups are normalized on read.

Archiving keeps the task in goal calculations and moves it to the Archive list. Permanent deletion removes that contribution. Import validates a file before the preview appears. On confirmation, the app stores the current state as a snapshot before writing the imported data. Undo switches between the two snapshots. Settings can still be exported after a local save failure because the current state remains open.

## Planning and focus

Before a daily plan is started, available tasks outside Inbox and Later are eligible for automatic focus. A plan has up to three pending tasks and uses the local calendar date. An overdue or near-term item outside the plan appears separately. Users can pin any pending task or snooze it until 9 a.m. the next day.

A work session pins its task until the timer is dismissed, replaced, or the task is completed. The timer persists an absolute end time so sleep and restart do not extend it. Pause stores remaining milliseconds, and resume derives a new absolute end time. Presentation switches leave this state alone. Each recurring task creates one successor after completion. The new occurrence retains checklist titles and local deadline timing, starts unchecked, and records its predecessor ID.

## Windows integration

The transparent native window uses a transparent HTML canvas. Root-level `color-scheme` can cause WebView2 to paint an opaque canvas, so native control color schemes are scoped to visible app surfaces. The HTML entry point declares transparency before the stylesheet loads, and Windows initializes `WEBVIEW2_DEFAULT_BACKGROUND_COLOR` to transparent before creating the controller. The launcher containers paint no background, while the rounded launcher button and full-app shell retain their own surfaces. A native QA build was inspected over light, dark, and magenta backgrounds. Physical mixed-DPI displays and Windows 10 require additional hardware coverage.

The launcher, widget presentations, and full app share one native window and one state tree. The launcher is 48 × 48 logical pixels. Compact is 268 pixels wide, and Expanded and Deep Focus are 324 pixels wide. A content observer requests measured height, a serialized bridge ignores stale requests, and Rust clips dimensions to the supported range and shifts the window back within its monitor when necessary. Compact and Deep Focus stay visible when using other apps. Expanded retains the existing collapse-on-blur behavior while no session is active. The same timer drives Compact, Expanded, Deep Focus, and the full app. The widget remembers positions by monitor and restores a DPI-scaled offset within display bounds.

Quick Capture temporarily changes the native window geometry. **Enter** saves to Inbox, **Ctrl+Enter** saves and focuses, and **Escape** dismisses the panel. The preceding window and foreground application are restored where Windows permits. Default widget presentation, automatic Deep Focus, reduced motion, and optional reminder stages are additive settings on schema 3. Release 0.2.0 retains the bundle identifier and installer product name so Windows can identify the new package as the same application.

Windows reminders are keyed by task, due date, stage, and snooze time. The app records a reminder after Windows accepts it and checks the current stage on startup, focus, and the shared deadline tick. The Windows installer registers the My Focus identity used by the toast sender. Toast actions are handled by the running app. While it is fully quit, reminders wait until it opens again.

The webview serves bundled code under a production Content Security Policy. The frontend can hide or drag the window. Rust handles the remaining desktop commands and writes monitor positions to the application data folder. Backup files are treated as local input and validated before use.

## Adaptive icons

[The icon resolver](src/services/adaptiveIconService.ts) takes the nearest eligible task or pending subtask deadline, the shared deadline clock, and the current session and completion event. It applies the same urgency thresholds as Daily. Session and break states take precedence, and imminent or overdue work remains visible as a small symbol during a session. A completion event briefly changes the mark. It can also change the primary state outside a session. The recommendation engine continues to choose the focus task independently.

Fixed warning windows show the fraction of time remaining. Automatic uses a continuous scale across the shared urgency thresholds and leaves more of the ring for the final hours. The icon and full timer use the same one-second presentation clock and existing absolute timestamps. The deadline calculation continues to use the shared 30-second clock. A completed task or subtask sends transient feedback from the same reducer that changes its status. Feedback is excluded from storage and exports.

[Shared icon artwork](src/services/adaptiveArtwork.ts) supplies the same paths to the window SVG and the simplified native icons. The tray uses Tauri's runtime icon API, and the Windows taskbar uses an optional overlay through `ITaskbarList3`. Native icons update on visual state changes and keep their existing application branding when the Windows shell omits the overlay. [The Windows tooltip](src-tauri/src/adaptive_desktop.rs) uses a native no-activate control, physical monitor work-area bounds, and DPI-scaled spacing. The native path checks that the pointer is still over the launcher and dismisses it when the window moves or changes size.

Adaptive preferences are additive on schema 3. The studio calls the resolver with isolated example values, so preview changes have no path to task persistence, real clocks, or reminders. Both app and OS reduced-motion preferences disable adaptive motion. Break breathing also requires its own switch and stops on pause or expiration.

## Redesign source map

| Area | Changed files |
| --- | --- |
| Design and entry point | `index.html`, `src/App.tsx`, `src/App.css`, `src/components/Icon.tsx`, `src/components/primitives.tsx` |
| Desktop workspace | `src/components/Shell.tsx`, `DailyPage.tsx`, `TaskCollections.tsx`, `FocusCard.tsx`, `TaskRow.tsx`, `TaskEditor.tsx`, `AddItemModal.tsx`, `LongTermPage.tsx`, `SettingsPage.tsx` |
| Widget and capture | `src/components/Widget.tsx`, `FocusSessionPanel.tsx`, `QuickCapture.tsx` |
| State and services | `src/models/types.ts`, `src/context/AppContext.tsx`, `src/context/appReducer.ts`, `src/services/presentationService.ts`, `persistenceService.ts`, `notificationService.ts`, `windowService.ts`, `workflowService.ts` |
| Native shell and assets | `src-tauri/src/main.rs`, `src-tauri/src/desktop.rs`, `src-tauri/tauri.conf.json`, `src-tauri/icons/icon.ico`, `src-tauri/icons/icon.png`, `public/logo.png` |
| Release metadata | `package.json`, `package-lock.json`, `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock` |
| Verification | `src/services/presentationService.test.ts`, [Windows screenshots](work/screenshots/) |
