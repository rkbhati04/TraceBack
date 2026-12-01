// Hand-drawn style line icons. Replaces emoji so the UI reads as a
// deliberate design system rather than default glyphs.
const ICONS = {
  brand: (
    <>
      <path d="M3.8 10.2 10.2 3.8a2 2 0 0 1 1.4-.6H19a2 2 0 0 1 2 2v7.4a2 2 0 0 1-.6 1.4l-6.4 6.4a2 2 0 0 1-2.8 0l-7.4-7.4a2 2 0 0 1 0-2.8Z" />
      <circle cx="15.6" cy="8.4" r="1.5" />
    </>
  ),
  lost: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m20 20-4.2-4.2" />
      <path d="M8.4 9.1a2.1 2.1 0 0 1 4.2.6c0 1.4-2.1 1.6-2.1 3" />
      <path d="M10.5 14.4h.01" />
    </>
  ),
  found: (
    <>
      <path d="M21 8 12 3 3 8l9 5 9-5Z" />
      <path d="M3 8v8l9 5 9-5V8" />
      <path d="M12 13v8" />
    </>
  ),
  camera: (
    <>
      <path d="M4 8h3l1.4-2h7.2L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.4" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="10" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      <path d="M12 14v2.5" />
    </>
  ),
  ticket: (
    <>
      <path d="M4 7h16v3.2a1.8 1.8 0 0 0 0 3.6V17H4v-3.2a1.8 1.8 0 0 0 0-3.6V7Z" />
      <path d="M9 7v10" strokeDasharray="1.6 2.4" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 1.8" />
    </>
  ),
  check: <path d="m5 12.5 4.2 4.2L19 6.5" />,
  x: (
    <>
      <path d="m6 6 12 12" />
      <path d="M18 6 6 18" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M4.5 12h15" />
      <path d="m13.5 6 6 6-6 6" />
    </>
  ),
  arrowLeft: (
    <>
      <path d="M19.5 12h-15" />
      <path d="m10.5 6-6 6 6 6" />
    </>
  ),
  pin: (
    <>
      <path d="M12 21s7-5.6 7-11a7 7 0 0 0-14 0c0 5.4 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="16" rx="2" />
      <path d="M8 3v4M16 3v4M3.5 10h17" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 19 6v5.5c0 4.6-3 7.8-7 9-4-1.2-7-4.4-7-9V6l7-3Z" />
      <path d="m9 12 2 2 4-4.2" />
    </>
  ),
  upload: (
    <>
      <path d="M12 16V4" />
      <path d="m7.5 8.5 4.5-4.5 4.5 4.5" />
      <path d="M4.5 20h15" />
    </>
  ),
  plus: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  scale: (
    <>
      <path d="M12 3v18" />
      <path d="M6 21h12" />
      <path d="M4 7h16" />
      <path d="M4 7 1.5 13a3 3 0 0 0 5 0L4 7Z" />
      <path d="M20 7l-2.5 6a3 3 0 0 0 5 0L20 7Z" />
    </>
  ),
  spark: (
    <>
      <path d="M12 3.5c.6 4.2 2.3 5.9 6.5 6.5-4.2.6-5.9 2.3-6.5 6.5-.6-4.2-2.3-5.9-6.5-6.5 4.2-.6 5.9-2.3 6.5-6.5Z" />
      <path d="M18.5 16.5c.3 1.7 1 2.4 2.7 2.7-1.7.3-2.4 1-2.7 2.7-.3-1.7-1-2.4-2.7-2.7 1.7-.3 2.4-1 2.7-2.7Z" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="8" r="4" />
      <path d="m11 11 8.5 8.5" />
      <path d="m16 16 2-2M18.5 18.5 20 17" />
    </>
  ),
  wallet: (
    <>
      <rect x="3.5" y="6" width="17" height="13" rx="2.5" />
      <path d="M3.5 9h17" />
      <path d="M16 13.5h2" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M10.5 5.5h3" />
      <path d="M11 18.5h2" />
    </>
  ),
  book: (
    <>
      <path d="M5 4.5h9a3 3 0 0 1 3 3V21a3 3 0 0 0-3-3H5V4.5Z" />
      <path d="M5 4.5v13.5" />
    </>
  ),
  backpack: (
    <>
      <path d="M7 8a5 5 0 0 1 10 0" />
      <rect x="5" y="8" width="14" height="13" rx="3" />
      <path d="M9 8V6.5M15 8V6.5" />
      <path d="M9.5 14h5" />
    </>
  ),
  idCard: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <circle cx="8.5" cy="11" r="2" />
      <path d="M5.5 15.5c.6-1.6 1.7-2.4 3-2.4s2.4.8 3 2.4" />
      <path d="M14 10h4M14 13h4" />
    </>
  ),
};

export default function Icon({
  name,
  size = 20,
  strokeWidth = 1.75,
  className = '',
  ...props
}) {
  const content = ICONS[name];
  if (!content) return null;

  return (
    <svg
      className={`icon ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {content}
    </svg>
  );
}
