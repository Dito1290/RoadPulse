import React, { useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useStyles, useTheme } from '../theme/ThemeContext';
import { CLASS_KEYS, classMeta } from '../theme/tokens';
import { Card, EmptyState, ErrorState, SectionHeader, Skeleton, StatusDot } from '../components/ui';
import { InspectionRow } from '../components/inspection';
import RoadMap from '../components/RoadMap';
import { distanceMeters } from '../services/api';
import { CameraIcon, ChevronIcon, CrosshairIcon, ImageIcon, PinIcon } from '../components/icons';

const SIGER_PHOTO = require('../assets/menara-siger-bakauheni.jpg');
const NEARBY_M = 1000;

function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
}

const fmt = (n) => Number(n || 0).toLocaleString('id-ID');
const fmtDist = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

const makeStyles = (t) => StyleSheet.create({
  greet: { ...t.type.label, color: t.colors.textSecondary },
  greetTitle: { ...t.type.title, color: t.colors.text, marginTop: 2, marginBottom: t.spacing.lg },
  // Peta
  mapCard: { padding: 0, overflow: 'hidden', marginBottom: t.spacing.md },
  mapMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: t.spacing.md, paddingHorizontal: t.spacing.lg },
  mapMetaText: { ...t.type.caption, color: t.colors.textSecondary, flex: 1 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm, paddingHorizontal: t.spacing.lg, paddingBottom: t.spacing.lg },
  legendItem: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6,
    borderRadius: t.radius.pill, backgroundColor: t.colors.elevated,
  },
  legendText: { ...t.type.caption, color: t.colors.text, fontWeight: '600' },
  legendCount: { ...t.type.caption, color: t.colors.textSecondary, fontVariant: ['tabular-nums'] },
  mapError: { ...t.type.caption, color: t.colors.dangerText, paddingHorizontal: t.spacing.lg, paddingBottom: t.spacing.md },
  // Lokasi
  locCard: { flexDirection: 'row', gap: t.spacing.md, alignItems: 'flex-start', marginBottom: t.spacing.xxl },
  locIcon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.accentSoft },
  locLabel: { ...t.type.overline, color: t.colors.textSecondary },
  locName: { ...t.type.bodyStrong, color: t.colors.text, marginTop: 2 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' },
  locSub: { ...t.type.caption, color: t.colors.textSecondary },
  locStrong: { ...t.type.caption, color: t.colors.text, fontWeight: '700' },
  // Deteksi
  detect: {
    flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, padding: t.spacing.lg, borderRadius: t.radius.xl,
    backgroundColor: t.colors.primary, marginBottom: t.spacing.xxl, ...t.shadow.md,
  },
  detectTitle: { ...t.type.heading, color: t.colors.onPrimary },
  detectSub: { ...t.type.caption, color: t.colors.onPrimary, opacity: 0.8, marginTop: 2 },
  detectBtn: {
    width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center',
    backgroundColor: t.dark ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.14)',
  },
  // Ringkasan singkat
  strip: { flexDirection: 'row', gap: t.spacing.sm, marginBottom: t.spacing.xxl },
  stripItem: { flex: 1, padding: t.spacing.md, minHeight: 84 },
  stripValue: { ...t.type.metric, fontSize: 24, color: t.colors.text, marginTop: 6 },
  stripLabel: { ...t.type.caption, color: t.colors.textSecondary },
  list: { paddingVertical: 0, paddingHorizontal: t.spacing.lg },
  // Identitas Lampung
  region: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, marginTop: t.spacing.xxl, padding: t.spacing.md },
  regionImg: { width: 56, height: 56, borderRadius: t.radius.md, backgroundColor: t.colors.elevated },
  regionTitle: { ...t.type.label, color: t.colors.text },
  regionText: { ...t.type.caption, color: t.colors.textSecondary, lineHeight: 17, marginTop: 2 },
});

