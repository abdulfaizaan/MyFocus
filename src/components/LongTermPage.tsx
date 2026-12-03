import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { GoalStatus, LongTermGoal } from '../models/types';
import { progressService } from '../services/progressService';
import { Check, ConfirmRow, Meter, Modal, fromInputValue, toDateInputValue } from './primitives';
import { Icon } from './Icon';
import { EmptyState } from './TaskCollections';

const GoalEditor = ({ goal, onClose }: { goal: LongTermGoal; onClose: () => void }) => {
  const { patchGoal } = useApp();
  const [title, setTitle] = useState(goal.title);
  const [description, setDescription] = useState(goal.description ?? '');
  const [targetDate, setTargetDate] = useState(toDateInputValue(goal.targetDate));

  return (
    <Modal title="Edit goal" onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          const clean = title.trim();
          if (!clean) return;
          patchGoal(goal.id, {
            title: clean,
            description: description.trim() || undefined,
            targetDate: fromInputValue(targetDate),
          });
          onClose();
        }}
      >
        <label className="field">
          <span className="field__label">Title</span>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </label>
        <label className="field">
          <span className="field__label">Description</span>
          <textarea
            className="input input--area"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label className="field">
          <span className="field__label">Target date</span>
          <input
            type="date"
            className="input"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
          />
        </label>
        <footer className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={!title.trim()}>
            Save
          </button>
        </footer>
      </form>
    </Modal>
  );
};

const GoalCard = ({ goal }: { goal: LongTermGoal }) => {
  const { state, addMilestone, toggleMilestone, deleteMilestone, deleteGoal, patchGoal, openTask } = useApp();
  const [newMilestone, setNewMilestone] = useState('');
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const progress = progressService.goalProgress(goal, state.dailyTasks);
  const breakdown = progressService.goalBreakdown(goal, state.dailyTasks);
  const linkedTasks = state.dailyTasks.filter((t) => t.parentLongTermGoalId === goal.id);
  const next = goal.milestones.find((milestone) => milestone.status === 'pending')?.title
    ?? linkedTasks.find((task) => task.status === 'pending')?.title;

  return (
    <article className="goal">
      <header className="goal__head">
        <h2 className="goal__title">{goal.title}</h2>
        <span className="goal__pct">{progress}%</span>
      </header>

      <Meter value={progress} large label={goal.title + ' progress'} />

      <p className="goal__breakdown">
        {breakdown.milestonesTotal > 0 &&
          `${breakdown.milestonesDone}/${breakdown.milestonesTotal} milestones`}
        {breakdown.milestonesTotal > 0 && breakdown.tasksTotal > 0 && ' · '}
        {breakdown.tasksTotal > 0 && `${breakdown.tasksDone}/${breakdown.tasksTotal} tasks`}
        {breakdown.milestonesTotal === 0 &&
          breakdown.tasksTotal === 0 &&
          'Add milestones or link tasks to track progress'}
      </p>

      {goal.description && <p className="goal__desc">{goal.description}</p>}
      {goal.status === 'active' && next && <div className="goal-next"><Icon name="target" /><span>Next step · {next}</span></div>}

      {goal.milestones.length > 0 && (
        <details className="goal-disclosure" open={goal.status === 'active' || undefined}>
        <summary>Milestones <span>{breakdown.milestonesDone}/{breakdown.milestonesTotal}</span></summary>
        <ul className="sublist">
          {goal.milestones.map((m) => (
            <li key={m.id} className="subrow" data-done={m.status === 'completed' || undefined}>
              <Check
                checked={m.status === 'completed'}
                onToggle={() => toggleMilestone(goal.id, m.id)}
                label={`Toggle ${m.title}`}
              />
              <span className="subrow__title">{m.title}</span>
              <button
                type="button"
                className="iconbtn iconbtn--sm"
                onClick={() => deleteMilestone(goal.id, m.id)}
                aria-label={`Delete ${m.title}`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        </details>
      )}

      {linkedTasks.length > 0 && (
        <details className="goal-disclosure">
        <summary>Linked tasks <span>{breakdown.tasksDone}/{breakdown.tasksTotal}</span></summary>
        <ul className="goal__tasks">
          {linkedTasks.map((t) => (
            <li key={t.id} className="goal__task" data-done={t.status === 'completed' || undefined}>
              <button type="button" className="goal__task-title linkbtn" onClick={() => openTask(t.id)}>{t.title}</button>
              <span className="goal__task-pct">{progressService.taskProgress(t)}%</span>
            </li>
          ))}
        </ul>
        </details>
      )}

      <form
        className="subadd"
        onSubmit={(e) => {
          e.preventDefault();
          addMilestone(goal.id, newMilestone);
          setNewMilestone('');
        }}
      >
        <input
          className="input input--sm"
          placeholder="Add milestone"
          value={newMilestone}
          onChange={(e) => setNewMilestone(e.target.value)}
        />
        <button type="submit" className="btn btn--ghost btn--sm" disabled={!newMilestone.trim()}>
          Add
        </button>
      </form>

      <footer className="goal__foot">
        {goal.targetDate && (
          <span className="goal__target">
            Target{' '}
            {new Date(goal.targetDate).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
        )}
        {confirming ? (
          <ConfirmRow
            message="Delete this goal? Linked tasks are kept."
            confirmLabel="Delete"
            onConfirm={() => deleteGoal(goal.id)}
            onCancel={() => setConfirming(false)}
          />
        ) : (
          <div className="goal__actions">
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditing(true)}>
              <Icon name="edit" /> Edit
            </button>
            {goal.status === 'active' ? (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => patchGoal(goal.id, { status: 'completed' })}>Mark complete</button>
            ) : <button type="button" className="btn btn--ghost btn--sm" onClick={() => patchGoal(goal.id, { status: 'active' })}>Reopen</button>}
            {goal.status !== 'archived' && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => patchGoal(goal.id, { status: 'archived' })}>Archive</button>
            )}
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => setConfirming(true)}
            >
              Delete
            </button>
          </div>
        )}
      </footer>

      {editing && <GoalEditor goal={goal} onClose={() => setEditing(false)} />}
    </article>
  );
};

export const LongTermPage = ({ onAdd }: { onAdd: () => void }) => {
  const { state } = useApp();
  const [filter, setFilter] = useState<GoalStatus>('active');
  const goals = state.longTermGoals.filter((goal) => goal.status === filter);

  return (
    <div className="page">
      <header className="page__head">
        <div>
          <h1 className="page__title">Long-term</h1>
          <p className="page__sub">Goals, milestones, and linked work</p>
        </div>
        <button type="button" className="btn btn--primary" onClick={onAdd}>
          New goal
        </button>
      </header>
      <div className="view-filters" aria-label="Goal status">
        {(['active', 'completed', 'archived'] as const).map((status) => (
          <button type="button" key={status} className="btn btn--ghost btn--sm" aria-pressed={filter === status}
            onClick={() => setFilter(status)}>{status === 'active' ? 'Active' : status === 'completed' ? 'Completed' : 'Archived'}</button>
        ))}
      </div>

      {goals.length > 0 ? (
        <div className="goals">
          {goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      ) : (
        <EmptyState title={filter === 'active' ? 'No active goals' : 'No ' + filter + ' goals'}
          detail={filter === 'active' ? 'Connect daily work to a longer-term result.' : 'Goals of this status appear here.'}
          action={filter === 'active' && <button type="button" className="btn btn--primary" onClick={onAdd}>New goal</button>} />
      )}
    </div>
  );
};
