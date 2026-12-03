import { ReactNode } from 'react';

const icons = {
  focus: <><path d="M4 9V5a1 1 0 0 1 1-1h4m6 0h4a1 1 0 0 1 1 1v4m0 6v4a1 1 0 0 1-1 1h-4m-6 0H5a1 1 0 0 1-1-1v-4"/><circle cx="12" cy="12" r="2.25"/></>,
  today: <><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4m8-4v4M4 10h16m-11 5 2 2 4-4"/></>,
  inbox: <><path d="M4 13 7 5h10l3 8v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M4 13h5l1 2h4l1-2h5"/></>,
  target: <><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/></>,
  history: <><path d="M4 11a8 8 0 1 1 2 6m-2-9v4h4m4-4v4l3 2"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="m10 4-1 2-2 1-2 .1-1 3 1.5 1.5v1.8L4 15l1 3 2 .1 2 1 1 2h4l1-2 2-1 2-.1 1-3-1.5-1.5v-1.8L20 10l-1-3-2-.1-2-1-1-2z"/></>,
  rail: <><rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M9 5v14"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  widget: <><rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 9h16"/></>,
  expand: <path d="M8 5h11v11m0-11L6 18"/>,
  minimize: <path d="M6 12h12"/>,
  more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  play: <path d="m8 5 12 7-12 7z"/>,
  pause: <path d="M9 5v14m6-14v14"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  clock: <><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  archive: <><path d="M5 9v10h14V9M4 5h16v4H4zm6 8h4"/></>,
  repeat: <><path d="M5 9h13l-3-3m4 9H6l3 3M5 9v4m14 2v-4"/></>,
  shield: <path d="M12 3 5 6v5c0 4 2.7 7.2 7 10 4.3-2.8 7-6 7-10V6zm-3 9 2 2 4-4"/>,
  edit: <path d="m4 16 12-12 4 4L8 20H4zm10-10 4 4"/>,
  moon: <path d="M20 15A8 8 0 0 1 9 4a8 8 0 1 0 11 11z"/>,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof icons;

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  return (
    <svg className="ui-icon" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"
      aria-hidden="true" focusable="false">
      {icons[name]}
    </svg>
  );
}
