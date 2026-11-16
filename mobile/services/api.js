import * as Location from 'expo-location';
import { Platform } from 'react-native';

// Endpoint, payload, dan batas waktu sama persis dengan versi sebelumnya (kontrak API tidak berubah).
export const DEFAULT_LOCATION_NAME = 'Bandar Lampung, Lampung';

function withTimeout(promise, ms, fallback) {
  return Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(fallback), ms))]);
}

// ── Token login ──
// Data inspeksi wajib login: token sesi dikirim sebagai "Authorization: Token <key>".
let authToken = null;
export function setAuthToken(token) {
  authToken = token || null;
}
function applyAuth(xhr) {
  if (authToken) xhr.setRequestHeader('Authorization', `Token ${authToken}`);
}
// Error dengan status HTTP agar pemanggil bisa membedakan 401 (sesi habis) dari gangguan jaringan.
function httpError(message, status) {
  const err = new Error(message);
  err.status = status;
  return err;
}
export const isUnauthorized = (err) => err?.status === 401;

// ── Helper HTTP Berbasis XMLHttpRequest (Bypass Bug expo/fetch di iOS) ──
export function requestJson(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', url);
    applyAuth(xhr);
    xhr.timeout = timeoutMs;
    xhr.onload = () => {
      try {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(JSON.parse(xhr.responseText));
        } else {
          reject(httpError(xhr.status === 401 ? 'Sesi berakhir. Silakan masuk lagi.' : `HTTP ${xhr.status}`, xhr.status));
        }
      } catch (err) {
        reject(err);
      }
    };
    xhr.ontimeout = () => reject(new Error('Koneksi timeout.'));
    xhr.onerror = () => reject(new Error('Gagal terhubung ke server.'));
    xhr.send();
  });
}

// Bagian file multipart: di Android/iOS objek {uri,name,type}; di web (Expo web) harus Blob.
async function filePart(uri, name, type) {
  if (Platform.OS !== 'web') return { uri, name, type };
  const blob = await (await fetch(uri)).blob();
  return new File([blob], name, { type });
}

// mimeType opsional (foto galeri bisa PNG); default JPEG seperti foto kamera.
export async function uploadInspectionXHR(url, photoUri, lat, lng, locationName, capturedAt, mimeType = 'image/jpeg') {
  const isPng = /png/i.test(mimeType);
  const part = await filePart(photoUri, isPng ? 'road_inspection.png' : 'road_inspection.jpg', isPng ? 'image/png' : 'image/jpeg');
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    applyAuth(xhr);
    xhr.timeout = 35000;

    xhr.onload = () => {
      let json = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch (_) {
        reject(httpError(`Respon tidak valid (${xhr.status})`, xhr.status));
        return;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(json);
      } else if (xhr.status === 401) {
        reject(httpError('Sesi berakhir. Silakan masuk lagi.', 401));
      } else {
        reject(httpError(json?.error || json?.detail || `Server error (${xhr.status})`, xhr.status));
      }
    };

    xhr.ontimeout = () => reject(new Error('Upload timeout.'));
    xhr.onerror = () => reject(new Error('Gagal mengirim gambar ke server.'));

    const formData = new FormData();
    formData.append('image', part);

    if (lat !== null && lat !== undefined) formData.append('latitude', String(lat));
    if (lng !== null && lng !== undefined) formData.append('longitude', String(lng));
    if (capturedAt) formData.append('captured_at', capturedAt);
    if (locationName) formData.append('location_name', locationName);

    xhr.send(formData);
  });
}

// Nama jalan/kecamatan dari GPS; kembali ke default bila geocoder lambat/gagal.
export async function resolveLocationName(lat, lng) {
  if (lat == null || lng == null) return DEFAULT_LOCATION_NAME;
  try {
    const places = await withTimeout(Location.reverseGeocodeAsync({ latitude: lat, longitude: lng }), 3000, null);
    const p = places?.[0];
    if (!p) return DEFAULT_LOCATION_NAME;
    const parts = [p.street || p.name, p.district || p.subregion, p.city].filter(Boolean);
    const unique = parts.filter((part, i) => parts.indexOf(part) === i);
    return unique.length ? unique.join(', ') : DEFAULT_LOCATION_NAME;
  } catch (_) {
    return DEFAULT_LOCATION_NAME;
  }
}

export function imageUrlFor(item, host) {
  if (!item?.image_url) return null;
  return item.image_url.startsWith('http') ? item.image_url : `${host}${item.image_url}`;
}

export function osmUrl(lat, lng) {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`;
}

export function formatDate(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// Login token DRF (POST /api/v1/auth/login/) — endpoint yang sama dengan halaman login web.
export function loginRequest(host, username, password, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${host}/api/v1/auth/login/`);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.timeout = timeoutMs;
    xhr.onload = () => {
      let json = null;
      try { json = JSON.parse(xhr.responseText); } catch (_) {}
      if (xhr.status >= 200 && xhr.status < 300 && json?.token) resolve(json);
      else if (xhr.status === 401) reject(new Error(json?.error || 'Username atau kata sandi salah'));
      else reject(new Error(json?.error || `Server error (${xhr.status})`));
    };
    xhr.ontimeout = () => reject(new Error('Server tidak merespons. Periksa koneksi lalu coba lagi.'));
    xhr.onerror = () => reject(new Error('Gagal terhubung ke server. Periksa koneksi internet atau alamat server di Pengaturan.'));
    xhr.send(JSON.stringify({ username, password }));
  });
}

