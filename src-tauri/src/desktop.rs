use serde::{Deserialize, Serialize};
use std::{
    collections::HashMap,
    fs,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{GlobalShortcutManager, LogicalSize, Manager, PhysicalPosition, Size, State, Window};

#[derive(Default, Deserialize, Serialize)]
struct WidgetPositions {
    last_monitor: Option<String>,
    monitors: HashMap<String, [f64; 2]>,
}

struct CaptureWindow {
    mode: String,
    visible: bool,
    position: PhysicalPosition<i32>,
    size: tauri::PhysicalSize<u32>,
    foreground: isize,
}

#[derive(Default)]
pub struct DesktopState {
    shortcuts: Mutex<HashMap<String, String>>,
    capture: Mutex<Option<CaptureWindow>>,
}

fn positions_path(window: &Window) -> Option<PathBuf> {
    window
        .app_handle()
        .path_resolver()
        .app_local_data_dir()
        .map(|dir| dir.join("widget-positions.json"))
}

fn load_positions(path: &Path) -> WidgetPositions {
    fs::read(path)
        .ok()
        .and_then(|bytes| serde_json::from_slice(&bytes).ok())
        .unwrap_or_default()
}

fn monitor_key(monitor: &tauri::Monitor) -> String {
    monitor
        .name()
        .cloned()
        .unwrap_or_else(|| format!("{},{}", monitor.position().x, monitor.position().y))
}

pub fn restore_widget_position(window: &Window) {
    let Some(path) = positions_path(window) else {
        return;
    };
    let positions = load_positions(&path);
    let Ok(monitors) = window.available_monitors() else {
        return;
    };
    let Some(last) = positions.last_monitor else {
        return;
    };
    let Some(monitor) = monitors.iter().find(|m| monitor_key(m) == last) else {
        if !monitors.is_empty() {
            let _ = window.center();
        }
        return;
    };
    let Some([x, y]) = positions.monitors.get(&last) else {
        return;
    };
    let Ok(size) = window.outer_size() else {
        return;
    };
    let origin = monitor.position();
    let bounds = monitor.size();
    let scale = monitor.scale_factor();
    let x = (x * scale).clamp(0.0, bounds.width.saturating_sub(size.width) as f64);
    let y = (y * scale).clamp(0.0, bounds.height.saturating_sub(size.height) as f64);
    let _ = window.set_position(PhysicalPosition::new(
        origin.x + x as i32,
        origin.y + y as i32,
    ));
}

pub fn clamp_window_to_monitor(window: &Window) {
    let (Ok(Some(monitor)), Ok(position), Ok(size)) = (
        window.current_monitor(),
        window.outer_position(),
        window.outer_size(),
    ) else {
        return;
    };
    let origin = monitor.position();
    let screen = monitor.size();
    let x = position.x.clamp(
        origin.x,
        origin.x + screen.width.saturating_sub(size.width) as i32,
    );
    let y = position.y.clamp(
        origin.y,
        origin.y + screen.height.saturating_sub(size.height) as i32,
    );
    if x != position.x || y != position.y {
        let _ = window.set_position(PhysicalPosition::new(x, y));
    }
}

#[tauri::command]
pub fn remember_widget_position(window: Window, state: State<DesktopState>) -> Result<(), String> {
    if is_capturing(&state) {
        return Ok(());
    }
    let Some(monitor) = window.current_monitor().map_err(|err| err.to_string())? else {
        return Ok(());
    };
    let Some(path) = positions_path(&window) else {
        return Ok(());
    };
    let position = window.outer_position().map_err(|err| err.to_string())?;
    let origin = monitor.position();
    let key = monitor_key(&monitor);
    let mut positions = load_positions(&path);
    positions.monitors.insert(
        key.clone(),
        [
            f64::from(position.x - origin.x) / monitor.scale_factor(),
            f64::from(position.y - origin.y) / monitor.scale_factor(),
        ],
    );
    positions.last_monitor = Some(key);
    if let Some(directory) = path.parent() {
        fs::create_dir_all(directory).map_err(|err| err.to_string())?;
    }
    let data = serde_json::to_vec(&positions).map_err(|err| err.to_string())?;
    fs::write(path, data).map_err(|err| err.to_string())
}

pub fn is_capturing(state: &DesktopState) -> bool {
    state
        .capture
        .lock()
        .map(|capture| capture.is_some())
        .unwrap_or(false)
}

#[cfg(windows)]
fn foreground_window() -> isize {
    // Windows returns an opaque HWND. Only use it to restore the previous foreground window.
    unsafe { windows::Win32::UI::WindowsAndMessaging::GetForegroundWindow().0 as isize }
}
#[cfg(not(windows))]
fn foreground_window() -> isize {
    0
}

#[cfg(windows)]
fn capture_monitor_position(window: &Window, foreground: isize) -> Option<PhysicalPosition<i32>> {
    use windows::Win32::{
        Foundation::{HWND, RECT},
        UI::WindowsAndMessaging::GetWindowRect,
    };
    if foreground == 0 {
        return None;
    }
    let mut bounds = RECT::default();
    let handle = HWND(foreground as *mut std::ffi::c_void);
    // Read the foreground window's bounds to place capture on the same monitor.
    unsafe { GetWindowRect(handle, &mut bounds) }.ok()?;
    let x = bounds.left + (bounds.right - bounds.left) / 2;
    let y = bounds.top + (bounds.bottom - bounds.top) / 2;
    let monitors = window.available_monitors().ok()?;
    let monitor = monitors.iter().find(|monitor| {
        let position = monitor.position();
        let size = monitor.size();
        x >= position.x
            && x < position.x + size.width as i32
            && y >= position.y
            && y < position.y + size.height as i32
    })?;
    let origin = monitor.position();
    let screen = monitor.size();
    let width = (460.0 * monitor.scale_factor()).round() as u32;
    let height = (246.0 * monitor.scale_factor()).round() as u32;
    Some(PhysicalPosition::new(
        origin.x + (screen.width.saturating_sub(width) / 2) as i32,
        origin.y + (screen.height.saturating_sub(height) / 2) as i32,
    ))
}

#[cfg(not(windows))]
fn capture_monitor_position(_: &Window, _: isize) -> Option<PhysicalPosition<i32>> {
    None
}

#[cfg(windows)]
fn return_foreground(foreground: isize) {
    if foreground != 0 {
        // Windows checks that the handle is still valid and applies its normal foreground restrictions.
        unsafe {
            let handle = windows::Win32::Foundation::HWND(foreground as *mut std::ffi::c_void);
            let _ = windows::Win32::UI::WindowsAndMessaging::SetForegroundWindow(handle);
        }
    }
}
#[cfg(not(windows))]
fn return_foreground(_: isize) {}

#[tauri::command]
pub fn begin_capture(
    window: Window,
    state: State<DesktopState>,
    mode: String,
    always_on_top: bool,
) -> Result<(), String> {
    let mut capture = state.capture.lock().map_err(|err| err.to_string())?;
    if capture.is_some() {
        return Ok(());
    }
    let previous = CaptureWindow {
        mode,
        visible: window.is_visible().map_err(|err| err.to_string())?,
        position: window.outer_position().map_err(|err| err.to_string())?,
        size: window.outer_size().map_err(|err| err.to_string())?,
        foreground: foreground_window(),
    };

    let result = (|| -> tauri::Result<()> {
        window.set_decorations(false)?;
        window.set_resizable(false)?;
        window.set_always_on_top(true)?;
        window.set_skip_taskbar(true)?;
        window.set_size(Size::Logical(LogicalSize::new(460.0, 246.0)))?;
        if let Some(position) = capture_monitor_position(&window, previous.foreground) {
            window.set_position(position)?;
        } else {
            window.center()?;
        }
        window.unminimize()?;
        window.show()?;
        window.set_focus()?;
        Ok(())
    })();

    if let Err(err) = result {
        let _ = restore_after_capture(&window, &previous, false, always_on_top);
        return Err(err.to_string());
    }
    *capture = Some(previous);
    Ok(())
}

fn restore_after_capture(
    window: &Window,
    previous: &CaptureWindow,
    show_widget: bool,
    always_on_top: bool,
) -> tauri::Result<()> {
    let is_app = previous.mode == "app" && !show_widget;
    window.set_decorations(is_app)?;
    window.set_resizable(is_app)?;
    window.set_skip_taskbar(!is_app)?;
    window.set_always_on_top(!is_app && always_on_top)?;
    window.set_position(previous.position)?;
    window.set_size(previous.size)?;
    if show_widget {
        window.show()?;
        window.set_focus()?;
    } else {
        if !previous.visible {
            window.hide()?;
        }
        return_foreground(previous.foreground);
    }
    Ok(())
}

#[tauri::command]
pub fn end_capture(
    window: Window,
    state: State<DesktopState>,
    show_widget: bool,
    always_on_top: bool,
) -> Result<(), String> {
    let previous = state.capture.lock().map_err(|err| err.to_string())?.take();
    if let Some(previous) = previous {
        restore_after_capture(&window, &previous, show_widget, always_on_top)
            .map_err(|err| err.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub fn show_management(window: Window) -> Result<(), String> {
    window.unminimize().map_err(|err| err.to_string())?;
    window.show().map_err(|err| err.to_string())?;
    window.set_focus().map_err(|err| err.to_string())
}

#[tauri::command]
pub fn configure_shortcut(
    window: Window,
    state: State<DesktopState>,
    kind: String,
    accelerator: String,
) -> Result<(), String> {
    if kind != "toggle" && kind != "capture" {
        return Err("Unknown shortcut.".into());
    }
    let mut shortcuts = state.shortcuts.lock().map_err(|err| err.to_string())?;
    let previous = shortcuts.get(&kind);
    if previous.is_some_and(|current| current.eq_ignore_ascii_case(&accelerator)) {
        return Ok(());
    }
    if shortcuts
        .values()
        .any(|current| current.eq_ignore_ascii_case(&accelerator))
    {
        return Err(format!("{accelerator} is already assigned in My Focus."));
    }

    let app = window.app_handle();
    let mut manager = app.global_shortcut_manager();
    let target = window.clone();
    let mode = kind.clone();
    manager
        .register(&accelerator, move || {
            if mode == "capture" {
                let _ = target.emit("tray://add-task", ());
            } else if !is_capturing(&target.state::<DesktopState>()) {
                super::toggle_visibility(&target);
            }
        })
        .map_err(|_| {
            format!("Could not register {accelerator}. It may be in use or unsupported.")
        })?;
    if let Some(previous) = previous {
        if let Err(err) = manager.unregister(previous) {
            let _ = manager.unregister(&accelerator);
            return Err(format!("Could not replace {previous}: {err}"));
        }
    }
    shortcuts.insert(kind, accelerator);
    Ok(())
}
