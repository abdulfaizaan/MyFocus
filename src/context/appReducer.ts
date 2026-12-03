import { AppSettings, AppState, ChecklistTemplate, DailyTask, FocusSession, LongTermGoal, Milestone, Subtask } from '../models/types';
import { notificationService } from '../services/notificationService';
import { currentPlan, localDay, nextRecurringTask, placeInToday } from '../services/workflowService';
import { pauseOrResumeSession } from '../services/presentationService';
import { AdaptiveFeedback } from '../services/adaptiveIconService';

export type Action =
  | { type: 'ADD_TASK'; task: DailyTask }
  | { type: 'CAPTURE_TASK'; task: DailyTask; focus: boolean }
  | { type: 'PATCH_TASK'; id: string; patch: Partial<DailyTask> }
  | { type: 'DELETE_TASK'; id: string }
  | { type: 'TOGGLE_TASK'; id: string; now: number; nextId: string }
  | { type: 'ADD_SUBTASK'; taskId: string; subtask: Subtask }
  | { type: 'PATCH_SUBTASK'; taskId: string; id: string; patch: Partial<Subtask> }
  | { type: 'DELETE_SUBTASK'; taskId: string; id: string }
  | { type: 'TOGGLE_SUBTASK'; taskId: string; id: string; now: number }
  | { type: 'ADD_GOAL'; goal: LongTermGoal }
  | { type: 'PATCH_GOAL'; id: string; patch: Partial<LongTermGoal> }
  | { type: 'DELETE_GOAL'; id: string }
  | { type: 'ADD_MILESTONE'; goalId: string; milestone: Milestone }
  | { type: 'TOGGLE_MILESTONE'; goalId: string; id: string; now: number }
  | { type: 'DELETE_MILESTONE'; goalId: string; id: string }
  | { type: 'SET_FOCUS'; id?: string }
  | { type: 'PATCH_SETTINGS'; patch: Partial<AppSettings> }
  | { type: 'MARK_NOTIFIED'; keys: string[] }
  | { type: 'PRUNE_NOTIFIED' }
  | { type: 'ARCHIVE_COMPLETED'; now: number }
  | { type: 'SET_MANUAL_FOCUS'; id?: string }
  | { type: 'SNOOZE_TASK'; id: string; until?: number }
  | { type: 'SNOOZE_REMINDER'; id: string; until: number }
  | { type: 'PLAN_TODAY'; now: number }
  | { type: 'MOVE_TASK'; id: string; to: 'today' | 'later' | 'inbox'; now: number }
  | { type: 'SET_SESSION'; session?: FocusSession }
  | { type: 'TOGGLE_SESSION_PAUSE'; now: number }
  | { type: 'SAVE_TEMPLATE'; template: ChecklistTemplate }
  | { type: 'REMOVE_TEMPLATE'; id: string }
  | { type: 'REPLACE_STATE'; state: AppState };

export interface LiveAppState {
  state: AppState;
  adaptiveFeedback?: AdaptiveFeedback;
}

export function reduceLiveApp(live: LiveAppState, action: Action): LiveAppState {
  const previous = live.state;
  const state = appReducer(previous, action);
  let adaptiveFeedback = live.adaptiveFeedback;
  switch (action.type) {
    case 'TOGGLE_TASK': {
      const task = previous.dailyTasks.find((entry) => entry.id === action.id);
      if (task?.status === 'pending') {
        const planned = currentPlan(previous.todayPlan, action.now)?.taskIds;
        const finishedPlan = planned?.includes(task.id) && planned.every((id) =>
          state.dailyTasks.some((entry) => entry.id === id && entry.status === 'completed'));
        adaptiveFeedback = { kind: finishedPlan ? 'plan-completed' : 'task-completed', taskId: task.id, at: action.now };
      } else if (adaptiveFeedback?.taskId === action.id) {
        adaptiveFeedback = undefined;
      }
      break;
    }
    case 'TOGGLE_SUBTASK': {
      const task = previous.dailyTasks.find((entry) => entry.id === action.taskId);
      const step = task?.subtasks.find((entry) => entry.id === action.id);
      if (step?.status === 'pending' && task?.status === 'pending') {
        adaptiveFeedback = { kind: 'subtask-completed', taskId: task.id, stepId: step.id, at: action.now };
      } else if (adaptiveFeedback?.stepId === action.id && adaptiveFeedback?.taskId === action.taskId) {
        adaptiveFeedback = undefined;
      }
      break;
    }
    case 'DELETE_TASK':
      if (adaptiveFeedback?.taskId === action.id) adaptiveFeedback = undefined;
      break;
    case 'REPLACE_STATE':
      adaptiveFeedback = undefined;
      break;
  }
  return previous === state && adaptiveFeedback === live.adaptiveFeedback ? live : { state, adaptiveFeedback };
}

