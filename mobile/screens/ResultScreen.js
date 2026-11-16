import React from 'react';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useStyles, useTheme } from '../theme/ThemeContext';
import { classMeta } from '../theme/tokens';
import { Button, Card, DetailRow, Overline, ProgressBar, Skeleton } from '../components/ui';
import { LOW_CONFIDENCE_PCT } from '../components/inspection';
import { AlertIcon, CameraIcon, CheckIcon, ChevronIcon, ImageIcon, PinIcon, ScanIcon } from '../components/icons';
import { formatDate, osmUrl } from '../services/api';

const makeStyles = (t) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  bar: { height: 56, flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, paddingHorizontal: t.spacing.lg },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.surface, ...t.shadow.sm },
  barTitle: { ...t.type.heading, color: t.colors.text, flex: 1 },
  source: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: t.radius.pill, backgroundColor: t.colors.surface },
  sourceText: { ...t.type.caption, color: t.colors.textSecondary, fontWeight: '600' },
  scroll: { paddingHorizontal: t.spacing.xl, paddingTop: t.spacing.sm, paddingBottom: t.spacing.xxl, gap: t.spacing.md },
  imageWrap: { width: '100%', aspectRatio: 4 / 3, borderRadius: t.radius.xl, overflow: 'hidden', backgroundColor: t.colors.elevated, ...t.shadow.md },
  image: { width: '100%', height: '100%' },
  imageOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: t.colors.scrim, alignItems: 'center', justifyContent: 'center', gap: 10 },
  imageOverlayText: { ...t.type.label, color: t.colors.heroText },
  tag: { position: 'absolute', left: t.spacing.md, bottom: t.spacing.md, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: t.radius.pill, backgroundColor: t.colors.heroChip },
  tagText: { ...t.type.caption, color: t.colors.heroText, fontWeight: '700' },
  resultHead: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  classIcon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  className: { ...t.type.title, color: t.colors.text },
  severity: { ...t.type.label, marginTop: 2 },
  confBox: { marginTop: t.spacing.lg, padding: t.spacing.md, borderRadius: t.radius.lg, backgroundColor: t.colors.elevated },
  confRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: t.spacing.sm },
  confLabel: { ...t.type.label, color: t.colors.textSecondary },
  confValue: { ...t.type.metric, fontSize: 24, color: t.colors.text },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: t.spacing.md },
  savedIcon: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.successSoft },
  savedText: { ...t.type.label, color: t.colors.successText },
  low: { flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.md, padding: t.spacing.md, borderRadius: t.radius.md, backgroundColor: t.colors.warningSoft },
  lowTitle: { ...t.type.label, color: t.colors.warningText, marginBottom: 2 },
  lowText: { ...t.type.caption, color: t.colors.text, lineHeight: 18 },
  errorCard: { backgroundColor: t.colors.dangerSoft, borderColor: 'transparent' },
  errorTitle: { ...t.type.label, color: t.colors.dangerText, marginBottom: t.spacing.xs },
  errorText: { ...t.type.body, color: t.colors.text },
  errorHint: { ...t.type.caption, color: t.colors.textSecondary, marginTop: t.spacing.sm },
  previewNote: { ...t.type.body, fontSize: 14, color: t.colors.textSecondary },
  bottom: { flexDirection: 'row', gap: t.spacing.sm, paddingHorizontal: t.spacing.xl, paddingTop: t.spacing.md, backgroundColor: t.colors.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.colors.border },
});

