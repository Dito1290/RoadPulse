import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useStyles, useTheme } from '../theme/ThemeContext';
import { CLASS_KEYS, classMeta } from '../theme/tokens';
import { Button, Card, Chip, EmptyState, ErrorState, Skeleton, StatusDot } from '../components/ui';
import { InspectionRow } from '../components/inspection';
import { CalendarIcon, CloseIcon, FilterIcon, SearchIcon } from '../components/icons';

export const EMPTY_FILTERS = { q: '', class_label: 'all', range: 'all', confidence: 'all' };

const RANGES = [
  { key: 'all', label: 'Semua waktu' },
  { key: 'today', label: 'Hari ini' },
  { key: '7d', label: '7 hari' },
  { key: '30d', label: '30 hari' },
];
const CONFIDENCE = [
  { key: 'all', label: 'Semua' },
  { key: 'low', label: 'Perlu dicek ulang' },
  { key: 'high', label: 'Keyakinan ≥ 50%' },
];

const makeStyles = (t) => StyleSheet.create({
  search: {
    flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, minHeight: 50, paddingHorizontal: t.spacing.lg,
    borderRadius: t.radius.lg, backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, ...t.shadow.sm,
  },
  searchInput: { flex: 1, fontSize: 16, color: t.colors.text, paddingVertical: t.spacing.md },
  filterBtn: {
    width: 50, height: 50, borderRadius: t.radius.lg, alignItems: 'center', justifyContent: 'center',
    backgroundColor: t.colors.surface, borderWidth: 1, borderColor: t.colors.border, ...t.shadow.sm,
  },
  filterBtnActive: { backgroundColor: t.colors.primary, borderColor: t.colors.primary },
  badgeCount: {
    position: 'absolute', top: -4, right: -4, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4,
    alignItems: 'center', justifyContent: 'center', backgroundColor: t.colors.category.crack,
  },
  badgeCountText: { fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  chips: { gap: t.spacing.sm, paddingVertical: t.spacing.md },
  panel: { marginBottom: t.spacing.md, gap: t.spacing.md },
  panelLabel: { ...t.type.overline, color: t.colors.textSecondary },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.sm },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: t.spacing.md },
  metaText: { ...t.type.caption, color: t.colors.textSecondary, flex: 1 },
  reset: { ...t.type.label, color: t.colors.accentText },
  list: { paddingVertical: 0, paddingHorizontal: t.spacing.lg },
  more: { marginTop: t.spacing.lg },
  end: { ...t.type.caption, color: t.colors.textSecondary, textAlign: 'center', marginTop: t.spacing.lg },
  error: { ...t.type.caption, color: t.colors.dangerText, textAlign: 'center', marginTop: t.spacing.sm },
});

export function activeFilterCount(f) {
  return ['class_label', 'range', 'confidence'].filter((k) => f[k] !== 'all').length + (f.q.trim() ? 1 : 0);
}

