import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { DailyTask } from '../models/types';
import { urgencyService } from '../services/urgencyService';
import { progressService } from '../services/progressService';
import { FocusSessionPanel, NextStep } from './FocusSessionPanel';
import { Icon } from './Icon';
import { TaskWorkflowActions } from './TaskWorkflowActions';
import {
  Check,
  ConfirmRow,
  DueChip,
  Meter,
  PriorityTag,
  RESCHEDULE_PRESETS,
  resolvePreset,
} from './primitives';
import { TaskEditor } from './TaskEditor';

/**
 * The dominant element of the Daily page: the one task the ranking chose.
 * It also states *why* it was chosen, so the ranking is never a black box.
 */
export const FocusCard = ({ task }: { task: DailyTask }) => {
  const { now, state, focusReason, toggleTask, toggleSubtask, addSubtask, rescheduleTask, deleteTask } = useApp();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [newSubtask, setNewSubtask] = useState('');

  const urgency = urgencyService.effectiveUrgency(task, now);
  const { completed, total } = progressService.subtaskCount(task);
  const progress = progressService.taskProgress(task);
  const goal = state.longTermGoals.find((item) => item.id === task.parentLongTermGoalId);
  const selection = state.focusSession?.taskId === task.id && state.focusSession.phase === 'focus'
    ? 'Session focus' : state.manualFocusTaskId === task.id ? 'Pinned focus' : 'Recommended focus';

  return (
    <article className="focus" data-urgency={urgency}>
      <header className="focus__head">
        <span className="focus__eyebrow">
          <span className="urgency-dot" aria-hidden="true" />
          {selection}
        </span>
        <span className="focus__reason">{focusReason}</span>
      </header>

      <h2 className="focus__title">{task.title}</h2>

      <div className="focus__meta">
        {task.deadline ? (
          <DueChip
            text={urgencyService.formatDeadlineSentence(task.deadline, now)}
            urgency={urgency}
          />
        ) : (
          <span className="due" data-urgency="normal">
            No deadline
          </span>
        )}
        <PriorityTag priority={task.priority} />
        {goal && <span className="ui-meta"><Icon name="target" size={14} /> {goal.title}</span>}
      </div>

      {task.description && <p className="focus__notes">{task.description}</p>}

      {total > 0 && (
        <div className="focus__progress">
          <Meter value={progress} large />
          <span className="focus__progress-text">
            {completed} of {total} subtasks · {progress}%
          </span>
        </div>
      )}
      <NextStep task={task} />
      <div className="focus-primary">
        <FocusSessionPanel />
        <button type="button" className="btn btn--ghost" onClick={() => toggleTask(task.id)}><Icon name="check" /> Complete task</button>
      </div>
      <details className="focus-disclosure">
        <summary>Task details and actions</summary>

      {total > 0 && (
        <ul className="sublist sublist--focus">
          {task.subtasks.map((sub) => (
            <li key={sub.id} className="subrow" data-done={sub.status === 'completed' || undefined}>
              <Check
                checked={sub.status === 'completed'}
                onToggle={() => toggleSubtask(task.id, sub.id)}
                label={`Toggle ${sub.title}`}
              />
              <span className="subrow__title">{sub.title}</span>
              {sub.deadline && sub.status === 'pending' && (
                <DueChip
                  text={urgencyService.formatTimeRemaining(sub.deadline, now)}
                  urgency={urgencyService.calculateUrgency(sub, now)}
                />
              )}
            </li>
          ))}
        </ul>
      )}

      <form
        className="subadd"
        onSubmit={(e) => {
          e.preventDefault();
          addSubtask(task.id, newSubtask);
          setNewSubtask('');
        }}
      >
        <input
          className="input input--sm"
          placeholder="Break this down"
          value={newSubtask}
          onChange={(e) => setNewSubtask(e.target.value)}
        />
        <button type="submit" className="btn btn--ghost btn--sm" disabled={!newSubtask.trim()}>
          Add
        </button>
      </form>

      {urgency === 'overdue' && (
        <div className="reschedule">
          <span className="reschedule__label">Reschedule</span>
          {RESCHEDULE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => rescheduleTask(task.id, resolvePreset(preset.ms, now))}
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      <TaskWorkflowActions task={task} />

      {confirming ? (
        <ConfirmRow
          message="Delete this task and its subtasks?"
          confirmLabel="Delete"
          onConfirm={() => deleteTask(task.id)}
          onCancel={() => setConfirming(false)}
        />
      ) : (
        <footer className="focus__foot">
          <button type="button" className="btn btn--ghost" onClick={() => setEditing(true)}>
            Edit
          </button>
          <button
            type="button"
            className="btn btn--ghost focus__foot-end"
            onClick={() => setConfirming(true)}
          >
            Delete
          </button>
        </footer>
      )}
      </details>

      {editing && <TaskEditor task={task} onClose={() => setEditing(false)} />}
    </article>
  );
};
