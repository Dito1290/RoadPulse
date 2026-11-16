// Design tokens RoadPulse — identitas hijau yang sama dengan dashboard web & halaman login.
// Semua warna, jarak, radius, dan tipografi diambil dari sini; layar tidak boleh menulis hex sendiri.
//   Dark green #234D44 (utama) · Teal #2F7568 (aksen) · Mint #9FD8C6 (pendukung)
//   Off-white #EDF2EF (latar) · Putih (card) · Abu-abu (teks sekunder)
//   Emas Siger #D4A537 hanya untuk logo/ornamen Lampung.

const brand = {
  green: '#234D44',
  greenInk: '#163F36',
  teal: '#2F7568',
  mint: '#9FD8C6',
  siger: '#D4A537',
};

const alpha = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

// Warna kategori kondisi jalan: sama dengan dashboard web, divalidasi untuk buta warna.
// Warna mengikuti kategori (bukan peringkat) dan selalu disertai label teks.
const categoryLight = { pothole: '#D99A2B', crack: '#C4554D', erosion: '#6B4C9A', normal: '#2A8D6A' };
const categoryDark = { pothole: '#E3A440', crack: '#D9665D', erosion: '#9A7FD0', normal: '#3FAE86' };

const light = {
  bg: '#EDF2EF',
  surface: '#FFFFFF',
  elevated: '#F3F6F4',
  text: '#0F1720',
  textSecondary: '#5B6770',
  border: '#DCE4E0',
  primary: brand.green,
  primaryInk: brand.greenInk,
  onPrimary: '#FFFFFF',
  accent: brand.teal,
  accentText: brand.teal,
  accentSoft: alpha(brand.teal, 0.12),
  onAccent: '#FFFFFF',
  mint: brand.mint,
  mintSoft: '#E3F3ED',
  heritage: '#A97C14',
  heritageSoft: alpha(brand.siger, 0.16),
  scrim: 'rgba(15, 23, 32, 0.45)',
  heroOverlay: 'rgba(16, 45, 39, 0.5)',
  heroFade: 'rgba(16, 45, 39, 0.9)',
  skeleton: '#E1E8E4',
  shadow: '#0C1914',
  successText: '#1F7A5A',
  warningText: '#8A5E00',
  dangerText: '#B43F38',
  infoText: brand.teal,
  mapTileFilter: 'none',
  category: categoryLight,
};

const dark = {
  bg: '#0D1A17',
  surface: '#15241F',
  elevated: '#1C2F29',
  text: '#EEF4F1',
  textSecondary: '#97ABA3',
  border: '#2A3F38',
  primary: brand.mint,
  primaryInk: '#C4EADD',
  onPrimary: '#0B2620',
  accent: '#5FB7A0',
  accentText: '#7FCDB6',
  accentSoft: alpha('#5FB7A0', 0.16),
  onAccent: '#06201A',
  mint: brand.mint,
  mintSoft: alpha(brand.mint, 0.14),
  heritage: brand.siger,
  heritageSoft: alpha(brand.siger, 0.18),
  scrim: 'rgba(3, 10, 8, 0.62)',
  heroOverlay: 'rgba(8, 24, 20, 0.55)',
  heroFade: 'rgba(8, 24, 20, 0.92)',
  skeleton: '#243A33',
  shadow: '#000000',
  successText: '#5CC79E',
  warningText: '#E8B656',
  dangerText: '#EF8A82',
  infoText: '#7FCDB6',
  // Tile OpenStreetMap digelapkan dengan filter CSS (provider tetap sama)
  mapTileFilter: 'invert(1) hue-rotate(180deg) brightness(0.95) contrast(0.85) saturate(0.45)',
  category: categoryDark,
};

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 };
export const radius = { sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, pill: 999 };

