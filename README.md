# MyFocus

**A small Windows app that helps you decide what to work on next and stay with it.**

MyFocus keeps one task on your desktop while you work. It suggests what to do next based on deadlines, priority, and the work you have already started. Open the full app when you need to plan your day, organize tasks, or review a goal. Everything is stored on your computer, and the app works offline.

## Download for Windows

1. Open the [latest release](https://github.com/gaurav160911/MyFocus/releases/latest).
2. Under **Assets**, download the file ending in `x64-setup.exe`. You can use the `.msi` installer if your organization prefers MSI packages. Install one of the two.
3. Run the installer, then open **My Focus** from the Start menu. Click the small MyFocus icon to open the widget.

MyFocus targets **64-bit Windows 10 and 11** and uses Microsoft Edge WebView2. If you already use MyFocus, export a backup from **Settings → Data** before installing a newer release. Closing the app window leaves MyFocus running in the Windows notification area. To exit fully, right-click the tray icon and choose **Quit My Focus**.

## Try it in two minutes

1. Press **Ctrl+N** and type `Submit assignment tomorrow 5pm`. MyFocus shows the deadline it understood. Choose **Use as title** if you want to keep the date words in the task title.
2. Press **Enter** to keep the task in **Inbox** for later review. Press **Ctrl+Enter** to save it and focus on it immediately.
3. To plan your day, open the full app from the widget. Open **Inbox**, expand a task, and choose **Add to Today**. You can plan up to three tasks.
4. Start a **25-minute** timer from the focus card. Finish a subtask from the widget or mark the whole task complete when you are done. MyFocus then suggests the next task.

## The floating widget

| Mode | What you can do |
| --- | --- |
| **Launcher** | Keep a small icon on your desktop. Click it to open the widget or drag it to move it. |
| **Compact** | Check the task, deadline, progress, and active timer with minimal space. Open the full app or expand the widget whenever you need more controls. |
| **Expanded** | See the next subtask and check it off. Start a timer, capture a new task, complete the current one, or open **Next up** to see up to five tasks. Use the menu to snooze or edit a task. |
| **Deep Focus** | Keep the countdown and current step in view. Pick 15, 25, 45, or 60 minutes, or set any duration from 1 to 180 minutes. Pause, resume, or end the session when you need to. |

The same timer follows you between the widget and the main app. When time runs out, choose whether to complete the task, continue working, or take a five-minute break. MyFocus waits for you to mark the task complete.

![Expanded widget with a focus task and timer controls](work/screenshots/expanded-widget.jpg)

## Plan and manage your work

| Feature | How and why to use it |
| --- | --- |
| **Daily and Today** | See your recommended task first, then today's plan and urgent work. Pick up to three tasks for Today to give yourself a short, realistic list. Use **Focus on this** if you already know what you want to work on. You can return to automatic focus at any time. |
| **Inbox** | Capture ideas and requests without interrupting your work. Review them later, add a deadline, move them to Today, or send them to Later. |
| **Tasks and subtasks** | Add notes, a deadline, and one of four priorities. Break a larger task into smaller steps. Subtasks can have their own deadlines and priorities. Progress updates as you check off steps. |
| **Deadlines and urgency** | Check the time remaining and see which tasks are overdue. Use quick rescheduling options to move a deadline by an hour, a few hours, or to tonight or tomorrow. |
| **Later and Snooze** | Move work to Later to keep it out of today's plan. **Snooze until tomorrow** temporarily removes a task from focus. Choose **Wake** if you are ready to work on it earlier. |
| **Repeating tasks** | Set a task to repeat daily, on weekdays, or weekly. Completing it puts the next occurrence in Later with a fresh checklist. This works well for chores, study habits, and weekly reviews. |
| **Checklist templates** | Save the steps of a task as a template. Use it to create a fresh checklist the next time you follow the same process. |
| **History** | Review completed work, archive older items, or reopen a task if it needs more work. |
| **Long-term goals** | Create a goal, add milestones, and link everyday tasks to it. MyFocus calculates progress from completed milestones and linked work. You can complete, archive, and reopen goals. |

MyFocus looks at which deadlines are closest, what priority you chose, and whether you have already started the work. The focus card explains its suggestion. A low-priority task due today can come before an important task due next week.

![Daily dashboard showing the recommended task and planning sections](work/screenshots/daily-dark.jpg)

## Shortcuts and settings

| Default shortcut | Action |
| --- | --- |
| **Ctrl+Space** | Show or hide the MyFocus window. |
| **Ctrl+N** | Open Quick Capture from wherever you are working. |
| **Enter** in Quick Capture | Save to Inbox. |
| **Ctrl+Enter** in Quick Capture | Save and focus on the task. |
| **Esc** | Close Quick Capture or a dialog. From the main app, return to the widget. |

- **Appearance.** Choose Light, Dark, or System. Turn on Reduce motion for fewer transitions.
- **Widget.** Choose Compact or Expanded as the default. You can turn automatic Deep Focus on or off, change widget opacity, keep it above other windows, and enable Start with Windows. The widget remembers its position per monitor.
- **Shortcuts.** Change the two global shortcuts from Settings if they conflict with another app.
- **Notifications.** Set how early the first deadline reminder should appear. Turn final-hour and overdue reminders or sound on and off. Use **Send test** to check Windows delivery. When MyFocus is running, a reminder can open the task or snooze the alert for ten minutes without changing its deadline.
- **Data and privacy.** MyFocus stores tasks, goals, and preferences on your computer. It needs no account and sends no usage data. Export a JSON copy from **Settings → Data** to keep a backup or move your work to another computer. Import shows a preview before replacing your data. **Undo restore** brings back the previous snapshot.

More screenshots are available for [Daily in light mode](work/screenshots/daily-light.jpg), [Deep Focus](work/screenshots/deep-focus.jpg), [Quick Capture](work/screenshots/quick-capture.jpg), [the task editor](work/screenshots/task-editor.jpg), [Long-term goals](work/screenshots/long-term.jpg), and [Settings](work/screenshots/settings.jpg).

## Build from source

You need Windows, Node.js 18 or newer, Rust, WebView2, and the Microsoft C++ Build Tools with the **Desktop development with C++** workload.

```powershell
git clone https://github.com/gaurav160911/MyFocus.git
cd MyFocus
npm ci
npm run tauri dev
```

Run `npm test` for the automated tests, `npm run build` for the frontend build, and `npm run tauri build` for both Windows installers. The installers appear under `src-tauri/target/release/bundle/`.

Read the [project report](PROJECT_REPORT.md) for architecture, test results, and native verification details, or the [design notes](DESIGN.md) for implementation decisions. Report problems or suggest improvements through [GitHub Issues](https://github.com/gaurav160911/MyFocus/issues). MyFocus is available under the [MIT License](LICENSE).
