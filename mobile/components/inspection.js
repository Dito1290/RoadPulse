import React from 'react';
import { Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStyles, useTheme } from '../theme/ThemeContext';
import { classMeta } from '../theme/tokens';
import { DEFAULT_LOCATION_NAME, formatDate, imageUrlFor, osmUrl, relativeTime } from '../services/api';
import { Button, ClassBadge, DetailRow, ProgressBar } from './ui';
import { AlertIcon, ChevronIcon, CloseIcon, ImageIcon, PinIcon } from './icons';

// Di bawah ambang ini hasil AI dianggap meragukan dan pengguna diminta foto ulang
export const LOW_CONFIDENCE_PCT = 50;

const makeStyles = (t) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, paddingVertical: t.spacing.md, minHeight: 80 },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.colors.border },
  thumbWrap: { width: 60, height: 60, borderRadius: t.radius.md, overflow: 'hidden', backgroundColor: t.colors.elevated },
  thumb: { width: '100%', height: '100%' },
  thumbEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  thumbBar: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 4 },
  body: { flex: 1, gap: 4 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: t.spacing.sm },
  conf: { ...t.type.label, color: t.colors.textSecondary, fontVariant: ['tabular-nums'] },
  confLow: { color: t.colors.warningText, fontWeight: '800' },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  loc: { ...t.type.bodyStrong, fontSize: 14, color: t.colors.text, flex: 1 },
  date: { ...t.type.caption, color: t.colors.textSecondary },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: t.colors.scrim },
  sheet: { backgroundColor: t.colors.surface, borderTopLeftRadius: t.radius.xxl, borderTopRightRadius: t.radius.xxl, maxHeight: '90%', ...t.shadow.lg },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: t.colors.border, marginTop: 10, marginBottom: t.spacing.md },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: t.spacing.xl, marginBottom: t.spacing.md },
  sheetTitle: { ...t.type.heading, color: t.colors.text },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.elevated },
  sheetBody: { paddingHorizontal: t.spacing.xl },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: t.radius.lg, backgroundColor: t.colors.elevated, marginBottom: t.spacing.lg },
  title: { ...t.type.title, color: t.colors.text, marginBottom: t.spacing.sm },
  confRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: t.spacing.lg, marginBottom: t.spacing.sm },
  confLabel: { ...t.type.label, color: t.colors.textSecondary },
  confValue: { ...t.type.label, color: t.colors.text, fontVariant: ['tabular-nums'] },
  notice: { flexDirection: 'row', gap: t.spacing.sm, marginTop: t.spacing.md, padding: t.spacing.md, borderRadius: t.radius.md, backgroundColor: t.colors.warningSoft },
  noticeText: { ...t.type.caption, color: t.colors.text, lineHeight: 18, flex: 1 },
  info: { marginTop: t.spacing.lg, borderRadius: t.radius.lg, backgroundColor: t.colors.elevated, paddingHorizontal: t.spacing.lg },
});

export function InspectionRow({ item, host, onPress, isLast }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  const meta = classMeta(item.class_label, theme);
  const uri = imageUrlFor(item, host);
  const pct = Math.round((item.confidence_score || 0) * 100);
  const low = pct < LOW_CONFIDENCE_PCT;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${meta.name}, keyakinan ${pct} persen, ${item.location_name || DEFAULT_LOCATION_NAME}, ${relativeTime(item.created_at)}`}
      style={({ pressed }) => [s.row, !isLast && s.divider, pressed && { opacity: 0.7 }]}
    >
      <View style={s.thumbWrap}>
        {uri ? <Image source={{ uri }} style={s.thumb} /> : <View style={s.thumbEmpty}><ImageIcon color={theme.colors.textSecondary} size={20} /></View>}
        <View style={[s.thumbBar, { backgroundColor: meta.color }]} />
      </View>
      <View style={s.body}>
        <View style={s.top}>
          <ClassBadge label={item.class_label} />
          <Text style={[s.conf, low && s.confLow]}>{low ? `⚠ ${pct}%` : `${pct}%`}</Text>
        </View>
        <View style={s.locRow}>
          <PinIcon color={theme.colors.textSecondary} size={13} />
          <Text style={s.loc} numberOfLines={1}>{item.location_name || DEFAULT_LOCATION_NAME}</Text>
        </View>
        <Text style={s.date}>{relativeTime(item.created_at || item.captured_at)}</Text>
      </View>
      <ChevronIcon color={theme.colors.textSecondary} size={14} />
    </Pressable>
  );
}

// Detail satu laporan — hanya memakai data yang sudah dikirim API.
export function InspectionDetailSheet({ item, host, onClose }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  if (!item) return null;
  const meta = classMeta(item.class_label, theme);
  const uri = imageUrlFor(item, host);
  const pct = (item.confidence_score || 0) * 100;
  const hasCoords = item.latitude != null && item.longitude != null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Tutup detail" />
        <View style={s.sheet}>
          <View style={s.handle} />
          <View style={s.sheetHead}>
            <Text style={s.sheetTitle} accessibilityRole="header">Detail laporan #{item.id}</Text>
            <Pressable style={s.close} onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Tutup">
              <CloseIcon color={theme.colors.text} size={16} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={[s.sheetBody, { paddingBottom: insets.bottom + 20 }]}>
            {uri ? <Image source={{ uri }} style={s.photo} resizeMode="cover" /> : null}
            <Text style={s.title}>{meta.long}</Text>
            <ClassBadge label={item.class_label} showStatus />
            <View style={s.confRow}>
              <Text style={s.confLabel}>Tingkat keyakinan AI</Text>
              <Text style={s.confValue}>{pct.toFixed(1)}%</Text>
            </View>
            <ProgressBar percent={pct} color={meta.color} />
            {pct < LOW_CONFIDENCE_PCT ? (
              <View style={s.notice}>
                <AlertIcon color={theme.colors.warningText} size={16} />
                <Text style={s.noticeText}>Keyakinan model di bawah {LOW_CONFIDENCE_PCT}%, hasil ini sebaiknya dicek ulang.</Text>
              </View>
            ) : null}
            <View style={s.info}>
              <DetailRow label="Lokasi" value={item.location_name || DEFAULT_LOCATION_NAME} />
              <DetailRow label="Koordinat" value={hasCoords ? `${item.latitude.toFixed(5)}, ${item.longitude.toFixed(5)}` : 'GPS tidak tersedia'} />
              <DetailRow label="Waktu foto" value={formatDate(item.captured_at)} />
              <DetailRow label="Waktu analisis" value={formatDate(item.created_at)} />
              <DetailRow label="Status penanganan" value="Belum dicatat sistem" isLast />
            </View>
            <View style={{ gap: theme.spacing.sm, marginTop: theme.spacing.lg }}>
              {hasCoords ? (
                <Button
                  title="Buka di OpenStreetMap"
                  variant="secondary"
                  icon={(c) => <PinIcon color={c} />}
                  onPress={() => Linking.openURL(osmUrl(item.latitude, item.longitude))}
                />
              ) : null}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
