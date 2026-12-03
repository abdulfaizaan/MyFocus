#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

mod adaptive_desktop;
mod desktop;
mod reminders;

use desktop::DesktopState;
use tauri::{
    CustomMenuItem, LogicalSize, Manager, Size, State, SystemTray, SystemTrayEvent, SystemTrayMenu,
    SystemTrayMenuItem, Window, WindowEvent,
};

/// Geometry constants.
const LOGO_SIZE: f64 = 48.0;
const APP_WIDTH: f64 = 900.0;
const APP_HEIGHT: f64 = 640.0;

#[derive(serde::Deserialize)]
#[serde(rename_all = "lowercase")]
enum WidgetPresentation {
    Compact,
    Expanded,
    Deep,
}

impl WidgetPresentation {
    fn size(&self, height: f64) -> Size {
        let (width, minimum) = match self {
            Self::Compact => (268.0, 112.0),
            Self::Expanded => (324.0, 152.0),
            Self::Deep => (324.0, 242.0),
        };
        Size::Logical(LogicalSize::new(width, height.max(minimum).min(470.0)))
    }
}

fn toggle_visibility(window: &Window) {
    match window.is_visible() {
        Ok(true) => {
            adaptive_desktop::dismiss_tooltip(window);
            let _ = window.hide();
        }
        _ => {
            let _ = window.unminimize();
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}

/// Set the window to the tiny logo size (collapsed state).
#[tauri::command]
fn enter_logo_mode(
    window: Window,
    state: State<DesktopState>,
    always_on_top: bool,
) -> Result<(), String> {
    if desktop::is_capturing(&state) {
        return Ok(());
    }
    window.set_decorations(false).map_err(|e| e.to_string())?;
    window.set_resizable(false).map_err(|e| e.to_string())?;
    window
        .set_always_on_top(always_on_top)
        .map_err(|e| e.to_string())?;
    window
        .set_size(Size::Logical(LogicalSize {
            width: LOGO_SIZE,
            height: LOGO_SIZE,
        }))
        .map_err(|e| e.to_string())?;
    window.set_skip_taskbar(true).map_err(|e| e.to_string())?;
    desktop::restore_widget_position(&window);
    Ok(())
}

/// Resize the widget to exactly fit its content. Called from the frontend
/// whenever the rendered height changes, so the widget never shows empty space.
#[tauri::command]
fn resize_widget(
    window: Window,
    state: State<DesktopState>,
    presentation: WidgetPresentation,
    height: f64,
) -> Result<(), String> {
    if desktop::is_capturing(&state) {
        return Ok(());
    }
    window
        .set_size(presentation.size(height))
        .map_err(|e| e.to_string())?;
    desktop::clamp_window_to_monitor(&window);
    Ok(())
}

/// Switch to the frameless always-on-top widget.
#[tauri::command]
fn enter_widget_mode(
    window: Window,
    state: State<DesktopState>,
    always_on_top: bool,
    presentation: WidgetPresentation,
    height: f64,
) -> Result<(), String> {
    if desktop::is_capturing(&state) {
        return Ok(());
    }
    window.set_decorations(false).map_err(|e| e.to_string())?;
    window.set_resizable(false).map_err(|e| e.to_string())?;
    window
        .set_always_on_top(always_on_top)
        .map_err(|e| e.to_string())?;
    window
        .set_size(presentation.size(height))
        .map_err(|e| e.to_string())?;
    window.set_skip_taskbar(true).map_err(|e| e.to_string())?;
    desktop::restore_widget_position(&window);
    Ok(())
}

/// Switch to the full management window: decorated, resizable, not pinned.
#[tauri::command]
fn enter_app_mode(window: Window, state: State<DesktopState>) -> Result<(), String> {
    if desktop::is_capturing(&state) {
        return Ok(());
    }
    window.set_decorations(true).map_err(|e| e.to_string())?;
    window.set_resizable(true).map_err(|e| e.to_string())?;
    window.set_always_on_top(false).map_err(|e| e.to_string())?;
    window.set_skip_taskbar(false).map_err(|e| e.to_string())?;
    window
        .set_size(Size::Logical(LogicalSize {
            width: APP_WIDTH,
            height: APP_HEIGHT,
        }))
        .map_err(|e| e.to_string())?;
    let _ = window.center();
    let _ = window.set_focus();
    Ok(())
}

#[tauri::command]
fn set_autostart(enable: bool) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use std::process::Command;
        let exe = std::env::current_exe()
            .map_err(|e| e.to_string())?
            .to_string_lossy()
            .to_string();
        let key = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Run";
        let output = if enable {
            Command::new("reg")
                .args([
                    "add",
                    key,
                    "/v",
                    "MyFocus",
                    "/t",
                    "REG_SZ",
                    "/d",
                    &format!("\"{exe}\""),
                    "/f",
                ])
                .output()
        } else {
            Command::new("reg")
                .args(["delete", key, "/v", "MyFocus", "/f"])
                .output()
        };
        match output {
            Ok(result) if result.status.success() || !enable => Ok(()),
            Ok(result) => Err(String::from_utf8_lossy(&result.stderr).trim().to_owned()),
            Err(e) => Err(e.to_string()),
        }
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = enable;
        Ok(())
    }
}