// Pendaftaran akun pengguna biasa (POST /api/v1/auth/register/). Error berisi `fields` per kolom.
export function registerRequest(host, username, password, passwordConfirm, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${host}/api/v1/auth/register/`);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.timeout = timeoutMs;
    xhr.onload = () => {
      let json = null;
      try { json = JSON.parse(xhr.responseText); } catch (_) {}
      if (xhr.status >= 200 && xhr.status < 300 && json?.token) {
        resolve(json);
        return;
      }
      const err = new Error(json?.error || (xhr.status === 404 ? 'Server belum mendukung pendaftaran. Perbarui backend.' : `Server error (${xhr.status})`));
      err.fields = json?.fields || {};
      reject(err);
    };
    xhr.ontimeout = () => reject(new Error('Server tidak merespons. Periksa koneksi lalu coba lagi.'));
    xhr.onerror = () => reject(new Error('Gagal terhubung ke server. Periksa koneksi internet atau alamat server di Pengaturan.'));
    xhr.send(JSON.stringify({ username, password, password_confirm: passwordConfirm }));
  });
}

// Mencabut token di server saat keluar. Gagal (mis. offline) tidak menghalangi logout lokal.
export function logoutRequest(host, timeoutMs = 5000) {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${host}/api/v1/auth/logout/`);
    applyAuth(xhr);
    xhr.timeout = timeoutMs;
    xhr.onloadend = () => resolve();
    xhr.send();
  });
}

// ── Identitas akun (GET /api/v1/auth/me/) — sumber nama, role, dan foto profil ──
export function fetchMe(host) {
  return requestJson(`${host}/api/v1/auth/me/`, 8000);
}

// Unggah foto profil (POST multipart) / hapus (DELETE). Mengembalikan data /me terbaru.
export async function uploadAvatar(host, uri, mimeType = 'image/jpeg') {
  const isPng = /png/i.test(mimeType);
  const part = await filePart(uri, isPng ? 'avatar.png' : 'avatar.jpg', isPng ? 'image/png' : 'image/jpeg');
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${host}/api/v1/auth/me/avatar/`);
    applyAuth(xhr);
    xhr.timeout = 30000;
    xhr.onload = () => {
      let json = null;
      try { json = JSON.parse(xhr.responseText); } catch (_) {}
      if (xhr.status >= 200 && xhr.status < 300 && json) resolve(json);
      else reject(httpError(xhr.status === 401 ? 'Sesi berakhir. Silakan masuk lagi.' : json?.error || `Server error (${xhr.status})`, xhr.status));
    };
    xhr.ontimeout = () => reject(new Error('Upload timeout.'));
    xhr.onerror = () => reject(new Error('Gagal mengirim foto ke server.'));
    const form = new FormData();
    form.append('avatar', part);
    xhr.send(form);
  });
}

export function deleteAvatar(host) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('DELETE', `${host}/api/v1/auth/me/avatar/`);
    applyAuth(xhr);
    xhr.timeout = 10000;
    xhr.onload = () => {
      let json = null;
      try { json = JSON.parse(xhr.responseText); } catch (_) {}
      if (xhr.status >= 200 && xhr.status < 300 && json) resolve(json);
      else reject(httpError(json?.error || `Server error (${xhr.status})`, xhr.status));
    };
    xhr.ontimeout = () => reject(new Error('Koneksi timeout.'));
    xhr.onerror = () => reject(new Error('Gagal terhubung ke server.'));
    xhr.send();
  });
}

export function avatarUrlFor(me, host) {
  if (!me?.avatar_url) return null;
  return me.avatar_url.startsWith('http') ? me.avatar_url : `${host}${me.avatar_url}`;
}

// URL riwayat dengan filter server (semua opsional): q, class_label, date_from, date_to, confidence.
export function historyUrl(host, page, filters = {}) {
  const params = [`page=${page}`];
  Object.entries(filters).forEach(([k, v]) => {
    if (v != null && v !== '' && v !== 'all') params.push(`${k}=${encodeURIComponent(v)}`);
  });
  return `${host}/api/v1/dashboard/history/?${params.join('&')}`;
}

// Tanggal lokal YYYY-MM-DD (untuk filter date_from/date_to)
export function isoDate(d) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Jarak dua koordinat dalam meter (untuk "laporan di sekitar Anda")
export function distanceMeters(a, b) {
  const R = 6371000;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function relativeTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (Number.isNaN(diff)) return '-';
  if (diff < 60) return 'Baru saja';
  if (diff < 3600) return `${Math.floor(diff / 60)} menit lalu`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} jam lalu`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)} hari lalu`;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}
