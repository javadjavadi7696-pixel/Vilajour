type Props = {
  name: string;
  size?: number;
  className?: string;
  filled?: boolean;
  strokeWidth?: number;
  /** کلید تنظیمات بخش «آیکون» در پنل مدیریت. */
  dataIc?: string;
};

const paths: Record<string, string[]> = {
  search: ["M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z", "M20 20l-4-4"],
  star: ["M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8L3.5 9.7l5.9-.9z"],
  heart: ["M12 20s-7-4.4-7-9a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 4.6-7 9-7 9z"],
  calendar: ["M4 7h16v13H4z", "M8 3v4", "M16 3v4", "M4 11h16"],
  users: [
    "M16 19v-1a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v1",
    "M10 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
    "M20 19v-1a4 4 0 0 0-3-3.9",
    "M16 5.2a3 3 0 0 1 0 5.6",
  ],
  pin: ["M12 21s6-5.3 6-10a6 6 0 1 0-12 0c0 4.7 6 10 6 10z", "M12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"],
  chevron: ["M14 6l-6 6 6 6"],
  chevronLeft: ["M10 6l6 6-6 6"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  menu: ["M4 7h16", "M4 12h16", "M4 17h16"],
  shield: ["M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z", "M9 12l2 2 4-4"],
  bolt: ["M13 3L5 14h6l-1 7 8-11h-6z"],
  sliders: ["M4 7h8", "M16 7h4", "M4 17h4", "M12 17h8", "M14 4v6", "M8 14v6"],
  check: ["M4 12l5 5L20 6"],
  bed: ["M3 18v-6h18v6", "M3 12V7", "M7 12V9h5v3"],
  bath: ["M4 12h16v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z", "M7 12V6a2 2 0 1 1 4 0"],
  wifi: ["M5 12a10 10 0 0 1 14 0", "M8 15a6 6 0 0 1 8 0", "M12 18h.01"],
  pool: ["M3 17c2 1 3 1 5 0s3-1 5 0 3 1 5 0", "M3 13c2 1 3 1 5 0s3-1 5 0 3 1 5 0", "M8 12V6a2 2 0 1 1 4 0", "M16 12V6"],
  kitchen: ["M4 3h16v18H4z", "M4 10h16", "M8 6h2", "M8 14v3"],
  bbq: ["M12 4a6 6 0 0 1 6 6H6a6 6 0 0 1 6-6z", "M12 16v3", "M8 21h8", "M9 10h6"],
  car: ["M4 16v-3l2-5h12l2 5v3", "M4 16h16", "M7 19h2", "M15 19h2", "M6 13h12"],
  snow: ["M12 3v18", "M4 7l16 10", "M20 7L4 17"],
  tv: ["M3 6h18v11H3z", "M8 21h8"],
  tree: ["M12 3l6 8h-3l4 5H5l4-5H6z", "M12 16v5"],
  wave: ["M3 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0", "M3 14c2-2 4-2 6 0s4 2 6 0 4-2 6 0", "M3 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0"],
  mountain: ["M3 19l6-10 4 6 2-3 6 7z", "M15 5h.01"],
  paw: ["M8 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M16 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M12 20c3 0 6-2 6-5 0-2-2-3-6-3s-6 1-6 3c0 3 3 5 6 5z"],
  coffee: ["M5 8h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z", "M16 9h2a2 2 0 0 1 0 4h-2", "M4 21h13"],
  ball: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 3v18", "M4 9h5v6H4", "M15 9h5v6h-5"],
  kids: ["M8 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", "M8 8v6l-2 5", "M8 14l2 5", "M17 7l-3 5", "M14 21l1-7"],
  home: ["M4 11l8-7 8 7v9H4z", "M10 20v-6h4v6"],
  tag: ["M4 4h7l9 9-7 7-9-9z", "M8 8h.01"],
  clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 7v5l3 2"],
  chat: ["M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12z"],
  bell: ["M18 16H6l1.5-2.5V9a4.5 4.5 0 0 1 9 0v4.5z", "M10 19a2 2 0 0 0 4 0"],
  phone: ["M7 3h3l2 5-2.5 1.5a11 11 0 0 0 5 5L16 12l5 2v3a2 2 0 0 1-2.2 2A16 16 0 0 1 5 5.2 2 2 0 0 1 7 3z"],
  card: ["M3 6h18v12H3z", "M3 10h18"],
  sparkle: ["M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"],
  arrowLeft: ["M20 12H4", "M10 6l-6 6 6 6"],
  lock: ["M5 11h14v10H5z", "M8 11V8a4 4 0 0 1 8 0v3"],
  logout: ["M15 4h4v16h-4", "M10 8l-4 4 4 4", "M6 12h9"],
  grid: ["M4 4h7v7H4z", "M13 4h7v7h-7z", "M4 13h7v7H4z", "M13 13h7v7h-7z"],
  doc: ["M6 3h8l4 4v14H6z", "M14 3v4h4", "M9 12h6", "M9 16h6"],
  map: ["M9 4l6 2 6-2v14l-6 2-6-2-6 2V6z", "M9 4v14", "M15 6v14"],
  camera: ["M3 8h4l1.6-2.4h6.8L17 8h4v11H3z", "M12 16.5a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6z"],
  alert: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 7.5v6", "M12 16.5h.01"],
  info: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z", "M12 11v5.5", "M12 7.6h.01"],
  user: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M4.5 21a7.5 7.5 0 0 1 15 0"],
  pencil: ["M4 20h4l10-10a2.83 2.83 0 0 0-4-4L4 16z", "M13.5 6.5l4 4"],
  plus: ["M12 5v14", "M5 12h14"],
  trash: ["M4 7h16", "M9 7V4h6v3", "M6 7l1 13h10l1-13", "M10 11v6", "M14 11v6"],
  headset: [
    "M4 14a8 8 0 0 1 16 0",
    "M4 14v3.5a2 2 0 0 0 2 2h1.2v-5.5H6",
    "M20 14v3.5a2 2 0 0 1-2 2h-1.2v-5.5H20",
    "M17 19.5v.5a2.5 2.5 0 0 1-2.5 2.5H12",
  ],
  help: [
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    "M9.6 9.4a2.6 2.6 0 1 1 3.4 2.5c-.7.3-1 .8-1 1.5v.5",
    "M12 16.9h.01",
  ],
  buoy: [
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    "M12 15.6a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2z",
    "M5.8 5.8l3.1 3.1",
    "M15.1 15.1l3.1 3.1",
    "M18.2 5.8l-3.1 3.1",
    "M8.9 15.1l-3.1 3.1",
  ],
  rules: ["M6 3h8l4 4v14H6z", "M14 3v4h4", "M9 17.5l2 2 3.6-3.8"],
  mail: ["M3 6h18v12H3z", "M3 7l9 6 9-6"],
  send: ["M21 3L3 10l7 2.5L13 20z", "M21 3l-9 11"],
  attach: [
    "M20 11.5l-7.6 7.6a4 4 0 0 1-5.7-5.7l9-9a2.8 2.8 0 0 1 4 4l-9 9a1.6 1.6 0 0 1-2.3-2.3l7.7-7.7",
  ],
  globe: [
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    "M3.5 9h17",
    "M3.5 15h17",
    "M12 3c2.4 2.4 3.6 5.4 3.6 9s-1.2 6.6-3.6 9c-2.4-2.4-3.6-5.4-3.6-9S9.6 5.4 12 3z",
  ],
  instagram: [
    "M7.5 3h9A4.5 4.5 0 0 1 21 7.5v9A4.5 4.5 0 0 1 16.5 21h-9A4.5 4.5 0 0 1 3 16.5v-9A4.5 4.5 0 0 1 7.5 3z",
    "M12 16.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4z",
    "M17.2 6.9h.01",
  ],
  play: ["M4 3.2l16 8.8-16 8.8z"],
  bag: ["M6 8h12l1.5 13H4.5z", "M9 8V6.2a3 3 0 0 1 6 0V8"],
  apple: [
    "M15.8 12.6c0-2 1.6-3 1.7-3.1-1-1.4-2.4-1.6-2.9-1.6-1.3-.1-2.5.7-3.1.7-.7 0-1.7-.7-2.8-.7-1.4 0-2.7.8-3.5 2.1-1.5 2.6-.4 6.5 1.1 8.6.7 1 1.6 2.2 2.7 2.1 1.1 0 1.5-.7 2.9-.7s1.7.7 2.9.7c1.2 0 2-1 2.7-2.1.8-1.2 1.2-2.4 1.2-2.5-.1 0-2.9-1.1-2.9-3.5z",
    "M13.9 6.3c.6-.8 1-1.8.9-2.8-.9 0-2 .6-2.6 1.4-.6.7-1.1 1.8-.9 2.8 1 .1 2-.6 2.6-1.4z",
  ],
  myket: [
    "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    "M8 16V9.5l4 3.5 4-3.5V16",
  ],
  download: ["M12 4v11", "M7 11l5 5 5-5", "M5 20h14"],
  wallet: ["M4 7h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z", "M8 7V5.5A1.5 1.5 0 0 1 9.5 4H16", "M15 12h5v4h-5a2 2 0 0 1 0-4z"],
  swap: ["M4 8h13", "M13 4l4 4-4 4", "M20 16H7", "M11 12l-4 4 4 4"],
  requests: [
    "M12 3.2l8.1 5.9-3.1 9.5H7L3.9 9.1z",
    "M12 8.4l1.4 2.9 3.2.5-2.3 2.2.5 3.2-2.8-1.5-2.8 1.5.5-3.2-2.3-2.2 3.2-.5z",
  ],
  case: ["M4 8h16v11H4z", "M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2", "M4 13h16"],
};

/** مسیرهای یک آیکون برای استفاده در SVGهای سفارشی (مثل لوگو). */
export function iconPath(name: string): string[] {
  return paths[name] ?? paths.home;
}

/** نام همهٔ آیکون‌های موجود؛ برای انتخابگر آیکون در پنل مدیریت. */
export const ICON_NAMES: string[] = Object.keys(paths);

export function Icon({ name, size = 20, className, filled = false, strokeWidth = 1.7, dataIc }: Props) {
  const p = paths[name] ?? paths.home;
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      className={className}
      data-ic={dataIc}
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={filled && name === "star" ? 0 : strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {p.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

export function Logo({
  compact = false,
  text = "ویلاجور",
  markData,
  textData,
  mark,
}: {
  compact?: boolean;
  text?: string;
  markData?: string;
  textData?: string;
  /** نام آیکون انتخاب‌شده در پنل؛ خالی یعنی لوگوی پیش‌فرض (خانهٔ زرد). */
  mark?: string;
}) {
  const chosen = mark && paths[mark] ? paths[mark] : null;
  return (
    <span className="logo">
      <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true" data-ic={markData}>
        <rect width="48" height="48" rx="12" fill="#f7c600" />
        {chosen ? (
          <g
            transform="translate(9 9) scale(1.25)"
            fill="none"
            stroke="#1c1c1c"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {chosen.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
        ) : (
          <>
            <path d="M8 25.5 24 11l16 14.5v11a2.5 2.5 0 0 1-2.5 2.5h-27A2.5 2.5 0 0 1 8 36.5z" fill="#1c1c1c" />
            <path d="M19 39V29h10v10" fill="#f7c600" />
            <circle cx="34.5" cy="17" r="3.4" fill="#d81f26" />
          </>
        )}
      </svg>
      {!compact && (
        <span className="logo-text" data-ic={textData}>
          {text}
        </span>
      )}
    </span>
  );
}
