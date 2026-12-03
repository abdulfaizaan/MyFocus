import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { AppSettings, AppState, DEFAULT_SHORTCUTS, Shortcuts } from '../models/types';
import { windowService } from '../services/windowService';
import { notificationService } from '../services/notificationService';
import { persistenceService } from '../services/persistenceService';
import { Modal } from './primitives';
import { Icon } from './Icon';
import { AdaptiveIconSettings } from './AdaptiveIconSettings';
import { version } from '../../package.json';

function downloadFile(content: string, filename: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 500);
}

/**
 * Settings is a flat list of rows, not a dashboard. Each row is one setting with
 * a label, an optional one-line explanation, and a control on the right.
 *
 * Only settings that actually do something are listed. Nothing here is a stub.
 */

const Row = ({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) => (
  <div className="srow">
    <div className="srow__text">
      <span className="srow__label">{label}</span>
      {hint && <span className="srow__hint">{hint}</span>}
    </div>
    <div className="srow__control">{children}</div>
  </div>
);

const Toggle = ({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) => (
  <button
    type="button"
    className="switch"
    data-on={checked || undefined}
    onClick={() => onChange(!checked)}
    role="switch"
    aria-checked={checked}
    aria-label={label}
  >
    <span className="switch__knob" />
  </button>
);

const describeBackup = (backup: AppState) => {
  const counts = [
    [backup.dailyTasks.length, 'task', 'tasks'],
    [backup.longTermGoals.length, 'goal', 'goals'],
    [backup.templates.length, 'template', 'templates'],
  ] as const;
  const summary = counts.map(([count, singular, plural]) => `${count} ${count === 1 ? singular : plural}`);
  return `${summary.join(', ')}, and app settings.`;
};

export const SettingsPage = () => {
  const { state, patchSettings, exportData, restoreData, undoRestore, setShortcut, shortcutError } = useApp();
  const s = state.settings;
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [restorePreview, setRestorePreview] = useState<AppState>();
  const [hasSnapshot, setHasSnapshot] = useState(persistenceService.hasRestoreSnapshot);
  const [recoveryCopy] = useState(persistenceService.recoveryCopy);
  const [recording, setRecording] = useState<keyof Shortcuts>();
  const [shortcutMessage, setShortcutMessage] = useState('');
  const [notificationStatus, setNotificationStatus] = useState<string>();

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void notificationService.status().then(
        (status) => {
          if (active) setNotificationStatus(status === 'available' ? 'Available' : status === 'blocked'
            ? 'Blocked or unavailable' : 'Windows could not confirm delivery. Try sending a test.');
        },
        () => { if (active) setNotificationStatus('Unable to check system permission'); }
      );
    };
    refresh();
    window.addEventListener('focus', refresh);
    return () => { active = false; window.removeEventListener('focus', refresh); };
  }, []);

  const set = <K extends keyof AppSettings>(key: K, value: AppSettings[K]) =>
    patchSettings({ [key]: value } as Partial<AppSettings>);

  const handleExport = () => {
    try {
      downloadFile(exportData(), `my-focus-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
      setMessage({ kind: 'ok', text: 'Backup download requested.' });
    } catch {
      setMessage({ kind: 'err', text: 'Could not create the backup file.' });
    }
  };

  const handleImport = async (file: File) => {
    try {
      setRestorePreview(persistenceService.import(await file.text()));
      setMessage(null);
    } catch (err) {
      setMessage({
        kind: 'err',
        text: err instanceof SyntaxError ? 'This file contains invalid JSON. Choose a MyFocus backup.'
          : err instanceof Error ? err.message : 'That file could not be read.',
      });
    }
  };

  const applyRestore = () => {
    if (!restorePreview) return;
    try {
      restoreData(restorePreview);
      setHasSnapshot(true);
      setMessage({ kind: 'ok', text: 'Backup restored. You can undo this restore.' });
    } catch (error) {
      console.error('Restore failed.', error);
      setMessage({ kind: 'err', text: 'The backup couldn’t be saved. Your current data is still open.' });
    } finally {
      setRestorePreview(undefined);
    }
  };

  const applyUndo = () => {
    try {
      undoRestore();
      setMessage({ kind: 'ok', text: 'Switched to the previous data snapshot.' });
    } catch (error) {
      console.error('Undo restore failed.', error);
      setMessage({ kind: 'err', text: 'Couldn’t restore the previous snapshot.' });
    }
  };

  const testNotification = async () => {
    try {
      await notificationService.requestBrowserPermission();
      if ((await notificationService.status()) === 'blocked') {
        setNotificationStatus('Blocked. Enable My Focus in system notification settings.');
        return;
      }
      await notificationService.deliver({
        key: 'test', settles: [], taskId: '', deadline: 0, title: 'My Focus', body: 'Deadline reminders are ready.',
      }, s.notificationSound, true);
      setNotificationStatus('Test notification sent.');
    } catch (error) {
      console.error('Test notification failed.', error);
      setNotificationStatus('Windows couldn’t show the test. Check notification settings and the installed app.');
    }
  };

  const recordShortcut = async (event: React.KeyboardEvent, kind: keyof Shortcuts) => {
    if (event.key === 'Tab') { setRecording(undefined); return; }
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') { setRecording(undefined); return; }
    if (['Control', 'Alt', 'Shift', 'Meta'].includes(event.key)) return;
    const key = event.code.startsWith('Key') ? event.code.slice(3)
      : event.code.startsWith('Digit') ? event.code.slice(5)
      : /^(F([1-9]|1[0-2])|Space)$/.test(event.code) ? event.code : undefined;
    if (!key || !(event.ctrlKey || event.altKey || event.metaKey || event.shiftKey)) {
      setShortcutMessage('Use a letter, number, function key, or Space with at least one modifier.');
      return;
    }
    const shortcut = [event.ctrlKey && 'Ctrl', event.altKey && 'Alt', event.shiftKey && 'Shift', event.metaKey && 'Super', key]
      .filter(Boolean).join('+');
    setRecording(undefined);
    await updateShortcut(kind, shortcut);
  };

  async function updateShortcut(kind: keyof Shortcuts, shortcut: string) {
    try {
      await setShortcut(kind, shortcut);
      setShortcutMessage('Shortcut updated.');
    } catch (error) {
      console.error('Shortcut registration failed.', error);
      setShortcutMessage('Windows couldn’t register ' + shortcut + '. Try a different combination.');
    }
  }

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <h1 className="page__title">Settings</h1>
          <p className="page__sub">
            {windowService.isTauri() ? 'Desktop' : 'Browser preview — desktop options inactive'}
          </p>
        </div>
      </header>

      <section className="sgroup">
        <h2 className="sgroup__title">Appearance</h2>
        <Row label="Theme" hint="System follows Windows appearance">
          <div className="view-filters theme-picker" aria-label="Theme">
            {(['system', 'light', 'dark'] as const).map((theme) => (
              <button type="button" className="btn btn--ghost btn--sm" key={theme}
                aria-pressed={s.theme === theme} onClick={() => set('theme', theme)}>
                <span className="theme-chip" data-swatch={theme} />
                {theme === 'system' ? 'System' : theme === 'light' ? 'Light' : 'Dark'}
              </button>
            ))}
          </div>
        </Row>
        <Row label="Reduce motion" hint="Windows reduced-motion settings also apply">
          <Toggle checked={s.reduceMotion} onChange={(value) => set('reduceMotion', value)} label="Reduce motion" />
        </Row>
        <AdaptiveIconSettings prefs={s.adaptiveIcon} onChange={(value) => set('adaptiveIcon', value)} />
      </section>

      <section className="sgroup">
        <h2 className="sgroup__title">Widget</h2>
        <Row label="Default presentation" hint="Choose what opens from the launcher">
          <select className="input input--sm" aria-label="Default widget presentation" value={s.widgetDefault}
            onChange={(event) => set('widgetDefault', event.target.value as AppSettings['widgetDefault'])}>
            <option value="compact">Compact</option><option value="expanded">Expanded</option>
          </select>
        </Row>
        <Row label="Automatic Deep Focus" hint="Show the timer when a session begins">
          <Toggle checked={s.autoDeepFocus} onChange={(value) => set('autoDeepFocus', value)} label="Automatic Deep Focus" />
        </Row>
        <Row label="Always on top" hint="Keep the widget above other windows">
          <Toggle
            checked={s.alwaysOnTop}
            onChange={(v) => set('alwaysOnTop', v)}
            label="Always on top"
          />
        </Row>
        <Row label="Opacity" hint={`${Math.round(s.widgetOpacity * 100)}%`}>
          <input
            type="range"
            className="range"
            min={0.5}
            max={1}
            step={0.05}
            value={s.widgetOpacity}
            onChange={(e) => set('widgetOpacity', Number(e.target.value))}
            aria-label="Widget opacity"
          />
        </Row>
        <Row label="Start with Windows" hint="Launch to the tray on sign-in">
          <Toggle
            checked={s.startWithWindows}
            onChange={(v) => set('startWithWindows', v)}
            label="Start with Windows"
          />
        </Row>
      </section>

      <section className="sgroup">
        <h2 className="sgroup__title">Shortcuts</h2>
        {(['toggle', 'capture'] as const).map((kind) => (
          <Row key={kind} label={kind === 'toggle' ? 'Show or hide the widget' : 'Quick capture'}>
            <button type="button" className="btn btn--ghost btn--sm" disabled={!windowService.isTauri()}
              onClick={() => { setShortcutMessage(''); setRecording(kind); }}
              onBlur={() => setRecording(undefined)}
              onKeyDown={(event) => { if (recording === kind) void recordShortcut(event, kind); }}>
              {recording === kind ? 'Press shortcut · Esc cancels' : s.shortcuts[kind]}
            </button>
            {s.shortcuts[kind] !== DEFAULT_SHORTCUTS[kind] && (
              <button type="button" className="btn btn--ghost btn--sm" disabled={!windowService.isTauri()}
                onClick={() => void updateShortcut(kind, DEFAULT_SHORTCUTS[kind])}>Restore default</button>
            )}
          </Row>
        ))}
        {(shortcutMessage || shortcutError) && <p className="snote" role="status">{shortcutMessage || shortcutError}</p>}
      </section>

      <section className="sgroup">
        <h2 className="sgroup__title">Notifications</h2>
        <Row
          label="Deadline notifications"
          hint="First warning, final hour, and overdue"
        >
          <Toggle
            checked={s.notificationsEnabled}
            onChange={(v) => set('notificationsEnabled', v)}
            label="Deadline notifications"
          />
        </Row>
        <Row label="Final-hour reminders">
          <Toggle checked={s.finalHourReminders} onChange={(value) => set('finalHourReminders', value)} label="Final-hour reminders" />
        </Row>
        <Row label="Overdue reminders">
          <Toggle checked={s.overdueReminders} onChange={(value) => set('overdueReminders', value)} label="Overdue reminders" />
        </Row>
        <Row label="First warning" hint="Hours before the deadline">
          <input
            type="number"
            className="input input--sm input--num"
            min={1}
            max={48}
            value={s.deadlineWarningHours}
            onChange={(e) =>
              set(
                'deadlineWarningHours',
                Math.min(48, Math.max(1, Math.round(Number(e.target.value) || 6)))
              )
            }
            disabled={!s.notificationsEnabled}
            aria-label="First warning, hours before deadline"
          />
        </Row>
        <Row label="Sound">
          <Toggle
            checked={s.notificationSound}
            onChange={(v) => set('notificationSound', v)}
            label="Notification sound"
          />
        </Row>
        <Row label="System delivery" hint={notificationStatus ?? 'Checking system permission…'}>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => void testNotification()}>Send test</button>
        </Row>
      </section>

      <section className="sgroup">
        <h2 className="sgroup__title">Data</h2>
        <Row label="Local storage" hint="Tasks, goals, and preferences stay on this device.">
          <Icon name="shield" size={18} />
        </Row>
        <Row label="Backup" hint="Export everything as a JSON file">
          <button type="button" className="btn btn--ghost btn--sm" onClick={handleExport}>
            Export
          </button>
        </Row>
        <Row label="Restore" hint="Preview a backup before replacing your current data">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => fileRef.current?.click()}
          >
            Import
          </button>
        </Row>
        {hasSnapshot && (
          <Row label="Previous snapshot" hint="Return to your data from before the last restore">
            <button type="button" className="btn btn--ghost btn--sm" onClick={applyUndo}>Undo restore</button>
          </Row>
        )}
        {recoveryCopy && (
          <Row label="Recovery copy" hint="An earlier state could not be opened. Its original contents were kept for recovery.">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() =>
              downloadFile(recoveryCopy, 'myfocus-recovery.txt', 'text/plain')}>Download copy</button>
          </Row>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void handleImport(file);
            e.target.value = '';
          }}
        />
        {message && (
          <p className="snote" data-kind={message.kind} role="status">
            {message.text}
          </p>
        )}
      </section>
      <section className="sgroup">
        <h2 className="sgroup__title">About</h2>
        <Row label="MyFocus" hint="Less planning. More doing."><span className="ui-meta">Version {version} · MIT license</span></Row>
      </section>
      {restorePreview && (
        <Modal title="Preview backup" onClose={() => setRestorePreview(undefined)}>
          <p className="restore-summary">{describeBackup(restorePreview)}</p>
          <p className="restore-summary">Restoring replaces your current data. A local snapshot lets you undo it.</p>
          <footer className="form__actions">
            <button type="button" className="btn btn--ghost" onClick={() => setRestorePreview(undefined)}>Cancel</button>
            <button type="button" className="btn btn--primary" onClick={applyRestore}>Restore backup</button>
          </footer>
        </Modal>
      )}
    </div>
  );
};
