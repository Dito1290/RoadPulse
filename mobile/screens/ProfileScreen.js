import React from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { useStyles, useTheme } from '../theme/ThemeContext';
import { Avatar, Badge, Button, Card, Overline, Segmented, Skeleton, StatusDot } from '../components/ui';
import { CameraIcon, ChevronIcon, GlobeIcon, InfoIcon, LogoutIcon, ServerIcon, ShieldIcon, SunMoonIcon } from '../components/icons';
import { TapisLine } from '../components/lampung';
import { PUBLIC_URL } from '../config';

const THEME_OPTIONS = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Terang' },
  { value: 'dark', label: 'Gelap' },
];
const ROLE_TEXT = { admin: 'Administrator', user: 'Pengguna' };

const makeStyles = (t) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  bar: { height: 56, flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, paddingHorizontal: t.spacing.lg },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.surface, ...t.shadow.sm },
  barTitle: { ...t.type.heading, color: t.colors.text },
  scroll: { paddingHorizontal: t.spacing.xl, paddingTop: t.spacing.sm, gap: t.spacing.lg },
  head: { alignItems: 'center', paddingVertical: t.spacing.xl },
  avatarWrap: { position: 'relative' },
  avatarBusy: { ...StyleSheet.absoluteFillObject, borderRadius: 52, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  cam: {
    position: 'absolute', right: -2, bottom: -2, width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
    backgroundColor: t.colors.primary, borderWidth: 3, borderColor: t.colors.surface,
  },
  name: { ...t.type.title, color: t.colors.text, marginTop: t.spacing.md, textAlign: 'center' },
  username: { ...t.type.body, color: t.colors.textSecondary, marginTop: 2 },
  warn: { marginTop: t.spacing.md, padding: t.spacing.md, borderRadius: t.radius.md, backgroundColor: t.colors.warningSoft, alignSelf: 'stretch' },
  warnTitle: { ...t.type.label, color: t.colors.warningText, textAlign: 'center' },
  warnText: { ...t.type.caption, color: t.colors.text, textAlign: 'center', lineHeight: 18, marginTop: 2 },
  photoLink: { ...t.type.label, color: t.colors.accentText, marginTop: t.spacing.md, paddingVertical: 6 },
  group: { paddingVertical: 0, paddingHorizontal: 0, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, minHeight: 56, paddingHorizontal: t.spacing.lg },
  rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: t.colors.border },
  rowIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.accentSoft },
  rowLabel: { ...t.type.bodyStrong, color: t.colors.text, flex: 1 },
  rowValue: { ...t.type.label, color: t.colors.textSecondary, fontWeight: '500', maxWidth: '55%', textAlign: 'right' },
  themeBox: { padding: t.spacing.lg, gap: t.spacing.md },
  version: { ...t.type.caption, color: t.colors.textSecondary, textAlign: 'center' },
});

function Row({ icon, label, value, onPress, isLast, right }) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  const content = (
    <>
      {icon ? <View style={s.rowIcon}>{icon(theme.colors.accentText)}</View> : null}
      <Text style={s.rowLabel}>{label}</Text>
      {right || (value != null ? <Text style={s.rowValue} numberOfLines={1}>{value}</Text> : null)}
      {onPress ? <ChevronIcon color={theme.colors.textSecondary} size={14} /> : null}
    </>
  );
  if (!onPress) return <View style={[s.row, !isLast && s.rowDivider]}>{content}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [s.row, !isLast && s.rowDivider, pressed && { opacity: 0.7 }]}>
      {content}
    </Pressable>
  );
}

