// 선 아이콘과 엠블럼. 장식용이라 화면 읽기에서는 건너뛴다.
type P = { size?: number };
const s = (size = 24) => ({ width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true as const, fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' as const, 'stroke-linejoin': 'round' as const });

export const IconHome = ({ size }: P) => <svg {...s(size)}><path d="M4 11 L12 4 L20 11 V20 H14 V14 H10 V20 H4 Z" /></svg>;
export const IconSquad = ({ size }: P) => <svg {...s(size)}><circle cx="9" cy="8" r="3.5" /><path d="M3 20 C3 15 6 13 9 13 C12 13 15 15 15 20" /><path d="M16 5 C18.5 5 19.5 7 19.5 8.5 C19.5 10 18.5 11.5 16.5 12 M17.5 14 C20 14.5 21 16.5 21 19" /></svg>;
export const IconScout = ({ size }: P) => <svg {...s(size)}><circle cx="11" cy="11" r="6.5" /><path d="M16 16 L21 21" /></svg>;
export const IconMarket = ({ size }: P) => <svg {...s(size)}><path d="M4 8 H18 L15 5 M20 16 H6 L9 19" /></svg>;
export const IconFacility = ({ size }: P) => <svg {...s(size)}><path d="M3 20 H21 M5 20 V10 L12 5 L19 10 V20 M9 20 V14 H15 V20" /></svg>;
export const IconGear = ({ size }: P) => <svg {...s(size)}><circle cx="12" cy="12" r="3" /><path d="M12 2.5 V5 M12 19 V21.5 M2.5 12 H5 M19 12 H21.5 M5.3 5.3 L7 7 M17 17 L18.7 18.7 M5.3 18.7 L7 17 M17 7 L18.7 5.3" /></svg>;
export const IconBack = ({ size }: P) => <svg {...s(size)}><path d="M15 5 L8 12 L15 19" /></svg>;
export const IconChevron = ({ size }: P) => <svg {...s(size)}><path d="M9 5 L16 12 L9 19" /></svg>;
export const IconCamera = ({ size }: P) => <svg {...s(size)}><path d="M4 8 H7 L9 5 H15 L17 8 H20 V19 H4 Z" /><circle cx="12" cy="13" r="3.5" /></svg>;
export const IconCalendar = ({ size }: P) => <svg {...s(size)}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10 H21 M8 3 V7 M16 3 V7" /></svg>;
export const IconStar = ({ size }: P) => <svg {...s(size)}><path d="M12 3 L14.5 9 L21 9.5 L16 14 L17.5 20.5 L12 17 L6.5 20.5 L8 14 L3 9.5 L9.5 9 Z" /></svg>;
export const IconLock = ({ size }: P) => <svg {...s(size)}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11 V8 C8 5.5 10 4 12 4 C14 4 16 5.5 16 8 V11" /></svg>;
export const IconTrophy = ({ size }: P) => <svg {...s(size)}><path d="M8 4 H16 V10 C16 12.5 14 14 12 14 C10 14 8 12.5 8 10 Z M8 6 H4.5 C4.5 9 6 10.5 8 10.5 M16 6 H19.5 C19.5 9 18 10.5 16 10.5 M12 14 V18 M8 20 H16" /></svg>;
export const IconClose = ({ size }: P) => <svg {...s(size)}><path d="M6 6 L18 18 M18 6 L6 18" /></svg>;

export function Crest({ size = 34, variant = 'gold' }: { size?: number; variant?: 'gold' | 'silver' }) {
  const id = `crest-${variant}`;
  if (variant === 'silver')
    return <svg width={size} height={size * 38 / 34} viewBox="0 0 34 38" aria-hidden="true"><path d="M17 1 L32 6 V18 C32 28 25 34 17 37 C9 34 2 28 2 18 V6 Z" fill="#C7CED9" /><path d="M17 5 L28 9 V18 C28 25 23 30 17 33 C11 30 6 25 6 18 V9 Z" fill="#3B4556" /><path d="M8 20 L26 12 V17 L8 25 Z" fill="#C7CED9" /></svg>;
  return (
    <svg width={size} height={size * 38 / 34} viewBox="0 0 34 38" aria-hidden="true">
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DE8D" /><stop offset="1" stop-color="#A57A24" /></linearGradient></defs>
      <path d="M17 1 L32 6 V18 C32 28 25 34 17 37 C9 34 2 28 2 18 V6 Z" fill={`url(#${id})`} />
      <path d="M17 5 L28 9 V18 C28 25 23 30 17 33 C11 30 6 25 6 18 V9 Z" fill="#0B0F17" />
      <path d="M17 11 L19.5 16.5 L25 17 L21 21 L22 27 L17 24 L12 27 L13 21 L9 17 L14.5 16.5 Z" fill={`url(#${id})`} />
    </svg>
  );
}

/** 앱 아이콘과 같은 SGP 엠블럼 (시작 화면용) */
export function CrestSGP({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size * 360 / 320} viewBox="96 72 320 360" aria-hidden="true">
      <defs>
        <linearGradient id="sgp-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBEAB0" /><stop offset=".45" stop-color="#DDB255" /><stop offset="1" stop-color="#94681A" /></linearGradient>
        <linearGradient id="sgp-t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBEAB0" /><stop offset="1" stop-color="#C99A3A" /></linearGradient>
      </defs>
      <path d="M256 92 L384 134 V244 C384 330 326 384 256 412 C186 384 128 330 128 244 V134 Z" fill="url(#sgp-g)" />
      <path d="M256 122 L356 155 V244 C356 314 310 358 256 382 C202 358 156 314 156 244 V155 Z" fill="#0E1420" />
      <path d="M256 150 L267 178 L297 180 L274 199 L281 228 L256 212 L231 228 L238 199 L215 180 L245 178 Z" fill="url(#sgp-g)" />
      <path d="M196 246 H316" stroke="url(#sgp-g)" stroke-width="4" stroke-linecap="round" />
      <text x="258" y="334" text-anchor="middle" font-family="'Barlow Condensed', sans-serif" font-weight="800" font-size="88" letter-spacing="5" fill="url(#sgp-t)">SGP</text>
    </svg>
  );
}

export const Coin = ({ size = 18 }: P) => <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="8" fill="#D9AE4E" /><circle cx="9" cy="9" r="5.5" fill="none" stroke="#8A6418" stroke-width="1.5" /></svg>;
