import type { ReactElement } from 'react';
import { cx } from '@app/lib/ui/cx';

// One icon family for the whole product: 1.5px stroke, round caps and joins,
// `currentColor`, no fills. The repository has no icon package installed and
// hand-rolls its SVGs; adding one needs a decision doc.

export type IconName =
  | 'activity'
  | 'alert'
  | 'arrow-right'
  | 'calendar'
  | 'check'
  | 'chevron-down'
  | 'chevron-left'
  | 'chevron-right'
  | 'chevron-up'
  | 'clock'
  | 'close'
  | 'copy'
  | 'edit'
  | 'external'
  | 'eye'
  | 'eye-off'
  | 'file'
  | 'globe'
  | 'image'
  | 'inbox'
  | 'key'
  | 'layers'
  | 'library'
  | 'link'
  | 'lock'
  | 'log-out'
  | 'mail'
  | 'menu'
  | 'messages'
  | 'mic'
  | 'mic-off'
  | 'minus'
  | 'pause'
  | 'play'
  | 'plus'
  | 'refresh'
  | 'search'
  | 'settings'
  | 'share'
  | 'sort'
  | 'spark'
  | 'terminal'
  | 'transcript'
  | 'trash'
  | 'trending'
  | 'upload'
  | 'user';

const paths: Record<IconName, ReactElement> = {
  activity: <path d="M3 12h3.5l2.5-7 4 14 2.5-7H21" />,
  alert: <><path d="M12 8.5v4.5" /><path d="M12 16.2h.01" /><path d="M10.3 3.9 2.9 17a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /></>,
  'arrow-right': <><path d="M4 12h15" /><path d="m13 6 6 6-6 6" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  check: <path d="m4.5 12.5 5 5 10-11" />,
  'chevron-down': <path d="m5 9 7 7 7-7" />,
  'chevron-left': <path d="m15 5-7 7 7 7" />,
  'chevron-right': <path d="m9 5 7 7-7 7" />,
  'chevron-up': <path d="m5 15 7-7 7 7" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  copy: <><rect x="9" y="9" width="12" height="12" rx="2.5" /><path d="M15 5.5A2.5 2.5 0 0 0 12.5 3h-7A2.5 2.5 0 0 0 3 5.5v7A2.5 2.5 0 0 0 5.5 15" /></>,
  edit: <><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17l-1 3Z" /><path d="m14 7 3 3" /></>,
  external: <><path d="M7 17 17 7" /><path d="M8 7h9v9" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></>,
  'eye-off': <><path d="M4 4.5 20 20.5" /><path d="M9.6 9.7A3 3 0 0 0 12 15a3 3 0 0 0 2.4-1.2" /><path d="M6.4 6.8C4 8.4 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1M17.9 16C20 14.4 21.5 12 21.5 12S18 5.5 12 5.5c-.9 0-1.7.1-2.5.4" /></>,
  file: <><path d="M14 3v5a1.5 1.5 0 0 0 1.5 1.5H20" /><path d="M19.5 9.8V19a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.2Z" /></>,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.6 2.6 3.8 5.4 3.8 8.5s-1.2 5.9-3.8 8.5c-2.6-2.6-3.8-5.4-3.8-8.5S9.4 6.1 12 3.5Z" /></>,
  image: <><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><circle cx="9" cy="10" r="1.6" /><path d="m20.5 15.5-4.6-4.6a1.5 1.5 0 0 0-2.1 0L6 18.5" /></>,
  inbox: <><path d="M3 13h4l1.6 3h6.8L17 13h4" /><path d="M6.2 4h11.6l3.2 9v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-5Z" /></>,
  key: <><circle cx="8" cy="12" r="4.2" /><path d="M12.2 12H21M18 12v3.2M15.2 12v2.4" /></>,
  layers: <><path d="m12 3.5 8.5 4.5L12 12.5 3.5 8 12 3.5Z" /><path d="m3.5 12 8.5 4.5 8.5-4.5M3.5 16l8.5 4.5 8.5-4.5" /></>,
  library: <><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v18H6.5A2.5 2.5 0 0 0 4 23.5Z" /><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v18h4.5a2.5 2.5 0 0 1 2.5 2.5Z" /></>,
  link: <><path d="M10.5 13.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.6 1.6" /><path d="M13.5 10.5a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.6-1.6" /></>,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>,
  'log-out': <><path d="M9 21H6.5A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3H9" /><path d="M20 12H9M16 8l4 4-4 4" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  mail: <><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="m3.5 7 8.5 6.5L20.5 7" /></>,
  messages: <><path d="M8 14H6.5a2.5 2.5 0 0 1-2.5-2.5v-5A2.5 2.5 0 0 1 6.5 4h9A2.5 2.5 0 0 1 18 6.5V8" /><path d="M10.5 9h7A2.5 2.5 0 0 1 20 11.5v5a2.5 2.5 0 0 1-2.5 2.5H15l-4 3v-3h-.5A2.5 2.5 0 0 1 8 16.5v-5A2.5 2.5 0 0 1 10.5 9Z" /></>,
  mic: <><rect x="9" y="2.5" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5" /></>,
  'mic-off': <><path d="M4 4.5 20 20.5" /><path d="M9 9.5v1a3 3 0 0 0 4.6 2.5M15 10.2V5.5a3 3 0 0 0-5.6-1.5" /><path d="M5.5 11.5a6.5 6.5 0 0 0 10.2 5.3M18.2 13.5a6.4 6.4 0 0 0 .3-2M12 18v3.5" /></>,
  pause: <><path d="M8 5v14" /><path d="M16 5v14" /></>,
  play: <path d="M7 4.5v15l12-7.5Z" />,
  minus: <path d="M6 12h12" />,
  plus: <path d="M12 6v12M6 12h12" />,
  refresh: <><path d="M20 5.5V11h-5.5" /><path d="M4 18.5V13h5.5" /><path d="M19.2 11a7.5 7.5 0 0 0-13-3.4L4 11m0 2a7.5 7.5 0 0 0 13 3.4L20 13" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  settings: <><path d="M4 7h9M18 7h2M4 17h4M13 17h7" /><circle cx="15.5" cy="7" r="2.5" /><circle cx="10.5" cy="17" r="2.5" /></>,
  share: <><circle cx="18" cy="5.5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="18.5" r="2.5" /><path d="m8.3 10.9 7.4-4.3M8.3 13.1l7.4 4.3" /></>,
  sort: <path d="M12 5v14m0 0-5-5m5 5 5-5" />,
  spark: <path d="M12 3.5 13.9 9a2 2 0 0 0 1.2 1.2l5.4 1.9-5.4 1.9A2 2 0 0 0 13.9 15L12 20.5 10.1 15a2 2 0 0 0-1.2-1.2L3.5 12l5.4-1.9A2 2 0 0 0 10.1 9Z" />,
  terminal: <><rect x="3" y="4.5" width="18" height="15" rx="2.5" /><path d="m7 9.5 3 2.5-3 2.5M12.5 15H17" /></>,
  transcript: <><rect x="3.5" y="4" width="17" height="16" rx="2.5" /><path d="M7.5 9h9M7.5 12.5h9M7.5 16h5" /></>,
  trash: <><path d="M4.5 6.5h15M9.5 6.5V4.8a1.8 1.8 0 0 1 1.8-1.8h1.4a1.8 1.8 0 0 1 1.8 1.8v1.7" /><path d="M6.5 6.5 7.4 19a2 2 0 0 0 2 1.9h5.2a2 2 0 0 0 2-1.9l.9-12.5" /></>,
  trending: <><path d="M3.5 16.5 9 11l3.5 3.5L20.5 6.5" /><path d="M15.5 6.5h5v5" /></>,
  upload: <><path d="M12 16V4" /><path d="m7 9 5-5 5 5" /><path d="M4 16.5v2A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5v-2" /></>,
  user: <><circle cx="12" cy="8.5" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
};

/** Three steps, defined in `tokens.css` as `--pv-icon-sm|md|lg`. Call sites
 *  name a step; they never carry a pixel value. */
export type IconSize = 'sm' | 'md' | 'lg';

export interface IconProps {
  name: IconName;
  size?: IconSize;
  className?: string;
}

export function Icon({ name, size = 'md', className }: IconProps) {
  return (
    <svg
      className={cx('pv-svg', `pv-svg-${size}`, className)}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  );
}
