import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useStyles, useTheme } from '../theme/ThemeContext';
import { CLASS_KEYS, classMeta } from '../theme/tokens';
import { Card, ErrorState, SectionHeader, Skeleton, StatusDot } from '../components/ui';
import { CategoryBars, DailyColumns, DonutChart } from '../components/charts';
import { SigerCrown } from '../components/lampung';
import { AlertIcon, GaugeIcon, InfoIcon, PinIcon } from '../components/icons';

const fmt = (n) => Number(n || 0).toLocaleString('id-ID');

const makeStyles = (t) => StyleSheet.create({
  hero: { padding: t.spacing.xl, marginBottom: t.spacing.md, overflow: 'hidden', backgroundColor: t.colors.primary, borderColor: t.colors.primary },
  watermark: { position: 'absolute', right: -10, top: 18, opacity: 0.16 },
  heroLabel: { ...t.type.overline, color: t.colors.onPrimary, opacity: 0.75 },
  heroValue: { ...t.type.metric, fontSize: 44, color: t.colors.onPrimary, marginTop: t.spacing.xs },
  heroSub: { ...t.type.caption, color: t.colors.onPrimary, opacity: 0.8 },
  heroSplit: { flexDirection: 'row', marginTop: t.spacing.lg, paddingTop: t.spacing.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.dark ? 'rgba(0,0,0,0.2)' : 'rgba(255,255,255,0.25)' },
  heroItem: { flex: 1 },
  heroItemValue: { ...t.type.heading, fontSize: 20, color: t.colors.onPrimary, fontVariant: ['tabular-nums'] },
  heroItemLabel: { ...t.type.caption, color: t.colors.onPrimary, opacity: 0.75, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm, marginBottom: t.spacing.xxl },
  tile: { flexBasis: '48%', flexGrow: 1, padding: t.spacing.lg, minHeight: 104 },
  tileHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tileLabel: { ...t.type.label, color: t.colors.textSecondary, flexShrink: 1 },
  tileValue: { ...t.type.metric, fontSize: 28, color: t.colors.text, marginTop: t.spacing.sm },
  tileSub: { ...t.type.caption, color: t.colors.textSecondary },
  section: { marginBottom: t.spacing.xxl },
  donutRow: { alignItems: 'center', paddingVertical: t.spacing.sm },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: t.colors.border, marginVertical: t.spacing.lg },
  chartSub: { ...t.type.caption, color: t.colors.textSecondary, marginTop: -t.spacing.sm, marginBottom: t.spacing.md },
  quality: { gap: t.spacing.md },
  qRow: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md },
  qIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.accentSoft },
  qValue: { ...t.type.heading, color: t.colors.text, fontVariant: ['tabular-nums'] },
  qLabel: { ...t.type.caption, color: t.colors.textSecondary },
  note: { flexDirection: 'row', gap: t.spacing.sm, padding: t.spacing.md, borderRadius: t.radius.md, backgroundColor: t.colors.elevated, marginTop: t.spacing.md },
  noteText: { ...t.type.caption, color: t.colors.textSecondary, lineHeight: 18, flex: 1 },
});

