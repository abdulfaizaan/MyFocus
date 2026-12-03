import { AppSettings, FocusSession, WidgetPresentation } from '../models/types';
import { MINUTE_MS } from './workflowService';

export const SESSION_PRESETS = [15, 25, 45, 60] as const;

export function resolveWidgetPresentation(
  settings: Pick<AppSettings, 'widgetDefault' | 'autoDeepFocus'>,
  session: FocusSession | undefined,
  override?: WidgetPresentation,
): WidgetPresentation {
  return override ?? (session && settings.autoDeepFocus ? 'deep' : settings.widgetDefault);
}

export function remainingSessionMs(session: FocusSession, now: number): number {
  return Math.max(0, Math.min(session.minutes * MINUTE_MS, session.pausedRemainingMs ?? session.endsAt - now));
}

export function pauseOrResumeSession(session: FocusSession, now: number): FocusSession {
  const remaining = remainingSessionMs(session, now);
  if (session.pausedRemainingMs !== undefined) {
    return { ...session, endsAt: now + remaining, pausedRemainingMs: undefined };
  }
  return remaining ? { ...session, pausedRemainingMs: remaining } : session;
}

export function captureKeyAction(event: {
  key: string; ctrlKey?: boolean; metaKey?: boolean; isComposing?: boolean;
}): 'close' | 'focus' | undefined {
  if (event.isComposing) return undefined;
  if (event.key === 'Escape') return 'close';
  if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) return 'focus';
  return undefined;
}
