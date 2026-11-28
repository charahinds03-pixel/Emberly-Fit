const base = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export const BookIcon = () => (<svg {...base}><path d="M4 19V5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2" /><path d="M8 7h7" /></svg>);
export const CalIcon = () => (<svg {...base}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>);
export const CartIcon = () => (<svg {...base}><path d="M3 4h2l2.5 11h11L21 7H6.2" /><circle cx="9" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /></svg>);
export const GlobeIcon = () => (<svg {...base}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></svg>);
export const HomeIcon = () => (<svg {...base}><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>);
export const CheckIcon = ({ dark = false }: { dark?: boolean }) => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={dark ? '#7a8aa3' : '#fff'} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>);
export const Flame = ({ size = 34 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="7" fill="#0D153A" /><path d="M12 3.5c1 4 5 6 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6.5 1.5 1 2 2.5 2 4 1-1.5 1-4.5 1-7.5z" fill="#00E1FF" /></svg>
);
export const TodayIcon = () => (<svg {...base}><path d="M6 4v16M18 4v16M3 8v8M21 8v8M6 12h12" /></svg>);
export const ListIcon = () => (<svg {...base}><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></svg>);
export const UploadIcon = () => (<svg {...base}><path d="M12 16V4M7 9l5-5 5 5M4 20h16" /></svg>);
export const ChartIcon = () => (<svg {...base}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>);
export const PulseIcon = () => (<svg {...base}><path d="M3 12h4l2-5 4 10 2-5h6" /></svg>);
