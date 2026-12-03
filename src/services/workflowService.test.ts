import { beforeEach, describe, expect, it, vi } from 'vitest';
import { appReducer } from '../context/appReducer';
import { DailyTask, LongTermGoal } from '../models/types';
import { focusService } from './focusService';
import { notificationService } from './notificationService';
import { DEFAULT_SETTINGS, emptyState, persistenceService } from './persistenceService';
import { progressService } from './progressService';
import { currentPlan, localDay, nextOccurrence, parseCapture } from './workflowService';

const HOUR = 3_600_000;
const NOW = new Date(2026, 11, 4, 10).getTime(); // Friday, local time.
const task = (id: string, fields: Partial<DailyTask> = {}): DailyTask => ({
  id, title: id, createdAt: NOW, status: 'pending', priority: 'normal', subtasks: [], ...fields,
});

describe('daily workflow', () => {
  it('previews local dates without altering titles that have an invalid time', () => {
    expect(parseCapture('Submit assignment tomorrow 5pm', NOW)).toEqual({
      title: 'Submit assignment', deadline: new Date(2026, 11, 5, 17).getTime(),
    });
    expect(parseCapture('Check overnight scans today 08:15', NOW).deadline).toBe(new Date(2026, 11, 4, 8, 15).getTime());
    expect(parseCapture('Meeting tomorrow 25:99', NOW)).toEqual({ title: 'Meeting tomorrow 25:99' });
    expect(parseCapture('Call Mom', NOW)).toEqual({ title: 'Call Mom' });
  });

  it('keeps three pending tasks in Today and clears the plan next calendar day', () => {
    let state = { ...emptyState(), dailyTasks: ['a', 'b', 'c', 'd'].map((id) => task(id)) };
    for (const id of ['a', 'b', 'c', 'd']) {
      state = appReducer(state, { type: 'MOVE_TASK', id, to: 'today', now: NOW });
    }
    expect(state.todayPlan).toEqual({ day: localDay(NOW), taskIds: ['a', 'b', 'c'] });
    state = appReducer(state, { type: 'TOGGLE_TASK', id: 'c', now: NOW, nextId: 'next' });
    state = appReducer(state, { type: 'MOVE_TASK', id: 'd', to: 'today', now: NOW });
    expect(state.todayPlan?.taskIds).toEqual(['a', 'b', 'd']);
    expect(currentPlan(state.todayPlan, NOW + 24 * HOUR)).toBeUndefined();
  });

  it('ranks an available dated task above undated work, even with an incumbent', () => {
    const dated = task('dated', { deadline: NOW + 15 * 24 * HOUR, priority: 'low' });
    const undated = task('undated', { priority: 'critical' });
    expect(focusService.getFocusTask([dated, undated], undated.id, NOW)?.id).toBe(dated.id);
    const snoozed = { ...dated, snoozedUntil: NOW + HOUR };
    expect(focusService.getFocusTask([snoozed, undated], undefined, NOW)?.id).toBe(undated.id);
  });

  it('keeps archived completions in goal progress and restores them on reopen', () => {
    const goal: LongTermGoal = { id: 'g', title: 'Goal', createdAt: NOW, status: 'active', milestones: [] };
    const initial = { ...emptyState(), longTermGoals: [goal], dailyTasks: [task('a', { status: 'completed', parentLongTermGoalId: 'g' })] };
    const archived = appReducer(initial, { type: 'ARCHIVE_COMPLETED', now: NOW });
    expect(archived.dailyTasks[0].archivedAt).toBe(NOW);
    expect(progressService.goalProgress(goal, archived.dailyTasks)).toBe(100);
    const reopened = appReducer(archived, { type: 'TOGGLE_TASK', id: 'a', now: NOW, nextId: 'b' });
    expect(reopened.dailyTasks[0]).toMatchObject({ status: 'pending', archivedAt: undefined });
  });

  it('generates one new recurring occurrence with fresh checklist items', () => {
    const deadline = new Date(2026, 11, 4, 17).getTime();
    const initial = { ...emptyState(), dailyTasks: [task('a', {
      deadline, repeat: 'weekdays',
      subtasks: [{ id: 'old', title: 'Review', priority: 'normal', status: 'completed' }],
    })] };
    const complete = { type: 'TOGGLE_TASK' as const, id: 'a', now: NOW, nextId: 'b' };
    const first = appReducer(initial, complete);
    expect(first.dailyTasks[1]).toMatchObject({
      deadline: new Date(2026, 11, 7, 17).getTime(), previousOccurrenceId: 'a', bucket: 'later',
      subtasks: [{ id: 'b-0', title: 'Review', status: 'pending' }],
    });
    const reopened = appReducer(first, complete);
    const completedAgain = appReducer(reopened, { ...complete, nextId: 'c' });
    expect(completedAgain.dailyTasks).toHaveLength(2);
  });

  it('skips past weekly occurrences and preserves their local scheduled hour', () => {
    const original = new Date(2026, 10, 20, 17).getTime();
    expect(nextOccurrence('weekly', original, NOW)).toBe(new Date(2026, 11, 4, 17).getTime());
    expect(nextOccurrence('weekly', original, NOW + 8 * HOUR)).toBe(new Date(2026, 11, 11, 17).getTime());
  });
});

