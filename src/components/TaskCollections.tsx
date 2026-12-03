import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { DailyTask } from '../models/types';
import { Icon } from './Icon';
import { Check } from './primitives';
import { TaskRow } from './TaskRow';

export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: React.ReactNode }) {
  return <div className="workspace-empty"><strong>{title}</strong><p>{detail}</p>{action}</div>;
}

export function TaskQueue({ label, tasks, open = false }: { label: string; tasks: DailyTask[]; open?: boolean }) {
  return (
    <details className="section queue" open={open || undefined}>
      <summary><Icon name="chevron" size={14} />{label}<span className="section__count">{tasks.length}</span></summary>
      {tasks.length > 0
        ? <ul className="tlist">{tasks.map((task) => <TaskRow key={task.id} task={task} />)}</ul>
        : <p className="section__empty">No items in {label}.</p>}
    </details>
  );
}

export function InboxPage({ onAdd }: { onAdd: () => void }) {
  const { inboxTasks, openCapture } = useApp();
  const captured = [...inboxTasks].sort((a, b) => b.createdAt - a.createdAt);
  return (
    <div className="page">
      <header className="page__head">
        <div><h1 className="page__title">Inbox</h1><p className="page__sub">{captured.length} to review</p></div>
        <div className="workflow-actions">
          <button type="button" className="btn btn--ghost" onClick={onAdd}>New task</button>
          <button type="button" className="btn btn--primary" onClick={openCapture}><Icon name="plus" /> Quick capture</button>
        </div>
      </header>
      {captured.length ? (
        <ul className="tlist workspace-list">{captured.map((task) => <TaskRow task={task} key={task.id} triage />)}</ul>
      ) : <EmptyState title="Inbox is clear" detail="Tasks you capture for later review appear here." />}
    </div>
  );
}

export function HistoryList({ tasks }: { tasks: DailyTask[] }) {
  const { toggleTask, deleteTask, state } = useApp();
  const [confirmId, setConfirmId] = useState<string>();
  return (
    <ul className="donelist workspace-list">
      {tasks.map((task) => {
        const goal = state.longTermGoals.find((entry) => entry.id === task.parentLongTermGoalId);
        return (
          <li className="donerow" key={task.id}>
            <Check checked label={'Reopen ' + task.title} onToggle={() => toggleTask(task.id)} />
            <div className="history-title"><span>{task.title}</span>{goal && <small>{goal.title}</small>}</div>
            {task.completedAt && <time className="donerow__when" dateTime={new Date(task.completedAt).toISOString()}>
              {new Date(task.completedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </time>}
            {confirmId === task.id ? (
              <div className="workflow-actions">
                <button type="button" className="btn btn--danger btn--sm" onClick={() => deleteTask(task.id)}>Delete permanently</button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirmId(undefined)}>Cancel</button>
              </div>
            ) : (
              <button type="button" className="iconbtn iconbtn--sm" onClick={() => setConfirmId(task.id)}
                title="Delete task" aria-label={'Delete ' + task.title}><Icon name="close" size={14} /></button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function HistoryPage() {
  const { completedTasks, archivedTasks, archiveCompleted } = useApp();
  const [archived, setArchived] = useState(false);
  const tasks = archived ? archivedTasks : completedTasks;
  return (
    <div className="page">
      <header className="page__head">
        <div><h1 className="page__title">History</h1><p className="page__sub">Completed work and archived tasks</p></div>
        {!archived && completedTasks.length > 0 && <button type="button" className="btn btn--ghost" onClick={archiveCompleted}>
          <Icon name="archive" /> Archive completed
        </button>}
      </header>
      <div className="view-filters" aria-label="History view">
        <button type="button" className="btn btn--ghost btn--sm" aria-pressed={!archived} onClick={() => setArchived(false)}>Completed <span>{completedTasks.length}</span></button>
        <button type="button" className="btn btn--ghost btn--sm" aria-pressed={archived} onClick={() => setArchived(true)}>Archive <span>{archivedTasks.length}</span></button>
      </div>
      {tasks.length > 0 ? <HistoryList tasks={tasks} /> : <EmptyState
        title={archived ? 'Archive is empty' : 'No completed tasks'}
        detail={archived ? 'Archived tasks still count toward linked goals.' : 'Tasks you finish appear here and can be reopened.'} />}
    </div>
  );
}
