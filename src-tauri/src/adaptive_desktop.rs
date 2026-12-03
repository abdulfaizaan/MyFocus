use serde::Deserialize;
use tauri::{Icon, Manager, Window};

const ICON_SIZE: u32 = 32;

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum IconSurface {
    Tray,
    Overlay,
}

#[tauri::command]
pub fn set_adaptive_icon(
    window: Window,
    surface: IconSurface,
    pixels: Option<Vec<u8>>,
    description: String,
) -> Result<(), String> {
    if pixels
        .as_ref()
        .is_some_and(|data| data.len() != (ICON_SIZE * ICON_SIZE * 4) as usize)
    {
        return Err("Invalid adaptive icon dimensions".into());
    }
    match surface {
        IconSurface::Tray => {
            let icon = match pixels {
                Some(rgba) => Icon::Rgba {
                    rgba,
                    width: ICON_SIZE,
                    height: ICON_SIZE,
                },
                None => Icon::Raw(include_bytes!("../icons/icon.png").to_vec()),
            };
            window
                .app_handle()
                .tray_handle()
                .set_icon(icon)
                .map_err(|error| error.to_string())
        }
        IconSurface::Overlay => {
            #[cfg(windows)]
            {
                let owner = window.hwnd().map_err(|err| err.to_string())?.0 as isize;
                window
                    .run_on_main_thread(move || {
                        windows_ui::set_overlay(owner, pixels, &description)
                    })
                    .map_err(|err| err.to_string())?;
            }
            #[cfg(not(windows))]
            let _ = (pixels, description);
            Ok(())
        }
    }
}

#[derive(Default)]
pub struct AdaptiveDesktopState {
    #[cfg(windows)]
    tooltip: std::sync::Mutex<windows_ui::Tooltip>,
}

#[tauri::command]
pub fn set_launcher_tooltip(window: Window, text: Option<String>) -> Result<(), String> {
    #[cfg(windows)]
    {
        let owner = window.hwnd().map_err(|err| err.to_string())?.0 as isize;
        let app = window.app_handle();
        window
            .run_on_main_thread(move || {
                let state = app.state::<AdaptiveDesktopState>();
                if let Ok(mut tooltip) = state.tooltip.lock() {
                    tooltip.update(owner, text.as_deref());
                };
            })
            .map_err(|err| err.to_string())?;
    }
    #[cfg(not(windows))]
    let _ = (window, text);
    Ok(())
}

pub fn dismiss_tooltip(window: &Window) {
    #[cfg(windows)]
    {
        let app = window.app_handle();
        let _ = window.run_on_main_thread(move || {
            let state = app.state::<AdaptiveDesktopState>();
            if let Ok(mut tooltip) = state.tooltip.lock() {
                tooltip.hide();
            };
        });
    }
    #[cfg(not(windows))]
    let _ = window;
}

#[cfg(any(windows, test))]
fn tooltip_position(anchor: [i32; 4], work: [i32; 4], size: [i32; 2], gap: i32) -> (i32, i32) {
    let [left, top, _, bottom] = anchor;
    let [work_left, work_top, work_right, work_bottom] = work;
    let max_x = (work_right - size[0]).max(work_left);
    let max_y = (work_bottom - size[1]).max(work_top);
    let below = bottom + gap;
    let above = top - gap - size[1];
    let y = if below <= max_y || (above < work_top && work_bottom - bottom >= top - work_top) {
        below
    } else {
        above
    };
    (left.clamp(work_left, max_x), y.clamp(work_top, max_y))
}

