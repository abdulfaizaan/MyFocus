import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { DailyTask } from '../models/types';
import { remainingSessionMs, SESSION_PRESETS } from '../services/presentationService';
import { MINUTE_MS } from '../services/workflowService';
import { Icon } from './Icon';
import { Check } from './primitives';

function remainingLabel(milliseconds: number): string {
  const seconds = Math.ceil(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function NextStep({ task }: { task: DailyTask }) {
  const { toggleSubtask } = useApp();
  const subtask = task.subtasks.find((step) => step.status === 'pending');
  if (!subtask) return null;
  return (
    <div className="next-step" key={subtask.id}>
      <Check label={'Complete ' + subtask.title} checked={false} onToggle={() => toggleSubtask(task.id, subtask.id)} />
      <div><span className="ui-meta">Next step</span><p>{subtask.title}</p></div>
    </div>
  );
}

export function FocusSessionPanel({ variant = 'inline' }: { variant?: 'inline' | 'compact' | 'deep' }) {
  const {
    state, focusTask, startSession, endSession, toggleSessionPause, toggleTask, setWidgetPresentation, setViewMode,
  } = useApp();
  const session = state.focusSession;
  const task = session ? state.dailyTasks.find((item) => item.id === session.taskId) : focusTask;
  const [clock, setClock] = useState(Date.now);
  const [duration, setDuration] = useState('25');

  useEffect(() => {
    if (!session) return;
    const update = () => setClock(Date.now());
    update();
    if (session.pausedRemainingMs !== undefined || session.endsAt <= Date.now()) return;
    const timer = window.setInterval(() => {
      update();
      if (session.endsAt <= Date.now()) window.clearInterval(timer);
    }, 1000);
    const wake = () => { if (!document.hidden) update(); };
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', wake);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [session]);

  const showDeep = () => {
    setWidgetPresentation('deep');
    setViewMode('widget');
  };

  if (!session) {
    if (!task) return null;
    if (variant === 'compact') {
      return <button className="btn btn--primary btn--sm" onClick={() => startSession(task.id, 25)}><Icon name="play" /> Start focus</button>;
    }
    return (
      <div className="session-picker">
        {variant === 'deep' && <p className="ui-meta">Session duration</p>}
        <div className="session-actions">
          <button type="button" className="btn btn--primary btn--sm" onClick={() => startSession(task.id, 25)}>
            <Icon name="play" /> Focus for 25 min
          </button>
          {variant === 'inline' && (
            <button type="button" className="btn btn--ghost btn--sm" onClick={showDeep}>Deep Focus</button>
          )}
        </div>
        <details className="session-duration" open={variant === 'deep' || undefined}>
          <summary>Choose duration</summary>
          <div className="duration-options" aria-label="Session duration presets">
            {SESSION_PRESETS.map((minutes) => (
              <button type="button" key={minutes} className="btn btn--ghost btn--sm" onClick={() => startSession(task.id, minutes)}>{minutes} min</button>
            ))}
          </div>
          <form className="session-actions" onSubmit={(event) => {
            event.preventDefault();
            startSession(task.id, Number(duration));
          }}>
            <label className="ui-meta" htmlFor="session-custom-minutes">Custom minutes</label>
            <input id="session-custom-minutes" className="input input--sm input--num" type="number" min="1" max="180"
              value={duration} onChange={(event) => setDuration(event.target.value)} required />
            <button className="btn btn--ghost btn--sm">Start</button>
          </form>
        </details>
      </div>
    );
  }

  const remaining = remainingSessionMs(session, clock);
  const paused = session.pausedRemainingMs !== undefined;
  const isBreak = session.phase === 'break';
  const done = remaining === 0;
  const canResume = task?.status === 'pending';
  const phase = done ? (isBreak ? 'Break finished' : 'Session finished')
    : paused ? 'Paused' : isBreak ? 'On a break' : 'Focus session';
  const timer = remainingLabel(remaining);

  if (variant === 'compact') {
    return (
      <button type="button" className="btn btn--ghost btn--sm compact-timer" onClick={showDeep}
        aria-label={phase + ', open Deep Focus'}>
        <Icon name={paused ? 'pause' : 'clock'} /> <span>{done ? phase : timer}</span>
      </button>
    );
  }

  return (
    <section className={variant === 'deep' ? 'deep-session' : 'session-panel'} aria-label="Focus session">
      {variant === 'deep' ? (
        <div className="timer-dial">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle className="timer-track" cx="60" cy="60" r="54" />
            <circle className="timer-arc" cx="60" cy="60" r="54" pathLength="100"
              strokeDasharray={`${(remaining / (session.minutes * MINUTE_MS)) * 100} 100`} />
          </svg>
          <div><strong role="timer" aria-label={timer + ' remaining'}>{timer}</strong><span aria-live="polite">{phase}</span></div>
        </div>
      ) : (
        <div className="session-heading">
          <span aria-live="polite">{phase}</span>
          <strong role="timer" aria-label={timer + ' remaining'}>{timer}</strong>
        </div>
      )}
      {variant === 'deep' && !isBreak && !done && task && <NextStep task={task} />}
      <div className="session-actions">
        {!done && <button type="button" className="btn btn--ghost btn--sm" onClick={toggleSessionPause}>
          <Icon name={paused ? 'play' : 'pause'} /> {paused ? 'Resume' : 'Pause'}
        </button>}
        {canResume && (done || isBreak) && (
          <button type="button" className="btn btn--primary btn--sm" onClick={() => startSession(task.id, session.workMinutes ?? 25)}>Continue</button>
        )}
        {!isBreak && done && canResume && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => startSession(task.id, 5, 'break')}>Take a break</button>
        )}
        {done && canResume && (
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => toggleTask(task.id)}>Complete task</button>
        )}
        {variant === 'inline' && <button type="button" className="btn btn--ghost btn--sm" onClick={showDeep}>Deep Focus</button>}
        <button type="button" className="linkbtn" onClick={endSession}>{done ? 'Dismiss timer' : 'End timer'}</button>
      </div>
    </section>
  );
}
