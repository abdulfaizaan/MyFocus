import { AppSettings, DailyTask } from '../models/types';
import { urgencyService } from './urgencyService';
import { isTauri } from './windowService';

const HOUR_MS = 3_600_000;

export type ReminderAction = {
  taskId: string;
  deadline: number;
  action: 'open' | 'snooze';
};

type ReminderStatus = 'available' | 'blocked' | 'unknown';

export type NotificationIntent = {
  key: string;
  settles: string[];
  taskId: string;
  deadline: number;
  title: string;
  body: string;
};

function reminderKey(task: DailyTask, stage: string): string {
  return JSON.stringify([task.id, task.deadline, task.remindAfter ?? 0, stage]);
}

function reminderStage(task: DailyTask, now: number, settings: AppSettings): string | undefined {
  const remaining = (task.deadline ?? now) - now;
  if (remaining <= 0) return settings.overdueReminders ? 'overdue' : undefined;
  if (remaining <= HOUR_MS && settings.finalHourReminders) return 'final';
  return remaining <= settings.deadlineWarningHours * HOUR_MS ? 'warning' : undefined;
}

export const notificationService = {
  pending(
    tasks: DailyTask[],
    alreadySent: string[],
    settings: AppSettings,
    now: number = Date.now()
  ): NotificationIntent[] {
    if (!settings.notificationsEnabled) return [];
    const sent = new Set(alreadySent);
    const intents: NotificationIntent[] = [];

    for (const task of tasks) {
      if (task.status !== 'pending' || task.deadline === undefined) continue;
      if (Math.max(task.snoozedUntil ?? 0, task.remindAfter ?? 0) > now) continue;
      const stage = reminderStage(task, now, settings);
      const stageKey = stage && reminderKey(task, stage);
      const snoozeKey = task.remindAfter ? reminderKey(task, 'snoozed') : undefined;
      const isSnoozedReminder = snoozeKey && !sent.has(snoozeKey);
      const key = isSnoozedReminder ? snoozeKey : stageKey;
      // After sleep, deliver the current stage once. Earlier stages never replay.
      if (!key || sent.has(key)) continue;
      intents.push({
        key,
        settles: isSnoozedReminder && stageKey ? [key, stageKey] : [key],
        taskId: task.id,
        deadline: task.deadline,
        title: stage === 'overdue' ? 'Task overdue' : stage === 'final' ? 'Due within the hour' : 'Deadline reminder',
        body: task.title + ' · ' + urgencyService.formatDeadlineSentence(task.deadline, now),
      });
    }
    return intents;
  },

  async status(): Promise<ReminderStatus> {
    if (isTauri()) {
      const { invoke } = await import('@tauri-apps/api/tauri');
      return invoke<ReminderStatus>('reminder_status');
    }
    return typeof Notification !== 'undefined' && Notification.permission === 'granted' ? 'available' : 'blocked';
  },

  async requestBrowserPermission(): Promise<void> {
    if (!isTauri() && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  },

  async deliver(intent: NotificationIntent, sound: boolean, test = false): Promise<void> {
    if (isTauri()) {
      const { invoke } = await import('@tauri-apps/api/tauri');
      await invoke('show_reminder', {
        taskId: test ? null : intent.taskId,
        deadline: intent.deadline,
        title: intent.title,
        body: intent.body,
        sound,
      });
      return;
    }
    if ((await this.status()) !== 'available') throw new Error('Notifications are blocked or unavailable.');
    new Notification(intent.title, { body: intent.body, silent: !sound });
  },

  prune(keys: string[], tasks: DailyTask[]): string[] {
    const currentKeys = new Set(
      tasks.flatMap((task) => ['warning', 'final', 'overdue', 'snoozed'].map((stage) => reminderKey(task, stage)))
    );
    return keys.filter((key) => currentKeys.has(key));
  },
};
