import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useStyles, useTheme } from '../theme/ThemeContext';
import { classMeta } from '../theme/tokens';
import { AlertIcon } from './icons';
import { SigerCrown } from './lampung';

const makeStyles = (t) => StyleSheet.create({
  card: {
    backgroundColor: t.colors.surface, borderRadius: t.radius.xl, padding: t.spacing.lg,
    borderWidth: StyleSheet.hairlineWidth, borderColor: t.colors.border, ...t.shadow.sm,
  },
  btn: {
    minHeight: 52, borderRadius: t.radius.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: t.spacing.sm, paddingHorizontal: t.spacing.xl,
  },
  btnSm: { minHeight: 40, borderRadius: t.radius.md, paddingHorizontal: t.spacing.md },
  btnPrimary: { backgroundColor: t.colors.primary },
  btnAccent: { backgroundColor: t.colors.accent },
  btnSecondary: { backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border },
  btnGhost: { backgroundColor: 'transparent' },
  btnDanger: { backgroundColor: t.colors.dangerSoft },
  btnText: { ...t.type.bodyStrong },
  btnTextSm: { fontSize: 14 },
  iconBtn: {
    width: t.touch.min, height: t.touch.min, borderRadius: t.radius.pill, alignItems: 'center', justifyContent: 'center',
    backgroundColor: t.colors.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: t.colors.border, ...t.shadow.sm,
  },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, borderRadius: t.radius.pill },
  badgeText: { ...t.type.caption, fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: t.spacing.md, minHeight: 28 },
  sectionTitle: { ...t.type.heading, color: t.colors.text },
  sectionAction: { ...t.type.label, color: t.colors.accentText },
  empty: { alignItems: 'center', paddingVertical: t.spacing.xxxl, paddingHorizontal: t.spacing.xxl },
  emptyTitle: { ...t.type.bodyStrong, color: t.colors.text, marginTop: t.spacing.lg, marginBottom: t.spacing.xs, textAlign: 'center' },
  emptySub: { ...t.type.body, fontSize: 14, color: t.colors.textSecondary, textAlign: 'center' },
  errorIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.dangerSoft },
  skeleton: { backgroundColor: t.colors.skeleton, borderRadius: 8 },
  track: { height: 8, borderRadius: 4, backgroundColor: t.colors.elevated, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  seg: { flexDirection: 'row', backgroundColor: t.colors.elevated, borderRadius: t.radius.md, padding: 3, gap: 3 },
  segItem: { flex: 1, minHeight: 40, borderRadius: t.radius.sm, alignItems: 'center', justifyContent: 'center' },
  segItemActive: { backgroundColor: t.colors.surface, ...t.shadow.sm },
  segText: { ...t.type.label, color: t.colors.textSecondary },
  segTextActive: { color: t.colors.text },
  detailRow: { paddingVertical: t.spacing.md, flexDirection: 'row', justifyContent: 'space-between', gap: t.spacing.lg },
  detailDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.colors.border },
  detailLabel: { ...t.type.label, color: t.colors.textSecondary, fontWeight: '500' },
  detailValue: { ...t.type.label, color: t.colors.text, flexShrink: 1, textAlign: 'right' },
  overline: { ...t.type.overline, color: t.colors.textSecondary },
  chip: {
    minHeight: 38, paddingHorizontal: t.spacing.md, borderRadius: t.radius.pill, flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border,
  },
  chipActive: { backgroundColor: t.colors.primary, borderColor: t.colors.primary },
  chipText: { ...t.type.label, color: t.colors.textSecondary },
  chipTextActive: { color: t.colors.onPrimary },
  avatar: { alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.mint, overflow: 'hidden' },
  avatarText: { fontWeight: '800', color: '#163F36' },
});

export function Card({ style, children }) {
  const s = useStyles(makeStyles);
  return <View style={[s.card, style]}>{children}</View>;
}

const VARIANT = { primary: 'btnPrimary', accent: 'btnAccent', secondary: 'btnSecondary', ghost: 'btnGhost', danger: 'btnDanger' };

export function Button({ title, onPress, variant = 'primary', size, icon, disabled, loading, style, accessibilityLabel, textColor }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  const c = theme.colors;
  const color = textColor || {
    primary: c.onPrimary, accent: c.onAccent, ghost: c.textSecondary, danger: c.dangerText, secondary: c.text,
  }[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: !!(disabled || loading) }}
      style={({ pressed }) => [
        s.btn, size === 'sm' && s.btnSm, s[VARIANT[variant] || 'btnPrimary'],
        (disabled || loading) && { opacity: 0.5 },
        pressed && { opacity: 0.85, transform: [{ scale: 0.985 }] },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={color} /> : icon ? icon(color) : null}
      <Text style={[s.btnText, size === 'sm' && s.btnTextSm, { color }]}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({ onPress, children, accessibilityLabel, style }) {
  const s = useStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [s.iconBtn, pressed && { opacity: 0.7 }, style]}
    >
      {children}
    </Pressable>
  );
}