#[cfg(windows)]
mod windows_ui {
    use super::{tooltip_position, ICON_SIZE};
    use windows::{
        core::{PCWSTR, PWSTR},
        Win32::{
            Foundation::{HWND, LPARAM, POINT, RECT, WPARAM},
            Graphics::Gdi::{
                GetMonitorInfoW, MonitorFromWindow, MONITORINFO, MONITOR_DEFAULTTONEAREST,
            },
            System::Com::{
                CoCreateInstance, CoInitializeEx, CoUninitialize, CLSCTX_INPROC_SERVER,
                COINIT_APARTMENTTHREADED,
            },
            UI::{
                Controls::{
                    InitCommonControlsEx, ICC_WIN95_CLASSES, INITCOMMONCONTROLSEX, TOOLTIPS_CLASSW,
                    TTF_ABSOLUTE, TTF_TRACK, TTF_TRANSPARENT, TTM_ADDTOOLW, TTM_GETBUBBLESIZE,
                    TTM_SETMAXTIPWIDTH, TTM_TRACKACTIVATE, TTM_TRACKPOSITION, TTM_UPDATETIPTEXTW,
                    TTS_ALWAYSTIP, TTS_NOPREFIX, TTTOOLINFOW,
                },
                HiDpi::GetDpiForWindow,
                Shell::{ITaskbarList3, TaskbarList},
                WindowsAndMessaging::{
                    CreateIcon, CreateWindowExW, DestroyIcon, DestroyWindow, GetCursorPos,
                    GetWindowRect, IsWindowVisible, SendMessageW, SetWindowPos, HICON,
                    HWND_TOPMOST, SWP_NOACTIVATE, SWP_NOSIZE, WINDOW_STYLE, WS_EX_NOACTIVATE,
                    WS_EX_TOOLWINDOW, WS_EX_TOPMOST, WS_POPUP,
                },
            },
        },
    };

    fn hwnd(handle: isize) -> HWND {
        HWND(handle as *mut std::ffi::c_void)
    }

    fn wide(text: &str, limit: usize) -> Vec<u16> {
        text.chars()
            .filter(|character| *character != '\0')
            .take(limit)
            .collect::<String>()
            .encode_utf16()
            .chain(std::iter::once(0))
            .collect()
    }

    // Windows copies the overlay icon. Leave the regular window/installer icon intact.
    pub fn set_overlay(owner: isize, pixels: Option<Vec<u8>>, description: &str) {
        let description = wide(description, 96);
        unsafe {
            let com = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
            if let Ok(taskbar) =
                CoCreateInstance::<_, ITaskbarList3>(&TaskbarList, None, CLSCTX_INPROC_SERVER)
            {
                if taskbar.HrInit().is_ok() {
                    let icon = pixels.map(make_icon).transpose();
                    if let Ok(icon) = icon {
                        let _ = taskbar.SetOverlayIcon(
                            hwnd(owner),
                            icon.unwrap_or_default(),
                            PCWSTR(description.as_ptr()),
                        );
                        if let Some(icon) = icon {
                            let _ = DestroyIcon(icon);
                        }
                    }
                }
            }
            if com.is_ok() {
                CoUninitialize();
            }
        }
    }

    fn make_icon(mut rgba: Vec<u8>) -> windows::core::Result<HICON> {
        let width = ICON_SIZE as usize;
        let mut mask = vec![0u8; width * width / 8];
        for (index, pixel) in rgba.chunks_exact_mut(4).enumerate() {
            pixel.swap(0, 2);
            if pixel[3] == 0 {
                mask[index / 8] |= 1 << (7 - index % 8);
            }
        }
        // The fixed 32px rows meet the Win32 alignment requirement for both bitmaps.
        unsafe {
            CreateIcon(
                None,
                width as i32,
                width as i32,
                1,
                32,
                mask.as_ptr(),
                rgba.as_ptr(),
            )
        }
    }

    #[derive(Default)]
    pub struct Tooltip {
        handle: isize,
        text: Vec<u16>,
    }

    impl Tooltip {
        pub fn hide(&mut self) {
            if self.handle != 0 {
                unsafe {
                    let _ = DestroyWindow(hwnd(self.handle));
                }
                self.handle = 0;
                self.text.clear();
            }
        }

        pub fn update(&mut self, owner: isize, text: Option<&str>) {
            let owner = hwnd(owner);
            let Some((text, geometry)) = text.zip(LauncherGeometry::under_pointer(owner)) else {
                self.hide();
                return;
            };
            self.show(owner, text, geometry);
        }

