import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { DailyTask } from '../models/types';
import { urgencyService } from '../services/urgencyService';
import { progressService } from '../services/progressService';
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
import { TaskWorkflowActions } from './TaskWorkflowActions';
import { Icon } from './Icon';
import { MAX_TODAY_TASKS } from '../services/workflowService';

/**
 * A task in the "Other tasks" list. Collapsed by default; expanding reveals
 * subtasks and the management actions. Keeping actions behind expansion is what
 * lets the list stay scannable.
 */
export const TaskRow = ({ task, triage = false }: { task: DailyTask; triage?: boolean }) => {
  const {
    now,
    toggleTask,
    toggleSubtask,
    deleteTask,
    deleteSubtask,
    addSubtask,
    rescheduleTask,
    state,
    focusTask,
    todayIds,
    moveTask,
    snoozeTask,
  } = useApp();

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [newSubtask, setNewSubtask] = useState('');

  const urgency = urgencyService.effectiveUrgency(task, now);
  const { completed, total } = progressService.subtaskCount(task);
  const progress = progressService.taskProgress(task);
  const overdue = urgency === 'overdue';
  const done = task.status === 'completed';
  const snoozed = (task.snoozedUntil ?? 0) > now;
  const planFull = todayIds.length >= MAX_TODAY_TASKS;
  const linkedGoal = state.longTermGoals.find((goal) => goal.id === task.parentLongTermGoalId);

  return (
    <li className="trow" data-urgency={urgency} data-open={open || undefined} data-done={done || undefined}>
      <div className="trow__main">
        <Check
          checked={done}
          onToggle={() => toggleTask(task.id)}
          label={`${done ? 'Reopen' : 'Complete'} ${task.title}`}
        />

        <button
          type="button"
          className="trow__hit"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
        >
          <span className="trow__primary"><span className="trow__title" title={task.title}>{task.title}</span>
            {linkedGoal && <span className="ui-meta"><Icon name="target" size={13} /> {linkedGoal.title}</span>}
            {triage && <time className="ui-meta">{new Date(task.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</time>}
          </span>
          <span className="trow__meta">
            {focusTask?.id === task.id && <span className="trow__count active-task-marker">In focus</span>}
            {total > 0 && (
              <span className="trow__count">
                {completed}/{total}
              </span>
            )}
            <PriorityTag priority={task.priority} />
            {snoozed && <span className="trow__count">Snoozed</span>}
            {task.repeat && <span className="trow__count"><Icon name="repeat" size={13} /> {task.repeat}</span>}
            {task.deadline && (
              <DueChip
                text={urgencyService.formatTimeRemaining(task.deadline, now)}
                urgency={urgency}
              />
            )}
          </span>
          <Icon name="chevron" size={14} />
        </button>
        {snoozed && <button type="button" className="btn btn--ghost btn--sm" onClick={() => snoozeTask(task.id, true)}>Wake</button>}
        {triage && !done && (
          <button type="button" className="btn btn--ghost btn--sm triage-today" disabled={planFull}
            title={planFull ? 'Today already has three pending tasks' : undefined}
            onClick={() => moveTask(task.id, 'today')}>{planFull ? 'Today full' : 'Add to Today'}</button>
        )}
      </div>

      {total > 0 && !open && (
        <div className="trow__meter">
          <Meter value={progress} />
        </div>
      )}

      {open && (
        <div className="trow__panel">
          {task.description && <p className="trow__notes">{task.description}</p>}

          {total > 0 && (
            <div className="trow__progress">
              <Meter value={progress} />
              <span className="trow__count">{progress}%</span>
            </div>
          )}

          <ul className="sublist">
            {task.subtasks.map((sub) => {
              const subUrgency = urgencyService.calculateUrgency(sub, now);
              return (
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
                      urgency={subUrgency}
                    />
                  )}
                  <button
                    type="button"
                    className="iconbtn iconbtn--sm"
                    onClick={() => deleteSubtask(task.id, sub.id)}
                    aria-label={`Delete ${sub.title}`}
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>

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
              placeholder="Add subtask"
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape' && newSubtask) {
                  e.stopPropagation();
                  setNewSubtask('');
                }
              }}
            />
            <button type="submit" className="btn btn--ghost btn--sm" disabled={!newSubtask.trim()}>
              Add
            </button>
          </form>

          {overdue && (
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

          {!done && <TaskWorkflowActions task={task} />}

          {confirming ? (
            <ConfirmRow
              message="Delete this task and its subtasks?"
              confirmLabel="Delete"
              onConfirm={() => deleteTask(task.id)}
              onCancel={() => setConfirming(false)}
            />
          ) : (
            <div className="trow__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditing(true)}>
                Edit
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setConfirming(true)}
              >
                Delete
              </button>
            </div>
          )}
        </div>
      )}

      {editing && <TaskEditor task={task} onClose={() => setEditing(false)} />}
    </li>
  );
};
