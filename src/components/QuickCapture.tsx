import { useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { captureKeyAction } from '../services/presentationService';
import { urgencyService } from '../services/urgencyService';
import { parseCapture } from '../services/workflowService';
import { Icon } from './Icon';
import { useDialogFocus } from './primitives';

export function QuickCapture() {
  const { captureTask, closeCapture } = useApp();
  const [input, setInput] = useState('');
  const [parseDate, setParseDate] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  useDialogFocus(formRef);

  const now = Date.now();
  const parsed = parseCapture(input, now);
  const capture = parseDate ? parsed : { title: input.trim(), deadline: undefined };
  const phrase = parsed.deadline ? input.trim().slice(parsed.title.length).trim() : '';
  let dateLabel = '';
  if (parsed.deadline) {
    const day = urgencyService.isToday(parsed.deadline, now) ? 'Today' : 'Tomorrow';
    dateLabel = day + ', ' + new Date(parsed.deadline).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  }

  async function save(focus: boolean) {
    if (saving || !capture.title) return;
    setSaving(true);
    try {
      captureTask({ ...capture, priority: 'normal' }, focus);
      await closeCapture(focus);
    } catch (cause) {
      console.error('Quick Capture could not save the task.', cause);
      setError('Couldn’t save the task. Your text is still here.');
      setSaving(false);
    }
  }

  return (
    <div className="capture-backdrop">
      <form ref={formRef} className="capture-sheet" aria-labelledby="capture-title" role="dialog" aria-modal="true"
        onKeyDown={(event) => {
          const action = captureKeyAction(event.nativeEvent);
          if (!action || saving) return;
          event.preventDefault();
          event.stopPropagation();
          if (action === 'close') void closeCapture();
          else void save(true);
        }}
        onSubmit={(event) => {
          event.preventDefault();
          const button = (event.nativeEvent as SubmitEvent).submitter;
          void save(button?.getAttribute('value') === 'focus');
        }}>
        <header className="capture-header">
          <h1 id="capture-title"><Icon name="focus" size={19} /> Quick capture</h1>
          <button type="button" className="iconbtn" aria-label="Close quick capture" title="Close quick capture"
            onClick={() => void closeCapture()}><Icon name="close" /></button>
        </header>
        <div className="capture-input">
          <Icon name="plus" size={20} />
          <input aria-label="Task title" value={input} maxLength={300} autoComplete="off"
            placeholder="What needs doing?"
            onChange={(event) => { setInput(event.target.value); setParseDate(true); setError(''); }} />
        </div>
        <div className="capture-preview" aria-live="polite">
          {error ? <span role="alert">{error}</span> : parsed.deadline && parseDate ? (
            <>
              <span className="capture-date"><Icon name="clock" size={15} /> {dateLabel} <mark>{phrase}</mark></span>
              <button type="button" className="linkbtn" onClick={() => setParseDate(false)}>Use as title</button>
            </>
          ) : <span className="ui-meta">{parseDate ? 'Try “Submit assignment tomorrow 5pm”' : 'Saving the full text as the title.'}</span>}
        </div>
        <footer className="capture-actions">
          <kbd className="kbd capture-dismiss">Esc</kbd>
          <button type="submit" value="inbox" className="btn btn--primary" disabled={saving || !capture.title}>Save to Inbox <kbd className="kbd kbd--action">Enter</kbd></button>
          <button type="submit" value="focus" className="btn btn--ghost" disabled={saving || !capture.title}>Save &amp; focus <kbd className="kbd">Ctrl+Enter</kbd></button>
        </footer>
      </form>
    </div>
  );
}