describe('reminder delivery plan', () => {
  const settings = { ...DEFAULT_SETTINGS, deadlineWarningHours: 24 };

  it('honors a 24-hour warning and produces a fresh key when the due date changes', () => {
    const first = task('a', { deadline: NOW + 24 * HOUR });
    expect(notificationService.pending([first], [], settings, NOW - 1)).toEqual([]);
    const [warning] = notificationService.pending([first], [], settings, NOW);
    expect(warning.title).toBe('Deadline reminder');
    expect(notificationService.pending([first], warning.settles, settings, NOW + HOUR)).toEqual([]);
    const edited = { ...first, deadline: first.deadline! + HOUR };
    const [newWarning] = notificationService.pending([edited], warning.settles, settings, NOW + HOUR);
    expect(newWarning.key).not.toBe(warning.key);
  });

  it('catches up once at the current stage after sleep and defers a snoozed reminder', () => {
    const overdue = task('a', { deadline: NOW - HOUR });
    const [reminder] = notificationService.pending([overdue], [], settings, NOW);
    expect(reminder.title).toBe('Task overdue');
    const snoozed = { ...overdue, remindAfter: NOW + 10 * 60_000 };
    expect(notificationService.pending([snoozed], reminder.settles, settings, NOW)).toEqual([]);
    const [replayed] = notificationService.pending([snoozed], reminder.settles, settings, snoozed.remindAfter);
    expect(notificationService.pending([snoozed], replayed.settles, settings, snoozed.remindAfter + 1)).toEqual([]);
  });
});

describe('backup and recovery', () => {
  beforeEach(() => localStorage.clear());

  it('round-trips a settings-only backup and restores pre-import tasks with undo', () => {
    const current = { ...emptyState(), dailyTasks: [task('a')] };
    const next = emptyState();
    next.settings.theme = 'dark';
    const fromFile = persistenceService.import(persistenceService.export(next));
    expect(fromFile.settings.theme).toBe('dark');
    persistenceService.replaceWithSnapshot(current, fromFile);
    expect(persistenceService.load().dailyTasks).toHaveLength(0);
    expect(persistenceService.hasRestoreSnapshot()).toBe(true);
    expect(persistenceService.undoReplace(fromFile).dailyTasks).toEqual(current.dailyTasks);
    expect(persistenceService.load().dailyTasks).toHaveLength(1);
  });

  it('keeps the current data when storing the restored state fails', () => {
    const current = { ...emptyState(), dailyTasks: [task('a')] };
    expect(persistenceService.save(current)).toBe(true);
    const spy = vi.spyOn(persistenceService, 'save').mockReturnValue(false);
    try {
      expect(() => persistenceService.replaceWithSnapshot(current, emptyState())).toThrow('Could not save');
      expect(persistenceService.load().dailyTasks).toHaveLength(1);
    } finally {
      spy.mockRestore();
    }
  });

  it('persists the absolute session end together with its task and template', () => {
    const state = { ...emptyState(), dailyTasks: [task('a')] };
    const next = appReducer(state, { type: 'SET_SESSION', session: {
      taskId: 'a', phase: 'focus', minutes: 25, workMinutes: 25, endsAt: NOW + 25 * 60_000,
    } });
    next.templates = [{ id: 'template', title: 'Review', subtasks: ['Read notes'] }];
    persistenceService.save(next);
    const reloaded = persistenceService.load();
    expect(reloaded.focusSession).toEqual(next.focusSession);
    expect(reloaded.templates).toEqual(next.templates);
  });
});