        fn show(&mut self, owner: HWND, text: &str, geometry: LauncherGeometry) {
            let next = wide(&text.replace('\n', "\r\n"), 512);
            if self.handle != 0 && self.text == next {
                return;
            }
            let new_tool = self.handle == 0;
            if new_tool {
                let Ok(handle) = create_tooltip(owner) else {
                    return;
                };
                self.handle = handle.0 as isize;
            }
            // The tooltip can hold a pointer to either buffer until the update message returns.
            unsafe {
                let tooltip = hwnd(self.handle);
                let old_text = std::mem::replace(&mut self.text, next);
                let info = TTTOOLINFOW {
                    cbSize: std::mem::size_of::<TTTOOLINFOW>() as u32,
                    hwnd: owner,
                    uId: 1,
                    uFlags: TTF_TRACK | TTF_ABSOLUTE | TTF_TRANSPARENT,
                    lpszText: PWSTR(self.text.as_mut_ptr()),
                    ..Default::default()
                };
                let data = Some(LPARAM(&info as *const TTTOOLINFOW as isize));
                let work = geometry.work;
                let max_width = geometry
                    .scale(300)
                    .min((work.right - work.left - geometry.scale(12)).max(1));
                SendMessageW(
                    tooltip,
                    TTM_SETMAXTIPWIDTH,
                    None,
                    Some(LPARAM(max_width as isize)),
                );
                if new_tool {
                    if SendMessageW(tooltip, TTM_ADDTOOLW, None, data).0 == 0 {
                        self.hide();
                        return;
                    }
                } else {
                    SendMessageW(tooltip, TTM_UPDATETIPTEXTW, None, data);
                }
                drop(old_text);
                let bubble = SendMessageW(tooltip, TTM_GETBUBBLESIZE, None, data).0;
                let width = (bubble & 0xffff) as i32;
                let height = ((bubble >> 16) & 0xffff) as i32;
                let anchor = geometry.anchor;
                let (x, y) = tooltip_position(
                    [anchor.left, anchor.top, anchor.right, anchor.bottom],
                    [work.left, work.top, work.right, work.bottom],
                    [width.max(1), height.max(1)],
                    geometry.scale(7),
                );
                let packed = (x as u16 as u32) | ((y as u16 as u32) << 16);
                SendMessageW(
                    tooltip,
                    TTM_TRACKPOSITION,
                    None,
                    Some(LPARAM(packed as isize)),
                );
                if new_tool {
                    SendMessageW(tooltip, TTM_TRACKACTIVATE, Some(WPARAM(1)), data);
                }
                let _ = SetWindowPos(
                    tooltip,
                    Some(HWND_TOPMOST),
                    x,
                    y,
                    0,
                    0,
                    SWP_NOSIZE | SWP_NOACTIVATE,
                );
            }
        }
    }

    fn create_tooltip(owner: HWND) -> windows::core::Result<HWND> {
        let controls = INITCOMMONCONTROLSEX {
            dwSize: std::mem::size_of::<INITCOMMONCONTROLSEX>() as u32,
            dwICC: ICC_WIN95_CLASSES,
        };
        unsafe {
            let _ = InitCommonControlsEx(&controls);
            CreateWindowExW(
                WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW | WS_EX_TOPMOST,
                TOOLTIPS_CLASSW,
                PCWSTR::null(),
                WS_POPUP | WINDOW_STYLE(TTS_ALWAYSTIP | TTS_NOPREFIX),
                0,
                0,
                0,
                0,
                Some(owner),
                None,
                None,
                None,
            )
        }
    }

    struct LauncherGeometry {
        anchor: RECT,
        work: RECT,
        dpi: i32,
    }

