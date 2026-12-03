import { AdaptiveIconPreferences, DailyTask, DeadlineWarningWindow, FocusSession, UrgencyLevel } from '../models/types';
import { remainingSessionMs } from './presentationService';
import { progressService } from './progressService';
import { effectiveDeadline, urgencyService, URGENCY_HOURS } from './urgencyService';
import { isEligible, MINUTE_MS } from './workflowService';

export const DEFAULT_ADAPTIVE_ICON: Readonly<AdaptiveIconPreferences> = Object.freeze({
  enabled: true,
  appearance: 'professional',
  colors: true,
  deadlineRing: true,
  sessionRing: true,
  animations: true,
  breakAnimation: false,
  tray: true,
  hover: true,
  warningWindow: 'automatic',
});

export const DEADLINE_WINDOWS = ['automatic', 1, 6, 24, 72] as const;

export function parseAdaptiveIconPreferences(value: unknown): AdaptiveIconPreferences {
  const input = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const bool = (key: keyof AdaptiveIconPreferences) => typeof input[key] === 'boolean'
    ? input[key] as boolean : DEFAULT_ADAPTIVE_ICON[key] === true;
  const { appearance, warningWindow } = input;
  return {
    enabled: bool('enabled'),
    appearance: appearance === 'companion' || appearance === 'static' ? appearance : DEFAULT_ADAPTIVE_ICON.appearance,
    colors: bool('colors'),
    deadlineRing: bool('deadlineRing'),
    sessionRing: bool('sessionRing'),
    animations: bool('animations'),
    breakAnimation: bool('breakAnimation'),
    tray: bool('tray'),
    hover: bool('hover'),
    warningWindow: warningWindow === 1 || warningWindow === 6 || warningWindow === 24 || warningWindow === 72
      ? warningWindow : 'automatic',
  };
}

type FeedbackKind = 'subtask-completed' | 'task-completed' | 'plan-completed';
export interface AdaptiveFeedback {
  kind: FeedbackKind;
  taskId: string;
  stepId?: string;
  at: number;
}

export const FEEDBACK_DURATION: Record<FeedbackKind, number> = {
  'subtask-completed': 1200,
  'task-completed': 1700,
  'plan-completed': 2200,
};

export const ALIVE_LABELS = {
  normal: 'Normal', approaching: 'Approaching', high: 'High urgency', critical: 'Critical',
  imminent: 'Imminent', overdue: 'Overdue', focus: 'Active focus', break: 'Active break',
  'subtask-completed': 'Subtask completed', 'task-completed': 'Task completed',
  'plan-completed': 'Daily plan completed', snoozed: 'Snoozed', empty: 'No tasks',
} as const;

export type AliveKind = keyof typeof ALIVE_LABELS;

export interface AliveWork {
  actionable: boolean;
  snoozed: boolean;
  nearest?: { task: DailyTask; deadline: number; urgency: UrgencyLevel };
}

export function inspectAliveWork(tasks: DailyTask[], now: number): AliveWork {
  const work: AliveWork = { actionable: false, snoozed: false };
  for (const task of tasks) {
    if (task.status === 'completed' || task.archivedAt !== undefined) continue;
    if (!isEligible(task, now)) {
      work.snoozed = true;
      continue;
    }
    work.actionable = true;
    const deadline = effectiveDeadline(task);
    if (deadline === undefined) continue;
    const nearest = work.nearest;
    if (!nearest || deadline < nearest.deadline || (deadline === nearest.deadline && task.id < nearest.task.id)) {
      work.nearest = { task, deadline, urgency: urgencyService.calculateUrgency({ deadline }, now) };
    }
  }
  return work;
}

const HOUR = 60 * MINUTE_MS;
const AUTOMATIC_RING = [
  [0, 0], [URGENCY_HOURS.imminent, 0.16], [URGENCY_HOURS.critical, 0.38],
  [URGENCY_HOURS.high, 0.67], [URGENCY_HOURS.approaching, 1],
] as const;

export function deadlineRingFraction(deadline: number, now: number, window: DeadlineWarningWindow): number | undefined {
  const hoursLeft = Math.max(0, deadline - now) / HOUR;
  if (window !== 'automatic') return hoursLeft <= window ? hoursLeft / window : undefined;
  for (let i = 1; i < AUTOMATIC_RING.length; i++) {
    const [end, endFraction] = AUTOMATIC_RING[i];
    if (hoursLeft > end) continue;
    const [start, startFraction] = AUTOMATIC_RING[i - 1];
    return startFraction + (endFraction - startFraction) * (hoursLeft - start) / (end - start);
  }
  return undefined;
}

export interface AliveVisual {
  appearance: AdaptiveIconPreferences['appearance'];
  kind: AliveKind;
  mark: AliveKind;
  colors: boolean;
  label: string;
  ring?: { type: 'deadline' | 'session'; remaining: number; color: UrgencyLevel | 'focus' | 'break' };
  alert?: 'imminent' | 'overdue';
  feedback?: FeedbackKind;
  motion: boolean;
  breathe: boolean;
}

export function activeFeedback(feedback: AdaptiveFeedback | undefined, now: number): FeedbackKind | undefined {
  return feedback && now >= feedback.at && now < feedback.at + FEEDBACK_DURATION[feedback.kind] ? feedback.kind : undefined;
}

