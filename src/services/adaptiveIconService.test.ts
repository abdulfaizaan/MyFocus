import { beforeEach, describe, expect, it } from 'vitest';
import { reduceLiveApp } from '../context/appReducer';
import { DailyTask, FocusSession } from '../models/types';
import {
  activeFeedback, ALIVE_LABELS, AliveKind, deadlineRingFraction, DEFAULT_ADAPTIVE_ICON, FEEDBACK_DURATION,
  inspectAliveWork, launcherHoverText, parseAdaptiveIconPreferences, previewAliveIcon, resolveAliveVisual, urgencyMotion,
} from './adaptiveIconService';
import { ALIVE_COLORS, artworkPaths } from './adaptiveArtwork';
import { emptyState, persistenceService } from './persistenceService';
import { pauseOrResumeSession } from './presentationService';
import { localDay, MINUTE_MS } from './workflowService';

const now = 1_800_000_000_000;
const hour = 60 * MINUTE_MS;
const prefs = { ...DEFAULT_ADAPTIVE_ICON };
const makeTask = (id: string, extra: Partial<DailyTask> = {}): DailyTask =>
  ({ id, title: id, status: 'pending', priority: 'normal', createdAt: now, subtasks: [], ...extra });

describe('deadline and session resolution', () => {
  it.each([
    [72 * hour, 'normal'], [72 * hour - 1, 'approaching'], [24 * hour - 1, 'high'],
    [6 * hour - 1, 'critical'], [hour - 1, 'imminent'], [-1, 'overdue'],
  ])('classifies the existing urgency threshold at %s ms', (distance, expected) => {
    const work = inspectAliveWork([makeTask('draft', { deadline: now + distance })], now);
    expect(resolveAliveVisual({ work, deadlineNow: now, prefs, reduceMotion: false }).kind).toBe(expected);
  });

  it.each([1, 6, 24, 72] as const)('shows and drains the ring within a %sh window', (hours) => {
    expect(deadlineRingFraction(now + hours * hour + 1, now, hours)).toBeUndefined();
    expect(deadlineRingFraction(now + hours * hour, now, hours)).toBe(1);
    expect(deadlineRingFraction(now + hours * hour / 2, now, hours)).toBe(0.5);
    expect(deadlineRingFraction(now - hour, now, hours)).toBe(0);
  });

  it('keeps the automatic ring continuous across urgency bands', () => {
    for (const boundary of [1, 6, 24, 72]) {
      const fraction = deadlineRingFraction(now + boundary * hour, now, 'automatic')!;
      expect(deadlineRingFraction(now + boundary * hour - 1, now, 'automatic')).toBeCloseTo(fraction, 6);
    }
    const remaining = [0, 0.5, 2, 8, 48, 72].map((hours) => deadlineRingFraction(now + hours * hour, now, 'automatic')!);
    expect(remaining).toEqual([...remaining].sort((a, b) => a - b));
  });

  it('uses the actionable deadline outside Today while distinguishing it from the task in focus', () => {
    const focus = makeTask('Draft proposal', { deadline: now + 3 * hour });
    const inbox = makeTask('Send the invoice', { bucket: 'inbox', subtasks: [
      { id: 's1', title: 'Check tax', deadline: now + 15 * MINUTE_MS, priority: 'normal', status: 'pending' },
    ] });
    const work = inspectAliveWork([focus, inbox], now);
    expect(work.nearest?.task.id).toBe(inbox.id);
    expect(work.nearest?.urgency).toBe('imminent');
    expect(launcherHoverText(work, focus, undefined, now, now)).toMatch(/Current focus\nDraft proposal\nNearest deadline\nSend the invoice\nDue in 15 minutes · Imminent\nTask progress: 0%/);
  });

  it('excludes archived, completed, and snoozed tasks and completed subtask deadlines', () => {
    const snoozed = makeTask('snoozed', { deadline: now - 1, snoozedUntil: now + hour });
    const done = makeTask('done', { status: 'completed', deadline: now - 20 });
    const archived = makeTask('archive', { archivedAt: now, deadline: now - 200 });
    const open = makeTask('open', { deadline: now + 2 * hour, subtasks: [
      { id: 'complete', title: 'Done', status: 'completed', priority: 'normal', deadline: now - 2000 },
    ] });
    expect(inspectAliveWork([done, archived, snoozed, open], now).nearest?.deadline).toBe(open.deadline);
    expect(inspectAliveWork([done, archived, snoozed], now)).toEqual({ actionable: false, snoozed: true });
    expect(inspectAliveWork([done, archived], now)).toEqual({ actionable: false, snoozed: false });
    expect(inspectAliveWork([snoozed], now + hour).nearest?.task).toBe(snoozed);
  });

  it('recomputes the nearest deadline and the ring after task edits and completion', () => {
    const first = makeTask('first', { deadline: now + 30 * MINUTE_MS });
    const next = makeTask('next', { deadline: now + 3 * hour });
    let live = { state: { ...emptyState(), dailyTasks: [first, next] } };
    const visual = () => resolveAliveVisual({ work: inspectAliveWork(live.state.dailyTasks, now), deadlineNow: now,
      prefs: { ...prefs, warningWindow: 6 }, reduceMotion: false });
    expect(visual().ring?.remaining).toBeCloseTo(1 / 12);
    live = reduceLiveApp(live, { type: 'PATCH_TASK', id: first.id, patch: { deadline: now + 8 * hour } });
    expect(visual().ring?.remaining).toBe(0.5);
    live = reduceLiveApp(live, { type: 'TOGGLE_TASK', id: next.id, now, nextId: 'unused' });
    expect(visual()).toMatchObject({ kind: 'high', ring: undefined });
  });

  it('uses the session ring and keeps an urgent badge instead of replacing the session', () => {
    const work = inspectAliveWork([makeTask('urgent', { deadline: now - 1 })], now);
    const session: FocusSession = { phase: 'focus', taskId: 'active', minutes: 25, endsAt: now + 20 * MINUTE_MS };
    const resolve = (current: FocusSession, sessionNow = now) => resolveAliveVisual({ work, deadlineNow: now,
      session: current, sessionNow, feedback: 'subtask-completed', prefs: { ...prefs, breakAnimation: true }, reduceMotion: false });
    expect(resolve(session)).toMatchObject({ kind: 'focus', mark: 'subtask-completed', alert: 'overdue', ring: { type: 'session', remaining: .8 } });
    const takingBreak: FocusSession = { ...session, phase: 'break', minutes: 5, endsAt: now + 3 * MINUTE_MS };
    expect(resolve(takingBreak)).toMatchObject({ kind: 'break', breathe: true, ring: { type: 'session', remaining: .6 } });
    const paused = pauseOrResumeSession(takingBreak, now);
    expect(resolve(paused, now + hour)).toMatchObject({ kind: 'break', breathe: false, ring: { remaining: .6 } });
    expect(resolve(takingBreak, now + hour)).toMatchObject({ kind: 'subtask-completed', breathe: false, ring: { type: 'deadline', remaining: 0 } });
    expect(launcherHoverText(work, undefined, paused, now, now + hour)).toContain('Break: 3:00 · Paused');
  });
});

