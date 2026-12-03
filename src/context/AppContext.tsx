import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  ReactNode,
} from 'react';
import {
  AppSettings,
  AppState,
  DailyTask,
  FocusSession,
  LongTermGoal,
  Priority,
  RepeatCadence,
  Shortcuts,
  Subtask,
  TaskBucket,
  ViewMode,
  WidgetPresentation,
} from '../models/types';
import { persistenceService, emptyState } from '../services/persistenceService';
import { focusService } from '../services/focusService';
import { notificationService, ReminderAction } from '../services/notificationService';
import { windowService } from '../services/windowService';
import {
  currentPlan, isEligible, MINUTE_MS, tomorrowMorning,
} from '../services/workflowService';
import { urgencyService } from '../services/urgencyService';
import { appReducer, reduceLiveApp } from './appReducer';
import { AdaptiveFeedback } from '../services/adaptiveIconService';
import { resolveWidgetPresentation } from '../services/presentationService';

/* ------------------------------------------------------------------ *
 * Actions
 * ------------------------------------------------------------------ */

export type NewTaskInput = {
  title: string;
  description?: string;
  deadline?: number;
  priority: Priority;
  parentLongTermGoalId?: string;
  subtaskTitles?: string[];
  repeat?: RepeatCadence;
  bucket?: TaskBucket;
};

export type NewGoalInput = {
  title: string;
  description?: string;
  targetDate?: number;
  milestoneTitles?: string[];
};

interface AppContextValue {
  state: AppState;
  adaptiveFeedback?: AdaptiveFeedback;
  /** Ticks every 30s so deadline labels and urgency stay live without per-row timers. */
  now: number;

  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  widgetPresentation: WidgetPresentation;
  setWidgetPresentation: (presentation: WidgetPresentation) => void;
  openTask: (id: string) => void;
  windowError: boolean;
  clearWindowError: () => void;
  captureOpen: boolean;
  openCapture: () => void;
  closeCapture: (showWidget?: boolean) => Promise<void>;
  requestedTaskId?: string;
  clearRequestedTask: () => void;

  focusTask: DailyTask | null;
  focusReason: string;
  otherTasks: DailyTask[];
  completedTasks: DailyTask[];
  archivedTasks: DailyTask[];
  urgentTask?: DailyTask;
  urgentTasks: DailyTask[];
  todayIds: string[];
  planning: boolean;
  inboxTasks: DailyTask[];
  laterTasks: DailyTask[];
  saveError: boolean;
  shortcutError: string;

  addTask: (input: NewTaskInput) => string | undefined;
  captureTask: (input: NewTaskInput, focus: boolean) => void;
  patchTask: (id: string, patch: Partial<DailyTask>) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  rescheduleTask: (id: string, deadline: number) => void;

  addSubtask: (taskId: string, title: string, extra?: Partial<Subtask>) => void;
  patchSubtask: (taskId: string, id: string, patch: Partial<Subtask>) => void;
  deleteSubtask: (taskId: string, id: string) => void;
  toggleSubtask: (taskId: string, id: string) => void;

  addGoal: (input: NewGoalInput) => void;
  patchGoal: (id: string, patch: Partial<LongTermGoal>) => void;
  deleteGoal: (id: string) => void;
  addMilestone: (goalId: string, title: string) => void;
  toggleMilestone: (goalId: string, id: string) => void;
  deleteMilestone: (goalId: string, id: string) => void;

