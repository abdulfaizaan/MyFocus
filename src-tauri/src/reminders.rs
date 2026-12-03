#[cfg(windows)]
use tauri::Manager;
use tauri::Window;

#[cfg(windows)]
fn app_id(window: &Window) -> String {
    window.config().tauri.bundle.identifier.clone()
}

#[tauri::command]
pub fn reminder_status(window: Window) -> &'static str {
    #[cfg(windows)]
    {
        use windows::{
            core::HSTRING,
            UI::Notifications::{NotificationSetting, ToastNotificationManager},
        };
        match ToastNotificationManager::CreateToastNotifierWithId(&HSTRING::from(app_id(&window)))
            .and_then(|notifier| notifier.Setting())
        {
            Ok(setting) if setting == NotificationSetting::Enabled => "available",
            Ok(_) => "blocked",
            Err(_) => "unknown",
        }
    }
    #[cfg(not(windows))]
    {
        let _ = window;
        "blocked"
    }
}

#[derive(Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct ReminderAction {
    task_id: String,
    deadline: f64,
    action: &'static str,
}

#[tauri::command]
pub fn show_reminder(
    window: Window,
    task_id: Option<String>,
    deadline: f64,
    title: String,
    body: String,
    sound: bool,
) -> Result<(), String> {
    #[cfg(windows)]
    {
        use tauri_winrt_notification::{Sound, Toast};
        if reminder_status(window.clone()) == "blocked" {
            return Err("Windows notifications are disabled.".into());
        }
        let mut toast = Toast::new(&app_id(&window))
            .title(&title)
            .text1(&body)
            .sound(sound.then_some(Sound::Default));
        if let Some(task_id) = task_id {
            toast = toast
                .add_button("Snooze 10 min", "snooze")
                .add_button("Open task", "open")
                .on_activated(move |argument| {
                    let action = if argument.as_deref() == Some("snooze") {
                        "snooze"
                    } else {
                        "open"
                    };
                    let _ = window.emit(
                        "reminder://action",
                        ReminderAction {
                            task_id: task_id.clone(),
                            deadline,
                            action,
                        },
                    );
                    Ok(())
                });
        }
        toast.show().map_err(|err| err.to_string())
    }
    #[cfg(not(windows))]
    {
        let _ = (window, task_id, deadline, title, body, sound);
        Err("Actionable deadline reminders are available on Windows.".into())
    }
}
