// Icon set ported verbatim from the prototype (icons.jsx) — stroke, 24px grid, currentColor.

const ICON_PATHS: Record<string, string> = {
  home: "M3 10.5 12 3l9 7.5M5 9.5V20a1 1 0 0 0 1 1h3v-6h6v6h3a1 1 0 0 0 1-1V9.5",
  rocket: "M5 15c-1.5 1.2-2 4-2 4s2.8-.5 4-2m-2-2 4 4m-4-4c-1-3 .5-6 2.5-8C12 4 16 3 19 3c0 3-1 7-4 7.5-2 1.6-5 2.5-8 1.5Zm9-6.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z",
  layers: "M12 3 3 8l9 5 9-5-9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5",
  plug: "M9 3v4m6-4v4M7 7h10v3a5 5 0 0 1-5 5 5 5 0 0 1-5-5V7Zm5 8v6",
  image: "M3 5h18v14H3V5Zm0 11 5-5 4 4 3-3 6 6M16 9.5a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z",
  chart: "M3 3v18h18M7 14v4m5-9v9m5-13v13",
  gear: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm8.4 3a8.4 8.4 0 0 0-.1-1.3l2-1.5-2-3.4-2.3 1a8 8 0 0 0-2.3-1.3l-.3-2.5H9l-.3 2.5a8 8 0 0 0-2.3 1.3l-2.3-1-2 3.4 2 1.5a8.4 8.4 0 0 0 0 2.6l-2 1.5 2 3.4 2.3-1a8 8 0 0 0 2.3 1.3L9 21h6l.3-2.5a8 8 0 0 0 2.3-1.3l2.3 1 2-3.4-2-1.5c.07-.43.1-.86.1-1.3Z",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm6 12 4 4",
  bell: "M18 9a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M13.7 21a2 2 0 0 1-3.4 0",
  plus: "M12 5v14M5 12h14",
  arrowR: "M5 12h14m-6-7 7 7-7 7",
  arrowUpR: "M7 17 17 7M7 7h10v10",
  arrowDown: "M12 5v14m-7-7 7 7 7-7",
  arrowUp: "M12 19V5m-7 7 7-7 7 7",
  check: "M5 12.5 10 17.5 19.5 6.5",
  checkCircle: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm-4 9 3 3 5-6",
  x: "M6 6 18 18M18 6 6 18",
  alert: "M12 9v4m0 4h.01M10.3 4 3.6 16a2 2 0 0 0 1.7 3h13.4a2 2 0 0 0 1.7-3L13.7 4a2 2 0 0 0-3.4 0Z",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4v5l3.5 2",
  sparkles: "M12 3l1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5 10.2 7.7 12 3Zm6 9 .9 2.3 2.3.9-2.3.9L18 18l-.9-2.3-2.3-.9 2.3-.9L18 12Z",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  arrow: "M5 12h14m-6-7 7 7-7 7",
  form: "M5 3h14v18H5V3Zm3 5h8M8 12h8M8 16h4",
  phone: "M7 2h10v20H7V2Zm4 17h2",
  cart: "M3 4h2l2.5 12h10L20 7H6.5M10 20a1 1 0 1 1-2 0 1 1 0 0 1 2 0Zm8 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z",
  call: "M4 4c0 9 7 16 16 16l-1-4-4-1-2 2c-2-1-4-3-5-5l2-2-1-4-4-1Z",
  chat: "M4 5h16v11H9l-4 4v-4H4V5Z",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 0c-3 3-3 15 0 18m0-18c3 3 3 15 0 18M3 12h18",
  target: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0 4a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c0-3 2.7-5 6-5s6 2 6 5m1.5-13a3 3 0 0 1 0 6m4.5 7c0-2.3-1.4-4-3.5-4.6",
  dollar: "M12 2v20m5-16H9.5a3 3 0 0 0 0 6h5a3 3 0 0 1 0 6H7",
  shield: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Zm-3.5 9 2.5 2.5 4.5-5",
  shieldX: "M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3Zm-2.5 6 5 5m0-5-5 5",
  crop: "M6 2v16h16M2 6h16v16M6 6h12v12",
  bolt: "M13 2 4 14h6l-1 8 9-12h-6l1-8Z",
  filter: "M3 5h18l-7 8v6l-4-2v-4L3 5Z",
  dots: "M5 12h.01M12 12h.01M19 12h.01",
  dotsV: "M12 5h.01M12 12h.01M12 19h.01",
  chevDown: "M6 9l6 6 6-6",
  chevR: "M9 6l6 6-6 6",
  chevL: "M15 6l-6 6 6 6",
  link: "M9 15 15 9m-4-3 1-1a4 4 0 0 1 6 6l-1 1m-7 7-1 1a4 4 0 0 1-6-6l1-1",
  upload: "M12 16V4m-5 5 5-5 5 5M5 20h14",
  play: "M7 4v16l13-8L7 4Z",
  pause: "M8 4h3v16H8V4Zm5 0h3v16h-3V4Z",
  refresh: "M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16m0 5v-5h5",
  copy: "M9 9h11v11H9V9Zm-1-1V4h11M4 8v11h4",
  download: "M12 4v12m-5-5 5 5 5-5M5 20h14",
  pencil: "M4 20h4L19 9l-4-4L4 16v4Zm11-13 4 4",
  trash: "M4 7h16M9 7V4h6v3m-7 0 .7 13h6.6L17 7",
  flag: "M5 21V4m0 1h11l-2 4 2 4H5",
  list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
  grid: "M3 3h7v7H3V3Zm11 0h7v7h-7V3ZM3 14h7v7H3v-7Zm11 0h7v7h-7v-7Z",
  pin: "M12 21s7-6.3 7-12a7 7 0 1 0-14 0c0 5.7 7 12 7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  wand: "M15 4V2m0 8V8m-3-3h-2m8 0h-2M5 19l10-10 1.5 1.5L6.5 20.5 5 19Zm12-7 .7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8Z",
  inbox: "M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6L5 5Z",
  calendar: "M5 5h14v15H5V5Zm0 4h14M9 3v4m6-4v4",
  external: "M14 4h6v6m0-6L10 14M18 13v6H5V6h6",
  sliders: "M4 8h10m4 0h2M4 16h2m4 0h10M12 6v4m4 4v4",
  lock: "M6 10V8a6 6 0 0 1 12 0v2m-13 0h14v11H5V10Z",
  star: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.8 6.6 19.5l1.2-6L3.3 9.3l6.1-.7L12 3Z",
};

export function Icon({
  name,
  size = 18,
  stroke = 1.7,
  className = "",
  style = {},
  onClick,
}: {
  name: string;
  size?: number;
  stroke?: number;
  className?: string;
  style?: React.CSSProperties;
  onClick?: React.MouseEventHandler<SVGSVGElement>;
}) {
  const d = ICON_PATHS[name];
  const filled = name === "play" || name === "pause";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={filled ? undefined : stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      onClick={onClick}
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}
