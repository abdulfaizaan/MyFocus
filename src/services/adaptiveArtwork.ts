import { AliveKind, AliveVisual } from './adaptiveIconService';

export const RETICLE_PATH = 'M10 13v-3h3 M19 10h3v3 M22 19v3h-3 M13 22h-3v-3';
export const COMPANION_PATH = 'M10 12c1-3 3-4.5 6-4.5 4.5 0 7.5 3.5 7.5 8v2.5c0 4-3 6.5-7.5 6.5S8.5 22 8.5 18v-2.5c0-1.5.5-2.7 1.5-3.5ZM17 7.7l2-2';

const CHECK = 'm13 16 2 2 4-4';
const PLAN = 'm12.5 16.5 2 2 4-4 M21 10v3 M19.5 11.5h3';
export const STATUS_PATH: Record<AliveKind, string> = {
  normal: 'M17.3 16a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 1 1 2.6 0',
  approaching: 'M16 13v3l2 1',
  high: 'm13 17 3-3 3 3',
  critical: 'M16 12.5v4 M16 19h.01',
  imminent: 'M14.5 12.5v4 M14.5 19h.01 M18 12.5v4 M18 19h.01',
  overdue: 'm13.5 13.5 5 5m0-5-5 5',
  focus: 'm14.5 12.6 5 3.4-5 3.4z',
  break: 'M12.5 16.5q2-3 3.5 0t3.5 0',
  'subtask-completed': CHECK,
  'task-completed': CHECK,
  'plan-completed': PLAN,
  snoozed: 'M13.5 14.5h4.7l-4.7 3.5h4.7',
  empty: 'M13.5 16h5',
};

const HAPPY = 'M12 15q1-2 2 0m4 0q1-2 2 0m-6 2.5q2 3 4 0';
export const COMPANION_FACE: Record<AliveKind, string> = {
  normal: 'M12.8 14.5v1m6.4-1v1m-5.3 2.5q2.1 2 4.2 0',
  approaching: 'M12.8 14.5v.8m6.4-1.5v1.5m-4.7 2.5h3',
  high: 'M11.8 14.1h2m4.4 0h2m-5.8 4.5q1.6-1.4 3.2 0',
  critical: 'm12 14 2 1m6-1-2 1m-3.8 3.4h3.6',
  imminent: 'M12.8 14v1.8m6.4-1.8v1.8m-1.7 3a1.5 1.2 0 1 1-3 0 1.5 1.2 0 1 1 3 0',
  overdue: 'm12 13.8 2 1.4m6-1.4-2 1.4m-4 4.5q2-2 4 0',
  focus: 'M12 14.5h2m4 0h2m-5.5 3.5h3',
  break: 'M11.8 15q1.2 1.7 2.4 0m3.6 0q1.2 1.7 2.4 0m-6 3q1.8 1.4 3.6 0',
  'subtask-completed': 'm12 16 2.8 2.8 5.2-5',
  'task-completed': 'm12 16 2.8 2.8 5.2-5',
  'plan-completed': HAPPY,
  snoozed: 'M11.8 15h2.2m4 0h2.2m-3 3.5a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 1 1 2.4 0',
  empty: 'M12.8 15h.01m6.4 0h.01m-4.5 3.2h2.6',
};

export const ALIVE_COLORS: Record<AliveKind, readonly [light: string, dark: string]> = {
  normal: ['#39694f', '#91c8a7'], approaching: ['#2a6b68', '#78c5be'], high: ['#805b16', '#edc779'],
  critical: ['#a34415', '#f6a065'], imminent: ['#a93835', '#ff9a91'], overdue: ['#982633', '#f17887'],
  focus: ['#4e55a8', '#b0b3ff'], break: ['#275f8a', '#8ed0ef'],
  'subtask-completed': ['#2f744c', '#9cdda7'], 'task-completed': ['#2f744c', '#9cdda7'],
  'plan-completed': ['#795615', '#f3cb75'], snoozed: ['#625f77', '#a7a1ba'], empty: ['#5f6a63', '#a6afa8'],
};

export function artworkPaths(visual: Pick<AliveVisual, 'appearance' | 'mark'>): [string, string] {
  return visual.appearance === 'companion'
    ? [COMPANION_PATH, COMPANION_FACE[visual.mark]] : [RETICLE_PATH, STATUS_PATH[visual.mark]];
}

// Native surfaces use the same geometry with a solid, high-contrast tile and no moving ring.
export const NATIVE_ICON_SIZE = 32;
export function nativeIconPixels(visual: AliveVisual): number[] {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = NATIVE_ICON_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not draw the adaptive desktop icon.');
  ctx.fillStyle = '#18211f';
  ctx.fill(new Path2D('M8 2H24Q30 2 30 8V24Q30 30 24 30H8Q2 30 2 24V8Q2 2 8 2Z'));
  ctx.strokeStyle = ALIVE_COLORS[visual.colors ? visual.kind : 'normal'][1];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.9;
  ctx.translate(16, 16);
  ctx.scale(1.28, 1.28);
  ctx.translate(-16, -16);
  for (const path of artworkPaths(visual)) ctx.stroke(new Path2D(path));
  if (visual.alert) {
    ctx.fillStyle = ALIVE_COLORS[visual.colors ? visual.alert : 'normal'][1];
    ctx.beginPath();
    ctx.arc(24.5, 7.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#18211f';
    ctx.lineWidth = 1;
    ctx.stroke(new Path2D('M24.5 6.4v1.2m0 1h.01'));
  }
  return Array.from(ctx.getImageData(0, 0, NATIVE_ICON_SIZE, NATIVE_ICON_SIZE).data);
}
