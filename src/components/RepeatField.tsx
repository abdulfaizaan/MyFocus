import { RepeatCadence } from '../models/types';

export function RepeatField({ value, onChange }: { value?: RepeatCadence; onChange: (cadence?: RepeatCadence) => void }) {
  return (
    <label className="field">
      <span className="field__label">Repeat after completion</span>
      <select className="input" value={value ?? ''} onChange={(event) => onChange((event.target.value || undefined) as RepeatCadence | undefined)}>
        <option value="">Never</option>
        <option value="daily">Daily</option>
        <option value="weekdays">Weekdays</option>
        <option value="weekly">Weekly</option>
      </select>
    </label>
  );
}
