import * as ImagePicker from 'expo-image-picker';

// Pemilih foto bersama (galeri/kamera). Foto dikompres JPEG kualitas 0.7 oleh picker agar upload ringan.

function exifNumber(v) {
  if (typeof v === 'number') return v;
  if (Array.isArray(v)) return v[0] + (v[1] || 0) / 60 + (v[2] || 0) / 3600; // derajat-menit-detik
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

// GPS & waktu asli dari EXIF foto galeri (bila ada). Tanpa EXIF → null, jangan pakai lokasi HP sekarang.
export function exifMeta(exif) {
  if (!exif) return { latitude: null, longitude: null, capturedAt: null };
  let lat = exifNumber(exif.GPSLatitude);
  let lng = exifNumber(exif.GPSLongitude);
  if (lat != null && /S/i.test(exif.GPSLatitudeRef || '')) lat = -Math.abs(lat);
  if (lng != null && /W/i.test(exif.GPSLongitudeRef || '')) lng = -Math.abs(lng);
  const valid = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);
  let capturedAt = null;
  const raw = exif.DateTimeOriginal || exif.DateTime;
  if (typeof raw === 'string') {
    const m = raw.match(/^(\d{4}):(\d{2}):(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
    if (m) {
      const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
      if (!Number.isNaN(d.getTime())) capturedAt = d.toISOString();
    }
  }
  return { latitude: valid ? lat : null, longitude: valid ? lng : null, capturedAt };
}

// Hasil: { uri, width, height, mimeType, exif } atau null bila dibatalkan.
export async function pickFromGallery({ square = false, exif = false } = {}) {
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: square,
    aspect: square ? [1, 1] : undefined,
    quality: 0.7,
    exif,
  });
  if (res.canceled || !res.assets?.length) return null;
  return res.assets[0];
}

export async function takePhoto({ square = false } = {}) {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) throw new Error('Izin kamera ditolak. Aktifkan di pengaturan HP.');
  const res = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    allowsEditing: square,
    aspect: square ? [1, 1] : undefined,
    quality: 0.7,
    cameraType: square ? ImagePicker.CameraType.front : ImagePicker.CameraType.back,
  });
  if (res.canceled || !res.assets?.length) return null;
  return res.assets[0];
}

// Picker sudah mengonversi ke JPEG saat quality < 1, kecuali PNG yang tetap PNG.
export function mimeOf(asset) {
  if (/png/i.test(asset?.mimeType || '') || /\.png$/i.test(asset?.uri || '')) return 'image/png';
  return 'image/jpeg';
}
