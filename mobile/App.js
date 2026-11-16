import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Alert, BackHandler, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { API_CANDIDATES, DEFAULT_API_ORIGIN, normalizeOrigin } from './config';
import { ThemeProvider, useStyles, useTheme } from './theme/ThemeContext';
import {
  DEFAULT_LOCATION_NAME, avatarUrlFor, deleteAvatar, fetchMe, historyUrl, isUnauthorized, isoDate, logoutRequest, requestJson,
  resolveLocationName, setAuthToken, uploadAvatar, uploadInspectionXHR,
} from './services/api';
import { exifMeta, mimeOf, pickFromGallery, takePhoto } from './services/picker';
import { Avatar, FadeIn, IconButton } from './components/ui';
import { InspectionDetailSheet } from './components/inspection';
import { SigerCrown } from './components/lampung';
import { CameraIcon, ChartIcon, GearIcon, HomeIcon, ListIcon } from './components/icons';
import HomeScreen from './screens/HomeScreen';
import SummaryScreen from './screens/SummaryScreen';
import HistoryScreen, { EMPTY_FILTERS } from './screens/HistoryScreen';
import CaptureScreen from './screens/CaptureScreen';
import ResultScreen from './screens/ResultScreen';
import ProfileScreen from './screens/ProfileScreen';
import DetectSheet from './screens/DetectSheet';
import SettingsSheet from './screens/SettingsSheet';
import LoginScreen from './screens/LoginScreen';
import { clearSession, loadSession, saveSession } from './services/session';
import { loadSavedHost, saveHostPreference } from './services/serverHost';

const TABS = [
  { key: 'home', label: 'Beranda', Icon: HomeIcon },
  { key: 'stats', label: 'Ringkasan', Icon: ChartIcon },
  { key: 'history', label: 'Riwayat', Icon: ListIcon },
];

const TAB_TITLES = {
  stats: { title: 'Ringkasan', sub: 'Statistik seluruh laporan dari server' },
  history: { title: 'Riwayat', sub: 'Laporan kondisi jalan dari lapangan' },
};

// iOS menolak membuka picker saat modal/alert masih beranimasi menutup
const afterDismiss = () => new Promise((r) => setTimeout(r, 380));

const EMPTY_STATS = {
  total_inspections: 0,
  class_distribution: { Crack: 0, Pothole: 0, 'Surface Erosion': 0, Normal: 0 },
  recent_inspections: [],
};

// Filter UI → parameter API riwayat (tanggal dihitung di zona waktu HP)
function filterParams(f) {
  const today = new Date();
  const back = (days) => { const d = new Date(today); d.setDate(d.getDate() - days); return isoDate(d); };
  const range = { today: isoDate(today), '7d': back(6), '30d': back(29) }[f.range];
  return {
    q: f.q.trim(),
    class_label: f.class_label,
    confidence: f.confidence,
    date_from: range || '',
  };
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RoadPulseApp />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const makeStyles = (t) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: t.colors.bg },
  appBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.spacing.md,
    paddingHorizontal: t.spacing.xl, paddingBottom: t.spacing.md, minHeight: 56,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.md, flex: 1 },
  brandMark: {
    width: 42, height: 42, borderRadius: 13, backgroundColor: t.colors.brandMark, alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(212, 165, 55, 0.45)',
  },
  brandName: { ...t.type.heading, fontSize: 18, fontWeight: '800', color: t.colors.text, letterSpacing: -0.4 },
  brandSub: { ...t.type.caption, color: t.colors.textSecondary, marginTop: 1 },
  barActions: { flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm },
  avatarBtn: { borderRadius: 24, borderWidth: 2, borderColor: t.colors.surface, ...t.shadow.sm },
  titleBlock: { paddingHorizontal: t.spacing.xl, paddingBottom: t.spacing.md },
  title: { ...t.type.display, color: t.colors.text },
  sub: { ...t.type.body, fontSize: 14, color: t.colors.textSecondary, marginTop: 2 },
  scroll: { paddingHorizontal: t.spacing.xl, paddingTop: t.spacing.xs },
  tabBar: {
    flexDirection: 'row', backgroundColor: t.colors.surface, paddingTop: t.spacing.sm, paddingHorizontal: t.spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.colors.border, ...t.shadow.md,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, minHeight: 56 },
  tabIcon: { width: 52, height: 32, borderRadius: t.radius.pill, alignItems: 'center', justifyContent: 'center' },
  tabIconActive: { backgroundColor: t.colors.accentSoft },
  tabLabel: { ...t.type.caption, fontSize: 12 },
  // Tombol foto bulat yang menonjol di tengah navigasi bawah
  centerBtn: {
    width: 60, height: 60, borderRadius: 30, marginTop: -30, marginBottom: 2, alignItems: 'center', justifyContent: 'center',
    backgroundColor: t.colors.primary, borderWidth: 4, borderColor: t.colors.surface, ...t.shadow.lg,
  },
});

