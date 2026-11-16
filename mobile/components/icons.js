import React from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

// Set ikon garis 24×24 (stroke 1.8, ujung bulat) — satu gaya untuk seluruh aplikasi,
// sama dengan ikon dashboard web. Warna selalu dikirim dari token tema.
function Icon({ size = 22, color, strokeWidth = 1.8, children }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </Svg>
  );
}

export const CameraIcon = (p) => (
  <Icon {...p}><Path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><Circle cx="12" cy="13.5" r="3.5" /></Icon>
);
export const ImageIcon = (p) => (
  <Icon {...p}><Rect x="3" y="4" width="18" height="16" rx="2" /><Circle cx="9" cy="10" r="2" /><Path d="m21 16-5-5-9 9" /></Icon>
);
export const ScanIcon = (p) => (
  <Icon {...p}><Path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" /><Circle cx="12" cy="12" r="3.5" /></Icon>
);
export const HomeIcon = (p) => (
  <Icon {...p}><Path d="M3 10.5 12 3l9 7.5" /><Path d="M5 9v11h14V9" /><Path d="M10 20v-6h4v6" /></Icon>
);
export const ChartIcon = (p) => (
  <Icon {...p}><Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></Icon>
);
export const ListIcon = (p) => (
  <Icon {...p}><Path d="M9 6h12M9 12h12M9 18h12" /><Circle cx="4.5" cy="6" r="1" /><Circle cx="4.5" cy="12" r="1" /><Circle cx="4.5" cy="18" r="1" /></Icon>
);
export const MapIcon = (p) => (
  <Icon {...p}><Path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" /><Path d="M9 4v14M15 6v14" /></Icon>
);
export const CloseIcon = ({ size = 16, ...p }) => (
  <Icon size={size} {...p}><Path d="M6 6l12 12M18 6 6 18" /></Icon>
);
export const GearIcon = ({ size = 20, ...p }) => (
  <Icon size={size} {...p}>
    <Circle cx="12" cy="12" r="3" />
    <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Icon>
);
export const PinIcon = ({ size = 16, ...p }) => (
  <Icon size={size} {...p}><Path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z" /><Circle cx="12" cy="10" r="2.5" /></Icon>
);
export const CrosshairIcon = (p) => (
  <Icon {...p}><Circle cx="12" cy="12" r="7" /><Path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><Circle cx="12" cy="12" r="2" /></Icon>
);
export function ChevronIcon({ size = 12, direction = 'right', ...p }) {
  const d = { right: 'm9 6 6 6-6 6', left: 'm15 6-6 6 6 6', down: 'm6 9 6 6 6-6', up: 'm6 15 6-6 6 6' }[direction];
  return <Icon size={size} strokeWidth={2.2} {...p}><Path d={d} /></Icon>;
}
export const UserIcon = ({ size = 18, ...p }) => (
  <Icon size={size} {...p}><Circle cx="12" cy="8" r="4" /><Path d="M4 21a8 8 0 0 1 16 0" /></Icon>
);
export const LockIcon = ({ size = 18, ...p }) => (
  <Icon size={size} {...p}><Rect x="4" y="10" width="16" height="11" rx="2" /><Path d="M8 10V7a4 4 0 0 1 8 0v3" /></Icon>
);
export function EyeIcon({ size = 18, off = false, ...p }) {
  return (
    <Icon size={size} {...p}>
      <Path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><Circle cx="12" cy="12" r="3" />
      {off ? <Path d="M3 3l18 18" /> : null}
    </Icon>
  );
}
export const SearchIcon = (p) => (
  <Icon {...p}><Circle cx="11" cy="11" r="7" /><Path d="m20 20-3.5-3.5" /></Icon>
);
export const CalendarIcon = (p) => (
  <Icon {...p}><Rect x="3" y="5" width="18" height="16" rx="2" /><Path d="M16 3v4M8 3v4M3 10h18" /></Icon>
);
export const FilterIcon = (p) => (
  <Icon {...p}><Path d="M3 5h18l-7 8v6l-4 2v-8z" /></Icon>
);
export const LogoutIcon = (p) => (
  <Icon {...p}><Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><Path d="m16 17 5-5-5-5M21 12H9" /></Icon>
);
export const ShieldIcon = (p) => (
  <Icon {...p}><Path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z" /><Path d="m9 12 2 2 4-4" /></Icon>
);
export const AlertIcon = (p) => (
  <Icon {...p}><Path d="M12 3 2 20h20L12 3z" /><Path d="M12 10v4M12 17h.01" /></Icon>
);
export const CheckIcon = (p) => (
  <Icon strokeWidth={2.4} {...p}><Path d="m5 12 5 5 9-10" /></Icon>
);
export const RefreshIcon = (p) => (
  <Icon {...p}><Path d="M21 12a9 9 0 1 1-2.6-6.4L21 8" /><Path d="M21 3v5h-5" /></Icon>
);
export const ServerIcon = (p) => (
  <Icon {...p}><Rect x="3" y="4" width="18" height="7" rx="2" /><Rect x="3" y="13" width="18" height="7" rx="2" /><Path d="M7 7.5h.01M7 16.5h.01" /></Icon>
);
export const GlobeIcon = (p) => (
  <Icon {...p}><Circle cx="12" cy="12" r="9" /><Path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></Icon>
);
export const SunMoonIcon = (p) => (
  <Icon {...p}><Path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" /></Icon>
);
export const InfoIcon = (p) => (
  <Icon {...p}><Circle cx="12" cy="12" r="9" /><Path d="M12 11v5M12 8h.01" /></Icon>
);
export const TrashIcon = (p) => (
  <Icon {...p}><Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Icon>
);
export const GaugeIcon = (p) => (
  <Icon {...p}><Path d="M12 14l4-4" /><Path d="M3.5 18a9 9 0 1 1 17 0" /></Icon>
);
export const PlusIcon = (p) => (
  <Icon strokeWidth={2.2} {...p}><Path d="M12 5v14M5 12h14" /></Icon>
);
