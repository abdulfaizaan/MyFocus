import { useApp } from '../context/AppContext';
import { DailyTask } from '../models/types';
import { MAX_TODAY_TASKS } from '../services/workflowService';

export function TaskWorkflowActions({ task }: { task: DailyTask }) {
  const { state, now, planning, todayIds, moveTask, focusOn, snoozeTask, saveTemplate } = useApp();
  const pinned = state.manualFocusTaskId === task.id;
  const today = todayIds.includes(task.id);
  const snoozed = (task.snoozedUntil ?? 0) > now;
  const templateSaved = state.templates.some((item) => item.title === task.title
    && item.subtasks.length === task.subtasks.length
    && item.subtasks.every((title, index) => title === task.subtasks[index].title));
  return (
    <div className="workflow-actions">
      <button type="button" className="btn btn--ghost btn--sm" onClick={() => focusOn(pinned ? undefined : task.id)}>
        {pinned ? 'Use automatic focus' : 'Focus on this'}
      </button>
      {today ? (
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => moveTask(task.id, 'later')}>Move to Later</button>
      ) : (
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => moveTask(task.id, 'today')}
          disabled={todayIds.length >= MAX_TODAY_TASKS}
          title={todayIds.length >= MAX_TODAY_TASKS ? 'Today already has three tasks' : undefined}>Add to Today</button>
      )}
      {task.bucket !== 'later' && !today && (task.bucket === 'inbox' || !planning) && (
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => moveTask(task.id, 'later')}>Move to Later</button>
      )}
      <button type="button" className="btn btn--ghost btn--sm" onClick={() => snoozeTask(task.id, snoozed)}>
        {snoozed ? 'Wake task' : 'Snooze until tomorrow'}
      </button>
      {task.subtasks.length > 0 && (
        <button type="button" className="btn btn--ghost btn--sm" disabled={templateSaved} onClick={() => saveTemplate(task)}>
          {templateSaved ? 'Template saved' : 'Save as template'}
        </button>
      )}
    </div>
  );
}
