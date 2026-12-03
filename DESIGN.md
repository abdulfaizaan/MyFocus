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

The launcher, widget presentations, and full app share one native window and one state tree. The launcher is 48 × 48 logical pixels. Compact is 268 pixels wide, and Expanded and Deep Focus are 324 pixels wide. A content observer requests measured height, a serialized bridge ignores stale requests, and Rust clips dimensions to the supported range and shifts the window back within its monitor when necessary. Compact and Deep Focus stay visible when using other apps. Expanded retains the existing collapse-on-blur behavior while no session is active. The same timer drives Compact, Expanded, Deep Focus, and the full app. The widget remembers positions by monitor and restores a DPI-scaled offset within display bounds.

Quick Capture temporarily changes the native window geometry. **Enter** saves to Inbox, **Ctrl+Enter** saves and focuses, and **Escape** dismisses the panel. The preceding window and foreground application are restored where Windows permits. Default widget presentation, automatic Deep Focus, reduced motion, and optional reminder stages are additive settings on schema 3. Release 0.2.0 retains the bundle identifier and installer product name so Windows can identify the new package as the same application.

Windows reminders are keyed by task, due date, stage, and snooze time. The app records a reminder after Windows accepts it and checks the current stage on startup, focus, and the shared deadline tick. The Windows installer registers the My Focus identity used by the toast sender. Toast actions are handled by the running app. While it is fully quit, reminders wait until it opens again.

The webview serves bundled code under a production Content Security Policy. The frontend can hide or drag the window. Rust handles the remaining desktop commands and writes monitor positions to the application data folder. Backup files are treated as local input and validated before use.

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