    impl LauncherGeometry {
        fn under_pointer(owner: HWND) -> Option<Self> {
            let mut geometry = Self {
                anchor: RECT::default(),
                work: RECT::default(),
                dpi: 96,
            };
            let mut cursor = POINT::default();
            let mut monitor = MONITORINFO {
                cbSize: std::mem::size_of::<MONITORINFO>() as u32,
                ..Default::default()
            };
            unsafe {
                if !IsWindowVisible(owner).as_bool() {
                    return None;
                }
                geometry.dpi = i32::try_from(GetDpiForWindow(owner))
                    .ok()
                    .filter(|dpi| *dpi > 0)
                    .unwrap_or(96);
                GetWindowRect(owner, &mut geometry.anchor).ok()?;
                GetCursorPos(&mut cursor).ok()?;
                let anchor = geometry.anchor;
                if anchor.right - anchor.left > geometry.scale(52)
                    || anchor.bottom - anchor.top > geometry.scale(52)
                    || !(anchor.left..anchor.right).contains(&cursor.x)
                    || !(anchor.top..anchor.bottom).contains(&cursor.y)
                {
                    return None;
                }
                GetMonitorInfoW(
                    MonitorFromWindow(owner, MONITOR_DEFAULTTONEAREST),
                    &mut monitor,
                )
                .ok()
                .ok()?;
            }
            geometry.work = monitor.rcWork;
            Some(geometry)
        }

        fn scale(&self, pixels: i32) -> i32 {
            (pixels * self.dpi + 48) / 96
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;
        use windows::Win32::UI::WindowsAndMessaging::{GetWindowLongPtrW, GWL_EXSTYLE};

        #[test]
        fn native_tooltip_uses_no_activate_and_releases_its_window() {
            let mut tooltip = Tooltip::default();
            let owner = unsafe {
                CreateWindowExW(
                    WS_EX_NOACTIVATE,
                    windows::core::w!("STATIC"),
                    PCWSTR::null(),
                    WS_POPUP,
                    30,
                    30,
                    48,
                    48,
                    None,
                    None,
                    None,
                    None,
                )
            }
            .expect("a test owner window");
            let geometry = LauncherGeometry {
                anchor: RECT {
                    left: 30,
                    top: 30,
                    right: 78,
                    bottom: 78,
                },
                work: RECT {
                    left: 0,
                    top: 0,
                    right: 800,
                    bottom: 600,
                },
                dpi: 96,
            };
            tooltip.show(owner, "Focus: Test task\nDeadline: In 15 minutes", geometry);
            assert_ne!(tooltip.handle, 0);
            let flags = unsafe { GetWindowLongPtrW(hwnd(tooltip.handle), GWL_EXSTYLE) } as u32;
            assert_ne!(flags & WS_EX_NOACTIVATE.0, 0);
            tooltip.hide();
            unsafe { DestroyWindow(owner) }.expect("releases the test owner window");
            assert_eq!(tooltip.handle, 0);
            assert!(tooltip.text.is_empty());
        }

        #[test]
        fn converts_adaptive_pixels_into_a_windows_icon() {
            let rgba = [95, 170, 125, 255].repeat((ICON_SIZE * ICON_SIZE) as usize);
            let icon = make_icon(rgba).expect("valid Windows icon");
            assert!(!icon.0.is_null());
            unsafe { DestroyIcon(icon) }.expect("releases the Windows icon");
        }
    }
}

#[cfg(test)]
mod tests {
    use super::tooltip_position;

    #[test]
    fn places_tooltip_below_with_space_and_above_at_the_bottom_edge() {
        let work = [0, 0, 1920, 1040];
        assert_eq!(
            tooltip_position([100, 60, 148, 108], work, [280, 80], 8),
            (100, 116)
        );
        assert_eq!(
            tooltip_position([1880, 975, 1928, 1023], work, [280, 80], 8),
            (1640, 887)
        );
    }

    #[test]
    fn clamps_to_negative_secondary_monitor_work_area_with_scaled_pixels() {
        let work = [-1920, -40, 0, 1040];
        assert_eq!(
            tooltip_position([-65, 940, 7, 1012], work, [440, 126], 11),
            (-440, 803)
        );
        assert_eq!(
            tooltip_position([-1930, -23, -1858, 49], work, [440, 126], 11),
            (-1920, 60)
        );
    }
}