export function resolveAliveVisual({ work, deadlineNow, sessionNow = deadlineNow, session, feedback, prefs, reduceMotion }: {
  work: AliveWork;
  deadlineNow: number;
  sessionNow?: number;
  session?: FocusSession;
  feedback?: FeedbackKind;
  prefs: AdaptiveIconPreferences;
  reduceMotion: boolean;
}): AliveVisual {
  if (!prefs.enabled || prefs.appearance === 'static') {
    return { appearance: 'static', kind: 'normal', mark: 'normal', label: 'MyFocus', colors: false, motion: false, breathe: false };
  }
  const remaining = session ? remainingSessionMs(session, sessionNow) : 0;
  const phase = remaining ? session?.phase : undefined;
  const urgency = work.nearest?.urgency;
  const kind = phase ?? feedback ?? urgency ?? (work.actionable ? 'normal' : work.snoozed ? 'snoozed' : 'empty');
  const alert = phase && (urgency === 'imminent' || urgency === 'overdue') ? urgency : undefined;
  const motion = prefs.animations && !reduceMotion;
  let ring: AliveVisual['ring'];
  if (phase && session && prefs.sessionRing) {
    ring = { type: 'session', remaining: remaining / (session.minutes * MINUTE_MS), color: phase };
  } else if (!phase && prefs.deadlineRing && work.nearest) {
    const fraction = deadlineRingFraction(work.nearest.deadline, deadlineNow, prefs.warningWindow);
    if (fraction !== undefined) ring = { type: 'deadline', remaining: fraction, color: work.nearest.urgency };
  }
  const label = [ALIVE_LABELS[kind], alert && ALIVE_LABELS[alert], phase && feedback && ALIVE_LABELS[feedback]].filter(Boolean).join(' · ');
  return {
    appearance: prefs.appearance, kind, mark: feedback ?? kind, label, ring, alert, feedback,
    colors: prefs.colors, motion, breathe: motion && prefs.breakAnimation && phase === 'break' && session?.pausedRemainingMs === undefined,
  };
}

export function urgencyMotion(previous: AliveKind, kind: AliveKind, motion: boolean): 'pulse' | 'shake' | undefined {
  if (!motion || previous === kind) return undefined;
  return kind === 'critical' ? 'pulse' : kind === 'overdue' ? 'shake' : undefined;
}

export function sessionCountdown(remaining: number): string {
  const seconds = Math.ceil(remaining / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const PREVIEW_MINUTES: Record<UrgencyLevel, number> = {
  normal: 4380, approaching: 2880, high: 720, critical: 180, imminent: 30, overdue: -30,
};

export function previewAliveIcon(kind: AliveKind, prefs: AdaptiveIconPreferences, reduceMotion: boolean, simulatedMinutes?: number) {
  const now = 1_800_000_000_000;
  const minutes = simulatedMinutes ?? (kind in PREVIEW_MINUTES ? PREVIEW_MINUTES[kind as UrgencyLevel] : 180);
  const deadline = now + minutes * MINUTE_MS;
  const isPreviewOfDeadline = simulatedMinutes !== undefined || kind in PREVIEW_MINUTES;
  const task: DailyTask = {
    id: 'icon-preview', title: 'Deadline preview', createdAt: now, priority: 'normal', status: 'pending', subtasks: [],
    deadline: isPreviewOfDeadline ? deadline : undefined,
    snoozedUntil: !isPreviewOfDeadline && kind === 'snoozed' ? now + HOUR : undefined,
  };
  const work = inspectAliveWork(!isPreviewOfDeadline && kind === 'empty' ? [] : [task], now);
  let session: FocusSession | undefined;
  let feedback: FeedbackKind | undefined;
  if (!isPreviewOfDeadline && (kind === 'focus' || kind === 'break')) {
    session = { taskId: task.id, phase: kind, minutes: kind === 'focus' ? 25 : 5,
      endsAt: now + (kind === 'focus' ? 17 : 3) * MINUTE_MS };
  }
  if (!isPreviewOfDeadline && (kind === 'subtask-completed' || kind === 'task-completed' || kind === 'plan-completed')) {
    feedback = kind;
  }
  return { visual: resolveAliveVisual({ work, deadlineNow: now, session, feedback, prefs, reduceMotion }), minutes,
    deadlineLabel: isPreviewOfDeadline ? urgencyService.formatDeadlineSentence(deadline, now) : undefined };
}

export function launcherHoverText(work: AliveWork, focus: DailyTask | undefined, session: FocusSession | undefined,
  deadlineNow: number, sessionNow: number): string {
  const shortTitle = (task: DailyTask) => {
    const characters = Array.from(task.title.replace(/\s+/g, ' '));
    return characters.length > 80 ? `${characters.slice(0, 79).join('')}…` : characters.join('');
  };
  const lines = focus ? ['Current focus', shortTitle(focus)] : ['No task in focus'];
  const nearest = work.nearest;
  if (nearest) {
    if (nearest.task.id !== focus?.id) lines.push('Nearest deadline', shortTitle(nearest.task));
    lines.push(`${urgencyService.formatDeadlineSentence(nearest.deadline, deadlineNow)} · ${ALIVE_LABELS[nearest.urgency]}`);
  } else {
    lines.push(work.snoozed && !work.actionable ? 'Pending tasks are snoozed' : 'No actionable deadline');
  }
  if (focus) lines.push(`Task progress: ${progressService.taskProgress(focus)}%`);
  const remaining = session ? remainingSessionMs(session, sessionNow) : 0;
  if (session && remaining > 0) {
    lines.push(`${session.phase === 'break' ? 'Break' : 'Focus timer'}: ${sessionCountdown(remaining)}${session.pausedRemainingMs !== undefined ? ' · Paused' : ''}`);
  }
  return lines.join('\n');
}
