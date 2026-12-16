// مجموعة أيقونات خطية موحّدة (شبكة 24، سماكة 1.75).
// تُستخدم للتنقل والتحكم وبطاقات الروابط — لا كزينة داخل النصوص.
import type { SVGProps } from "react";

const P: Record<string, React.ReactNode> = {
  /* تنقّل وتحكم */
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  dots: <path d="M5.5 12h.01M12 12h.01M18.5 12h.01" strokeWidth={3} />,
  arrow: <path d="M19 12H5m6-6-6 6 6 6" />,
  up: <path d="M12 19V5m-6 6 6-6 6 6" />,
  down: <path d="M12 5v14m6-6-6 6-6-6" />,
  caret: <path d="m6 9 6 6 6-6" />,
  check: <path d="M20 6 9.5 16.5 4 11" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m20.5 20.5-4.8-4.8" /></>,
  filter: <path d="M4 5h16l-6.2 7.3V19l-3.6 2v-8.7L4 5Z" />,
  refresh: <><path d="M20 11a8 8 0 1 0-.7 4.5" /><path d="M20 4.5V11h-6.5" /></>,
  settings: <><circle cx="12" cy="12" r="3.2" /><path d="M19.4 14.5a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1v.3a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-2.8-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.5 14H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.1-2.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 10 3.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7h.4a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4 1Z" /></>,
  external: <><path d="M14 4h6v6M20 4l-9 9" /><path d="M18 14v5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 19V7.5A1.5 1.5 0 0 1 5.5 6H10" /></>,
  link: <><path d="M10 13.5a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7l-1.6 1.6" /><path d="M14 10.5a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 1 0 5.7 5.7l1.6-1.6" /></>,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="3" /></>,

  /* هوية الأقسام */
  home: <><path d="m3.5 10.5 8.5-7 8.5 7" /><path d="M5.5 9.3V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.3" /><path d="M9.8 20.5v-6h4.4v6" /></>,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" /></>,
  spark: <><path d="M12 3.5 13.8 9l5.7 1.8-5.7 1.8L12 18.3l-1.8-5.7L4.5 10.8 10.2 9 12 3.5Z" /><path d="M18.5 3.5v3M20 5h-3" /></>,
  chat: <path d="M20.5 12a8.5 8.5 0 0 1-12.4 7.5L3.5 20.5l1-4.4A8.5 8.5 0 1 1 20.5 12Z" />,
  cap: <><path d="M22 9 12 4.5 2 9l10 4.5L22 9Z" /><path d="M6 11v4.8c3.3 2.6 8.7 2.6 12 0V11" /></>,
  puzzle: <path d="M9.5 4.5a2 2 0 1 1 4 0V6H17a1.5 1.5 0 0 1 1.5 1.5V11h1.3a2 2 0 1 1 0 4h-1.3v3.5A1.5 1.5 0 0 1 17 20h-3.4v-1.3a2 2 0 1 0-4 0V20H6a1.5 1.5 0 0 1-1.5-1.5V15h1.3a2 2 0 1 0 0-4H4.5V7.5A1.5 1.5 0 0 1 6 6h3.5V4.5Z" />,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M8 3v4M16 3v4M3.5 10h17" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5.2l3.3 2" /></>,
  book: <><path d="M4.5 19V5.5A2.5 2.5 0 0 1 7 3h12.5v15.5H7A2.5 2.5 0 0 0 4.5 21" /><path d="M4.5 19A2.5 2.5 0 0 1 7 16.5h12.5" /></>,
  books: <><path d="M4 20V6a1.5 1.5 0 0 1 1.5-1.5H8V20Z" /><path d="M8 20V4.5h3.5A1.5 1.5 0 0 1 13 6v14Z" /><path d="m13.6 20 3.3-13.8a1.5 1.5 0 0 1 1.8-1.1l1.3.3L17 20Z" /></>,
  pen: <><path d="m14.5 5.5 4 4L8.5 19.5H4.5v-4l10-10Z" /><path d="m12.5 7.5 4 4" /></>,
  file: <><path d="M14 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5l-5-5Z" /><path d="M14 3.5v5h5M9 13h6M9 16.5h4" /></>,
  folder: <path d="M3.5 7.5a2 2 0 0 1 2-2h3.2l2 2.5H18.5a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-10.5Z" />,
  clipboard: <><rect x="5.5" y="4.5" width="13" height="16" rx="2" /><path d="M9.5 4.5a2.5 2.5 0 0 1 5 0" /><path d="M9 11h6M9 15h4" /></>,
  list: <path d="M8 6.5h12M8 12h12M8 17.5h12M4 6.5h.01M4 12h.01M4 17.5h.01" />,
  grid: <><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" /></>,
  chart: <><path d="M4 20V4" /><path d="M4 20h16" /><path d="M8 17v-5M12.5 17V8M17 17v-7" /></>,
  trend: <><path d="M3.5 16.5 9 11l3.5 3.5L20 7" /><path d="M20 12V7h-5" /></>,

  /* أشخاص وأدوار */
  user: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  users: <><circle cx="9" cy="8.5" r="3.2" /><path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" /><path d="M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.5 14.3a5.5 5.5 0 0 1 3 5.2" /></>,
  handshake: <><path d="m3 12.5 3-3 3.5 1.5 2-1.5 2.5 2" /><path d="m21 12.5-3-3-3 1.5" /><path d="m9.5 14 2 2 2-2 2 2" /><path d="M3 12.5v2.2l4 4 1.5-1.4M21 12.5v2.2l-4 4-1.5-1.4" /></>,
  briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18" /></>,
  building: <><rect x="4" y="3.5" width="16" height="17" rx="1.5" /><path d="M8 7.5h2M14 7.5h2M8 11.5h2M14 11.5h2M8 15.5h2M14 15.5h2" /><path d="M10 20.5v-3h4v3" /></>,

  /* حياة الحرم */
  pin: <><path d="M19.5 10.2c0 5.6-7.5 11.3-7.5 11.3s-7.5-5.7-7.5-11.3a7.5 7.5 0 1 1 15 0Z" /><circle cx="12" cy="10" r="2.6" /></>,
  map: <><path d="m3.5 6.5 5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2v-13Z" /><path d="M9 4.5v13M15 6.5v13" /></>,
  ticket: <><path d="M4 7.5h16v3a1.8 1.8 0 0 0 0 3.5v3H4v-3a1.8 1.8 0 0 0 0-3.5v-3Z" /><path d="M14 7.5v10" strokeDasharray="1.5 2" /></>,
  heart: <path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2Z" />,
  pulse: <path d="M2.5 12.5H7l2-5 3.5 10L15 12.5h6.5" />,
  leaf: <><path d="M20 4.5c0 9-5.5 13-11 13a5 5 0 0 1-5-5c0-5.5 4-8 16-8Z" /><path d="M14 10.5 5 19.5" /></>,
  lungs: <><path d="M12 3.5v10" /><path d="M9.5 8.5c0 2-3 1.5-4.2 3.6C4.2 13.9 4 16.5 4 18a2 2 0 0 0 2.6 1.9l2.3-.8a2 2 0 0 0 1.4-1.9V8.5Z" /><path d="M14.5 8.5c0 2 3 1.5 4.2 3.6 1.1 1.8 1.3 4.4 1.3 5.9a2 2 0 0 1-2.6 1.9l-2.3-.8a2 2 0 0 1-1.4-1.9V8.5Z" /></>,
  shield: <path d="M12 21.5s7.5-3.6 7.5-9.5V5.5L12 3 4.5 5.5V12c0 5.9 7.5 9.5 7.5 9.5Z" />,
  siren: <><path d="M6 19v-6a6 6 0 1 1 12 0v6" /><path d="M4 19.5h16" /><path d="M12 3.5v-2M4.5 7 3 5.5M19.5 7 21 5.5" /></>,
  access: <><circle cx="12" cy="4.5" r="1.6" /><path d="M5 8.5 12 10l7-1.5" /><path d="M12 10v4l-3.2 6.2M12 14l3.2 6.2" /></>,
  walk: <><circle cx="13" cy="4.5" r="1.8" /><path d="m9 21 2.5-6 1.5-3.5-3 1.2V16" /><path d="m13 11.5 2.5 2.5 2 4.5M10 8.5l3-1.2 2 2.2 2.5 1" /></>,

  /* مال ومكافآت */
  money: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6 10v4M18 10v4" /></>,
  award: <><circle cx="12" cy="9" r="5.5" /><path d="m8.8 13.6-1.3 7 4.5-2.4 4.5 2.4-1.3-7" /></>,
  star: <path d="m12 3.8 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 10l5.9-.9L12 3.8Z" />,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></>,
  flag: <><path d="M5 21V4" /><path d="M5 4.5h11.5l-2.2 4 2.2 4H5" /></>,
  rocket: <><path d="M13.5 3.5c3.5 0 7 3.5 7 7 0 1-2.5 4-5.5 6l-4-4C13 9.5 12.5 3.5 13.5 3.5Z" /><path d="m11 12.5-3.5-.5-2 2.5 3 1M11.5 13l.5 3.5 2.5 2 1-3" /><path d="M6.5 17.5 4 20" /></>,

  /* اتصال وإشعارات */
  bell: <><path d="M6 9a6 6 0 1 1 12 0c0 6.5 2.5 8.5 2.5 8.5h-17S6 15.5 6 9" /><path d="M10.3 20.5a2 2 0 0 0 3.4 0" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6 8.5-6" /></>,
  inbox: <><rect x="3" y="4.5" width="18" height="15" rx="2" /><path d="M3 13.5h4.5l1.5 2.5h6l1.5-2.5H21" /></>,
  send: <path d="M20.5 3.5 3.5 10.8l6.8 2.9 2.9 6.8 7.3-17Zm0 0-10.2 10.2" />,
  phone: <path d="M21 16.6v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.4 5.2 2 2 0 0 1 4.4 3h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1l-1.3 1.3a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" />,
  megaphone: <><path d="M4 10.5v3a1.5 1.5 0 0 0 1.5 1.5H8l6 4V6.5l-6 4H5.5A1.5 1.5 0 0 0 4 12Z" /><path d="M18 9.5a4 4 0 0 1 0 5" /><path d="M8 15v4.5" /></>,
  speaker: <><path d="M11 5 6.5 9H3v6h3.5L11 19V5Z" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6" /><path d="M18.5 6.5a8 8 0 0 1 0 11" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M18.5 11a6.5 6.5 0 0 1-13 0M12 17.5V21" /></>,
  signal: <><path d="M4 20v-4M9.3 20v-8M14.7 20v-12M20 20V5" /></>,

  /* نظام وحماية */
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>,
  key: <><circle cx="8" cy="15.5" r="4" /><path d="m10.8 12.7 8-8M16.5 7.5l2 2M14.5 9.5l2 2" /></>,
  database: <><ellipse cx="12" cy="6" rx="7.5" ry="3" /><path d="M4.5 6v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6" /><path d="M4.5 12v6c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-6" /></>,
  flask: <><path d="M9.5 3.5h5M10.5 3.5v6L5.3 18a2 2 0 0 0 1.7 3h10a2 2 0 0 0 1.7-3l-5.2-8.5v-6" /><path d="M8 14.5h8" /></>,
  wrench: <path d="M21 5.5a5.5 5.5 0 0 1-7.4 5.2L6.2 18A2.6 2.6 0 1 1 6 14.3l7.3-7.3A5.5 5.5 0 0 1 18.5 3l-3 3 2.5 2.5 3-3Z" />,
  alert: <><path d="M10.3 4.2 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0Z" /><path d="M12 9.5v4M12 17h.01" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.8h.01" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .9-1 1.6v.4M12 17h.01" /></>,
  ban: <><circle cx="12" cy="12" r="8.5" /><path d="m6 6 12 12" /></>,
  print: <><path d="M7 8V3.5h10V8" /><rect x="3.5" y="8" width="17" height="8" rx="1.5" /><path d="M7 13.5h10V21H7z" /></>,
  download: <><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5" /><path d="M4.5 19.5h15" /></>,
  upload: <><path d="M12 16V5m-4.5 4.5L12 5l4.5 4.5" /><path d="M4.5 19.5h15" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3c2.6 2.6 3.8 5.7 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.7-3.8-9S9.4 5.6 12 3Z" /></>,
  logout: <><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M9 16.5 4.5 12 9 7.5" /><path d="M4.5 12H15" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6 6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></>,
  moon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />,
  contrast: <><circle cx="12" cy="12" r="9" /><path d="M12 3v18a9 9 0 0 0 0-18Z" fill="currentColor" stroke="none" /></>,
  bulb: <><path d="M9 17.5h6M10 20.5h4" /><path d="M8 11a4 4 0 1 1 8 0c0 1.7-1 2.6-1.5 3.5-.3.6-.5 1.3-.5 2h-4c0-.7-.2-1.4-.5-2C9 13.6 8 12.7 8 11Z" /></>,
};

export type IconName = keyof typeof P;

export function Icon({
  name, size = 20, className = "", ...rest
}: { name: IconName | string; size?: number } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
      {...rest}
    >
      {P[name] ?? P.info}
    </svg>
  );
}

/** سهم يشير دائمًا «للأمام» في اتجاه القراءة. */
export function Forward({ size = 16, className = "" }: { size?: number; className?: string }) {
  return <Icon name="arrow" size={size} className={`ltr:-scale-x-100 ${className}`} />;
}