export function StatusDot({ color, size = 8 }) {
  const s = useStyles(makeStyles);
  return <View style={[s.dot, { backgroundColor: color, width: size, height: size, borderRadius: size / 2 }]} />;
}

export function ClassBadge({ label, showStatus = false }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  const meta = classMeta(label, theme);
  return (
    <View style={[s.badge, { backgroundColor: meta.soft }]}>
      <StatusDot color={meta.color} />
      <Text style={[s.badgeText, { color: meta.text }]}>{showStatus ? meta.status : meta.name}</Text>
    </View>
  );
}

export function Badge({ text, color, textColor, soft, style }) {
  const s = useStyles(makeStyles);
  return (
    <View style={[s.badge, { backgroundColor: soft }, style]}>
      {color ? <StatusDot color={color} /> : null}
      <Text style={[s.badgeText, { color: textColor || color }]}>{text}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress, icon }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active }}
      style={({ pressed }) => [s.chip, active && s.chipActive, pressed && { opacity: 0.8 }]}
    >
      {icon ? icon(active ? theme.colors.onPrimary : theme.colors.textSecondary) : null}
      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function SectionHeader({ title, action, onAction, style }) {
  const s = useStyles(makeStyles);
  return (
    <View style={[s.sectionHead, style]}>
      <Text style={s.sectionTitle} accessibilityRole="header">{title}</Text>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={12} accessibilityRole="button">
          <Text style={s.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({ title, subtitle, action, onAction, style }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  return (
    <Card style={[s.empty, style]}>
      <SigerCrown width={56} color={theme.colors.heritageSoft} />
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={s.emptySub}>{subtitle}</Text>
      {action && onAction ? <Button title={action} variant="secondary" size="sm" onPress={onAction} style={{ marginTop: theme.spacing.lg }} /> : null}
    </Card>
  );
}

export function ErrorState({ title = 'Gagal memuat data', subtitle, action = 'Coba lagi', onAction, style }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  return (
    <Card style={[s.empty, style]}>
      <View style={s.errorIcon}><AlertIcon color={theme.colors.dangerText} size={24} /></View>
      <Text style={s.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={s.emptySub}>{subtitle}</Text> : null}
      {onAction ? <Button title={action} variant="secondary" size="sm" onPress={onAction} style={{ marginTop: theme.spacing.lg }} /> : null}
    </Card>
  );
}

// Skeleton berdenyut pelan (native driver, ringan)
export function Skeleton({ width = '100%', height = 14, radius, style }) {
  const s = useStyles(makeStyles);
  const pulse = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0.55, duration: 700, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [pulse]);
  return <Animated.View style={[s.skeleton, { width, height, opacity: pulse }, radius != null && { borderRadius: radius }, style]} />;
}

export function ProgressBar({ percent, color, height = 8 }) {
  const s = useStyles(makeStyles);
  return (
    <View style={[s.track, { height, borderRadius: height / 2 }]}>
      <View style={[s.fill, { width: `${Math.max(0, Math.min(percent, 100))}%`, backgroundColor: color, borderRadius: height / 2 }]} />
    </View>
  );
}

export function Segmented({ options, value, onChange }) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.seg} accessibilityRole="radiogroup">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            style={[s.segItem, active && s.segItemActive]}
          >
            <Text style={[s.segText, active && s.segTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function DetailRow({ label, value, isLast }) {
  const s = useStyles(makeStyles);
  return (
    <View style={[s.detailRow, !isLast && s.detailDivider]}>
      <Text style={s.detailLabel}>{label}</Text>
      <Text style={s.detailValue}>{value}</Text>
    </View>
  );
}

export function Overline({ children, style }) {
  const s = useStyles(makeStyles);
  return <Text style={[s.overline, style]}>{children}</Text>;
}

export function initialsOf(name) {
  return ((name || '?').replace(/[^A-Za-z0-9 ]/g, '').trim().split(/\s+/).map((w) => w[0]).join('') || '?').slice(0, 2).toUpperCase();
}

// Avatar: foto profil dari server bila ada, selain itu inisial nama
export function Avatar({ uri, name, size = 40, style }) {
  const s = useStyles(makeStyles);
  return (
    <View style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }, style]}>
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size }} accessibilityLabel={`Foto profil ${name || ''}`} />
      ) : (
        <Text style={[s.avatarText, { fontSize: size * 0.36 }]}>{initialsOf(name)}</Text>
      )}
    </View>
  );
}

// Transisi masuk halus saat berpindah tab (native driver, 180 ms)
export function FadeIn({ children, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 180, useNativeDriver: true }).start();
  }, [v]);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] }]}>
      {children}
    </Animated.View>
  );
}