  patchSettings: (patch: Partial<AppSettings>) => void;
  setShortcut: (kind: keyof Shortcuts, shortcut: string) => Promise<void>;
  archiveCompleted: () => void;
  focusOn: (id?: string) => void;
  snoozeTask: (id: string, wake?: boolean) => void;
  planToday: () => void;
  moveTask: (id: string, to: 'today' | 'later' | 'inbox') => void;
  startSession: (taskId: string, minutes: number, phase?: FocusSession['phase']) => void;
  endSession: () => void;
  toggleSessionPause: () => void;
  saveTemplate: (task: DailyTask) => void;
  removeTemplate: (id: string) => void;
  exportData: () => string;
  restoreData: (next: AppState) => void;
  undoRestore: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const TICK_MS = 30_000;

function buildTask(input: NewTaskInput): DailyTask | undefined {
  const title = input.title.trim();
  if (!title) return undefined;
  return {
    id: crypto.randomUUID(),
    title,
    description: input.description?.trim() || undefined,
    parentLongTermGoalId: input.parentLongTermGoalId || undefined,
    createdAt: Date.now(),
    deadline: input.deadline,
    priority: input.priority,
    status: 'pending',
    repeat: input.repeat,
    bucket: input.bucket,
    subtasks: (input.subtaskTitles ?? []).map((value) => value.trim()).filter(Boolean).map((value) => ({
      id: crypto.randomUUID(),
      title: value,
      priority: 'normal',
      status: 'pending',
    })),
  };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [{ state, adaptiveFeedback }, dispatch] = useReducer(reduceLiveApp, undefined, () => ({ state: persistenceService.load() }));
  const [viewMode, setViewModeState] = useState<ViewMode>('collapsed');
  const [widgetOverride, setWidgetOverride] = useState<WidgetPresentation>();
  const widgetPresentation = resolveWidgetPresentation(state.settings, state.focusSession, widgetOverride);
  const [now, setNow] = useState(() => Date.now());
  const [captureOpen, setCaptureOpen] = useState(false);
  const [requestedTaskId, setRequestedTaskId] = useState<string>();
  const [saveError, setSaveError] = useState(false);
  const [shortcutError, setShortcutError] = useState('');
  const [windowError, setWindowError] = useState(false);
  const capturePending = useRef(false);
  const latest = useRef({ state, viewMode });
  latest.current = { state, viewMode };
  const changeView = useCallback((mode: ViewMode) => {
    if (mode === 'collapsed') setWidgetOverride(undefined);
    setViewModeState(mode);
  }, []);

  const openCapture = useCallback(() => {
    if (capturePending.current) return;
    capturePending.current = true;
    const { state, viewMode } = latest.current;
    void windowService.beginCapture(viewMode, state.settings.alwaysOnTop).then(() => setCaptureOpen(true), (error) => {
      capturePending.current = false;
      console.error('Could not open Quick Capture.', error);
      setWindowError(true);
    });
  }, []);

  const closeCapture = useCallback(async (showWidget = false) => {
    try {
      await windowService.endCapture(showWidget, latest.current.state.settings.alwaysOnTop);
      if (showWidget) setViewModeState('widget');
    } finally {
      capturePending.current = false;
      setCaptureOpen(false);
    }
  }, []);

  /* Clock. One timer for the whole app. */
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const id = window.setInterval(refresh, TICK_MS);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  /* Persist on every change. */
  useEffect(() => {
    setSaveError(!persistenceService.save(state));
  }, [state]);

  const plan = currentPlan(state.todayPlan, now);
  const orderedTasks = useMemo(() => focusService.rankTasks(state.dailyTasks, now), [state.dailyTasks, now]);
  const candidates = useMemo(() => orderedTasks.filter((task) =>
    plan ? plan.taskIds.includes(task.id) : !task.bucket
  ), [orderedTasks, plan]);
  const sessionFocus = state.focusSession?.phase === 'focus'
    ? orderedTasks.find((task) => task.id === state.focusSession?.taskId) : undefined;
  const manualFocus = orderedTasks.find((task) => task.id === state.manualFocusTaskId);
  const automaticFocus = focusService.chooseRanked(candidates, state.focusTaskId, now);
  const focusTask = sessionFocus ?? manualFocus ?? automaticFocus;
  const focusReason = sessionFocus ? 'Focus session'
    : manualFocus ? 'Chosen by you'
    : focusTask && candidates[0]?.id !== focusTask.id ? 'Keeping focus while scores are close'
    : focusTask ? focusService.explain(focusTask, now) : '';

  useEffect(() => {
    if (focusTask && focusTask.id !== state.focusTaskId) {
      dispatch({ type: 'SET_FOCUS', id: focusTask.id });
    } else if (!focusTask && state.focusTaskId) {
      dispatch({ type: 'SET_FOCUS', id: undefined });
    }
  }, [focusTask, state.focusTaskId]);

  const otherTasks = candidates.filter((task) => task.id !== focusTask?.id);
  const outsidePlan = state.dailyTasks.filter((task) =>
    task.status === 'pending'
    && (plan ? !plan.taskIds.includes(task.id) : !!task.bucket || !isEligible(task, now))
  );
  const inboxTasks = outsidePlan.filter((task) => task.bucket === 'inbox' && isEligible(task, now));
  const laterTasks = [
    ...outsidePlan.filter((task) => !inboxTasks.includes(task)),
    ...state.dailyTasks.filter((task) => plan?.taskIds.includes(task.id)
      && task.status === 'pending' && !isEligible(task, now)),
  ];
  const urgentTasks = orderedTasks.filter((task) => {
    if (task.id === focusTask?.id || !(plan ? !plan.taskIds.includes(task.id) : !!task.bucket)) return false;
    return ['overdue', 'imminent', 'critical'].includes(urgencyService.effectiveUrgency(task, now));
  });
  const urgentTask = urgentTasks[0];

  const completedTasks = useMemo(
    () =>
      state.dailyTasks
        .filter((t) => t.status === 'completed')
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
    [state.dailyTasks]
  );
  const archivedTasks = completedTasks.filter((task) => !!task.archivedAt);

  /* Theme. Applied to <html> so both window modes share it. */
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const resolved =
        state.settings.theme === 'system'
          ? media.matches
            ? 'dark'
            : 'light'
          : state.settings.theme;
      document.documentElement.dataset.theme = resolved;
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [state.settings.theme]);