export default function SummaryScreen({ stats, apiConnected, onRetry }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  const c = theme.colors;
  const total = stats.total_inspections || 0;
  const loading = apiConnected === null && total === 0;

  if (apiConnected === false && total === 0) {
    return <ErrorState title="Statistik belum bisa dimuat" subtitle="Server tidak terjangkau. Tarik layar ke bawah atau coba lagi." onAction={onRetry} />;
  }

  const data = CLASS_KEYS.map((key) => {
    const meta = classMeta(key, theme);
    return { key, label: meta.name, long: meta.long, color: meta.color, value: stats.class_distribution?.[key] || 0 };
  });
  const damaged = data.filter((d) => d.key !== 'Normal').reduce((a, d) => a + d.value, 0);
  const rate = total > 0 ? Math.round((damaged / total) * 100) : 0;
  const daily = Array.isArray(stats.daily_counts) ? stats.daily_counts : null;
  const dailyTotal = daily ? daily.reduce((a, d) => a + d.count, 0) : 0;

  return (
    <View>
      {/* Total */}
      <View style={[{ borderRadius: theme.radius.xl, borderWidth: StyleSheet.hairlineWidth, ...theme.shadow.md }, s.hero]}>
        <View style={s.watermark} pointerEvents="none"><SigerCrown width={110} color={c.onPrimary} /></View>
        <Text style={s.heroLabel}>Total laporan</Text>
        {loading ? <Skeleton width={110} height={44} style={{ marginTop: 8, opacity: 0.4 }} /> : <Text style={s.heroValue}>{fmt(total)}</Text>}
        <Text style={s.heroSub}>Seluruh inspeksi tersimpan di server</Text>
        <View style={s.heroSplit}>
          <View style={s.heroItem}><Text style={s.heroItemValue}>{fmt(damaged)}</Text><Text style={s.heroItemLabel}>Rusak</Text></View>
          <View style={s.heroItem}><Text style={s.heroItemValue}>{fmt(total - damaged)}</Text><Text style={s.heroItemLabel}>Normal</Text></View>
          <View style={s.heroItem}><Text style={s.heroItemValue}>{rate}%</Text><Text style={s.heroItemLabel}>Tingkat rusak</Text></View>
        </View>
      </View>

      {/* Kartu per kategori */}
      <View style={[s.grid, { marginTop: theme.spacing.sm }]}>
        {data.map((d) => (
          <Card key={d.key} style={s.tile}>
            <View style={s.tileHead}><StatusDot color={d.color} size={10} /><Text style={s.tileLabel} numberOfLines={1}>{d.long}</Text></View>
            {loading ? <Skeleton width="50%" height={28} style={{ marginTop: 10 }} /> : <Text style={s.tileValue}>{fmt(d.value)}</Text>}
            <Text style={s.tileSub}>{total ? `${Math.round((d.value / total) * 100)}% dari total` : 'Belum ada laporan'}</Text>
          </Card>
        ))}
      </View>

      {/* Komposisi */}
      <View style={s.section}>
        <SectionHeader title="Komposisi kondisi" />
        <Card>
          {loading ? (
            <Skeleton width={180} height={180} radius={90} style={{ alignSelf: 'center' }} />
          ) : (
            <View style={s.donutRow}>
              <DonutChart data={data} centerValue={fmt(total)} centerLabel="laporan" />
            </View>
          )}
          <View style={s.divider} />
          <CategoryBars data={data} />
        </Card>
      </View>

      {/* Tren */}
      <View style={s.section}>
        <SectionHeader title="Perkembangan laporan" />
        <Text style={s.chartSub}>
          {daily ? `${fmt(dailyTotal)} laporan dalam 14 hari terakhir` : 'Data tren belum tersedia dari server ini.'}
        </Text>
        {daily ? (
          <Card>
            {loading ? <Skeleton height={150} /> : <DailyColumns data={daily} />}
          </Card>
        ) : null}
      </View>

      {/* Kualitas data & status */}
      <View style={s.section}>
        <SectionHeader title="Kualitas data" />
        <Card style={s.quality}>
          <View style={s.qRow}>
            <View style={s.qIcon}><PinIcon color={c.accentText} size={18} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.qValue}>{stats.geotagged_count != null ? `${fmt(stats.geotagged_count)} / ${fmt(total)}` : '–'}</Text>
              <Text style={s.qLabel}>laporan memiliki titik GPS</Text>
            </View>
          </View>
          <View style={s.qRow}>
            <View style={s.qIcon}><GaugeIcon color={c.accentText} size={18} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.qValue}>{stats.average_confidence != null ? `${(stats.average_confidence * 100).toFixed(1)}%` : '–'}</Text>
              <Text style={s.qLabel}>rata-rata keyakinan model AI</Text>
            </View>
          </View>
          <View style={s.qRow}>
            <View style={[s.qIcon, { backgroundColor: c.warningSoft }]}><AlertIcon color={c.warningText} size={18} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.qValue}>{stats.low_confidence_count != null ? fmt(stats.low_confidence_count) : '–'}</Text>
              <Text style={s.qLabel}>perlu dicek ulang (keyakinan &lt; 50%)</Text>
            </View>
          </View>
        </Card>
        <View style={s.note}>
          <InfoIcon color={c.textSecondary} size={16} />
          <Text style={s.noteText}>
            Status penanganan laporan (diverifikasi/ditangani) belum dicatat oleh server RoadPulse, sehingga belum ditampilkan. Angka di atas dihitung server dari seluruh inspeksi.
          </Text>
        </View>
      </View>
    </View>
  );
}