export const type = {
  display: { fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  title: { fontSize: 22, fontWeight: '800', letterSpacing: -0.4 },
  heading: { fontSize: 17, fontWeight: '700', letterSpacing: -0.2 },
  body: { fontSize: 15, fontWeight: '400', lineHeight: 21 },
  bodyStrong: { fontSize: 15, fontWeight: '600' },
  label: { fontSize: 13, fontWeight: '600' },
  caption: { fontSize: 12, fontWeight: '500' },
  overline: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  metric: { fontSize: 30, fontWeight: '800', letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
};

// Ukuran sentuh minimum (iOS HIG 44pt, Material 48dp)
export const touch = { min: 44 };

// Bayangan lembut yang sama di iOS (shadow*) & Android (elevation)
function shadows(c) {
  return {
    sm: { shadowColor: c.shadow, shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
    md: { shadowColor: c.shadow, shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 3 },
    lg: { shadowColor: c.shadow, shadowOpacity: 0.16, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 8 },
  };
}

export function buildTheme(scheme) {
  const isLight = scheme === 'light';
  const c = isLight ? light : dark;
  const semantic = isLight
    ? { success: '#2A8D6A', warning: '#C99834', danger: '#C4554D', info: brand.teal }
    : { success: '#3FAE86', warning: '#E3A440', danger: '#D9665D', info: '#5FB7A0' };
  return {
    scheme,
    dark: !isLight,
    colors: {
      ...c,
      ...semantic,
      successSoft: alpha(semantic.success, isLight ? 0.12 : 0.18),
      warningSoft: alpha(semantic.warning, isLight ? 0.16 : 0.18),
      dangerSoft: alpha(semantic.danger, isLight ? 0.1 : 0.18),
      infoSoft: alpha(semantic.info, isLight ? 0.1 : 0.18),
      white: '#FFFFFF',
      black: '#000000',
      camera: '#05100D',
      siger: brand.siger,
      brandMark: brand.green,
      // Teks di atas foto/peta (selalu di atas overlay gelap)
      heroText: '#F4FAF7',
      heroTextSecondary: 'rgba(244, 250, 247, 0.8)',
      heroAccent: brand.mint,
      heroChip: 'rgba(0, 0, 0, 0.38)',
      cameraChip: 'rgba(255, 255, 255, 0.14)',
    },
    shadow: shadows(c),
    spacing,
    radius,
    type,
    touch,
  };
}

// Label & tingkat keparahan per kelas API (kontrak API tetap memakai nama Inggris).
// `status` = tingkat keparahan dari hasil AI, BUKAN status penanganan (belum dicatat server).
export const CLASS_KEYS = ['Pothole', 'Crack', 'Surface Erosion', 'Normal'];

export function classMeta(label, theme) {
  const c = theme.colors;
  const k = c.category;
  const table = {
    Pothole: { key: 'pothole', name: 'Lubang', long: 'Jalan berlubang', status: 'Perlu perbaikan', color: k.pothole },
    Crack: { key: 'crack', name: 'Retakan', long: 'Retakan jalan', status: 'Perlu perbaikan', color: k.crack },
    'Surface Erosion': { key: 'erosion', name: 'Erosi permukaan', long: 'Erosi permukaan', status: 'Perlu dipantau', color: k.erosion },
    Normal: { key: 'normal', name: 'Normal', long: 'Jalan normal', status: 'Kondisi baik', color: k.normal },
  };
  const l = (label || '').toLowerCase();
  const hit = table[label]
    || (l.includes('pothole') && table.Pothole)
    || (l.includes('crack') && table.Crack)
    || ((l.includes('erosion') || l.includes('surface')) && table['Surface Erosion'])
    || (l.includes('normal') && table.Normal);
  if (!hit) return { key: 'other', name: label || '-', long: label || '-', status: '', color: c.textSecondary, text: c.textSecondary, soft: c.elevated };
  // Teks badge memakai tinta teks (kontras terjamin); warna kategori dipakai untuk titik/garis.
  return { ...hit, text: c.text, soft: alpha(hit.color, theme.dark ? 0.2 : 0.14) };
}