  const notifying = useRef(false);
  const restoreEpoch = useRef(0);
  useEffect(() => {
    if (notifying.current) return;
    const intents = notificationService.pending(
      state.dailyTasks,
      state.notifiedKeys,
      state.settings,
      now
    );
    if (intents.length === 0) return;

    const epoch = restoreEpoch.current;
    notifying.current = true;
    void (async () => {
      try {
        if ((await notificationService.status()) === 'blocked') return;
        for (const intent of intents) {
          const current = latest.current.state;
          if (epoch !== restoreEpoch.current || !current.settings.notificationsEnabled) return;
          const task = current.dailyTasks.find((entry) => entry.id === intent.taskId);
          if (!task || !notificationService.pending([task], current.notifiedKeys, current.settings, Date.now())
            .some((eligible) => eligible.key === intent.key)) continue;
          try {
            await notificationService.deliver(intent, current.settings.notificationSound);
            if (epoch === restoreEpoch.current) dispatch({ type: 'MARK_NOTIFIED', keys: intent.settles });
          } catch (error) {
            console.error('Could not deliver a deadline reminder.', error);
          }
        }
      } catch (error) {
        console.error('Could not send a deadline reminder.', error);
      } finally {
        notifying.current = false;
      }
    })();
  }, [state.dailyTasks, state.notifiedKeys, state.settings, now]);

  useEffect(() => {
    dispatch({ type: 'PRUNE_NOTIFIED' });
  }, [state.dailyTasks]);

  /* Native window: mode, always-on-top, autostart. */
  const nativePresentation = viewMode === 'widget' ? widgetPresentation : undefined;
  useEffect(() => {
    if (captureOpen || capturePending.current) return;
    const modeChange = viewMode === 'collapsed'
      ? windowService.applyLogoMode(state.settings.alwaysOnTop)
      : windowService.applyViewMode(viewMode, state.settings.alwaysOnTop, nativePresentation ?? 'compact');
    void modeChange.catch((error) => {
      console.error('Could not change the presentation.', error);
      setWindowError(true);
    });
  }, [viewMode, state.settings.alwaysOnTop, nativePresentation]);

  useEffect(() => {
    document.documentElement.toggleAttribute('data-reduced-motion', state.settings.reduceMotion);
  }, [state.settings.reduceMotion]);

  const previousAutostart = useRef<boolean>();
  useEffect(() => {
    const next = state.settings.startWithWindows;
    const previous = previousAutostart.current;
    previousAutostart.current = next;
    if (previous !== next && (next || previous !== undefined)) {
      void windowService.setAutostart(next).catch((error) => {
        console.error('Could not change Windows startup.', error);
        const current = latest.current.state.settings.startWithWindows;
        if (current === next) {
          const recovered = previous ?? false;
          previousAutostart.current = recovered;
          dispatch({ type: 'PATCH_SETTINGS', patch: { startWithWindows: recovered } });
        }
        setWindowError(true);
      });
    }
  }, [state.settings.startWithWindows]);

  useEffect(() => {
    if (viewMode === 'app' || captureOpen) return;
    const tracking = windowService.watchPosition();
    return () => { void tracking.then((dispose) => dispose(), console.error); };
  }, [viewMode, captureOpen]);