fn main() {
    // WebView2 reads this during controller creation, before the first document paints.
    // tauri.conf.json's transparent window also configures its controller background.
    #[cfg(windows)]
    std::env::set_var("WEBVIEW2_DEFAULT_BACKGROUND_COLOR", "00000000");

    let tray_menu = SystemTrayMenu::new()
        .add_item(CustomMenuItem::new("open_widget", "Open Widget"))
        .add_item(CustomMenuItem::new("open_full_app", "Open Full App"))
        .add_item(CustomMenuItem::new("add_task", "Quick Capture"))
        .add_native_item(SystemTrayMenuItem::Separator)
        .add_item(CustomMenuItem::new("toggle_startup", "Start with Windows"))
        .add_item(CustomMenuItem::new("toggle_aot", "Always on Top"))
        .add_native_item(SystemTrayMenuItem::Separator)
        .add_item(CustomMenuItem::new("quit", "Quit My Focus"));

    tauri::Builder::default()
        .manage(DesktopState::default())
        .manage(adaptive_desktop::AdaptiveDesktopState::default())
        .plugin(tauri_plugin_single_instance::init(|app, _argv, _cwd| {
            if let Some(window) = app.get_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .system_tray(SystemTray::new().with_menu(tray_menu))
        .invoke_handler(tauri::generate_handler![
            resize_widget,
            enter_logo_mode,
            enter_widget_mode,
            enter_app_mode,
            set_autostart,
            desktop::remember_widget_position,
            desktop::begin_capture,
            desktop::end_capture,
            desktop::show_management,
            desktop::configure_shortcut,
            adaptive_desktop::set_adaptive_icon,
            adaptive_desktop::set_launcher_tooltip,
            reminders::reminder_status,
            reminders::show_reminder
        ])
        .on_system_tray_event(|app, event| {
            let window = match app.get_window("main") {
                Some(w) => w,
                None => return,
            };
            match event {
                SystemTrayEvent::MenuItemClick { id, .. } => match id.as_str() {
                    "quit" => std::process::exit(0),
                    "open_widget" => {
                        let _ = window.show();
                        let _ = window.set_focus();
                        let _ = window.emit("tray://open-widget", ());
                    }
                    "open_full_app" => {
                        let _ = window.show();
                        let _ = window.set_focus();
                        let _ = window.emit("tray://open-full-app", ());
                    }
                    "add_task" => {
                        let _ = window.emit("tray://add-task", ());
                    }
                    "toggle_startup" => {
                        let _ = window.emit("tray://toggle-startup", ());
                    }
                    "toggle_aot" => {
                        let _ = window.emit("tray://toggle-aot", ());
                    }
                    _ => {}
                },
                SystemTrayEvent::LeftClick { .. } => {
                    let _ = window.show();
                    let _ = window.set_focus();
                    let _ = window.emit("tray://open-widget", ());
                }
                _ => {}
            }
        })
        .on_window_event(|event| match event.event() {
            WindowEvent::CloseRequested { api, .. } => {
                adaptive_desktop::dismiss_tooltip(event.window());
                let _ = event.window().hide();
                api.prevent_close();
            }
            WindowEvent::Moved(_)
            | WindowEvent::Resized(_)
            | WindowEvent::ScaleFactorChanged { .. } => {
                adaptive_desktop::dismiss_tooltip(event.window());
            }
            _ => {}
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
