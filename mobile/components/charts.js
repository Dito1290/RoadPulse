import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Line, Rect } from 'react-native-svg';
import { useStyles, useTheme } from '../theme/ThemeContext';

// Grafik ringan berbasis SVG. Data selalu dari API; komponen hanya menggambar.
const fmt = (n) => Number(n || 0).toLocaleString('id-ID');

const makeStyles = (t) => StyleSheet.create({
  donutWrap: { alignItems: 'center', justifyContent: 'center' },
  donutCenter: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  donutValue: { ...t.type.metric, fontSize: 30, color: t.colors.text },
  donutLabel: { ...t.type.caption, color: t.colors.textSecondary, textAlign: 'center', maxWidth: 110 },
  barRow: { marginBottom: t.spacing.md },
  barHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  barName: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  barNameText: { ...t.type.label, color: t.colors.text },
  barValue: { ...t.type.label, color: t.colors.text, fontVariant: ['tabular-nums'] },
  barPct: { ...t.type.caption, color: t.colors.textSecondary },
  barTrack: { height: 10, borderRadius: 5, backgroundColor: t.colors.elevated, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 5 },
  swatch: { width: 10, height: 10, borderRadius: 3 },
  colsTip: { ...t.type.label, color: t.colors.text, minHeight: 20, marginBottom: t.spacing.xs },
  colsTipMuted: { color: t.colors.textSecondary, fontWeight: '500' },
  axis: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  axisText: { ...t.type.caption, fontSize: 11, color: t.colors.textSecondary },
});

// Donut komposisi; segmen dipisah celah tipis berwarna permukaan
export function DonutChart({ data, size = 180, thickness = 22, centerValue, centerLabel }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  const [active, setActive] = useState(null);
  const total = data.reduce((a, d) => a + d.value, 0);
  const r = (size - thickness) / 2;
  const circ = 2 * Math.PI * r;
  const gap = total > 0 && data.filter((d) => d.value > 0).length > 1 ? 2 : 0;
  let offset = 0;
  const shown = active != null ? data[active] : null;

  return (
    <View style={[s.donutWrap, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={theme.colors.elevated} strokeWidth={thickness} fill="none" />
          {total > 0 && data.map((d, i) => {
            if (!d.value) return null;
            const len = (d.value / total) * circ;
            const seg = (
              <Circle
                key={d.key}
                cx={size / 2} cy={size / 2} r={r}
                stroke={d.color}
                strokeWidth={active === i ? thickness + 4 : thickness}
                strokeDasharray={`${Math.max(len - gap, 0.1)} ${circ}`}
                strokeDashoffset={-offset}
                fill="none"
                onPress={() => setActive(active === i ? null : i)}
              />
            );
            offset += len;
            return seg;
          })}
        </G>
      </Svg>
      <Pressable style={s.donutCenter} onPress={() => setActive(null)} accessibilityRole="text"
        accessibilityLabel={shown ? `${shown.label}: ${shown.value}` : `${centerLabel}: ${centerValue}`}>
        <Text style={s.donutValue}>{shown ? fmt(shown.value) : centerValue}</Text>
        <Text style={s.donutLabel} numberOfLines={2}>
          {shown ? `${shown.label} · ${total ? Math.round((shown.value / total) * 100) : 0}%` : centerLabel}
        </Text>
      </Pressable>
    </View>
  );
}

// Bar horizontal per kategori dengan label & angka langsung (identitas tidak bergantung pada warna)
export function CategoryBars({ data }) {
  const s = useStyles(makeStyles);
  const total = data.reduce((a, d) => a + d.value, 0);
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <View>
      {data.map((d, i) => (
        <View key={d.key} style={[s.barRow, i === data.length - 1 && { marginBottom: 0 }]}
          accessible accessibilityLabel={`${d.label} ${d.value} laporan`}>
          <View style={s.barHead}>
            <View style={s.barName}><View style={[s.swatch, { backgroundColor: d.color }]} /><Text style={s.barNameText}>{d.label}</Text></View>
            <Text style={s.barValue}>
              {fmt(d.value)}<Text style={s.barPct}>{`  ${total ? Math.round((d.value / total) * 100) : 0}%`}</Text>
            </Text>
          </View>
          <View style={s.barTrack}>
            <View style={[s.barFill, { width: `${(d.value / max) * 100}%`, backgroundColor: d.color }]} />
          </View>
        </View>
      ))}
    </View>
  );
}

// Kolom harian (tren). Ketuk kolom untuk melihat nilainya.
export function DailyColumns({ data, height = 150, color }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(null);
  const max = Math.max(1, ...data.map((d) => d.count));
  const step = data.length ? width / data.length : 0;
  const barW = Math.min(18, step * 0.62);
  const label = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  const shown = active != null ? data[active] : null;
  const total = data.reduce((a, d) => a + d.count, 0);

  return (
    <View>
      <Text style={s.colsTip}>
        {shown ? `${label(shown.date)}: ${fmt(shown.count)} laporan` : <Text style={s.colsTipMuted}>Ketuk kolom untuk melihat jumlah harian</Text>}
      </Text>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height }}
        accessible accessibilityLabel={`Tren ${data.length} hari, total ${total} laporan`}>
        {width > 0 ? (
          <Svg width={width} height={height}>
            {[0.5, 1].map((f) => (
              <Line key={f} x1={0} x2={width} y1={height - (height - 6) * f} y2={height - (height - 6) * f} stroke={theme.colors.border} strokeWidth={1} strokeDasharray="3 4" />
            ))}
            <Line x1={0} x2={width} y1={height - 0.5} y2={height - 0.5} stroke={theme.colors.border} strokeWidth={1} />
            {data.map((d, i) => {
              const h = d.count ? Math.max(4, (d.count / max) * (height - 8)) : 0;
              const x = i * step + (step - barW) / 2;
              return (
                <G key={d.date}>
                  {/* area sentuh lebih besar dari batang */}
                  <Rect x={i * step} y={0} width={step} height={height} fill="transparent" onPress={() => setActive(active === i ? null : i)} />
                  {h > 0 ? (
                    <Rect x={x} y={height - h} width={barW} height={h} rx={4} fill={active === i ? theme.colors.primary : color || theme.colors.accent}
                      onPress={() => setActive(active === i ? null : i)} />
                  ) : null}
                </G>
              );
            })}
          </Svg>
        ) : null}
      </View>
      {data.length ? (
        <View style={s.axis}>
          <Text style={s.axisText}>{label(data[0].date)}</Text>
          <Text style={s.axisText}>{label(data[Math.floor(data.length / 2)].date)}</Text>
          <Text style={s.axisText}>{label(data[data.length - 1].date)}</Text>
        </View>
      ) : null}
    </View>
  );
}