  useEffect(() => {
    const subscriptions = [
      windowService.listen('tray://open-widget', () => setViewModeState('widget')),
      windowService.listen('tray://open-full-app', () => setViewModeState('app')),
      windowService.listen('tray://add-task', openCapture),
      windowService.listen('tray://toggle-startup', () => {
        dispatch({ type: 'PATCH_SETTINGS', patch: { startWithWindows: !latest.current.state.settings.startWithWindows } });
      }),
      windowService.listen('tray://toggle-aot', () => {
        dispatch({ type: 'PATCH_SETTINGS', patch: { alwaysOnTop: !latest.current.state.settings.alwaysOnTop } });
      }),
      windowService.listen<ReminderAction>('reminder://action', (payload) => {
        const task = latest.current.state.dailyTasks.find((entry) => entry.id === payload.taskId);
        if (!task || task.deadline !== payload.deadline || task.status !== 'pending') return;
        if (payload.action === 'snooze') {
          dispatch({ type: 'SNOOZE_REMINDER', id: task.id, until: Date.now() + 10 * MINUTE_MS });
        } else {
          setRequestedTaskId(task.id);
          setViewModeState('app');
          void windowService.show();
        }
      }),
    ];
    return () => subscriptions.forEach((subscription) => void subscription.then((dispose) => dispose()));
  }, [openCapture]);

  const { capture, toggle } = state.settings.shortcuts;
  useEffect(() => {
    let active = true;
    void Promise.allSettled([
      windowService.configureShortcut('toggle', toggle),
      windowService.configureShortcut('capture', capture),
    ]).then((results) => {
      const errors = results.flatMap((result) => result.status === 'rejected' ? [String(result.reason)] : []);
      if (active) setShortcutError(errors.join(' '));
    });
    return () => { active = false; };
  }, [capture, toggle]);

  /* ---------------- commands ---------------- */

  const addTask = useCallback((input: NewTaskInput) => {
    const task = buildTask(input);
    if (!task) return undefined;
    dispatch({ type: 'ADD_TASK', task });
    return task.id;
  }, []);