function RoadPulseApp() {
  const { theme } = useTheme();
  const s = useStyles(makeStyles);
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const cameraRef = useRef(null);
  const hostSetManually = useRef(false);
  const scrollRef = useRef(null);

  // Sesi login (token DRF disimpan di perangkat)
  const [session, setSession] = useState(null);
  const [sessionReady, setSessionReady] = useState(false);
  const loggedIn = !!session?.token;
  // Identitas akun dari GET /auth/me/ (nama, role, foto). Tidak ada nilai bawaan "Admin".
  const [me, setMe] = useState(null);
  // null = tidak ada error; selain itu { status, message } agar Profil bisa menjelaskan penyebabnya
  const [meError, setMeError] = useState(null);
  const [avatarBusy, setAvatarBusy] = useState(false);

  // Navigasi
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'stats' | 'history'
  const [showProfile, setShowProfile] = useState(false);
  const [detectVisible, setDetectVisible] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [detailItem, setDetailItem] = useState(null);

  // Alamat server (dinamis)
  const [backendHost, setBackendHost] = useState(DEFAULT_API_ORIGIN);
  // Jangan kirim request (apalagi token) sebelum alamat server tersimpan selesai dibaca
  const [hostReady, setHostReady] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [tempIpInput, setTempIpInput] = useState(DEFAULT_API_ORIGIN);

  // Izin kamera & lokasi
  const [permission, requestPermission] = useCameraPermissions();
  const [locationPermission, setLocationPermission] = useState(null);
  const [currentCoords, setCurrentCoords] = useState(null);
  const [currentPlace, setCurrentPlace] = useState('');

  // Deteksi
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [predictionResult, setPredictionResult] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [apiConnected, setApiConnected] = useState(null);

  // Data dashboard
  const [stats, setStats] = useState(EMPTY_STATS);
  const [historyList, setHistoryList] = useState([]);
  const [historyMeta, setHistoryMeta] = useState({ page: 1, totalPages: 1, totalRecords: 0 });
  const [historyStatus, setHistoryStatus] = useState('loading'); // loading | ready | error
  const [historyFilters, setHistoryFilters] = useState(EMPTY_FILTERS);
  const filtersRef = useRef(EMPTY_FILTERS);
  filtersRef.current = historyFilters;
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState('');
  const [mapPoints, setMapPoints] = useState([]);
  const [mapError, setMapError] = useState('');

  const applyHistoryPage = (data, append) => {
    setHistoryList((prev) => {
      if (!append) return data.results || [];
      const seen = new Set(prev.map((i) => i.id));
      return [...prev, ...(data.results || []).filter((i) => !seen.has(i.id))];
    });
    setHistoryMeta({ page: data.page || 1, totalPages: data.total_pages || 1, totalRecords: data.total_records ?? 0 });
  };

  // Hapus semua data akun sebelumnya agar tidak tertinggal saat berganti akun
  const resetAccountState = useCallback(() => {
    setMe(null);
    setMeError(null);
    setShowProfile(false);
    setDetailItem(null);
    setStats(EMPTY_STATS);
    setHistoryList([]);
    setHistoryMeta({ page: 1, totalPages: 1, totalRecords: 0 });
    setHistoryFilters(EMPTY_FILTERS);
    setMapPoints([]);
    setActiveTab('home');
  }, []);

  // Token kedaluwarsa/dicabut (401): kembali ke layar login.
  const expireSession = useCallback(() => {
    setAuthToken(null);
    clearSession();
    setSession(null);
    resetAccountState();
  }, [resetAccountState]);

  const loadMe = useCallback(async (host) => {
    setMeError(null);
    try {
      setMe(await fetchMe(host));
    } catch (error) {
      if (isUnauthorized(error)) { expireSession(); return; }
      console.log(`Identitas akun gagal dimuat (${host}):`, error?.status || '', error?.message || error);
      setMeError({ status: error?.status || 0, message: error?.message || String(error) });
    }
  }, [expireSession]);

  const fetchHistory = useCallback(async (host, filters) => {
    setHistoryStatus('loading');
    setLoadMoreError('');
    try {
      const data = await requestJson(historyUrl(host, 1, filterParams(filters)), 8000);
      if (filtersRef.current !== filters) return; // filter sudah berubah lagi
      applyHistoryPage(data, false);
      setHistoryStatus('ready');
    } catch (error) {
      if (isUnauthorized(error)) { expireSession(); return; }
      setHistoryStatus('error');
    }
  }, [expireSession]);

  // Ambil statistik, riwayat, dan titik peta dari backend Django
  const fetchDashboardData = useCallback(async (host, isLoggedIn) => {
    try {
      // Root API publik: menentukan status server, termasuk di layar login.
      await requestJson(`${host}/api/v1/`, 6000);
      setApiConnected(true);
      if (!isLoggedIn) return true;
      const statsData = await requestJson(`${host}/api/v1/dashboard/stats/`, 6000);
      setStats({ ...EMPTY_STATS, ...statsData });
      fetchHistory(host, filtersRef.current);
      // Titik peta (endpoint yang sama dengan dashboard web); gagal di sini tidak mengubah status server
      requestJson(`${host}/api/v1/dashboard/map/`, 6000)
        .then((points) => {
          setMapPoints(Array.isArray(points) ? points : []);
          setMapError('');
        })
        .catch((error) => setMapError(error?.message || String(error)));
      return true;
    } catch (error) {
      if (isUnauthorized(error)) {
        expireSession();
        return true; // server terjangkau, hanya sesi yang habis
      }
      console.log(`Backend connection error (${host}):`, error?.message || error);
      setApiConnected(false);
      return false;
    }
  }, [expireSession, fetchHistory]);

  const loadMoreHistory = async () => {
    if (loadingMore || historyMeta.page >= historyMeta.totalPages) return;
    setLoadingMore(true);
    setLoadMoreError('');
    try {
      const data = await requestJson(historyUrl(backendHost, historyMeta.page + 1, filterParams(historyFilters)), 6000);
      applyHistoryPage(data, true);
    } catch (error) {
      if (isUnauthorized(error)) {
        expireSession();
        return;
      }
      setLoadMoreError(`Gagal memuat halaman berikutnya: ${error?.message || error}`);
    } finally {
      setLoadingMore(false);
    }
  };

  const changeFilters = (next) => {
    filtersRef.current = next;
    setHistoryFilters(next);
    fetchHistory(backendHost, next);
  };

  // Alamat server tersimpan dipakai lebih dulu; bila tidak terjangkau (mis. ganti Wi-Fi),
  // aplikasi tetap mencoba kandidat otomatis (IP Expo, .env.local).
  useEffect(() => {
    loadSavedHost().then((saved) => {
      if (saved && saved !== DEFAULT_API_ORIGIN) {
        setBackendHost(saved);
        setTempIpInput(saved);
      }
      setHostReady(true);
    });
  }, []);

  useEffect(() => {
    loadSession().then((saved) => {
      setAuthToken(saved?.token);
      setSession(saved);
      setSessionReady(true);
    });
  }, []);

  // Identitas akun dimuat ulang setiap kali akun atau server berganti
  useEffect(() => {
    if (hostReady && loggedIn) loadMe(backendHost);
  }, [hostReady, loggedIn, session?.token, backendHost, loadMe]);

  // Server baru siap (mis. Django masih menyala saat app dibuka): muat ulang identitas yang gagal
  useEffect(() => {
    if (hostReady && loggedIn && apiConnected && !me && meError) loadMe(backendHost);
  }, [apiConnected]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleLoggedIn = (next) => {
    resetAccountState();
    setAuthToken(next.token);
    saveSession({ token: next.token, username: next.username });
    setSession(next);
  };

  const handleLogout = () => {
    Alert.alert('Keluar dari akun?', 'Anda perlu masuk lagi untuk memakai RoadPulse.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar',
        style: 'destructive',
        onPress: () => {
          setSettingsVisible(false);
          logoutRequest(backendHost).finally(() => setAuthToken(null)); // cabut token di server
          clearSession();
          setSession(null);
          resetAccountState();
        },
      },
    ]);
  };

  // Izin lokasi cukup diminta sekali saat aplikasi dibuka
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        const granted = status === 'granted';
        setLocationPermission(granted);
        if (granted) {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          setCurrentCoords(loc.coords);
        }
      } catch (err) {
        console.log('Location error:', err?.message || err);
      }
    })();
  }, []);

  // Nama tempat untuk kartu "Lokasi Anda"
  useEffect(() => {
    if (!currentCoords) return;
    let alive = true;
    resolveLocationName(currentCoords.latitude, currentCoords.longitude).then((name) => {
      if (alive) setCurrentPlace(name === DEFAULT_LOCATION_NAME ? '' : name);
    });
    return () => { alive = false; };
  }, [currentCoords?.latitude, currentCoords?.longitude]);

  useEffect(() => {
    if (!hostReady) return undefined;
    let cancelled = false;
    (async () => {
      setApiConnected(null);
      const ok = await fetchDashboardData(backendHost, loggedIn);
      if (ok || cancelled || hostSetManually.current) return;
      // Alamat utama gagal: coba kandidat lain (IP dev server, .env.local, emulator)
      for (const candidate of API_CANDIDATES) {
        if (candidate === backendHost) continue;
        try {
          await requestJson(`${candidate}/api/v1/`, 3000);
          if (cancelled) return;
          setBackendHost(candidate);
          setTempIpInput(candidate);
          saveHostPreference(candidate); // ganti alamat lama agar tidak dicoba (dan timeout) lagi tiap buka app
          return;
        } catch (_) {}
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hostReady, backendHost, fetchDashboardData, loggedIn]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData(backendHost, loggedIn);
    if (loggedIn) loadMe(backendHost);
    setRefreshing(false);
  };

  const retry = () => {
    setApiConnected(null);
    fetchDashboardData(backendHost, loggedIn);
  };

  // Tombol kembali Android: tutup lapisan teratas dulu
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showProfile) { setShowProfile(false); return true; }
      if (activeTab !== 'home' && !capturedPhoto && !isCameraActive) { setActiveTab('home'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [showProfile, activeTab, capturedPhoto, isCameraActive]);

  const handleStartCamera = async () => {
    setDetectVisible(false);
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        Alert.alert('Izin Kamera Dibutuhkan', 'Mohon izinkan akses kamera untuk mendeteksi jalan.');
        return;
      }
    }
    setCameraReady(false);
    setIsCameraActive(true);
  };

  // Kirim foto ke /classify/ (model & inferensi di server tidak berubah)
  const analyzePhoto = async (photo) => {
    setLoading(true);
    setErrorMessage('');
    setPredictionResult(null);
    try {
      const result = await uploadInspectionXHR(
        `${backendHost}/api/v1/classify/`,
        photo.uri,
        photo.latitude,
        photo.longitude,
        photo.locationName,
        photo.capturedAt,
        photo.mimeType,
      );
      setPredictionResult(result);
      fetchDashboardData(backendHost, loggedIn);
    } catch (err) {
      console.log('Classify error:', err?.message || err);
      if (isUnauthorized(err)) {
        resetDetection();
        expireSession();
        Alert.alert('Sesi berakhir', 'Silakan masuk lagi untuk mengirim foto.');
        return;
      }
      setErrorMessage(err?.message || 'Terjadi kesalahan saat klasifikasi gambar.');
    } finally {
      setLoading(false);
    }
  };

  // Ambil Foto (kamera) & langsung analisis — alur sama seperti sebelumnya
  const takePictureAndAnalyze = async () => {
    if (!cameraRef.current || !cameraReady || loading) return;
    setLoading(true);
    setErrorMessage('');
    setPredictionResult(null);
    let photoData;
    try {
      // skipProcessing dimatikan: tanpa itu orientasi foto tidak pasti (hanya di EXIF)
      photoData = await cameraRef.current.takePictureAsync({ quality: 0.7 });
    } catch (err) {
      setLoading(false);
      Alert.alert('Gagal Mengambil Foto', err?.message || 'Coba arahkan ulang kamera lalu ambil foto lagi.');
      return;
    }
    const capturedAt = new Date().toISOString();
    setIsCameraActive(false);

    let lat = currentCoords?.latitude ?? null;
    let lng = currentCoords?.longitude ?? null;
    const photo = {
      source: 'camera', uri: photoData.uri, width: photoData.width, height: photoData.height,
      latitude: lat, longitude: lng, locationName: DEFAULT_LOCATION_NAME, capturedAt, mimeType: 'image/jpeg',
    };
    setCapturedPhoto(photo);

    if (locationPermission && (lat === null || lng === null)) {
      try {
        const lastLoc = await Location.getLastKnownPositionAsync();
        if (lastLoc) {
          lat = lastLoc.coords.latitude;
          lng = lastLoc.coords.longitude;
          setCurrentCoords(lastLoc.coords);
        }
      } catch (_) {}
    }
    const locationName = await resolveLocationName(lat, lng);
    const ready = { ...photo, latitude: lat, longitude: lng, locationName };
    setCapturedPhoto(ready);
    await analyzePhoto(ready);
  };

  // Pilih foto dari galeri → pratinjau → analisis
  const handlePickGallery = async () => {
    if (detectVisible) {
      setDetectVisible(false);
      await afterDismiss();
    }
    try {
      const asset = await pickFromGallery({ exif: true });
      if (!asset) return;
      const meta = exifMeta(asset.exif);
      const locationName = meta.latitude != null ? await resolveLocationName(meta.latitude, meta.longitude) : DEFAULT_LOCATION_NAME;
      setPredictionResult(null);
      setErrorMessage('');
      setCapturedPhoto({
        source: 'gallery', uri: asset.uri, width: asset.width, height: asset.height, mimeType: mimeOf(asset),
        latitude: meta.latitude, longitude: meta.longitude, capturedAt: meta.capturedAt, locationName,
      });
    } catch (err) {
      Alert.alert('Galeri tidak dapat dibuka', err?.message || 'Coba lagi.');
    }
  };

  const resetDetection = () => {
    setCapturedPhoto(null);
    setPredictionResult(null);
    setErrorMessage('');
  };

  // ── Foto profil ──
  const saveAvatar = async (asset) => {
    if (!asset) return;
    setAvatarBusy(true);
    try {
      setMe(await uploadAvatar(backendHost, asset.uri, mimeOf(asset)));
    } catch (err) {
      if (isUnauthorized(err)) { expireSession(); return; }
      Alert.alert('Foto profil gagal disimpan', err?.message || 'Coba lagi.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const removeAvatar = () => {
    Alert.alert('Hapus foto profil?', 'Avatar akan kembali menampilkan inisial nama.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          setAvatarBusy(true);
          try {
            setMe(await deleteAvatar(backendHost));
          } catch (err) {
            Alert.alert('Gagal menghapus foto', err?.message || 'Coba lagi.');
          } finally {
            setAvatarBusy(false);
          }
        },
      },
    ]);
  };

  const changePhoto = () => {
    const options = [
      { text: 'Pilih dari galeri', onPress: () => afterDismiss().then(() => pickFromGallery({ square: true })).then(saveAvatar).catch((e) => Alert.alert('Galeri', e.message)) },
      { text: 'Ambil foto', onPress: () => afterDismiss().then(() => takePhoto({ square: true })).then(saveAvatar).catch((e) => Alert.alert('Kamera', e.message)) },
    ];
    if (me?.avatar_url) options.push({ text: 'Hapus foto', style: 'destructive', onPress: removeAvatar });
    options.push({ text: 'Batal', style: 'cancel' });
    Alert.alert('Foto profil', 'JPEG/PNG, maks. 5 MB. Foto dipotong persegi.', options);
  };

  // Titik peta → detail; pakai data yang berisi foto bila sudah dimuat
  const selectMapPoint = (id) => {
    const item = (stats.recent_inspections || []).find((i) => i.id === id)
      || historyList.find((i) => i.id === id)
      || mapPoints.find((p) => p.id === id);
    if (item) setDetailItem(item);
  };

  const openSettings = () => {
    setTempIpInput(backendHost);
    setSettingsVisible(true);
  };

  const saveHost = () => {
    const host = normalizeOrigin(tempIpInput);
    if (!host) {
      Alert.alert('Alamat kosong', 'Isi alamat server, contoh https://roadpulse.contoh.id atau http://192.168.1.10:8000');
      return;
    }
    setSettingsVisible(false);
    hostSetManually.current = true;
    saveHostPreference(host);
    if (host === backendHost) {
      setApiConnected(null);
      fetchDashboardData(host, loggedIn);
    } else {
      setBackendHost(host);
    }
  };

  const goTab = (key) => {
    setActiveTab(key);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const settingsSheet = (
    <SettingsSheet
      visible={settingsVisible}
      onClose={() => setSettingsVisible(false)}
      host={backendHost}
      apiConnected={apiConnected}
      draftHost={tempIpInput}
      onChangeDraftHost={setTempIpInput}
      onSaveHost={saveHost}
    />
  );

  // ── 0. Login ──
  if (!sessionReady) return <View style={s.screen} />;
  if (!session) {
    return (
      <>
        <LoginScreen host={backendHost} apiConnected={apiConnected} onLoggedIn={handleLoggedIn} onOpenSettings={openSettings} />
        {settingsSheet}
      </>
    );
  }

  // ── 1. Kamera ──
  if (isCameraActive) {
    return (
      <CaptureScreen
        cameraRef={cameraRef}
        cameraReady={cameraReady}
        onCameraReady={() => setCameraReady(true)}
        loading={loading}
        hasGps={!!currentCoords}
        onClose={() => setIsCameraActive(false)}
        onShutter={takePictureAndAnalyze}
      />
    );
  }

  // ── 2. Pratinjau / hasil analisis ──
  if (capturedPhoto) {
    const fromGallery = capturedPhoto.source === 'gallery';
    return (
      <ResultScreen
        photo={capturedPhoto}
        result={predictionResult}
        errorMessage={errorMessage}
        loading={loading}
        host={backendHost}
        onClose={resetDetection}
        onAnalyze={() => analyzePhoto(capturedPhoto)}
        onViewHistory={() => { resetDetection(); goTab('history'); }}
        onRetake={() => {
          resetDetection();
          if (fromGallery) handlePickGallery(); else handleStartCamera();
        }}
      />
    );
  }

  const avatarUri = avatarUrlFor(me, backendHost);
  // Fallback nama = username dari respons login akun ini sendiri (bukan identitas Admin); role tidak ditebak.
  const displayName = me?.full_name || me?.username || session.username || '';

  // ── 3. Profil ──
  if (showProfile) {
    return (
      <>
        <StatusBar style={theme.dark ? 'light' : 'dark'} />
        <ProfileScreen
          me={me}
          meError={meError}
          sessionUsername={session.username}
          avatarUri={avatarUri}
          avatarBusy={avatarBusy}
          host={backendHost}
          apiConnected={apiConnected}
          onBack={() => setShowProfile(false)}
          onChangePhoto={changePhoto}
          onOpenServer={openSettings}
          onLogout={handleLogout}
          onRetry={() => loadMe(backendHost)}
        />
        {settingsSheet}
      </>
    );
  }

  // ── 4. Layar utama dengan tab ──
  return (
    <View style={[s.screen, { paddingTop: insets.top + 8 }]}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />

      <View style={s.appBar}>
        <View style={s.brand}>
          <View style={s.brandMark}><SigerCrown width={24} color={c.siger} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.brandName}>RoadPulse</Text>
            <Text style={s.brandSub}>Smart Mobility Lampung</Text>
          </View>
        </View>
        <View style={s.barActions}>
          <IconButton onPress={openSettings} accessibilityLabel="Pengaturan server dan tampilan">
            <GearIcon color={c.text} size={20} />
          </IconButton>
          <Pressable style={s.avatarBtn} onPress={() => setShowProfile(true)} accessibilityRole="button" accessibilityLabel={`Profil ${displayName || ''}`}>
            <Avatar uri={avatarUri} name={displayName || session.username} size={42} />
          </Pressable>
        </View>
      </View>

      {TAB_TITLES[activeTab] ? (
        <View style={s.titleBlock}>
          <Text style={s.title} accessibilityRole="header">{TAB_TITLES[activeTab].title}</Text>
          <Text style={s.sub}>{TAB_TITLES[activeTab].sub}</Text>
        </View>
      ) : null}

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[s.scroll, { paddingBottom: 40 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={c.accent} colors={[c.accent]} progressBackgroundColor={c.surface} />}
      >
        <FadeIn key={activeTab}>
          {activeTab === 'home' ? (
            <HomeScreen
              stats={stats}
              historyList={stats.recent_inspections || []}
              mapPoints={mapPoints}
              mapError={mapError}
              apiConnected={apiConnected}
              host={backendHost}
              currentCoords={currentCoords}
              currentPlace={currentPlace}
              locationPermission={locationPermission}
              displayName={displayName}
              onStartCamera={handleStartCamera}
              onPickGallery={handlePickGallery}
              onNavigate={goTab}
              onOpenSettings={() => setShowProfile(true)}
              onRetry={retry}
              onOpenDetail={setDetailItem}
              onSelectMapPoint={selectMapPoint}
            />
          ) : null}
          {activeTab === 'stats' ? <SummaryScreen stats={stats} apiConnected={apiConnected} onRetry={retry} /> : null}
          {activeTab === 'history' ? (
            <HistoryScreen
              historyList={historyList}
              historyMeta={historyMeta}
              historyStatus={historyStatus}
              filters={historyFilters}
              onChangeFilters={changeFilters}
              host={backendHost}
              loadingMore={loadingMore}
              loadMoreError={loadMoreError}
              onLoadMore={loadMoreHistory}
              onOpenDetail={setDetailItem}
              onRetry={() => fetchHistory(backendHost, historyFilters)}
            />
          ) : null}
        </FadeIn>
      </ScrollView>

      {/* Navigasi bawah: Beranda · Ringkasan · (Foto) · Riwayat · Profil */}
      <View style={[s.tabBar, { paddingBottom: Math.max(insets.bottom, 10) }]} accessibilityRole="tablist">
        {[...TABS.slice(0, 2), { key: 'detect' }, ...TABS.slice(2), { key: 'profile', label: 'Profil' }].map(({ key, label, Icon }) => {
          if (key === 'detect') {
            return (
              <View key={key} style={s.tab}>
                <Pressable
                  style={({ pressed }) => [s.centerBtn, pressed && { transform: [{ scale: 0.95 }] }]}
                  onPress={() => setDetectVisible(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Ambil foto jalan: kamera atau galeri"
                >
                  <CameraIcon color={c.onPrimary} size={26} />
                </Pressable>
                <Text style={[s.tabLabel, { color: c.text, fontWeight: '700' }]}>Foto</Text>
              </View>
            );
          }
          if (key === 'profile') {
            return (
              <Pressable key={key} style={s.tab} onPress={() => setShowProfile(true)} accessibilityRole="tab" accessibilityLabel="Profil">
                <View style={s.tabIcon}><Avatar uri={avatarUri} name={displayName || session.username} size={26} /></View>
                <Text style={[s.tabLabel, { color: c.textSecondary, fontWeight: '600' }]}>{label}</Text>
              </Pressable>
            );
          }
          const active = activeTab === key;
          const color = active ? c.accentText : c.textSecondary;
          return (
            <Pressable
              key={key}
              style={s.tab}
              onPress={() => goTab(key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={label}
            >
              <View style={[s.tabIcon, active && s.tabIconActive]}><Icon color={color} size={22} /></View>
              <Text style={[s.tabLabel, { color, fontWeight: active ? '800' : '600' }]} numberOfLines={1}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      <DetectSheet
        visible={detectVisible}
        onClose={() => setDetectVisible(false)}
        onCamera={handleStartCamera}
        onGallery={handlePickGallery}
        hasGps={!!currentCoords}
      />
      {settingsSheet}
      {detailItem ? <InspectionDetailSheet item={detailItem} host={backendHost} onClose={() => setDetailItem(null)} /> : null}
    </View>
  );
}
