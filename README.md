<div align="center">
  <img src="public/logo.png" alt="" width="56">
  <h1>MyFocus</h1>
  <p>A Windows desktop widget that helps you choose one task and get it done.</p>
  <p><strong><a href="https://github.com/gaurav160911/MyFocus/releases/latest">Download for Windows</a></strong> · <a href="#get-started">Get started</a> · <a href="#feature-guide">Feature guide</a></p>
  <sub>Windows 10 or 11 · x64 · Works offline</sub>
</div>

<br>

<p align="center">
  <img src="assets/screenshots/daily.png" width="880" alt="MyFocus Daily showing a recommended task, its next step, and today’s plan">
</p>

## Why use MyFocus?

MyFocus is a good fit when you have a list of things to do and keep losing time deciding where to start. The full app gives you a place to plan. The widget keeps your current task and its next step visible while you work in a browser, editor, or another app.

You can write down a task with a shortcut, choose up to three items for today, and start a timer from the same place. MyFocus explains its recommendations and lets you pick a different task whenever you want. The app works offline, and your tasks, goals, and settings stay on your computer.

## Install or update

1. Open the [latest release](https://github.com/gaurav160911/MyFocus/releases/latest).
2. Under **Assets**, download the file ending in `x64-setup.exe`. Use the `.msi` instead if you need a Windows Installer package. You only need one.
3. Run the installer and open **My Focus** from the Windows Start menu. Click the small MyFocus launcher to open the widget.

MyFocus uses Microsoft Edge WebView2 on 64-bit Windows 10 and 11. If you already use MyFocus, you can export a backup from **Settings → Data** before running the newer installer.

## Get started

1. Press <kbd>Ctrl</kbd> + <kbd>N</kbd> and type `Send a draft tomorrow 5pm`. Check the deadline preview, then press <kbd>Enter</kbd> to save the task to **Inbox**.
2. Open the full app from the widget, go to **Inbox**, and expand the task. Choose **Add to Today**. Add up to two more tasks if they belong in today's plan.
3. Go to **Daily** and check the recommended task. Choose **Focus on this** on another task if you want to start there.
4. Choose **Focus for 25 min** and work through the next step. When the work is done, mark the task complete. MyFocus updates your progress and looks for the next task to show.

## Feature guide

### Quick Capture

Press **Ctrl+N** from any app, or open **Quick capture** from MyFocus or its tray menu. Add a task as soon as you think of it and get back to what you were doing.

Type a title on its own, or end it with `today` or `tomorrow` and an optional time. For example, `Review notes today 16:30` sets today's deadline to 4:30 p.m. A day without a time uses 5 p.m. The preview shows the date and time before you save. Choose **Use as title** if those words belong in the title.

| Key | What it does |
| --- | --- |
| **Enter** | Saves to Inbox so you can decide what to do with the task later. |
| **Ctrl+Enter** | Saves the task and brings it into focus immediately. |
| **Esc** | Closes Quick Capture. |

<p align="center">
  <img src="assets/screenshots/quick-capture.png" width="420" alt="Quick Capture previewing a deadline for tomorrow at 5 p.m.">
</p>

### Daily, Inbox, and Later

| View | When to use it |
| --- | --- |
| **Daily** | Start here when you're ready to work. See the recommended task, its next step, today's plan, and urgent tasks that sit outside the plan. |
| **Today** | Choose up to three unfinished tasks you want to get through today. A short list makes it easier to see what still fits in the day. Start a fresh plan when the day changes. |
| **Inbox** | Review new tasks and ideas. Expand an item to edit it, add it to Today, or move it to Later. |
| **Later** | Keep work you want to come back to on another day. Move it to Today when you're ready to plan it. Future instances of repeating tasks also appear here. |
| **History** | Review completed work. Use **Archive completed** to tidy the list. You can reopen a completed or archived task by clicking its checkmark. |

Use **Snooze until tomorrow** to temporarily put a task aside until 9 a.m. local time. Its deadline stays the same. Use **Wake task** to bring it back sooner. For an overdue task, you can also change the deadline with **+1h**, **+3h**, **Tonight**, or **Tomorrow**.

### How MyFocus chooses a task

MyFocus looks at work you can act on. When you've made a Today plan, the automatic recommendation draws from that plan and urgent work outside it can still appear on Daily. In general, overdue tasks come first, followed by tasks due soon, other tasks with dates, and then tasks without a deadline.

Within a group, MyFocus considers how close the deadline is, the priority you chose, and how much work is already done. A subtask with an earlier deadline can make its parent task more urgent. Small differences between tasks with similar deadlines leave the current recommendation in place, so the widget stays steady as time passes.

The focus card tells you why a task was picked. For example, a task due in an hour can come before a high-priority task due next week. Choose **Focus on this** to select a task yourself or **Use automatic focus** to hand the choice back to MyFocus. During a focus session, MyFocus keeps the session's task in view.

### The widget and Deep Focus

| Mode | What it shows |
| --- | --- |
| **Launcher** | A small icon you can move around your desktop. Click it to open your preferred widget view. |
| **Compact** | Your current task, deadline, progress, and timer controls with minimal space. |
| **Expanded** | The full task controls, the next unchecked step, and up to five items in **Next up**. Use the widget menu to edit or snooze the current task. |
| **Deep Focus** | A large countdown, the current task, and its next step. Use it when you want to keep the timer in view. |

Choose a **15-, 25-, 45-, or 60-minute** preset. Under **Choose duration**, you can also enter a custom time from 1 to 180 minutes. Pause, resume, or end the session whenever you need to. The widget and full app share the same timer, so switching views keeps your place.

When the timer finishes, you can mark the task complete, continue focusing, or take a five-minute break. Task completion is always your choice.

<p align="center">
  <img src="assets/screenshots/deep-focus.png" width="324" alt="Deep Focus showing an active timer and a checklist step">
</p>

### Tasks, subtasks, and repeat work

Use **New task** when you want to set the details up front. A task can have notes, a deadline, one of four priorities, and a link to a long-term goal. Break a larger task into subtasks. Each step can have its own deadline and priority. As you check off steps, MyFocus updates the task's progress and brings the next unchecked step into view.

- **Repeating tasks.** In the task editor, set a repeat rule for every day, weekdays, or every week. Completing the task creates the next occurrence in **Later** with unchecked steps. Earlier completions stay in History. This works well for weekly reviews, regular assignments, and routines.
- **Checklist templates.** Choose **Save as template** on a task with subtasks. On Daily, open **Checklist templates** and choose **Create task** to put a fresh copy of the checklist in Inbox. Use this for a process you repeat whenever needed, such as preparing a release.
- **Editing and cleanup.** Open a task row for its details and actions. You can edit the task, complete it, reopen it from History, or delete it. Archiving a completed task keeps it available and preserves its contribution to any linked goal.

### Long-term goals

Open **Long-term** to track a bigger outcome, such as publishing a portfolio. Add a description and a target date if you have one. Create milestones for major steps, then link related tasks from the task editor so that daily work also moves the goal forward.

MyFocus calculates goal progress from the milestones and linked tasks. If you check off one milestone and finish half of the only linked task, the goal shows **75%**. Use the **Active**, **Completed**, and **Archived** views to keep current goals easy to find. You can reopen a goal later. Deleting a goal keeps the tasks that were linked to it.

### Reminders, shortcuts, and desktop settings

In **Settings → Notifications**, choose how many hours before a deadline the first reminder appears. You can turn final-hour reminders, overdue reminders, and sound on or off. Use **Send test** to check Windows delivery. A reminder can open the task or snooze the alert for ten minutes without moving the deadline. Reminders run while MyFocus is open or in the tray.

| Setting or shortcut | What it does |
| --- | --- |
| **Ctrl+Space** | Shows or hides the widget. |
| **Ctrl+N** | Opens Quick Capture. Both global shortcuts can be changed in **Settings → Shortcuts**. |
| **Light, Dark, or System** | Changes the app's appearance. **Reduce motion** keeps transitions to a minimum. |
| **Widget settings** | Pick Compact or Expanded as your default. Set opacity, choose whether the widget stays above other windows, and control automatic Deep Focus. Drag the widget to a convenient spot. MyFocus remembers its position per monitor. |
| **Start with Windows** | Launches MyFocus when you sign in. |

Closing the full window sends MyFocus to the Windows notification area. Use its tray menu to open the widget, open the full app, start Quick Capture, or choose **Quit My Focus** to exit.

### Privacy, backups, and moving to another PC

MyFocus stores tasks, goals, preferences, and session data locally. You can use it without an account or an internet connection. To move your data to another computer, use a backup file.

1. In **Settings → Data**, choose **Export** to save a JSON backup.
2. On the same or another PC, choose **Import** and pick the file. MyFocus shows a preview of the tasks, goals, templates, and settings before you confirm.
3. Choose **Restore backup** to replace the current data. If you picked the wrong file, use **Undo restore** to recover the previous local snapshot.

## Build from source

MyFocus uses React and TypeScript for the interface and Tauri and Rust for the Windows app. On Windows, install Node.js 18 or newer, Rust, WebView2, and Microsoft C++ Build Tools with the **Desktop development with C++** workload.

```powershell
git clone https://github.com/gaurav160911/MyFocus.git
cd MyFocus
npm ci
npm run tauri dev
```

Run `npm test` for the automated tests and `npm run tauri build` to create the Windows installers.

[Project report](PROJECT_REPORT.md) · [Design notes](DESIGN.md) · [Report an issue](https://github.com/gaurav160911/MyFocus/issues) · [MIT license](LICENSE)