  const addGoal = useCallback((input: NewGoalInput) => {
    const title = input.title.trim();
    if (!title) return;

    const goal: LongTermGoal = {
      id: crypto.randomUUID(),
      title,
      description: input.description?.trim() || undefined,
      createdAt: Date.now(),
      targetDate: input.targetDate,
      status: 'active',
      milestones: (input.milestoneTitles ?? [])
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => ({ id: crypto.randomUUID(), title: t, status: 'pending' as const })),
    };
    dispatch({ type: 'ADD_GOAL', goal });
  }, []);

  const value: AppContextValue = {
    state,
    adaptiveFeedback,
    now,
    viewMode,
    setViewMode: changeView,
    widgetPresentation,
    setWidgetPresentation: setWidgetOverride,
    openTask: useCallback((id) => {
      setRequestedTaskId(id);
      setViewModeState('app');
      void windowService.show();
    }, []),
    windowError,
    clearWindowError: useCallback(() => setWindowError(false), []),
    captureOpen,
    openCapture,
    closeCapture,
    requestedTaskId,
    clearRequestedTask: useCallback(() => setRequestedTaskId(undefined), []),
    focusTask,
    focusReason,
    otherTasks,
    completedTasks: completedTasks.filter((task) => !task.archivedAt),
    archivedTasks,
    urgentTask,
    urgentTasks,
    todayIds: (plan?.taskIds ?? []).filter((id) => state.dailyTasks.some((task) => task.id === id && task.status === 'pending')),
    planning: !!plan,
    inboxTasks,
    laterTasks,
    saveError,
    shortcutError,

    addTask,
    captureTask: useCallback((input, focus) => {
      const task = buildTask({ ...input, bucket: 'inbox' });
      if (!task) return;
      const action = { type: 'CAPTURE_TASK' as const, task, focus };
      if (!persistenceService.save(appReducer(latest.current.state, action))) {
        throw new Error('Could not save this task. Your text is still here.');
      }
      dispatch(action);
    }, []),
    patchTask: useCallback((id, patch) => dispatch({ type: 'PATCH_TASK', id, patch }), []),
    deleteTask: useCallback((id) => dispatch({ type: 'DELETE_TASK', id }), []),
    toggleTask: useCallback((id) => dispatch({ type: 'TOGGLE_TASK', id, now: Date.now(), nextId: crypto.randomUUID() }), []),
    rescheduleTask: useCallback(
      (id, deadline) => dispatch({ type: 'PATCH_TASK', id, patch: { deadline } }),
      []
    ),

    addSubtask: useCallback((taskId, title, extra) => {
      const clean = title.trim();
      if (!clean) return;
      dispatch({
        type: 'ADD_SUBTASK',
        taskId,
        subtask: {
          id: crypto.randomUUID(),
          title: clean,
          priority: 'normal',
          status: 'pending',
          ...extra,
        },
      });
    }, []),
    patchSubtask: useCallback(
      (taskId, id, patch) => dispatch({ type: 'PATCH_SUBTASK', taskId, id, patch }),
      []
    ),
    deleteSubtask: useCallback(
      (taskId, id) => dispatch({ type: 'DELETE_SUBTASK', taskId, id }),
      []
    ),
    toggleSubtask: useCallback(
      (taskId, id) => dispatch({ type: 'TOGGLE_SUBTASK', taskId, id, now: Date.now() }),
      []
    ),

    addGoal,
    patchGoal: useCallback((id, patch) => dispatch({ type: 'PATCH_GOAL', id, patch }), []),
    deleteGoal: useCallback((id) => dispatch({ type: 'DELETE_GOAL', id }), []),
    addMilestone: useCallback((goalId, title) => {
      const clean = title.trim();
      if (!clean) return;
      dispatch({
        type: 'ADD_MILESTONE',
        goalId,
        milestone: { id: crypto.randomUUID(), title: clean, status: 'pending' },
      });
    }, []),
    toggleMilestone: useCallback(
      (goalId, id) => dispatch({ type: 'TOGGLE_MILESTONE', goalId, id, now: Date.now() }),
      []
    ),
    deleteMilestone: useCallback(
      (goalId, id) => dispatch({ type: 'DELETE_MILESTONE', goalId, id }),
      []
    ),

    patchSettings: useCallback((patch) => dispatch({ type: 'PATCH_SETTINGS', patch }), []),
    setShortcut: useCallback(async (kind, shortcut) => {
      await windowService.configureShortcut(kind, shortcut);
      dispatch({ type: 'PATCH_SETTINGS', patch: { shortcuts: { ...latest.current.state.settings.shortcuts, [kind]: shortcut } } });
    }, []),
    archiveCompleted: useCallback(() => dispatch({ type: 'ARCHIVE_COMPLETED', now: Date.now() }), []),
    focusOn: useCallback((id) => dispatch({ type: 'SET_MANUAL_FOCUS', id }), []),
    snoozeTask: useCallback((id, wake) => {
      const now = Date.now();
      setNow(now);
      dispatch({ type: 'SNOOZE_TASK', id, until: wake ? undefined : tomorrowMorning(now) });
    }, []),
    planToday: useCallback(() => dispatch({ type: 'PLAN_TODAY', now: Date.now() }), []),
    moveTask: useCallback((id, to) => dispatch({ type: 'MOVE_TASK', id, to, now: Date.now() }), []),
    startSession: useCallback((taskId, duration, phase = 'focus') => {
      const minutes = Math.min(180, Math.max(1, Math.round(duration) || 25));
      const previous = latest.current.state.focusSession;
      const workMinutes = phase === 'focus' ? minutes : previous?.workMinutes ?? 25;
      setWidgetOverride(undefined);
      dispatch({ type: 'SET_SESSION', session: { taskId, phase, minutes, workMinutes, endsAt: Date.now() + minutes * MINUTE_MS } });
    }, []),
    endSession: useCallback(() => {
      setWidgetOverride(undefined);
      dispatch({ type: 'SET_SESSION' });
    }, []),
    toggleSessionPause: useCallback(() => dispatch({ type: 'TOGGLE_SESSION_PAUSE', now: Date.now() }), []),
    saveTemplate: useCallback((task) => {
      if (!task.subtasks.length) return;
      const subtasks = task.subtasks.map((sub) => sub.title);
      const existing = latest.current.state.templates.some((template) =>
        template.title === task.title && template.subtasks.length === subtasks.length
          && template.subtasks.every((title, index) => title === subtasks[index])
      );
      if (existing) return;
      dispatch({ type: 'SAVE_TEMPLATE', template: { id: crypto.randomUUID(), title: task.title, subtasks } });
    }, []),
    removeTemplate: useCallback((id) => dispatch({ type: 'REMOVE_TEMPLATE', id }), []),
    exportData: useCallback(() => persistenceService.export(state), [state]),
    restoreData: useCallback((next) => {
      persistenceService.replaceWithSnapshot(latest.current.state, next);
      restoreEpoch.current++;
      dispatch({ type: 'REPLACE_STATE', state: next });
    }, []),
    undoRestore: useCallback(() => {
      const next = persistenceService.undoReplace(latest.current.state);
      restoreEpoch.current++;
      dispatch({ type: 'REPLACE_STATE', state: next });
    }, []),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export { emptyState };
