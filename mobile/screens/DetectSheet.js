import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStyles, useTheme } from '../theme/ThemeContext';
import { CLASS_KEYS, classMeta } from '../theme/tokens';
import { StatusDot } from '../components/ui';
import { CameraIcon, ChevronIcon, CloseIcon, ImageIcon } from '../components/icons';

const makeStyles = (t) => StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: t.colors.scrim },
  sheet: { backgroundColor: t.colors.surface, borderTopLeftRadius: t.radius.xxl, borderTopRightRadius: t.radius.xxl, paddingHorizontal: t.spacing.xl, ...t.shadow.lg },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: t.colors.border, marginTop: 10, marginBottom: t.spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: t.spacing.xs },
  title: { ...t.type.title, color: t.colors.text },
  close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.elevated },
  sub: { ...t.type.body, fontSize: 14, color: t.colors.textSecondary, marginBottom: t.spacing.lg },
  option: {
    flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, padding: t.spacing.lg, borderRadius: t.radius.xl,
    borderWidth: 1, borderColor: t.colors.border, marginBottom: t.spacing.sm, minHeight: 76,
  },
  optionPrimary: { backgroundColor: t.colors.primary, borderColor: t.colors.primary },
  optIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.accentSoft },
  optIconPrimary: { backgroundColor: t.dark ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.15)' },
  optTitle: { ...t.type.bodyStrong, color: t.colors.text },
  optSub: { ...t.type.caption, color: t.colors.textSecondary, marginTop: 2, lineHeight: 17 },
  tips: { marginTop: t.spacing.md, padding: t.spacing.md, borderRadius: t.radius.lg, backgroundColor: t.colors.elevated, gap: 6 },
  tipsTitle: { ...t.type.label, color: t.colors.text },
  tip: { ...t.type.caption, color: t.colors.textSecondary, lineHeight: 18 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendText: { ...t.type.caption, color: t.colors.text },
});

export default function DetectSheet({ visible, onClose, onCamera, onGallery, hasGps }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const c = theme.colors;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={s.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Tutup" />
        <View style={[s.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <View style={s.handle} />
          <View style={s.head}>
            <Text style={s.title} accessibilityRole="header">Deteksi jalan</Text>
            <Pressable style={s.close} onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="Tutup">
              <CloseIcon color={c.text} size={16} />
            </Pressable>
          </View>
          <Text style={s.sub}>AI RoadPulse mengklasifikasikan kondisi permukaan jalan dari foto, lalu menyimpannya sebagai laporan.</Text>

          <Pressable style={({ pressed }) => [s.option, s.optionPrimary, pressed && { opacity: 0.9 }]} onPress={onCamera} accessibilityRole="button">
            <View style={[s.optIcon, s.optIconPrimary]}><CameraIcon color={c.onPrimary} size={24} /></View>
            <View style={{ flex: 1 }}>
              <Text style={[s.optTitle, { color: c.onPrimary }]}>Ambil foto dengan kamera</Text>
              <Text style={[s.optSub, { color: c.onPrimary, opacity: 0.8 }]}>{hasGps ? 'Lokasi GPS saat ini ikut dicatat' : 'GPS belum terkunci, lokasi mungkin kosong'}</Text>
            </View>
            <ChevronIcon color={c.onPrimary} size={14} />
          </Pressable>

          <Pressable style={({ pressed }) => [s.option, pressed && { opacity: 0.8 }]} onPress={onGallery} accessibilityRole="button">
            <View style={s.optIcon}><ImageIcon color={c.accentText} size={24} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.optTitle}>Pilih dari galeri</Text>
              <Text style={s.optSub}>Lokasi & waktu dibaca dari data foto (EXIF) bila tersedia</Text>
            </View>
            <ChevronIcon color={c.textSecondary} size={14} />
          </Pressable>

          <View style={s.tips}>
            <Text style={s.tipsTitle}>Tips foto yang baik</Text>
            <Text style={s.tip}>• Dekat ke permukaan jalan, kerusakan di tengah bingkai{'\n'}• Cukup terang dan tidak buram</Text>
            <View style={s.legend}>
              {CLASS_KEYS.map((k) => {
                const m = classMeta(k, theme);
                return <View key={k} style={s.legendItem}><StatusDot color={m.color} /><Text style={s.legendText}>{m.name}</Text></View>;
              })}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}