describe('completion, motion, and settings', () => {
  beforeEach(() => localStorage.clear());

  it('emits a brief subtask check, advances the next step, and cancels feedback on undo or restore', () => {
    const task = makeTask('draft', { subtasks: ['outline', 'write'].map((id) => ({
      id, title: id, status: 'pending', priority: 'normal',
    })) });
    const initial = { state: { ...emptyState(), dailyTasks: [task] } };
    const completeStep = { type: 'TOGGLE_SUBTASK' as const, taskId: task.id, id: 'outline', now };
    const live = reduceLiveApp(initial, completeStep);
    expect(live.state.dailyTasks[0].subtasks.find((step) => step.status === 'pending')?.id).toBe('write');
    expect(activeFeedback(live.adaptiveFeedback, now)).toBe('subtask-completed');
    expect(activeFeedback(live.adaptiveFeedback, now + FEEDBACK_DURATION['subtask-completed'])).toBeUndefined();
    expect(reduceLiveApp(live, completeStep).adaptiveFeedback).toBeUndefined();
    expect(reduceLiveApp(live, { type: 'REPLACE_STATE', state: initial.state }).adaptiveFeedback).toBeUndefined();
    expect(persistenceService.export(live.state)).not.toContain('adaptiveFeedback');
  });

  it('celebrates a completed plan only when the last planned task is completed', () => {
    const todayPlan = { day: localDay(now), taskIds: ['first', 'second'] };
    const live = { state: { ...emptyState(), todayPlan, dailyTasks: ['first', 'second', 'outside'].map((id) => makeTask(id)) } };
    const finish = (id: string) => ({ type: 'TOGGLE_TASK' as const, id, now, nextId: 'unused' });
    const first = reduceLiveApp(live, finish('first'));
    expect(first.adaptiveFeedback?.kind).toBe('task-completed');
    const second = reduceLiveApp(first, finish('second'));
    expect(second.adaptiveFeedback?.kind).toBe('plan-completed');
    expect(reduceLiveApp(second, finish('second')).adaptiveFeedback).toBeUndefined();
    expect(reduceLiveApp(second, finish('outside')).adaptiveFeedback?.kind).toBe('task-completed');
  });

  it('stops the pulse, shake, and breath when reduced motion or the animation preference applies', () => {
    expect(urgencyMotion('high', 'critical', true)).toBe('pulse');
    expect(urgencyMotion('critical', 'overdue', true)).toBe('shake');
    expect(urgencyMotion('overdue', 'overdue', true)).toBeUndefined();
    expect(urgencyMotion('critical', 'overdue', false)).toBeUndefined();
    const breathing = { ...prefs, breakAnimation: true };
    expect(previewAliveIcon('break', breathing, false).visual.breathe).toBe(true);
    expect(previewAliveIcon('break', breathing, true).visual).toMatchObject({ motion: false, breathe: false });
    expect(previewAliveIcon('break', { ...breathing, animations: false }, false).visual.breathe).toBe(false);
    expect(previewAliveIcon('break', { ...breathing, sessionRing: false }, false).visual.ring).toBeUndefined();
  });

  it('previews every state and a simulated deadline without altering tasks, deadlines, or reminders', () => {
    const task = makeTask('actual task', { deadline: now + hour });
    persistenceService.save({ ...emptyState(), dailyTasks: [task], notifiedKeys: ['original-key'] });
    const saved = localStorage.getItem('my-focus:state');
    for (const kind of Object.keys(ALIVE_LABELS) as AliveKind[]) {
      expect(previewAliveIcon(kind, prefs, false).visual.kind).toBe(kind);
    }
    expect(previewAliveIcon('focus', prefs, false, -20).visual.kind).toBe('overdue');
    expect(previewAliveIcon('normal', { ...prefs, deadlineRing: false }, false, 30).visual.ring).toBeUndefined();
    expect(localStorage.getItem('my-focus:state')).toBe(saved);
  });

  it('preserves shapes when color is off and retains branding in static mode', () => {
    const urgent = previewAliveIcon('overdue', { ...prefs, appearance: 'companion', colors: false }, false).visual;
    const calm = previewAliveIcon('normal', { ...prefs, appearance: 'companion', colors: false }, false).visual;
    expect(artworkPaths(urgent)[1]).not.toBe(artworkPaths(calm)[1]);
    expect(ALIVE_COLORS.overdue[0]).not.toBe(ALIVE_COLORS.overdue[1]);
    expect(previewAliveIcon('overdue', { ...prefs, appearance: 'static' }, false).visual).toEqual(
      previewAliveIcon('focus', { ...prefs, enabled: false }, false).visual);
  });

  it('adds default preferences to older data and persists them through backup and reload', () => {
    localStorage.setItem('my-focus:state', JSON.stringify({ schemaVersion: 3, settings: { theme: 'dark' }, dailyTasks: [] }));
    const legacy = persistenceService.load();
    expect(legacy.settings).toMatchObject({ theme: 'dark', adaptiveIcon: DEFAULT_ADAPTIVE_ICON });
    const custom = { ...prefs, appearance: 'companion', animations: false, hover: false, warningWindow: 24 } as const;
    legacy.settings.adaptiveIcon = custom;
    persistenceService.save(legacy);
    expect(persistenceService.load().settings.adaptiveIcon).toEqual(custom);
    expect(persistenceService.import(persistenceService.export(legacy)).settings.adaptiveIcon).toEqual(custom);
    expect(parseAdaptiveIconPreferences({ warningWindow: 5, tray: false, appearance: 'unknown' }))
      .toEqual({ ...DEFAULT_ADAPTIVE_ICON, tray: false });
  });
});
