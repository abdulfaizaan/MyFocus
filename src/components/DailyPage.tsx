import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { NavSection } from '../models/types';
import { currentPlan, MAX_TODAY_TASKS } from '../services/workflowService';
import { urgencyService } from '../services/urgencyService';
import { FocusCard } from './FocusCard';
import { FocusSessionPanel } from './FocusSessionPanel';
import { Icon } from './Icon';
import { DueChip, RESCHEDULE_PRESETS, resolvePreset } from './primitives';
import { EmptyState, TaskQueue } from './TaskCollections';
import { TaskRow } from './TaskRow';

export function DailyPage({ onAdd, navigate }: { onAdd: () => void; navigate: (section: NavSection) => void }) {
  const {
    state, now, focusTask, urgentTasks, otherTasks, inboxTasks, laterTasks, completedTasks, archivedTasks,
    planning, todayIds, focusOn, planToday, addTask, removeTemplate, openCapture, rescheduleTask,
  } = useApp();
  const [templateName, setTemplateName] = useState('');
  const localPlan = currentPlan(state.todayPlan, now);
  const tasks = planning ? (localPlan?.taskIds ?? []).map((id) => state.dailyTasks.find((item) => item.id === id))
    .filter((item): item is NonNullable<typeof item> => !!item) : otherTasks;
  const later = [...laterTasks].filter((task) => task.id !== focusTask?.id)
    .sort((a, b) => (a.deadline ?? Infinity) - (b.deadline ?? Infinity) || a.createdAt - b.createdAt);

  return (
    <div className="page daily-workspace">
      <header className="page__head">
        <div>
          <p className="page-date">{new Date(now).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h1 className="page__title">Your focus today</h1>
        </div>
        <div className="workflow-actions">
          <button type="button" className="btn btn--ghost" onClick={onAdd}>New task</button>
          <button type="button" className="btn btn--primary" onClick={openCapture}>
            <Icon name="plus" /> Quick capture <kbd className="kbd kbd--action">{state.settings.shortcuts.capture}</kbd>
          </button>
        </div>
      </header>

      {focusTask ? <FocusCard key={focusTask.id} task={focusTask} /> : (
        <EmptyState title={planning && tasks.some((task) => task.status === 'completed') ? 'Today’s plan is clear' : 'Nothing in focus'}
          detail={planning ? 'Add another task from Inbox or Later when you’re ready.' : 'Capture a task or choose an item from your queues.'}
          action={<><button type="button" className="btn btn--ghost btn--sm" onClick={() => navigate('inbox')}>Review Inbox</button><FocusSessionPanel /></>} />
      )}

      {urgentTasks.length > 0 && (
        <section className="section urgent-section" aria-label="Urgent outside Today">
          <div className="section__head"><h2 className="section__title">Urgent outside Today</h2><span className="section__count">{urgentTasks.length}</span></div>
          {urgentTasks.map((task) => {
            const urgency = urgencyService.effectiveUrgency(task, now);
            return (
              <article className="urgent-alert" key={task.id}>
                <div><strong>{task.title}</strong><p><DueChip urgency={urgency} text={task.deadline
                  ? urgencyService.formatDeadlineSentence(task.deadline, now) : 'Urgent subtask'} /></p></div>
                <div className="workflow-actions">
                  {urgency === 'overdue' && RESCHEDULE_PRESETS.map((preset) => (
                    <button className="btn btn--ghost btn--sm" key={preset.label} type="button"
                      onClick={() => rescheduleTask(task.id, resolvePreset(preset.ms, now))}>{preset.label}</button>
                  ))}
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => focusOn(task.id)}>Focus on this</button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      <section className="section today-section">
        <div className="section__head">
          <h2 className="section__title">{planning ? 'Today’s plan' : 'Ready to plan'}</h2>
          {planning ? <span className="section__count">{todayIds.length} / {MAX_TODAY_TASKS} pending</span>
            : <button type="button" className="btn btn--ghost btn--sm" onClick={planToday}>Plan up to three</button>}
        </div>
        {tasks.length > 0 ? <ul className="tlist workspace-list">
          {tasks.map((task) => <TaskRow key={task.id} task={task} />)}
        </ul> : <p className="section__empty">Expand a task and choose Add to Today.</p>}
      </section>
      <div className="queue-shortcuts">
        <button className="queue-shortcut" type="button" onClick={() => navigate('inbox')}>
          <Icon name="inbox" /><span><strong>Inbox · {inboxTasks.length}</strong><small>{inboxTasks[0]?.title ?? 'Ready for new captures'}</small></span><Icon name="chevron" />
        </button>
        <button className="queue-shortcut" type="button" onClick={() => navigate('history')}>
          <Icon name="history" /><span><strong>History · {completedTasks.length + archivedTasks.length}</strong><small>Completed and archived</small></span><Icon name="chevron" />
        </button>
      </div>
      <TaskQueue label="Later" tasks={later} open={planning && !focusTask && later.length > 0} />

      <details className="section queue">
        <summary><Icon name="chevron" size={14} />Checklist templates<span className="section__count">{state.templates.length}</span></summary>
        {state.templates.length === 0 && <p className="section__empty">Save a task with subtasks as a template to reuse its checklist.</p>}
        <ul className="tlist">
          {state.templates.map((template) => (
            <li className="template-row" key={template.id}>
              <div><strong>{template.title} · {template.subtasks.length} steps</strong>
                <p className="ui-meta">{template.subtasks.slice(0, 3).join(' · ')}{template.subtasks.length > 3 ? ' …' : ''}</p></div>
              <div className="workflow-actions">
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => {
                  addTask({ title: template.title, priority: 'normal', subtaskTitles: template.subtasks, bucket: 'inbox' });
                  setTemplateName(template.title);
                }}>Create task</button>
                <button type="button" className="iconbtn iconbtn--sm" onClick={() => removeTemplate(template.id)}
                  aria-label={'Remove template ' + template.title}><Icon name="close" /></button>
              </div>
            </li>
          ))}
        </ul>
        {templateName && <p role="status" className="section__empty">{templateName} added to Inbox.</p>}
      </details>
    </div>
  );
}
