import { CSSProperties } from 'react';
import { useAdaptiveIcon } from '../context/AdaptiveIconContext';
import { AliveVisual } from '../services/adaptiveIconService';
import { ALIVE_COLORS, artworkPaths } from '../services/adaptiveArtwork';

export function AdaptiveIcon({ visual, size = 24, ring = false, cue, decorative = false }: {
  visual: AliveVisual;
  size?: number;
  ring?: boolean;
  cue?: 'pulse' | 'shake';
  decorative?: boolean;
}) {
  const colors = ALIVE_COLORS[visual.colors ? visual.kind : 'normal'];
  const alertColors = ALIVE_COLORS[visual.colors ? visual.alert ?? 'imminent' : 'normal'];
  const ringColors = ALIVE_COLORS[visual.colors ? visual.ring?.color ?? visual.kind : 'normal'];
  const style = {
    '--alive-light': colors[0], '--alive-dark': colors[1], '--alive-alert-light': alertColors[0], '--alive-alert-dark': alertColors[1],
    '--alive-ring-light': ringColors[0], '--alive-ring-dark': ringColors[1],
  } as CSSProperties;
  const [outline, mark] = artworkPaths(visual);
  const showRing = ring && visual.ring;
  return (
    <svg className="alive-icon" width={size} height={size} viewBox="0 0 32 32" style={style}
      role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : visual.label}
      aria-hidden={decorative || undefined} focusable="false"
      data-alive={visual.kind} data-motion={visual.motion || undefined} data-cue={cue}
      data-feedback={visual.feedback} data-appearance={visual.appearance}>
      {showRing && (
        <g className="alive-ring" transform="rotate(-90 16 16)" fill="none" stroke="currentColor" strokeWidth="1.15">
          <circle className="alive-ring__track" cx="16" cy="16" r="14.65" opacity=".24" />
          <circle className="alive-ring__value" cx="16" cy="16" r="14.65" pathLength="1"
            strokeLinecap="round" strokeDasharray="1" strokeDashoffset={1 - showRing.remaining}
            opacity={showRing.remaining > 0 ? 1 : 0} />
        </g>
      )}
      <g className="alive-icon__motion">
        <g className="alive-icon__body" data-breathe={visual.breathe || undefined}>
          <g className={ring && visual.appearance !== 'static' ? undefined : 'alive-icon__enlarge'} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d={outline} /><path d={mark} />
          </g>
        </g>
      </g>
      {visual.alert && <g className="alive-icon__alert"><circle cx="25.7" cy="6.5" r="3.5" /><path d="M25.7 4.9v1.7m0 1.4h.01" /></g>}
    </svg>
  );
}

export function AdaptiveStatus({ size = 24 }: { size?: number }) {
  const { visual } = useAdaptiveIcon();
  return <AdaptiveIcon visual={visual} size={size} />;
}
