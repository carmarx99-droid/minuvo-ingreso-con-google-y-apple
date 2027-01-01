import type { ReactNode } from 'react';

/** Decorativos: el nombre accesible lo pone siempre el control que los contiene. */
const icon = (paths: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {paths}
  </svg>
);

export const CheckIcon = () => icon(<path d="m5 12.5 4.5 4.5L19 7.5" strokeWidth="3" />);
/** Un cuadro marcado: el Modo Estricto. */
export const StrictIcon = () => icon(<><rect x="4" y="4" width="16" height="16" /><path d="m8 12.3 3 3 5-6.3" /></>);
export const CloseIcon = () => icon(<path d="M6 6l12 12M18 6 6 18" />);
export const PlusIcon = () => icon(<path d="M12 5v14M5 12h14" />);
export const SunIcon = () => icon(<><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>);
export const PiecesIcon = () => icon(<><rect x="4" y="4" width="16" height="6" rx="2" /><rect x="4" y="14" width="7" height="6" rx="2" /><rect x="15" y="14" width="5" height="6" rx="2" /></>);
export const TextIcon = () => icon(<path d="M4 18 9 6l5 12M5.7 14h6.6M16.5 18v-5a2 2 0 0 1 4 0v5M16.5 15.5h4" />);
export const ListIcon = () => icon(<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" strokeWidth="2.4" />);
export const SettingsIcon = () => icon(<><path d="M4 8h9M19 8h1M4 16h1M11 16h9" /><circle cx="16" cy="8" r="2.6" /><circle cx="8" cy="16" r="2.6" /></>);
/** Innegociable: se queda en hoy. */
export const AnchorIcon = () => icon(<><circle cx="12" cy="5" r="2.500" /><path d="M12 7.500V21M8 11h8M4 14a8 7 0 0 0 16 0" /></>);
export const EditIcon = () => icon(<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4" />);
export const TimerIcon = () => icon(<path d="M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16M12 9v4l2.500 2M9.500 2h5" />);
/** Pasar al día siguiente. */
export const NextDayIcon = () => icon(<><path d="M4 12h10.500M10.500 7.500 15 12l-4.500 4.500" /><path d="M19.500 5.500v13" /></>);
export const GroupIcon = () => icon(<><circle cx="9" cy="8.500" r="3.300" /><path d="M3 19.500a6 6 0 0 1 12 0M15.500 5.600a3.300 3.300 0 0 1 0 5.800M17.500 14.200a6 6 0 0 1 3.500 5.300" /></>);
export const FaceDownIcon = () => icon(<><rect x="6.500" y="2.500" width="11" height="19" rx="2.800" /><rect x="9.300" y="11.500" width="5.400" height="4.500" rx="1.200" fill="currentColor" stroke="none" /><path d="M10.400 11.500V10a1.600 1.600 0 0 1 3.200 0v1.500" strokeWidth="1.600" /></>);
export const MuteIcon = () => icon(<><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" /><path d="m16 9.500 5 5M21 9.500l-5 5" /></>);
export const SproutIcon = () => icon(<path d="M12 21v-9M12 13C12 8 8 6 4 6c0 5 3 7 8 7M12 11c0-4 3-6.500 8-6.500 0 5-3 7.500-8 7.500" />);
export const MailIcon = () => icon(<><rect x="3.500" y="5.500" width="17" height="13" rx="2.500" /><path d="m4.500 7.500 7.500 6 7.500-6" /></>);
export const ForwardIcon = () => icon(<path d="M9 5l7 7-7 7" strokeWidth="2.4" />);
export const UpIcon = () => icon(<path d="M12 19V6M6.500 11.500 12 6l5.500 5.500" />);
export const DotsIcon = () => icon(<path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3.6" />);
export const BackIcon = () => icon(<path d="M15 5l-7 7 7 7" strokeWidth="2.4" />);
export const InboxIcon = () => icon(<path d="M4 13l3-8h10l3 8v6H4zM4 13h5l1.500 2.500h3L15 13h5" />);
export const LookIcon = () => icon(<><circle cx="12" cy="12" r="8.500" /><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor" stroke="none" /></>);
export const SaveIcon = () => icon(<path d="M12 4v11M7.500 10.500 12 15l4.500-4.500M5 20h14" />);
export const InfoIcon = () => icon(<><circle cx="12" cy="12" r="8.500" /><path d="M12 11.500v4.500M12 8h.01" /></>);
export const ChartIcon = () => icon(<path d="M5 20v-6M12 20V4.500M19 20v-9" strokeWidth="2.4" />);
export const PlayIcon = () => icon(<path d="M8 5.500v13l10.500-6.500z" />);
export const CalendarIcon = () => icon(<><rect x="4" y="5.500" width="16" height="14.500" rx="3" /><path d="M4 10.500h16M8.500 3v4.500M15.500 3v4.500" /></>);
export const GoalIcon = () => icon(<><circle cx="12" cy="12" r="8.500" /><circle cx="12" cy="12" r="3.500" /></>);
export const ReviewIcon = () => icon(<path d="M5 12a7.500 7.500 0 1 0 2.600-5.700L5 8.500M5 4v4.500h4.500" />);
export const StarIcon = () => icon(<path d="m12 4 2.400 5 5.600.700-4.100 3.800 1.100 5.500-5-2.700-5 2.700 1.100-5.500L4 9.700 9.600 9z" />);
export const PlugIcon = () => icon(<path d="M9 3.500V8M15 3.500V8M6.500 8h11v3.500a5.500 5.500 0 0 1-11 0zM12 17v3.500" />);
export const BoltIcon = () => icon(<path d="M13 3.500 5.500 13.500H11l-1 7 7.500-10H12z" />);
export const CardsIcon = () => icon(<><rect x="4" y="8" width="12" height="12" rx="2.500" /><path d="M8.500 4.500h9a2.500 2.500 0 0 1 2.500 2.500v9" /></>);
export const LinkIcon = () => icon(<path d="M10 14a4 4 0 0 0 6 .400l3-3a4 4 0 0 0-5.700-5.700L12 7M14 10a4 4 0 0 0-6-.400l-3 3a4 4 0 0 0 5.700 5.700L12 17" />);
export const CloudIcon = () => icon(<path d="M7.500 18.500a4 4 0 0 1-.4-8 5.500 5.500 0 0 1 10.600 1.300 3.400 3.400 0 0 1-.7 6.700z" />);
export const ShieldIcon = () => icon(<><path d="M12 3.500 5 6v5.500c0 4.300 2.900 7.300 7 9 4.100-1.700 7-4.700 7-9V6z" /><path d="m9 12 2.200 2.200L15.200 10" /></>);