export default function ProfileScreen({ me, meError, sessionUsername, avatarUri, avatarBusy, host, apiConnected, onBack, onChangePhoto, onOpenServer, onLogout, onRetry }) {
  const s = useStyles(makeStyles);
  const { theme, preference, setPreference } = useTheme();
  const insets = useSafeAreaInsets();
  const c = theme.colors;
  const isAdmin = me?.role === 'admin';
  const display = me?.full_name || me?.username || sessionUsername;
  const errorText = !meError ? '' : meError.status === 404
    ? `Server ${host.replace(/^https?:\/\//, '')} belum diperbarui (endpoint /auth/me/ belum ada), sehingga role & foto profil belum bisa dibaca.`
    : meError.status
      ? `Server menolak permintaan data akun (HTTP ${meError.status}).`
      : `Tidak dapat terhubung ke server: ${meError.message}`;
  const joined = me?.date_joined
    ? new Date(me.date_joined).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '–';
  const server = apiConnected ? { color: c.success, text: 'Online' }
    : apiConnected === false ? { color: c.danger, text: 'Offline' } : { color: c.warning, text: 'Cek…' };

  return (
    <View style={[s.screen, { paddingTop: insets.top }]}>
      <View style={s.bar}>
        <Pressable style={s.back} onPress={onBack} hitSlop={6} accessibilityRole="button" accessibilityLabel="Kembali">
          <ChevronIcon color={c.text} size={18} direction="left" />
        </Pressable>
        <Text style={s.barTitle} accessibilityRole="header">Profil</Text>
      </View>

      <ScrollView contentContainerStyle={[s.scroll, { paddingBottom: insets.bottom + 32 }]} showsVerticalScrollIndicator={false}>
        {/* Identitas dari /auth/me/ */}
        <Card style={s.head}>
          <Pressable style={s.avatarWrap} onPress={onChangePhoto} disabled={!me || avatarBusy} accessibilityRole="button" accessibilityLabel="Ganti foto profil">
            <Avatar uri={avatarUri} name={display} size={104} />
            {avatarBusy ? <View style={s.avatarBusy}><ActivityIndicator color="#fff" /></View> : null}
            <View style={s.cam}><CameraIcon color={c.onPrimary} size={16} /></View>
          </Pressable>
          {me ? (
            <>
              <Text style={s.name}>{display}</Text>
              {me.full_name ? <Text style={s.username}>@{me.username}</Text> : null}
              {isAdmin ? <Badge text="Administrator" soft={c.primary} textColor={c.onPrimary} style={{ alignSelf: 'center', marginTop: theme.spacing.sm }} /> : null}
              <Pressable onPress={onChangePhoto} disabled={avatarBusy} hitSlop={8} accessibilityRole="button">
                <Text style={s.photoLink}>{avatarUri ? 'Ganti atau hapus foto' : 'Tambah foto profil'}</Text>
              </Pressable>
            </>
          ) : meError ? (
            <>
              <Text style={s.name}>{sessionUsername}</Text>
              <View style={s.warn}>
                <Text style={s.warnTitle}>Data akun belum terbaca</Text>
                <Text style={s.warnText}>{errorText}</Text>
              </View>
              <Button title="Coba lagi" variant="secondary" size="sm" onPress={onRetry} style={{ marginTop: theme.spacing.md }} />
            </>
          ) : (
            <>
              <Skeleton width={160} height={24} style={{ marginTop: theme.spacing.md }} />
              <Skeleton width={100} height={14} style={{ marginTop: theme.spacing.sm }} />
            </>
          )}
        </Card>

        {/* Akun */}
        <View>
          <Overline style={{ marginBottom: theme.spacing.sm }}>Akun</Overline>
          <Card style={s.group}>
            <Row label="Username" value={me?.username || sessionUsername || '–'} />
            {me?.email ? <Row label="Email" value={me.email} /> : null}
            <Row label="Role" value={me ? ROLE_TEXT[me.role] || me.role : meError ? 'Tidak terbaca' : '–'} />
            <Row label="Terdaftar sejak" value={joined} isLast={!isAdmin} />
            {isAdmin ? (
              <Row icon={(col) => <ShieldIcon color={col} size={18} />} label="Panel admin (web)" onPress={() => Linking.openURL(`${host}/admin/`).catch(() => {})} isLast />
            ) : null}
          </Card>
        </View>

        {/* Pengaturan aplikasi */}
        <View>
          <Overline style={{ marginBottom: theme.spacing.sm }}>Pengaturan aplikasi</Overline>
          <Card style={s.group}>
            <View style={[s.themeBox, s.rowDivider]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }}>
                <View style={s.rowIcon}><SunMoonIcon color={c.accentText} size={18} /></View>
                <Text style={s.rowLabel}>Tema tampilan</Text>
              </View>
              <Segmented options={THEME_OPTIONS} value={preference} onChange={setPreference} />
            </View>
            <Row
              icon={(col) => <ServerIcon color={col} size={18} />}
              label="Server & koneksi"
              right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><StatusDot color={server.color} /><Text style={[s.rowValue, { maxWidth: undefined }]} numberOfLines={1}>{server.text}</Text></View>}
              onPress={onOpenServer}
            />
            <Row icon={(col) => <GlobeIcon color={col} size={18} />} label="Buka versi web" onPress={() => Linking.openURL(PUBLIC_URL).catch(() => {})} />
            <Row icon={(col) => <InfoIcon color={col} size={18} />} label="Kebijakan Privasi" onPress={() => Linking.openURL(`${host}/privacy/`).catch(() => {})} isLast />
          </Card>
        </View>

        <Button title="Keluar dari akun" variant="danger" icon={(col) => <LogoutIcon color={col} size={18} />} onPress={onLogout} />
        <Text style={s.version}>RoadPulse {Constants.expoConfig?.version || ''} · Smart Mobility Lampung</Text>
        <View style={{ alignItems: 'center' }}><TapisLine color={c.heritage} count={18} opacity={0.35} /></View>
      </ScrollView>
    </View>
  );
}
