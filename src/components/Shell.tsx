import { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { NavSection } from '../models/types';
import { windowService } from '../services/windowService';
import { DailyPage } from './DailyPage';
import { LongTermPage } from './LongTermPage';
import { SettingsPage } from './SettingsPage';
import { AddItemModal } from './AddItemModal';
import { TaskEditor } from './TaskEditor';
import { HistoryPage, InboxPage } from './TaskCollections';
import { Icon, IconName } from './Icon';
import { AdaptiveStatus } from './AdaptiveIcon';

const NAV: { id: NavSection; label: string; icon: IconName }[] = [
  { id: 'daily', label: 'Daily', icon: 'today' },
  { id: 'inbox', label: 'Inbox', icon: 'inbox' },
  { id: 'longterm', label: 'Long-term', icon: 'target' },
  { id: 'history', label: 'History', icon: 'history' },
];

export function Shell() {
  const { setViewMode, openCapture, captureOpen, requestedTaskId, clearRequestedTask, state, inboxTasks } = useApp();
  const [section, setSection] = useState<NavSection>('daily');
  const [railOpen, setRailOpen] = useState(true);
  const [adding, setAdding] = useState<null | 'task' | 'goal'>(null);
  const scrollRef = useRef<HTMLElement>(null);
  const requestedTask = state.dailyTasks.find((task) => task.id === requestedTaskId);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (captureOpen) return;
      if (!windowService.isTauri() && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        openCapture();
      }
      if (event.key === 'Escape' && !event.defaultPrevented && !adding && !requestedTask && !document.querySelector('[aria-modal="true"]')) {
        setViewMode('widget');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [adding, captureOpen, requestedTask, setViewMode, openCapture]);

  useEffect(() => {
    if (!requestedTaskId) return;
    setAdding(null);
  }, [requestedTaskId]);

  function navigate(next: NavSection) {
    setSection(next);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }

  function navButton(item: { id: NavSection; label: string; icon: IconName }) {
    return (
      <button type="button" className="rail__item" data-active={section === item.id || undefined}
        onClick={() => navigate(item.id)} title={item.label} aria-label={item.label}
        aria-current={section === item.id ? 'page' : undefined}>
        <Icon name={item.icon} size={18} />
        <span className="rail__label">{item.label}</span>
        {item.id === 'inbox' && inboxTasks.length > 0 && <span className="rail__count">{inboxTasks.length}</span>}
      </button>
    );
  }

  return (
    <div className="shell" data-rail={railOpen ? 'open' : 'closed'}>
      <nav className="rail" aria-label="Workspace">
        <div className="rail__top">
          <span className="rail__identity"><AdaptiveStatus size={21} /> <span className="rail__brand">MyFocus</span></span>
          <button type="button" className="iconbtn rail__toggle" onClick={() => setRailOpen((value) => !value)}
            title={railOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-label={railOpen ? 'Collapse sidebar' : 'Expand sidebar'} aria-expanded={railOpen}>
            <Icon name="rail" size={17} />
          </button>
        </div>
        <button type="button" className="rail__item rail__capture" onClick={openCapture} title="Quick capture" aria-label="Quick capture">
          <Icon name="plus" size={18} /><span className="rail__label">Quick capture</span>
        </button>
        <ul className="rail__list">{NAV.map((item) => <li key={item.id}>{navButton(item)}</li>)}</ul>
        <div className="rail__bottom">
          <button type="button" className="rail__item" onClick={() => setViewMode('widget')} title="Open widget" aria-label="Open widget">
            <Icon name="widget" size={18} /><span className="rail__label">Widget</span>
          </button>
          {navButton({ id: 'settings', label: 'Settings', icon: 'settings' })}
          <div className="rail__local" title="Data stays on this device"><Icon name="shield" size={14} /><span>Local workspace</span></div>
        </div>
      </nav>

      <main className="main" ref={scrollRef}>
        <div className="view-enter" key={section}>
          {section === 'daily' && <DailyPage onAdd={() => setAdding('task')} navigate={navigate} />}
          {section === 'inbox' && <InboxPage onAdd={() => setAdding('task')} />}
          {section === 'longterm' && <LongTermPage onAdd={() => setAdding('goal')} />}
          {section === 'history' && <HistoryPage />}
          {section === 'settings' && <SettingsPage />}
        </div>
      </main>
      {adding && <AddItemModal initialKind={adding} bucket={section === 'inbox' ? 'inbox' : undefined} onClose={() => setAdding(null)} />}
      {requestedTask && <TaskEditor key={requestedTask.id} task={requestedTask} onClose={clearRequestedTask} />}
    </div>
  );
}