export default function ResultScreen({ photo, result, errorMessage, loading, host, onClose, onRetake, onAnalyze, onViewHistory }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const c = theme.colors;
  const meta = classMeta(result?.class_label, theme);
  const conf = result?.confidence_score;
  const confPct = conf != null ? conf * 100 : null;
  const lowConfidence = confPct != null && confPct < LOW_CONFIDENCE_PCT;
  const lat = result?.latitude ?? photo.latitude;
  const lng = result?.longitude ?? photo.longitude;
  const hasCoords = lat != null && lng != null;
  const ratio = photo.width && photo.height ? Math.max(3 / 4, photo.width / photo.height) : 4 / 3;
  const fromGallery = photo.source === 'gallery';
  // Foto galeri dipratinjau dulu; foto kamera langsung dianalisis seperti sebelumnya.
  const pending = !result && !loading && !errorMessage && fromGallery;

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <View style={s.bar}>
        <Pressable onPress={onClose} hitSlop={6} style={[s.back, loading && { opacity: 0.5 }]} disabled={loading} accessibilityRole="button" accessibilityLabel="Tutup">
          <ChevronIcon color={c.text} size={18} direction="left" />
        </Pressable>
        <Text style={s.barTitle} accessibilityRole="header">{pending ? 'Pratinjau foto' : 'Hasil deteksi'}</Text>
        <View style={s.source}>
          {fromGallery ? <ImageIcon color={c.textSecondary} size={14} /> : <CameraIcon color={c.textSecondary} size={14} />}
          <Text style={s.sourceText}>{fromGallery ? 'Galeri' : 'Kamera'}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        <View style={[s.imageWrap, { aspectRatio: ratio }]}>
          <Image source={{ uri: photo.uri }} style={s.image} resizeMode="cover" accessibilityLabel="Foto jalan" />
          {loading ? (
            <View style={s.imageOverlay}>
              <ActivityIndicator color={c.mint} size="large" />
              <Text style={s.imageOverlayText}>AI sedang menganalisis…</Text>
            </View>
          ) : null}
          {result ? (
            <View style={s.tag}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: meta.color }} /><Text style={s.tagText}>{meta.name}</Text></View>
          ) : null}
        </View>

        {pending ? (
          <Card>
            <Overline>Siap dianalisis</Overline>
            <Text style={[s.previewNote, { marginTop: theme.spacing.sm }]}>
              Pastikan permukaan jalan terlihat jelas. {hasCoords ? 'Lokasi diambil dari data foto.' : 'Foto ini tidak memiliki data GPS, sehingga tidak akan muncul di peta.'}
            </Text>
          </Card>
        ) : loading ? (
          <Card>
            <Skeleton width="40%" />
            <Skeleton width="70%" height={28} style={{ marginTop: 10 }} />
            <Skeleton height={56} style={{ marginTop: 18 }} />
          </Card>
        ) : result ? (
          <Card>
            <View style={s.resultHead}>
              <View style={[s.classIcon, { backgroundColor: meta.soft }]}><ScanIcon color={meta.color} size={26} /></View>
              <View style={{ flex: 1 }}>
                <Overline>Kategori kerusakan</Overline>
                <Text style={s.className}>{meta.long}</Text>
                {meta.status ? <Text style={[s.severity, { color: meta.key === 'normal' ? c.successText : meta.key === 'erosion' ? c.warningText : c.dangerText }]}>{meta.status}</Text> : null}
              </View>
            </View>
            {confPct != null ? (
              <View style={s.confBox}>
                <View style={s.confRow}>
                  <Text style={s.confLabel}>Confidence score AI</Text>
                  <Text style={s.confValue}>{confPct.toFixed(1)}%</Text>
                </View>
                <ProgressBar percent={confPct} color={meta.color} height={10} />
              </View>
            ) : null}
            {lowConfidence ? (
              <View style={s.low}>
                <AlertIcon color={c.warningText} size={18} />
                <View style={{ flex: 1 }}>
                  <Text style={s.lowTitle}>Hasil kurang yakin, sebaiknya foto ulang</Text>
                  <Text style={s.lowText}>Ambil foto lebih dekat, cukup terang, tidak buram, dan kerusakan di tengah bingkai.</Text>
                </View>
              </View>
            ) : null}
            <View style={s.saved}>
              <View style={s.savedIcon}><CheckIcon color={c.successText} size={13} /></View>
              <Text style={s.savedText}>Laporan #{result.id} tersimpan ke riwayat</Text>
            </View>
          </Card>
        ) : (
          <Card style={s.errorCard}>
            <Text style={s.errorTitle}>Analisis gagal</Text>
            <Text style={s.errorText}>{errorMessage || 'Periksa koneksi ke server lalu coba lagi.'}</Text>
            <Text style={s.errorHint}>Server: {host}</Text>
          </Card>
        )}

        <Card style={{ paddingVertical: theme.spacing.xs }}>
          <DetailRow label="Lokasi" value={result?.location_name || photo.locationName || '-'} />
          <DetailRow label="Koordinat" value={hasCoords ? `${lat.toFixed(5)}, ${lng.toFixed(5)}` : 'GPS tidak tersedia'} />
          <DetailRow label="Waktu foto" value={formatDate(result?.captured_at || photo.capturedAt)} isLast />
        </Card>

        {hasCoords && !pending ? (
          <Button title="Lihat di peta" variant="secondary" icon={(col) => <PinIcon color={col} />} onPress={() => Linking.openURL(osmUrl(lat, lng))} />
        ) : null}
      </ScrollView>

      <View style={[s.bottom, { paddingBottom: insets.bottom + 12 }]}>
        {pending ? (
          <>
            <Button title="Ganti" variant="secondary" onPress={onRetake} style={{ flex: 1 }} icon={(col) => <ImageIcon color={col} size={18} />} />
            <Button title="Analisis foto" onPress={onAnalyze} style={{ flex: 2 }} icon={(col) => <ScanIcon color={col} size={18} />} />
          </>
        ) : (
          <>
            {result ? <Button title="Riwayat" variant="secondary" onPress={onViewHistory} disabled={loading} style={{ flex: 1 }} /> : null}
            {!result && errorMessage && fromGallery ? (
              <Button title="Coba lagi" variant="secondary" onPress={onAnalyze} disabled={loading} style={{ flex: 1 }} />
            ) : null}
            <Button
              title={fromGallery ? 'Pilih foto lain' : lowConfidence ? 'Foto ulang' : 'Foto lagi'}
              onPress={onRetake}
              disabled={loading}
              style={{ flex: 2 }}
              icon={(col) => (fromGallery ? <ImageIcon color={col} size={18} /> : <CameraIcon color={col} size={18} />)}
            />
          </>
        )}
      </View>
    </View>
  );
}
