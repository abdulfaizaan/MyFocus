import { Shortcuts, ViewMode, WidgetPresentation } from '../models/types';

/**
 * Thin wrapper around the native window commands defined in src-tauri/src/main.rs.
 *
 * Every call is a no-op in a plain browser (`npm run dev` without Tauri) so the
 * UI can be developed and inspected without the native shell.
 */

export const isTauri = () =>
  typeof window !== 'undefined' &&
  ('__TAURI_IPC__' in window || '__TAURI__' in window);

/** Widget geometry. Width is fixed; height is driven by measured content. */
export const LOGO_SIZE = 48;
const WIDGET_HEIGHT = { compact: 112, expanded: 152, deep: 242 };
const WIDGET_MAX_HEIGHT = 470;

let measuredWidget: { presentation: WidgetPresentation; height: number } | undefined;
let layoutRequest = 0;
let activeWidget: WidgetPresentation | undefined;
let windowQueue = Promise.resolve();

function scheduleWindow(action: () => Promise<void>): Promise<void> {
  const result = windowQueue.then(action);
  windowQueue = result.catch(() => {});
  return result;
}

async function invokeWindow(cmd: string, args?: Record<string, unknown>): Promise<void> {
  if (!isTauri()) return;
  const { invoke } = await import('@tauri-apps/api/tauri');
  await invoke(cmd, args);
}

async function call(cmd: string, args?: Record<string, unknown>): Promise<void> {
  if (!isTauri()) return;
  try {
    await invokeWindow(cmd, args);
  } catch (err) {
    console.error(`window command "${cmd}" failed`, err);
  }
}

export const windowService = {
  isTauri,

  async setAdaptiveIcon(surface: 'tray' | 'overlay', pixels: number[] | null, description: string): Promise<void> {
    await scheduleWindow(() => call('set_adaptive_icon', { surface, pixels, description }));
  },

  async setLauncherTooltip(text?: string): Promise<void> {
    await scheduleWindow(() => call('set_launcher_tooltip', { text: text ?? null }));
  },

  async beginCapture(mode: ViewMode, alwaysOnTop: boolean): Promise<void> {
    if (!isTauri()) return;
    await scheduleWindow(() => invokeWindow('begin_capture', { mode, alwaysOnTop }));
  },

  async endCapture(showWidget: boolean, alwaysOnTop: boolean): Promise<void> {
    await scheduleWindow(() => call('end_capture', { showWidget, alwaysOnTop }));
  },

  async configureShortcut(kind: keyof Shortcuts, accelerator: string): Promise<void> {
    if (!isTauri()) return;
    const { invoke } = await import('@tauri-apps/api/tauri');
    await invoke('configure_shortcut', { kind, accelerator });
  },

  async show(): Promise<void> {
    await call('show_management');
  },

  /** Switch to the tiny logo (collapsed) mode — 48×48 frameless square. */
  async applyLogoMode(alwaysOnTop: boolean): Promise<void> {
    activeWidget = undefined;
    const request = ++layoutRequest;
    await scheduleWindow(async () => {
      if (request === layoutRequest) await invokeWindow('enter_logo_mode', { alwaysOnTop });
    });
  },

  /** Switch the OS window between the small frameless widget and the full app. */
  async applyViewMode(mode: ViewMode, alwaysOnTop: boolean, presentation: WidgetPresentation): Promise<void> {
    activeWidget = mode === 'widget' ? presentation : undefined;
    const request = ++layoutRequest;
    await scheduleWindow(async () => {
      if (request !== layoutRequest) return;
      if (mode === 'widget') {
        const height = measuredWidget?.presentation === presentation ? measuredWidget.height : WIDGET_HEIGHT[presentation];
        await invokeWindow('enter_widget_mode', { alwaysOnTop, presentation, height });
      } else {
        await invokeWindow('enter_app_mode');
      }
    });
  },

  /**
   * Resize the widget window to exactly fit its content, so it never shows
   * empty space and never grows beyond a glanceable size.
   */
  async fitWidgetHeight(presentation: WidgetPresentation, contentHeight: number): Promise<void> {
    const height = Math.round(
      Math.min(WIDGET_MAX_HEIGHT, Math.max(WIDGET_HEIGHT[presentation], contentHeight))
    );
    if (measuredWidget?.presentation === presentation && measuredWidget.height === height) return;
    measuredWidget = { presentation, height };
    if (activeWidget !== presentation) return;
    const request = layoutRequest;
    await scheduleWindow(async () => {
      if (request === layoutRequest && measuredWidget?.presentation === presentation && measuredWidget.height === height) {
        await call('resize_widget', { presentation, height });
      }
    });
  },

  async setAutostart(value: boolean): Promise<void> {
    await invokeWindow('set_autostart', { enable: value });
  },

  /** Drag the frameless widget by its header. */
  async startDragging(): Promise<void> {
    if (!isTauri()) return;
    try {
      const { appWindow } = await import('@tauri-apps/api/window');
      await appWindow.startDragging();
    } catch (err) {
      console.error('startDragging failed', err);
    }
  },

  async hide(): Promise<void> {
    if (!isTauri()) return;
    try {
      const { appWindow } = await import('@tauri-apps/api/window');
      await appWindow.hide();
    } catch (err) {
      console.error('hide failed', err);
    }
  },

  async watchPosition(): Promise<() => void> {
    if (!isTauri()) return () => {};
    const { appWindow } = await import('@tauri-apps/api/window');
    let timer: number | undefined;
    const unlisten = await appWindow.onMoved(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void call('remember_widget_position'), 220);
    });
    return () => {
      window.clearTimeout(timer);
      unlisten();
    };
  },

  /** Listen for when the window loses native OS focus. */
  async onBlur(handler: () => void): Promise<() => void> {
    if (!isTauri()) return () => {};
    try {
      const { appWindow } = await import('@tauri-apps/api/window');
      return await appWindow.onFocusChanged(({ payload: focused }) => {
        if (!focused) handler();
      });
    } catch (err) {
      console.error('onBlur failed', err);
      return () => {};
    }
  },

  /** Listen for tray / global-shortcut events emitted by the Rust side. */
  async listen<T = void>(event: string, handler: (payload: T) => void): Promise<() => void> {
    if (!isTauri()) return () => {};
    try {
      const { listen } = await import('@tauri-apps/api/event');
      return await listen<T>(event, ({ payload }) => handler(payload));
    } catch (err) {
      console.error(`listen("${event}") failed`, err);
      return () => {};
    }
  },
};
