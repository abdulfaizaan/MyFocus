import { beforeEach, describe, expect, it } from 'vitest';
import { appReducer } from '../context/appReducer';
import { DailyTask, FocusSession, Subtask } from '../models/types';
import { captureKeyAction, pauseOrResumeSession, remainingSessionMs, resolveWidgetPresentation, SESSION_PRESETS } from './presentationService';
import { notificationService } from './notificationService';
import { DEFAULT_SETTINGS, emptyState, persistenceService } from './persistenceService';
import { mergeEditedSubtasks } from './workflowService';

const minute = 60_000;
const now = 1_800_000_000_000;
const task: DailyTask = { id: 't1', title: 'Ship the work', createdAt: now, priority: 'normal', status: 'pending', subtasks: [] };
const session: FocusSession = { taskId: task.id, phase: 'focus', minutes: 25, endsAt: now + 25 * minute };

describe('adaptive widget and sessions', () => {
  it('uses the default presentation before starting a session', () => {
    expect(resolveWidgetPresentation(DEFAULT_SETTINGS, undefined)).toBe('compact');
    expect(resolveWidgetPresentation({ ...DEFAULT_SETTINGS, widgetDefault: 'expanded' }, undefined)).toBe('expanded');
  });

  it('prioritizes a live session and honors explicit switches and the auto switch preference', () => {
    expect(resolveWidgetPresentation(DEFAULT_SETTINGS, session)).toBe('deep');
    expect(resolveWidgetPresentation(DEFAULT_SETTINGS, session, 'compact')).toBe('compact');
    expect(resolveWidgetPresentation(DEFAULT_SETTINGS, session, 'expanded')).toBe('expanded');
    expect(resolveWidgetPresentation({ ...DEFAULT_SETTINGS, autoDeepFocus: false }, session)).toBe('compact');
    expect(resolveWidgetPresentation(DEFAULT_SETTINGS, undefined, 'deep')).toBe('deep');
  });

  it('derives time from the same end timestamp across presentation switches and sleep', () => {
    for (const presentation of ['compact', 'expanded', 'deep'] as const) {
      expect(resolveWidgetPresentation(DEFAULT_SETTINGS, session, presentation)).toBe(presentation);
      expect(remainingSessionMs(session, now + 10 * minute)).toBe(15 * minute);
    }
    expect(remainingSessionMs(session, now + 60 * minute)).toBe(0);
    expect(SESSION_PRESETS).toEqual([15, 25, 45, 60]);
  });

  it('pauses without subtracting wall time and resumes with a new absolute end time', () => {
    const paused = pauseOrResumeSession(session, now + 4 * minute);
    expect(remainingSessionMs(paused, now + 100 * minute)).toBe(21 * minute);
    const resumed = pauseOrResumeSession(paused, now + 100 * minute);
    expect(resumed.endsAt).toBe(now + 121 * minute);
    expect(remainingSessionMs(resumed, now + 101 * minute)).toBe(20 * minute);
    expect(pauseOrResumeSession(session, now + 30 * minute)).toBe(session);
  });

  it('does not complete a task when a focus or break session expires', () => {
    let state = appReducer({ ...emptyState(), dailyTasks: [task] }, { type: 'SET_SESSION', session });
    expect(remainingSessionMs(session, now + 30 * minute)).toBe(0);
    expect(state.dailyTasks[0].status).toBe('pending');
    const takingBreak: FocusSession = { ...session, phase: 'break', endsAt: now + 35 * minute, minutes: 5, workMinutes: 25 };
    state = appReducer(state, { type: 'SET_SESSION', session: takingBreak });
    expect(state.focusSession?.workMinutes).toBe(25);
    state = appReducer(state, { type: 'TOGGLE_TASK', id: task.id, now, nextId: 'unused' });
    expect(state.focusSession).toBeUndefined();
    expect(state.dailyTasks[0].status).toBe('completed');
  });
});

describe('preferences and recovery', () => {
  beforeEach(() => localStorage.clear());

  it('loads a legacy profile and supplies new preferences without changing tasks or theme', () => {
    localStorage.setItem('my-focus:state', JSON.stringify({ schemaVersion: 3, dailyTasks: [task], settings: { theme: 'dark' } }));
    const state = persistenceService.load();
    expect(state.dailyTasks).toEqual([task]);
    expect(state.settings).toMatchObject({ theme: 'dark', widgetDefault: 'compact', autoDeepFocus: true,
      reduceMotion: false, finalHourReminders: true, overdueReminders: true });
  });

  it('round-trips presentation, motion and paused session data through backup', () => {
    let state = { ...emptyState(), dailyTasks: [task], focusSession: session };
    const paused = appReducer(state, { type: 'TOGGLE_SESSION_PAUSE', now: now + minute });
    const prefs = { widgetDefault: 'expanded', autoDeepFocus: false, reduceMotion: true } as const;
    state = { ...state, settings: { ...state.settings, ...prefs }, focusSession: paused.focusSession! };
    const restored = persistenceService.import(persistenceService.export(state));
    expect(restored.settings).toMatchObject(prefs);
    expect(remainingSessionMs(restored.focusSession!, now + 100 * minute)).toBe(24 * minute);
  });

  it('preserves a completed task and its goal when older data carries invalid date values', () => {
    localStorage.setItem('my-focus:state', JSON.stringify({
      schemaVersion: 3,
      dailyTasks: [{ ...task, status: 'completed', completedAt: 1e20, parentLongTermGoalId: 'g1' }],
      longTermGoals: [{ id: 'g1', title: 'Ship a portfolio', status: 'archived', targetDate: 1e20 }],
    }));
    const state = persistenceService.load();
    expect(state.dailyTasks[0]).toMatchObject({ status: 'completed', completedAt: undefined, parentLongTermGoalId: 'g1' });
    expect(state.longTermGoals[0]).toMatchObject({ status: 'archived', targetDate: undefined });
  });

  it('retains reminder defaults and supports opt-out by stage', () => {
    const dated = { ...task, deadline: now + 30 * minute };
    expect(notificationService.pending([dated], [], DEFAULT_SETTINGS, now)[0].title).toMatch(/within the hour/);
    expect(notificationService.pending([dated], [], { ...DEFAULT_SETTINGS, finalHourReminders: false }, now)[0].title)
      .toBe('Deadline reminder');
    expect(notificationService.pending([dated], [], { ...DEFAULT_SETTINGS, overdueReminders: false }, now + 60 * minute))
      .toEqual([]);
  });
});

describe('capture and task editing', () => {
  it('reserves Ctrl+Enter for save and focus, leaves Enter to the form, and ignores IME composition', () => {
    expect(captureKeyAction({ key: 'Enter', ctrlKey: true })).toBe('focus');
    expect(captureKeyAction({ key: 'Escape' })).toBe('close');
    expect(captureKeyAction({ key: 'Enter' })).toBeUndefined();
    expect(captureKeyAction({ key: 'Enter', ctrlKey: true, isComposing: true })).toBeUndefined();
    expect(captureKeyAction({ key: 'Tab' })).toBeUndefined();
  });

  it('saves independent subtask metadata while retaining the current completion state', () => {
    const draft: Subtask = { id: 's1', title: '  Review ', priority: 'high', deadline: now + minute, status: 'pending' };
    const current: Subtask = { ...draft, status: 'completed', completedAt: now };
    expect(mergeEditedSubtasks([current], [draft])).toEqual([{ ...draft, title: 'Review', status: 'completed', completedAt: now }]);
  });
});
