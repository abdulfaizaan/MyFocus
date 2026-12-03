import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAdaptiveIcon } from '../context/AdaptiveIconContext';
import { DailyTask } from '../models/types';
import { effectiveDeadline, urgencyService } from '../services/urgencyService';
import { progressService } from '../services/progressService';
import { windowService } from '../services/windowService';
import { FocusSessionPanel, NextStep } from './FocusSessionPanel';
import { Icon } from './Icon';
import { Check, DueChip, Meter } from './primitives';
import { AdaptiveIcon } from './AdaptiveIcon';

function WidgetDeadline({ task }: { task: DailyTask }) {
  const { now } = useApp();
  const deadline = effectiveDeadline(task);
  return <DueChip text={deadline !== undefined ? urgencyService.formatDeadlineSentence(deadline, now) : 'No deadline'}
    urgency={urgencyService.effectiveUrgency(task, now)} />;
}

export function Widget() {
  const {
    state, now, focusTask, focusReason, focusOn, urgentTask, otherTasks, toggleTask, snoozeTask,
    setViewMode, viewMode, widgetPresentation, setWidgetPresentation, captureOpen, openCapture, openTask,
  } = useApp();
  const { visual, cue, hoverText } = useAdaptiveIcon();
  const [hovered, setHovered] = useState(false);
  const [tooltipReady, setTooltipReady] = useState(false);
  const nativeTooltip = windowService.isTauri() && !!hoverText;
  const dismissTooltip = useCallback(() => {
    setHovered(false);
    setTooltipReady(false);
  }, []);
  useEffect(() => {
    if (!hovered || !nativeTooltip) return;
    const delay = window.setTimeout(() => setTooltipReady(true), 420);
    return () => window.clearTimeout(delay);
  }, [hovered, nativeTooltip]);
  useEffect(() => {
    if (tooltipReady && hovered && nativeTooltip) void windowService.setLauncherTooltip(hoverText);
  }, [tooltipReady, hovered, nativeTooltip, hoverText]);
  useEffect(() => {
    if (!hovered || !nativeTooltip) return;
    return () => { void windowService.setLauncherTooltip(); };
  }, [hovered, nativeTooltip]);
  useEffect(() => {
    if (!nativeTooltip) dismissTooltip();
  }, [nativeTooltip, dismissTooltip]);
  const [showNext, setShowNext] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDetailsElement>(null);
  const menuItemsRef = useRef<HTMLDivElement>(null);
  const launcherPointer = useRef<{ x: number; y: number; dragged: boolean }>();
  const collapsed = viewMode === 'collapsed';
  const compact = widgetPresentation === 'compact';
  const deep = widgetPresentation === 'deep';
  const sessionTask = deep && state.focusSession
    ? state.dailyTasks.find((task) => task.id === state.focusSession?.taskId)
    : undefined;
  const task = sessionTask ?? focusTask;
  const urgency = task ? urgencyService.effectiveUrgency(task, now) : 'normal';
  const progress = task ? progressService.taskProgress(task) : 0;
  const steps = task ? progressService.subtaskCount(task) : null;

  useLayoutEffect(() => {
    if (collapsed || captureOpen || !bodyRef.current) return;
    const content = bodyRef.current;
    const menuItems = menuItemsRef.current;
    const menu = menuRef.current;
    const sync = () => {
      const menuHeight = menu?.open && menuItems ? menuItems.offsetTop + menuItems.offsetHeight + 7 : 0;
      void windowService.fitWidgetHeight(widgetPresentation, Math.max(content.offsetHeight, menuHeight) + 2);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(content);
    if (menuItems) observer.observe(menuItems);
    menu?.addEventListener('toggle', sync);
    return () => {
      observer.disconnect();
      menu?.removeEventListener('toggle', sync);
    };
  }, [collapsed, captureOpen, widgetPresentation]);

  useEffect(() => {
    if (collapsed || captureOpen || widgetPresentation !== 'expanded' || state.focusSession) return;
    let active = true;
    const subscription = windowService.onBlur(() => {
      if (active) setViewMode('collapsed');
    });
    return () => {
      active = false;
      void subscription.then((unlisten) => unlisten());
    };
  }, [collapsed, captureOpen, widgetPresentation, state.focusSession, setViewMode]);

  useEffect(() => {
    if (collapsed || captureOpen || !menuRef.current) return;
    const menu = menuRef.current;
    const close = (event: PointerEvent) => {
      if (!menu.contains(event.target as Node)) menu.open = false;
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [collapsed, captureOpen, widgetPresentation]);

  const drag = (event: React.PointerEvent) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button, summary')) return;
    void windowService.startDragging();
  };

  if (collapsed) {
    return (
      <div className="widget-logo-root" data-tauri-drag-region>
        <button type="button" className="widget-logo" onClick={() => {
          dismissTooltip();
          if (!launcherPointer.current?.dragged) setViewMode('widget');
          launcherPointer.current = undefined;
        }}
          onPointerEnter={(event) => { if (event.pointerType === 'mouse') setHovered(true); }}
          onPointerLeave={dismissTooltip}
          onPointerDown={(event) => {
            dismissTooltip();
            if (event.button === 0 && event.pointerType === 'mouse') {
              launcherPointer.current = { x: event.clientX, y: event.clientY, dragged: false };
            }
          }}
          onPointerMove={(event) => {
            const start = launcherPointer.current;
            if (start && !start.dragged && (event.buttons & 1) && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4) {
              start.dragged = true;
              void windowService.startDragging();
            }
          }}
          onKeyDown={() => { launcherPointer.current = undefined; }}
          onBlur={dismissTooltip}
          title={nativeTooltip ? undefined : hoverText}
          aria-label="Open MyFocus widget" aria-description={hoverText ?? visual.label}>
          <AdaptiveIcon visual={visual} size={38} ring cue={cue} decorative />
        </button>
      </div>
    );
  }

  function menuAction(action: () => void) {
    if (menuRef.current) menuRef.current.open = false;
    action();
  }

  return (
    <div className="adaptive-widget" data-presentation={widgetPresentation} data-urgency={urgency}>
      <div className="adaptive-scroll">
        <div ref={bodyRef} className="adaptive-content">
          <header className="adaptive-header" onPointerDown={drag}>
            <span className="widget-wordmark"><AdaptiveIcon visual={visual} size={20} /> <span>{deep ? 'Deep Focus' : 'MyFocus'}</span></span>
            <div className="widget-tools">
              {compact && <button type="button" className="iconbtn" title="Expand widget" aria-label="Expand widget" onClick={() => setWidgetPresentation('expanded')}><Icon name="widget" /></button>}
              {!compact && <button type="button" className="iconbtn" title="Open full app" aria-label="Open full app" onClick={() => setViewMode('app')}><Icon name="expand" /></button>}
              <details className="widget-menu" ref={menuRef} onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.currentTarget.open = false;
                  event.currentTarget.querySelector('summary')?.focus();
                }
              }}>
                <summary className="iconbtn" title="Widget actions" aria-label="Widget actions"><Icon name="more" /></summary>
                <div className="widget-menu__items" ref={menuItemsRef}>
                  {compact && <button type="button" onClick={() => menuAction(() => setViewMode('app'))}>Open full app</button>}
                  {!compact && <button type="button" onClick={() => menuAction(() => setWidgetPresentation('compact'))}>Compact widget</button>}
                  {deep && <button type="button" onClick={() => menuAction(() => setWidgetPresentation('expanded'))}>Expanded widget</button>}
                  {!deep && task && <button type="button" onClick={() => menuAction(() => setWidgetPresentation('deep'))}>Deep Focus</button>}
                  <button type="button" onClick={() => menuAction(openCapture)}>Quick capture</button>
                  {task && <button type="button" onClick={() => menuAction(() => openTask(task.id))}>Edit task</button>}
                  {task && <button type="button" onClick={() => menuAction(() => snoozeTask(task.id))}>Snooze until tomorrow</button>}
                  {task && compact && <button type="button" onClick={() => menuAction(() => toggleTask(task.id))}>Complete task</button>}
                  {task && state.manualFocusTaskId === task.id && (
                    <button type="button" onClick={() => menuAction(() => focusOn())}>Use automatic focus</button>
                  )}
                  <button type="button" onClick={() => menuAction(() => void windowService.hide())}>Hide to tray</button>
                </div>
              </details>
              <button type="button" className="iconbtn" title="Collapse to launcher" aria-label="Collapse to launcher" onClick={() => setViewMode('collapsed')}><Icon name="minimize" /></button>
            </div>
          </header>

          {task ? (
            <section className="adaptive-task" key={task.id + widgetPresentation} aria-label={deep ? 'Deep Focus task' : 'Current focus task'}>
              {!compact && !deep && <p className="ui-meta widget-reason">{focusReason}</p>}
              <h1 title={task.title}>{task.title}</h1>
              {!deep && (
                <div className="widget-meta">
                  <WidgetDeadline task={task} />
                  {!compact && steps && steps.total > 0 && <span>{steps.completed}/{steps.total} steps · {progress}%</span>}
                </div>
              )}
              {!deep && steps && steps.total > 0 && <Meter value={progress} label="Task completion" />}
              {!compact && !deep && <NextStep task={task} />}
              <div className="widget-session">
                <FocusSessionPanel variant={deep ? 'deep' : compact ? 'compact' : 'inline'} />
              </div>
              {!deep && !compact && (
                <div className="widget-actions">
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => toggleTask(task.id)}><Icon name="check"/> Complete</button>
                  <button type="button" className="btn btn--ghost btn--sm" onClick={openCapture}><Icon name="plus"/> Capture</button>
                </div>
              )}
            </section>
          ) : (
            <section className="adaptive-task">
              <h1>{state.todayPlan && state.dailyTasks.some((item) => item.status === 'completed' && state.todayPlan?.taskIds.includes(item.id)) ? 'Today’s plan is clear' : 'Nothing in focus'}</h1>
              <button type="button" className="btn btn--primary btn--sm" onClick={openCapture}><Icon name="plus" /> Quick capture</button>
            </section>
          )}

          {urgentTask && !deep && !compact && (
            <button className="widget-urgent" type="button" onClick={() => openTask(urgentTask.id)}>
              Urgent · {urgentTask.title}
            </button>
          )}
          {!compact && !deep && otherTasks.length > 0 && (
            <details className="adaptive-next" open={showNext || undefined} onToggle={(e) => setShowNext(e.currentTarget.open)}>
              <summary>Next up <span>{Math.min(5, otherTasks.length)}</span></summary>
              <ul>
                {otherTasks.slice(0, 5).map((next) => (
                  <li key={next.id}>
                    <Check checked={false} label={'Complete ' + next.title} onToggle={() => toggleTask(next.id)} />
                    <button type="button" className="adaptive-next__task" title={next.title}
                      onClick={() => state.focusSession ? openTask(next.id) : focusOn(next.id)}>{next.title}</button>
                    {next.deadline && <time>{urgencyService.formatTimeRemaining(next.deadline, now)}</time>}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
