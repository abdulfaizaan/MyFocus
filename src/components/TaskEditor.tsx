import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { DailyTask, Priority, Subtask } from '../models/types';
import { Modal, fromInputValue, toInputValue } from './primitives';
import { RepeatField } from './RepeatField';
import { Icon } from './Icon';
import { mergeEditedSubtasks } from '../services/workflowService';

/**
 * Edit an existing task. Separate from the add flow because adding has to be
 * fast (title + Enter) while editing is deliberate.
 */
export const TaskEditor = ({ task, onClose }: { task: DailyTask; onClose: () => void }) => {
  const { state, patchTask } = useApp();
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? '');
  const [deadline, setDeadline] = useState(toInputValue(task.deadline));
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [goalId, setGoalId] = useState(task.parentLongTermGoalId ?? '');
  const [repeat, setRepeat] = useState(task.repeat);
  const [subtasks, setSubtasks] = useState(task.subtasks);
  const [newStep, setNewStep] = useState('');

  const activeGoals = state.longTermGoals.filter((g) => g.status === 'active' || g.id === task.parentLongTermGoalId);

  function editStep(id: string, patch: Partial<Subtask>) {
    setSubtasks((steps) => steps.map((step) => step.id === id ? { ...step, ...patch } : step));
  }

  function addStep() {
    const title = newStep.trim();
    if (!title) return;
    setSubtasks((steps) => [...steps, { id: crypto.randomUUID(), title, priority: 'normal', status: 'pending' }]);
    setNewStep('');
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean || subtasks.some((step) => !step.title.trim())) return;
    patchTask(task.id, {
      title: clean,
      description: description.trim() || undefined,
      deadline: fromInputValue(deadline),
      priority,
      parentLongTermGoalId: goalId || undefined,
      repeat,
      subtasks: mergeEditedSubtasks(task.subtasks, subtasks),
    });
    onClose();
  };

  return (
    <Modal title="Edit task" onClose={onClose} wide>
      <form className="form" onSubmit={submit}>
        <label className="field">
          <span className="field__label">Title</span>
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </label>

        <label className="field">
          <span className="field__label">Notes</span>
          <textarea
            className="input input--area"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field__label">Deadline</span>
            <input
              type="datetime-local"
              className="input"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="field__label">Priority</span>
            <select
              className="input"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              <option value="low">Low</option>
              <option value="normal">Normal</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </label>
        </div>
        <RepeatField value={repeat} onChange={setRepeat} />

        {activeGoals.length > 0 && (
          <label className="field">
            <span className="field__label">Long-term goal</span>
            <select className="input" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
              <option value="">None</option>
              {activeGoals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </label>
        )}

        <section className="editor-steps" aria-label="Subtasks">
          <div className="section__head"><h3 className="section__title">Subtasks</h3><span className="section__count">{subtasks.length}</span></div>
          {subtasks.map((step) => (
            <details key={step.id} className="editor-step">
              <summary><Icon name="chevron" size={14} /> <span>{step.title.trim() || 'Untitled step'}</span>
                {step.status === 'completed' && <Icon name="check" size={14} />}</summary>
              <label className="field"><span className="field__label">Step title</span>
                <input className="input input--sm" aria-label="Step title" value={step.title}
                  onChange={(event) => editStep(step.id, { title: event.target.value })} required /></label>
              <div className="field-row">
                <label className="field"><span className="field__label">Step deadline</span>
                  <input className="input input--sm" type="datetime-local" value={toInputValue(step.deadline)}
                    onChange={(event) => editStep(step.id, { deadline: fromInputValue(event.target.value) })} /></label>
                <label className="field"><span className="field__label">Step priority</span>
                  <select className="input input--sm" value={step.priority}
                    onChange={(event) => editStep(step.id, { priority: event.target.value as Priority })}>
                    <option value="low">Low</option><option value="normal">Normal</option>
                    <option value="high">High</option><option value="critical">Critical</option>
                  </select></label>
              </div>
              <button type="button" className="btn btn--ghost btn--sm"
                onClick={() => setSubtasks((steps) => steps.filter((item) => item.id !== step.id))}>Remove step</button>
            </details>
          ))}
          <div className="subadd">
            <input className="input input--sm" aria-label="New subtask" placeholder="New subtask" value={newStep}
              onChange={(event) => setNewStep(event.target.value)} onKeyDown={(event) => {
                if (event.key === 'Enter') { event.preventDefault(); addStep(); }
              }} />
            <button type="button" className="btn btn--ghost btn--sm" disabled={!newStep.trim()} onClick={addStep}>Add step</button>
          </div>
        </section>
        {subtasks.some((step) => !step.title.trim()) && <p className="ui-meta" role="status">Give each step a title before saving.</p>}

        <footer className="form__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={!title.trim() || subtasks.some((step) => !step.title.trim())}>
            Save
          </button>
        </footer>
      </form>
    </Modal>
  );
};