/* ------------------------------------------------------------------ *
 * Reducer
 * ------------------------------------------------------------------ */

const mapTask = (
  state: AppState,
  id: string,
  fn: (task: DailyTask) => DailyTask
): AppState => ({
  ...state,
  dailyTasks: state.dailyTasks.map((t) => (t.id === id ? fn(t) : t)),
});

const mapGoal = (
  state: AppState,
  id: string,
  fn: (goal: LongTermGoal) => LongTermGoal
): AppState => ({
  ...state,
  longTermGoals: state.longTermGoals.map((g) => (g.id === id ? fn(g) : g)),
});

export function appReducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'ADD_TASK':
      return { ...state, dailyTasks: [...state.dailyTasks, action.task] };

    case 'CAPTURE_TASK':
      return {
        ...state,
        dailyTasks: [...state.dailyTasks, action.task],
        manualFocusTaskId: action.focus ? action.task.id : state.manualFocusTaskId,
        focusSession: action.focus ? undefined : state.focusSession,
      };

    case 'PATCH_TASK':
      return mapTask(state, action.id, (t) => {
        const changedDeadline = 'deadline' in action.patch && t.deadline !== action.patch.deadline;
        return { ...t, ...action.patch, remindAfter: changedDeadline ? undefined : t.remindAfter };
      });

    case 'DELETE_TASK':
      return {
        ...state,
        dailyTasks: state.dailyTasks.filter((t) => t.id !== action.id),
        focusTaskId: state.focusTaskId === action.id ? undefined : state.focusTaskId,
        manualFocusTaskId: state.manualFocusTaskId === action.id ? undefined : state.manualFocusTaskId,
        focusSession: state.focusSession?.taskId === action.id ? undefined : state.focusSession,
      };

    case 'TOGGLE_TASK': {
      const next = mapTask(state, action.id, (t) =>
        t.status === 'completed'
          ? { ...t, status: 'pending', completedAt: undefined, archivedAt: undefined }
          : { ...t, status: 'completed', completedAt: action.now, snoozedUntil: undefined, remindAfter: undefined }
      );
      // Completing the focus task releases focus so the next one is chosen.
      const task = next.dailyTasks.find((t) => t.id === action.id);
      const completed = task?.status === 'completed';
      const upcoming = completed ? nextRecurringTask(task, next.dailyTasks, action.now, action.nextId) : undefined;
      return {
        ...next,
        dailyTasks: upcoming ? [...next.dailyTasks, upcoming] : next.dailyTasks,
        focusTaskId: completed && state.focusTaskId === action.id ? undefined : next.focusTaskId,
        manualFocusTaskId: completed && state.manualFocusTaskId === action.id ? undefined : next.manualFocusTaskId,
        focusSession: completed && state.focusSession?.taskId === action.id ? undefined : next.focusSession,
      };
    }

    case 'ADD_SUBTASK':
      return mapTask(state, action.taskId, (t) => ({
        ...t,
        subtasks: [...t.subtasks, action.subtask],
      }));

    case 'PATCH_SUBTASK':
      return mapTask(state, action.taskId, (t) => ({
        ...t,
        subtasks: t.subtasks.map((s) => (s.id === action.id ? { ...s, ...action.patch } : s)),
      }));

    case 'DELETE_SUBTASK':
      return mapTask(state, action.taskId, (t) => ({
        ...t,
        subtasks: t.subtasks.filter((s) => s.id !== action.id),
      }));

    case 'TOGGLE_SUBTASK':
      return mapTask(state, action.taskId, (t) => ({
        ...t,
        subtasks: t.subtasks.map((s) =>
          s.id === action.id
            ? s.status === 'completed'
              ? { ...s, status: 'pending', completedAt: undefined }
              : { ...s, status: 'completed', completedAt: action.now }
            : s
        ),
      }));

    case 'ADD_GOAL':
      return { ...state, longTermGoals: [...state.longTermGoals, action.goal] };

    case 'PATCH_GOAL':
      return mapGoal(state, action.id, (g) => ({ ...g, ...action.patch }));

    case 'DELETE_GOAL':
      return {
        ...state,
        longTermGoals: state.longTermGoals.filter((g) => g.id !== action.id),
        // Tasks outlive their goal; they just lose the link.
        dailyTasks: state.dailyTasks.map((t) =>
          t.parentLongTermGoalId === action.id ? { ...t, parentLongTermGoalId: undefined } : t
        ),
      };

    case 'ADD_MILESTONE':
      return mapGoal(state, action.goalId, (g) => ({
        ...g,
        milestones: [...g.milestones, action.milestone],
      }));

    case 'TOGGLE_MILESTONE':
      return mapGoal(state, action.goalId, (g) => ({
        ...g,
        milestones: g.milestones.map((m) =>
          m.id === action.id
            ? m.status === 'completed'
              ? { ...m, status: 'pending', completedAt: undefined }
              : { ...m, status: 'completed', completedAt: action.now }
            : m
        ),
      }));

    case 'DELETE_MILESTONE':
      return mapGoal(state, action.goalId, (g) => ({
        ...g,
        milestones: g.milestones.filter((m) => m.id !== action.id),
      }));

    case 'SET_FOCUS':
      return { ...state, focusTaskId: action.id };

    case 'PATCH_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.patch } };

    case 'MARK_NOTIFIED':
      return { ...state, notifiedKeys: [...new Set([...state.notifiedKeys, ...action.keys])] };

    case 'PRUNE_NOTIFIED': {
      const pruned = notificationService.prune(state.notifiedKeys, state.dailyTasks);
      return pruned.length === state.notifiedKeys.length ? state : { ...state, notifiedKeys: pruned };
    }

    case 'ARCHIVE_COMPLETED':
      return {
        ...state,
        dailyTasks: state.dailyTasks.map((task) =>
          task.status === 'completed' && !task.archivedAt ? { ...task, archivedAt: action.now } : task
        ),
      };

    case 'SET_MANUAL_FOCUS': {
      const next = action.id ? mapTask(state, action.id, (task) => ({ ...task, snoozedUntil: undefined })) : state;
      return {
        ...next,
        manualFocusTaskId: action.id,
        focusSession: action.id && next.focusSession?.taskId !== action.id ? undefined : next.focusSession,
      };
    }

    case 'SNOOZE_TASK':
      return mapTask({
        ...state,
        manualFocusTaskId: state.manualFocusTaskId === action.id ? undefined : state.manualFocusTaskId,
        focusSession: state.focusSession?.taskId === action.id ? undefined : state.focusSession,
      }, action.id, (task) => ({ ...task, snoozedUntil: action.until }));

    case 'SNOOZE_REMINDER':
      return mapTask(state, action.id, (task) => ({ ...task, remindAfter: action.until }));

    case 'PLAN_TODAY':
      return currentPlan(state.todayPlan, action.now) ? state : {
        ...state, todayPlan: { day: localDay(action.now), taskIds: [] },
      };

    case 'MOVE_TASK': {
      const plan = currentPlan(state.todayPlan, action.now);
      const destination = action.to;
      if (destination === 'today') {
        const todayPlan = placeInToday(state.dailyTasks, plan, action.id, action.now);
        return todayPlan.taskIds.includes(action.id)
          ? mapTask({ ...state, todayPlan }, action.id, (task) => ({ ...task, bucket: undefined }))
          : state;
      }
      const todayPlan = plan && { ...plan, taskIds: plan.taskIds.filter((id) => id !== action.id) };
      const manualFocusTaskId = state.manualFocusTaskId === action.id ? undefined : state.manualFocusTaskId;
      return mapTask({ ...state, todayPlan, manualFocusTaskId }, action.id, (task) => ({ ...task, bucket: destination }));
    }

    case 'SET_SESSION':
      return { ...state, focusSession: action.session };

    case 'TOGGLE_SESSION_PAUSE':
      return state.focusSession
        ? { ...state, focusSession: pauseOrResumeSession(state.focusSession, action.now) }
        : state;

    case 'SAVE_TEMPLATE':
      return { ...state, templates: [...state.templates, action.template] };

    case 'REMOVE_TEMPLATE':
      return { ...state, templates: state.templates.filter((template) => template.id !== action.id) };

    case 'REPLACE_STATE':
      return action.state;

    default:
      return state;
  }
}
