import { DailyPlan, DailyTask, RepeatCadence, Subtask } from '../models/types';

export const MAX_TODAY_TASKS = 3;
export const MINUTE_MS = 60_000;

export function localDay(timestamp: number): string {
  const date = new Date(timestamp);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function tomorrowMorning(now: number): number {
  const date = new Date(now);
  date.setDate(date.getDate() + 1);
  date.setHours(9, 0, 0, 0);
  return date.getTime();
}

export function parseCapture(input: string, now: number): { title: string; deadline?: number } {
  const title = input.trim();
  const match = /^(.*?)\s+(today|tomorrow)(?:\s+(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?)?$/i.exec(title);
  if (!match || !match[1].trim()) return { title };

  const [, taskTitle, day, rawHours, rawMinutes, period] = match;
  const hours = rawHours === undefined ? 17 : Number(rawHours);
  const minutes = rawMinutes === undefined ? 0 : Number(rawMinutes);
  if (minutes > 59 || (period ? hours < 1 || hours > 12 : hours > 23)) return { title };
  const date = new Date(now);
  if (day.toLowerCase() === 'tomorrow') date.setDate(date.getDate() + 1);
  const localHour = period ? (hours % 12) + (period.toLowerCase() === 'pm' ? 12 : 0) : hours;
  date.setHours(localHour, minutes, 0, 0);
  return { title: taskTitle.trim(), deadline: date.getTime() };
}

export function currentPlan(plan: DailyPlan | undefined, now: number): DailyPlan | undefined {
  return plan?.day === localDay(now) ? plan : undefined;
}

export function placeInToday(tasks: DailyTask[], plan: DailyPlan | undefined, id: string, now: number): DailyPlan {
  const pendingIds = new Set(tasks.filter((task) => task.status === 'pending').map((task) => task.id));
  const taskIds = (currentPlan(plan, now)?.taskIds ?? []).filter((taskId) => pendingIds.has(taskId));
  if (pendingIds.has(id) && !taskIds.includes(id) && taskIds.length < MAX_TODAY_TASKS) taskIds.push(id);
  return { day: localDay(now), taskIds };
}

export function isEligible(task: DailyTask, now: number): boolean {
  return task.status === 'pending' && (task.snoozedUntil ?? 0) <= now;
}

export function mergeEditedSubtasks(current: Subtask[], edited: Subtask[]): Subtask[] {
  const byId = new Map(current.map((step) => [step.id, step]));
  return edited.map((step) => {
    const live = byId.get(step.id);
    return { ...step, title: step.title.trim(), status: live?.status ?? step.status,
      completedAt: live ? live.completedAt : step.completedAt };
  });
}

/** Advances by calendar days to preserve the user's wall-clock deadline through DST. */
export function nextOccurrence(cadence: RepeatCadence, due: number | undefined, now: number): number {
  const date = new Date(due ?? now);
  if (due === undefined) date.setHours(17, 0, 0, 0);
  const anchorDay = date.getDay();
  if (date.getTime() < now) {
    const today = new Date(now);
    date.setFullYear(today.getFullYear(), today.getMonth(), today.getDate());
    if (cadence === 'weekly') date.setDate(date.getDate() + (anchorDay - date.getDay() + 7) % 7);
  } else {
    date.setDate(date.getDate() + (cadence === 'weekly' ? 7 : 1));
  }
  if (date.getTime() <= now) date.setDate(date.getDate() + (cadence === 'weekly' ? 7 : 1));
  while (cadence === 'weekdays' && (date.getDay() === 0 || date.getDay() === 6)) {
    date.setDate(date.getDate() + 1);
  }
  return date.getTime();
}

export function nextRecurringTask(task: DailyTask, tasks: DailyTask[], now: number, id: string): DailyTask | undefined {
  if (!task.repeat || tasks.some((next) => next.previousOccurrenceId === task.id)) return undefined;
  return {
    ...task,
    id,
    previousOccurrenceId: task.id,
    createdAt: now,
    deadline: nextOccurrence(task.repeat, task.deadline, now),
    status: 'pending',
    completedAt: undefined,
    archivedAt: undefined,
    snoozedUntil: undefined,
    remindAfter: undefined,
    bucket: 'later',
    subtasks: task.subtasks.map((sub, index) => ({
      id: `${id}-${index}`,
      title: sub.title,
      priority: sub.priority,
      status: 'pending',
    })),
  };
}
