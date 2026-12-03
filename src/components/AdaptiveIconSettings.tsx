import { useState } from 'react';
import { useAdaptiveCue, useAdaptiveIcon } from '../context/AdaptiveIconContext';
import { AdaptiveIconAppearance, AdaptiveIconPreferences, DeadlineWarningWindow } from '../models/types';
import { AliveKind, ALIVE_LABELS, DEADLINE_WINDOWS, DEFAULT_ADAPTIVE_ICON, previewAliveIcon } from '../services/adaptiveIconService';
import { AdaptiveIcon } from './AdaptiveIcon';

const OPTIONS = [
  ['enabled', 'Enable adaptive icons'], ['colors', 'Adaptive colors'], ['deadlineRing', 'Deadline ring'],
  ['sessionRing', 'Focus and break ring'], ['animations', 'Icon animations'], ['breakAnimation', 'Breathe during breaks'],
  ['tray', 'Adaptive tray icon'], ['hover', 'Launcher hover preview'],
] as const;

export function AdaptiveIconSettings({ prefs, onChange }: { prefs: AdaptiveIconPreferences; onChange: (next: AdaptiveIconPreferences) => void }) {
  const { reduceMotion } = useAdaptiveIcon();
  const [example, setExample] = useState<AliveKind>('normal');
  const [simulatedMinutes, setSimulatedMinutes] = useState<number>();
  const { visual, minutes, deadlineLabel } = previewAliveIcon(example, prefs, reduceMotion, simulatedMinutes);
  const cue = useAdaptiveCue(visual);
  const set = <K extends keyof AdaptiveIconPreferences>(key: K, value: AdaptiveIconPreferences[K]) => {
    onChange({ ...prefs, [key]: value });
  };
  return (
    <section className="alive-studio" aria-labelledby="alive-heading">
      <div className="alive-studio__header">
        <h3 id="alive-heading">Adaptive Icon</h3>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => onChange({ ...DEFAULT_ADAPTIVE_ICON })}>Restore default preferences</button>
      </div>
      <div className="alive-studio__grid">
        <div className="alive-studio__preferences">
          <label className="alive-field">
            <span>Icon appearance</span>
            <select className="input input--sm" value={prefs.appearance}
              onChange={(event) => set('appearance', event.currentTarget.value as AdaptiveIconAppearance)}>
              <option value="professional">Professional</option>
              <option value="companion">Companion</option>
              <option value="static">Static</option>
            </select>
          </label>
          {OPTIONS.map(([key, label]) => (
            <label className="alive-switch" key={key}>
              <input type="checkbox" checked={prefs[key]} onChange={(event) => set(key, event.currentTarget.checked)} />
              <span>{label}</span>
            </label>
          ))}
          <label className="alive-field">
            <span>Deadline warning window</span>
            <select className="input input--sm" value={prefs.warningWindow} onChange={(event) => {
              const next = event.currentTarget.value;
              set('warningWindow', next === 'automatic' ? next : Number(next) as DeadlineWarningWindow);
            }}>
              {DEADLINE_WINDOWS.map((value) => <option key={value} value={value}>{value === 'automatic' ? 'Automatic' : `${value} ${value === 1 ? 'hour' : 'hours'}`}</option>)}
            </select>
          </label>
        </div>
        <div className="alive-studio__preview">
          <label className="alive-field">
            <span>Preview state</span>
            <select className="input input--sm" value={simulatedMinutes === undefined ? example : 'simulation'} onChange={(event) => {
              const value = event.currentTarget.value;
              if (value === 'simulation') return;
              setExample(value as AliveKind);
              setSimulatedMinutes(undefined);
            }}>
              {simulatedMinutes !== undefined && <option value="simulation">Simulated deadline</option>}
              {Object.entries(ALIVE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          <div className="alive-studio__sample">
            <div className="alive-studio__tile">
              <AdaptiveIcon visual={visual} size={44} ring cue={cue} decorative />
            </div>
            <output aria-live="polite">{visual.label}</output>
          </div>
          <label className="alive-field">
            <span>Simulated deadline</span>
            <input type="range" className="range" min={-60} max={4380} step={5} value={minutes}
              aria-valuetext={deadlineLabel ?? 'Move to simulate a deadline'}
              onChange={(event) => setSimulatedMinutes(Number(event.currentTarget.value))} />
          </label>
          <p className="ui-meta">{deadlineLabel ?? 'Move the slider to preview time running out.'}</p>
        </div>
      </div>
    </section>
  );
}