export default function HomeScreen({
  stats, historyList, mapPoints, mapError, apiConnected, host, currentCoords, currentPlace, locationPermission, displayName,
  onStartCamera, onPickGallery, onNavigate, onOpenSettings, onRetry, onOpenDetail, onSelectMapPoint,
}) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  const c = theme.colors;

  const dist = stats.class_distribution || {};
  const total = stats.total_inspections || 0;
  const loadingData = apiConnected === null && total === 0;
  const repair = (dist.Crack || 0) + (dist.Pothole || 0);
  const watch = dist['Surface Erosion'] || 0;

  // Laporan di sekitar pengguna, dihitung dari titik peta asli
  const nearby = useMemo(() => {
    if (!currentCoords || !mapPoints?.length) return null;
    const withDist = mapPoints.map((p) => ({ p, d: distanceMeters(currentCoords, p) })).sort((a, b) => a.d - b.d);
    return { count: withDist.filter((x) => x.d <= NEARBY_M).length, nearest: withDist[0] };
  }, [currentCoords, mapPoints]);

  const gps = currentCoords ? { color: c.success, text: 'GPS aktif' }
    : locationPermission === false ? { color: c.danger, text: 'Izin lokasi ditolak' } : { color: c.warning, text: 'Mencari sinyal GPS…' };

  return (
    <View>
      <Text style={s.greet}>{greeting()}{displayName ? `, ${displayName}` : ''} · Tabik Pun!</Text>
      <Text style={s.greetTitle}>Peta kondisi jalan Lampung</Text>

      {apiConnected === false ? (
        <ErrorState
          title="Server tidak terjangkau"
          subtitle="Data laporan belum bisa dimuat. Periksa internet atau alamat server."
          action="Coba lagi"
          onAction={onRetry}
          style={{ marginBottom: theme.spacing.md, paddingVertical: theme.spacing.xl }}
        />
      ) : null}

      {/* Peta interaktif — elemen utama */}
      <Card style={s.mapCard}>
        <RoadMap points={mapPoints} onSelect={onSelectMapPoint} height={340} userCoords={currentCoords} style={{ borderRadius: 0, borderWidth: 0 }} />
        <View style={s.mapMeta}>
          <Text style={s.mapMetaText}>{fmt(mapPoints.length)} titik ber-GPS · ketuk titik untuk detail</Text>
        </View>
        <View style={s.legend}>
          {CLASS_KEYS.map((k) => {
            const meta = classMeta(k, theme);
            return (
              <View key={k} style={s.legendItem}>
                <StatusDot color={meta.color} />
                <Text style={s.legendText}>{meta.name}</Text>
                <Text style={s.legendCount}>{loadingData ? '…' : fmt(dist[k])}</Text>
              </View>
            );
          })}
        </View>
        {mapError ? <Text style={s.mapError}>Titik peta gagal dimuat: {mapError}</Text> : null}
      </Card>

      {/* Informasi lokasi */}
      <Card style={s.locCard}>
        <View style={s.locIcon}><CrosshairIcon color={c.accentText} size={22} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.locLabel}>Lokasi Anda</Text>
          <Text style={s.locName} numberOfLines={2}>
            {currentCoords ? currentPlace || `${currentCoords.latitude.toFixed(5)}, ${currentCoords.longitude.toFixed(5)}` : 'Lokasi belum tersedia'}
          </Text>
          <View style={s.locRow}>
            <StatusDot color={gps.color} />
            <Text style={s.locSub}>{gps.text}</Text>
          </View>
          {nearby ? (
            <View style={s.locRow}>
              <PinIcon color={c.textSecondary} size={13} />
              <Text style={s.locSub}>
                <Text style={s.locStrong}>{fmt(nearby.count)} laporan</Text> dalam radius 1 km · terdekat {fmtDist(nearby.nearest.d)}
                {` (${classMeta(nearby.nearest.p.class_label, theme).name})`}
              </Text>
            </View>
          ) : null}
        </View>
      </Card>

      {/* Tombol khusus deteksi (selain tombol di navigasi bawah) — dua tombol bersebelahan, tidak bersarang */}
      <View style={s.detect}>
        <Pressable style={({ pressed }) => [{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }, pressed && { opacity: 0.85 }]}
          onPress={onStartCamera} accessibilityRole="button" accessibilityLabel="Deteksi kerusakan jalan dengan kamera">
          <View style={{ flex: 1 }}>
            <Text style={s.detectTitle}>Deteksi kerusakan jalan</Text>
            <Text style={s.detectSub}>Foto langsung atau pilih dari galeri, AI menganalisis otomatis</Text>
          </View>
          <View style={s.detectBtn}><CameraIcon color={c.onPrimary} size={22} /></View>
        </Pressable>
        <Pressable style={({ pressed }) => [s.detectBtn, pressed && { opacity: 0.8 }]} onPress={onPickGallery}
          accessibilityRole="button" accessibilityLabel="Pilih foto dari galeri">
          <ImageIcon color={c.onPrimary} size={22} />
        </Pressable>
      </View>

      {/* Ringkasan singkat */}
      <SectionHeader title="Ringkasan" action="Lihat statistik" onAction={() => onNavigate('stats')} />
      <View style={s.strip}>
        {[
          { label: 'Total laporan', value: total },
          { label: 'Perlu perbaikan', value: repair, color: c.category.crack },
          { label: 'Perlu dipantau', value: watch, color: c.category.erosion },
        ].map((it) => (
          <Card key={it.label} style={s.stripItem}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {it.color ? <StatusDot color={it.color} /> : null}
              <Text style={s.stripLabel} numberOfLines={1}>{it.label}</Text>
            </View>
            {loadingData ? <Skeleton width="60%" height={24} style={{ marginTop: 8 }} /> : <Text style={s.stripValue}>{fmt(it.value)}</Text>}
          </Card>
        ))}
      </View>

      {/* Laporan terbaru */}
      <SectionHeader title="Laporan terbaru" action={historyList.length ? 'Lihat semua' : null} onAction={() => onNavigate('history')} />
      {historyList.length === 0 ? (
        loadingData ? (
          <Card>{[0, 1, 2].map((i) => <Skeleton key={i} height={60} style={{ marginVertical: 6 }} />)}</Card>
        ) : (
          <EmptyState title="Belum ada laporan" subtitle="Ketuk tombol kamera untuk membuat laporan pertama." action="Mulai deteksi" onAction={onStartCamera} />
        )
      ) : (
        <Card style={s.list}>
          {historyList.slice(0, 3).map((item, i, arr) => (
            <InspectionRow key={item.id} item={item} host={host} isLast={i === arr.length - 1} onPress={() => onOpenDetail(item)} />
          ))}
        </Card>
      )}

      {/* Identitas Lampung */}
      <Pressable onPress={onOpenSettings} accessibilityRole="button" accessibilityLabel="Tentang RoadPulse Lampung">
        <Card style={s.region}>
          <Image source={SIGER_PHOTO} style={s.regionImg} resizeMode="cover" accessibilityLabel="Foto Menara Siger" />
          <View style={{ flex: 1 }}>
            <Text style={s.regionTitle}>RoadPulse · Bandar Lampung</Text>
            <Text style={s.regionText}>Menara Siger, Bakauheni · Foto: Sakurai Midori (CC BY 2.5)</Text>
          </View>
          <ChevronIcon color={c.textSecondary} size={14} />
        </Card>
      </Pressable>
    </View>
  );
}
