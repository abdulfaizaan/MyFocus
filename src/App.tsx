import { AppProvider, useApp } from './context/AppContext';
import { AdaptiveIconProvider } from './context/AdaptiveIconContext';
import { Widget } from './components/Widget';
import { Shell } from './components/Shell';
import { QuickCapture } from './components/QuickCapture';
import './App.css';

/**
 * One page, two chromes. `viewMode` decides whether we render the small
 * floating widget or the full management window; the native window is resized
 * to match by the context.
 */
function Root() {
  const { viewMode, state, captureOpen, saveError, windowError, clearWindowError } = useApp();
  return (
    <>
      <div className="app-surface" aria-hidden={captureOpen || undefined}>
        {viewMode === 'app' ? <Shell /> : (
          <div className="widget-root" data-view={viewMode} style={{ opacity: state.settings.widgetOpacity }}>
            <Widget />
          </div>
        )}
      </div>
      {saveError && viewMode !== 'collapsed' && !captureOpen && (
        <p className="storage-alert" role="alert">Changes haven’t been saved. Free up storage or export a backup.</p>
      )}
      {windowError && viewMode !== 'collapsed' && !captureOpen && (
        <div className="storage-alert" role="alert">
          Windows couldn’t apply that change. Try again.
          <button type="button" className="linkbtn" onClick={clearWindowError}>Dismiss</button>
        </div>
      )}
      {captureOpen && <QuickCapture />}
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AdaptiveIconProvider><Root /></AdaptiveIconProvider>
    </AppProvider>
  );
}
