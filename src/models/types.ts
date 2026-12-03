export type Priority = 'low' | 'normal' | 'high' | 'critical';
export type Status = 'pending' | 'completed';
export type RepeatCadence = 'daily' | 'weekdays' | 'weekly';
export type TaskBucket = 'inbox' | 'later';
export type GoalStatus = 'active' | 'completed' | 'archived';
export type UrgencyLevel =
  | 'normal'
  | 'approaching'
  | 'high'
  | 'critical'
  | 'imminent'
  | 'overdue';

/** Which window chrome is being rendered. The widget and the full app are the same page. */
export type ViewMode = 'collapsed' | 'widget' | 'app';

export type WidgetPresentation = 'compact' | 'expanded' | 'deep';
export type NavSection = 'daily' | 'inbox' | 'longterm' | 'history' | 'settings';

export type AdaptiveIconAppearance = 'professional' | 'companion' | 'static';
export type DeadlineWarningWindow = 'automatic' | 1 | 6 | 24 | 72;

export interface AdaptiveIconPreferences {
  enabled: boolean;
  appearance: AdaptiveIconAppearance;
  colors: boolean;
  deadlineRing: boolean;
  sessionRing: boolean;
  animations: boolean;
  breakAnimation: boolean;
  tray: boolean;
  hover: boolean;
  warningWindow: DeadlineWarningWindow;
}

/** Level 3. Cannot contain children — the hierarchy stops here. */
export interface Subtask {
  id: string;
  title: string;
  deadline?: number;
  priority: Priority;
  status: Status;
  completedAt?: number;
}

/** Level 2. Where execution happens. */
export interface DailyTask {
  id: string;
  title: string;
  description?: string;
  /** Optional link up to a long-term goal, for progress roll-up. */
  parentLongTermGoalId?: string;
  createdAt: number;
  deadline?: number;
  priority: Priority;
  status: Status;
  completedAt?: number;
  subtasks: Subtask[];
  bucket?: TaskBucket;
  archivedAt?: number;
  snoozedUntil?: number;
  remindAfter?: number;
  repeat?: RepeatCadence;
  previousOccurrenceId?: string;
}

export interface DailyPlan {
  day: string;
  taskIds: string[];
}

export interface FocusSession {
  taskId: string;
  phase: 'focus' | 'break';
  endsAt: number;
  minutes: number;
  workMinutes?: number;
  pausedRemainingMs?: number;
}

export interface ChecklistTemplate {
  id: string;
  title: string;
  subtasks: string[];
}

export interface Shortcuts {
  toggle: string;
  capture: string;
}

/**
 * A checkpoint on a long-term goal that is not day-to-day work.
 * Milestones are checked off by hand; tasks are rolled up automatically.
 */
export interface Milestone {
  id: string;
  title: string;
  status: Status;
  completedAt?: number;
}

/** Level 1. Direction, not execution. */
export interface LongTermGoal {
  id: string;
  title: string;
  description?: string;
  createdAt: number;
  targetDate?: number;
  status: GoalStatus;
  milestones: Milestone[];
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'system';
  adaptiveIcon: AdaptiveIconPreferences;
  alwaysOnTop: boolean;
  widgetOpacity: number;
  widgetDefault: Exclude<WidgetPresentation, 'deep'>;
  autoDeepFocus: boolean;
  reduceMotion: boolean;
  startWithWindows: boolean;
  notificationsEnabled: boolean;
  finalHourReminders: boolean;
  overdueReminders: boolean;
  notificationSound: boolean;
  /** Hours before a deadline at which the first warning fires. */
  deadlineWarningHours: number;
  shortcuts: Shortcuts;
}

export interface AppState {
  dailyTasks: DailyTask[];
  longTermGoals: LongTermGoal[];
  settings: AppSettings;
  /** Task that currently holds focus. Persisted so focus survives a restart. */
  focusTaskId?: string;
  manualFocusTaskId?: string;
  todayPlan?: DailyPlan;
  focusSession?: FocusSession;
  templates: ChecklistTemplate[];
  /** Deadline reminders accepted by the OS, keyed by task, deadline, and stage. */
  notifiedKeys: string[];
  schemaVersion: number;
}

export const SCHEMA_VERSION = 3;

export const DEFAULT_SHORTCUTS: Shortcuts = { toggle: 'Ctrl+Space', capture: 'Ctrl+N' };

export const PRIORITY_LABELS: Record<Priority, string> = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  critical: 'Critical',
};
