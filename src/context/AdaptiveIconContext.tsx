import { createContext, ReactNode, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from './AppContext';
import { nativeIconPixels } from '../services/adaptiveArtwork';
import {
  activeFeedback, AliveVisual, FEEDBACK_DURATION, inspectAliveWork, launcherHoverText, resolveAliveVisual, urgencyMotion,
} from '../services/adaptiveIconService';
import { remainingSessionMs } from '../services/presentationService';
import { windowService } from '../services/windowService';

const AdaptiveIconContext = createContext<{
  visual: AliveVisual;
  time: number;
  reduceMotion: boolean;
  cue?: 'pulse' | 'shake';
  hoverText?: string;
} | undefined>(undefined);

export function useAdaptiveCue(visual: AliveVisual) {
  const [cue, setCue] = useState<'pulse' | 'shake'>();
  const previousKind = useRef(visual.kind);
  useEffect(() => {
    const animation = urgencyMotion(previousKind.current, visual.kind, visual.motion);
    previousKind.current = visual.kind;
    setCue(animation);
    if (!animation) return;
    const timeout = window.setTimeout(() => setCue(undefined), 420);
    return () => window.clearTimeout(timeout);
  }, [visual.kind, visual.motion]);
  return visual.motion ? cue : undefined;
}

export function AdaptiveIconProvider({ children }: { children: ReactNode }) {
  const { state, now, adaptiveFeedback, viewMode, captureOpen, focusTask } = useApp();
  const { focusSession: session } = state;
  const prefs = state.settings.adaptiveIcon;
  const [time, setTime] = useState(Date.now);
  const [osReduced, setOsReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [expiredFeedback, setExpiredFeedback] = useState<typeof adaptiveFeedback>();
  const work = useMemo(() => inspectAliveWork(state.dailyTasks, now), [state.dailyTasks, now]);
  const reduceMotion = osReduced || state.settings.reduceMotion;

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setOsReduced(media.matches);
    media.addEventListener('change', sync);
    sync();
    return () => media.removeEventListener('change', sync);
  }, []);

  // This also drives the visible session panel. No per-surface countdowns.
  useEffect(() => {
    if (!session) return;
    let tick: number | undefined;
    const update = () => {
      window.clearTimeout(tick);
      const timestamp = Date.now();
      setTime(timestamp);
      const remaining = remainingSessionMs(session, timestamp);
      if (!remaining || session.pausedRemainingMs !== undefined) return;
      // With no visible surface, schedule only the transition when the session ends.
      tick = window.setTimeout(update, document.hidden ? remaining : Math.min(1000, remaining));
    };
    update();
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearTimeout(tick);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [session]);

  useEffect(() => {
    if (!adaptiveFeedback) return;
    const delay = adaptiveFeedback.at + FEEDBACK_DURATION[adaptiveFeedback.kind] - Date.now();
    const timeout = window.setTimeout(() => setExpiredFeedback(adaptiveFeedback), Math.max(0, delay));
    return () => window.clearTimeout(timeout);
  }, [adaptiveFeedback]);

  const feedback = expiredFeedback === adaptiveFeedback ? undefined : activeFeedback(adaptiveFeedback, Date.now());
  const visual = resolveAliveVisual({ work, deadlineNow: now, sessionNow: time, session, feedback, prefs, reduceMotion });
  const cue = useAdaptiveCue(visual);

  const nativeState = visual.appearance === 'static' ? '' :
    [visual.appearance, visual.kind, visual.mark, visual.colors, visual.alert].join('/');
  const trayKey = prefs.tray ? nativeState : '';
  const overlayKey = viewMode === 'app' && !captureOpen ? nativeState : '';
  const nativeKeys = useRef<Partial<Record<'tray' | 'overlay', string>>>({});
  const nativeVisual = useRef(visual);
  nativeVisual.current = visual;
  useEffect(() => {
    if (!windowService.isTauri()) return;
    // Defer until the app's window-mode effect has queued the corresponding native layout.
    const timeout = window.setTimeout(() => {
      for (const [surface, key] of [['tray', trayKey], ['overlay', overlayKey]] as const) {
        if (nativeKeys.current[surface] === key) continue;
        const model = nativeVisual.current;
        void windowService.setAdaptiveIcon(surface, key ? nativeIconPixels(model) : null, model.label);
        nativeKeys.current[surface] = key;
      }
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [trayKey, overlayKey]);

  const hoverText = viewMode === 'collapsed' && !captureOpen && prefs.enabled && prefs.hover
    ? launcherHoverText(work, focusTask ?? undefined, session, now, time) : undefined;
  return <AdaptiveIconContext.Provider value={{ visual, time, reduceMotion, hoverText, cue }}>
    {children}
  </AdaptiveIconContext.Provider>;
}

export function useAdaptiveIcon() {
  const context = useContext(AdaptiveIconContext);
  if (!context) throw new Error('Adaptive icon provider is required.');
  return context;
}