export default function HistoryScreen({
  historyList, historyMeta, historyStatus, filters, onChangeFilters, host, loadingMore, loadMoreError, onLoadMore, onOpenDetail, onRetry,
}) {
  const s = useStyles(makeStyles);
  const { theme } = useTheme();
  const c = theme.colors;
  const [query, setQuery] = useState(filters.q);
  const [showPanel, setShowPanel] = useState(false);

  // Pencarian dikirim ke server setelah pengguna berhenti mengetik 400 ms
  useEffect(() => {
    if (query === filters.q) return undefined;
    const timer = setTimeout(() => onChangeFilters({ ...filters, q: query }), 400);
    return () => clearTimeout(timer);
  }, [query]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k, v) => onChangeFilters({ ...filters, [k]: v });
  const count = activeFilterCount(filters);
  const hasMore = historyMeta.page < historyMeta.totalPages;
  const loading = historyStatus === 'loading';

  const categoryChips = [{ key: 'all', label: 'Semua' }, ...CLASS_KEYS.map((k) => ({ key: k, label: classMeta(k, theme).name }))];

  return (
    <View>
      <View style={{ flexDirection: 'row', gap: theme.spacing.sm }}>
        <View style={[s.search, { flex: 1 }]}>
          <SearchIcon color={c.textSecondary} size={20} />
          <TextInput
            style={s.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="Cari nama jalan atau daerah"
            placeholderTextColor={c.textSecondary}
            returnKeyType="search"
            autoCorrect={false}
            keyboardAppearance={theme.dark ? 'dark' : 'light'}
            onSubmitEditing={() => set('q', query)}
            accessibilityLabel="Cari laporan berdasarkan lokasi"
          />
          {query ? (
            <Pressable onPress={() => { setQuery(''); set('q', ''); }} hitSlop={10} accessibilityRole="button" accessibilityLabel="Hapus pencarian">
              <CloseIcon color={c.textSecondary} size={16} />
            </Pressable>
          ) : null}
        </View>
        <Pressable
          style={[s.filterBtn, showPanel && s.filterBtnActive]}
          onPress={() => setShowPanel((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showPanel }}
          accessibilityLabel={`Filter tanggal dan keyakinan${count ? `, ${count} aktif` : ''}`}
        >
          <FilterIcon color={showPanel ? c.onPrimary : c.text} size={20} />
          {count ? <View style={s.badgeCount}><Text style={s.badgeCountText}>{count}</Text></View> : null}
        </Pressable>
      </View>

      {/* Filter kategori */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
        {categoryChips.map((f) => (
          <Chip
            key={f.key}
            label={f.label}
            active={filters.class_label === f.key}
            onPress={() => set('class_label', f.key)}
            icon={f.key === 'all' ? null : () => <StatusDot color={classMeta(f.key, theme).color} />}
          />
        ))}
      </ScrollView>

      {showPanel ? (
        <Card style={s.panel}>
          <Text style={s.panelLabel}>Tanggal analisis</Text>
          <View style={s.wrap}>
            {RANGES.map((r) => (
              <Chip key={r.key} label={r.label} active={filters.range === r.key} onPress={() => set('range', r.key)}
                icon={r.key === 'all' ? null : (col) => <CalendarIcon color={col} size={14} />} />
            ))}
          </View>
          <Text style={s.panelLabel}>Status hasil AI</Text>
          <View style={s.wrap}>
            {CONFIDENCE.map((r) => (
              <Chip key={r.key} label={r.label} active={filters.confidence === r.key} onPress={() => set('confidence', r.key)} />
            ))}
          </View>
        </Card>
      ) : null}

      <View style={s.meta}>
        <Text style={s.metaText}>
          {loading ? 'Memuat laporan…' : `${historyMeta.totalRecords.toLocaleString('id-ID')} laporan${count ? ' cocok dengan filter' : ' tersimpan'}`}
        </Text>
        {count ? (
          <Pressable onPress={() => { setQuery(''); onChangeFilters(EMPTY_FILTERS); }} hitSlop={10} accessibilityRole="button">
            <Text style={s.reset}>Atur ulang</Text>
          </Pressable>
        ) : null}
      </View>

      {loading && historyList.length === 0 ? (
        <Card style={s.list}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={64} style={{ marginVertical: 8 }} />)}</Card>
      ) : historyStatus === 'error' && historyList.length === 0 ? (
        <ErrorState subtitle="Riwayat tidak dapat dimuat dari server." onAction={onRetry} />
      ) : historyList.length === 0 ? (
        count ? (
          <EmptyState title="Tidak ada yang cocok" subtitle="Coba ubah kata kunci atau filter." action="Atur ulang filter"
            onAction={() => { setQuery(''); onChangeFilters(EMPTY_FILTERS); }} />
        ) : (
          <EmptyState title="Belum ada laporan" subtitle="Hasil deteksi dari kamera atau galeri akan muncul di sini." />
        )
      ) : (
        <Card style={[s.list, loading && { opacity: 0.6 }]}>
          {historyList.map((item, i) => (
            <InspectionRow key={item.id} item={item} host={host} isLast={i === historyList.length - 1} onPress={() => onOpenDetail(item)} />
          ))}
        </Card>
      )}

      {historyList.length ? (
        hasMore ? (
          <Button title="Muat lebih banyak" variant="secondary" loading={loadingMore} onPress={onLoadMore} style={s.more} />
        ) : (
          <Text style={s.end}>Semua laporan sudah ditampilkan.</Text>
        )
      ) : null}
      {loadMoreError ? <Text style={s.error}>{loadMoreError}</Text> : null}
    </View>
  );
}
