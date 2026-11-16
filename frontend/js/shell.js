// Kerangka dashboard: routing, header & pills per halaman, sidebar, identitas akun, foto profil, detail laporan.
// Identitas & role SELALU dari GET /auth/me/ (pemilik token). Tidak ada fallback ke "Admin".

const PAGES = {
    ringkasan: { eyebrow: 'Ringkasan', title: 'Pantau Jaringan Jalan Anda', desc: 'Kelola kondisi jalan, deteksi kerusakan, dan pantau laporan infrastruktur di seluruh Bandar Lampung.' },
    deteksi: { eyebrow: 'Deteksi Jalan', title: 'Deteksi Kerusakan Jalan', desc: 'Unggah foto permukaan jalan. AI RoadPulse mengklasifikasikan lubang, retakan, erosi, atau normal lalu menyimpannya sebagai laporan.' },
    peta: { eyebrow: 'Peta', title: 'Peta Kondisi Jalan', desc: 'Sebaran titik laporan ber-GPS di Bandar Lampung. Klik titik untuk melihat detail laporan.' },
    riwayat: { eyebrow: 'Riwayat', title: 'Riwayat Laporan', desc: 'Galeri foto laporan dari lapangan, lengkap dengan hasil klasifikasi AI dan lokasinya.' },
    laporan: { eyebrow: 'Manajemen Laporan', title: 'Manajemen Laporan', desc: 'Cari, saring, tinjau, dan ekspor seluruh laporan kondisi jalan.' },
    pengguna: { eyebrow: 'Pengguna', title: 'Manajemen Pengguna', desc: 'Daftar akun RoadPulse beserta perannya. Halaman ini khusus administrator.' },
    pengaturan: { eyebrow: 'Pengaturan', title: 'Pengaturan Akun', desc: 'Kelola profil, foto profil, hak akses, dan preferensi tampilan Anda.' },
};
const ALIASES = { profil: 'pengaturan' };
const CLASS_PILLS = [
    ['Pothole', 'Lubang', 'pothole'], ['Crack', 'Retakan', 'crack'], ['Surface Erosion', 'Erosi', 'erosion'], ['Normal', 'Normal', 'normal'],
];
const ROLE_TEXT = { admin: 'Administrator', user: 'Pengguna' };
let currentUser = null;
window.rpCounts = null; // diisi dashboard.js dari /dashboard/stats/

// ---------- Routing: #route[/sub][?param=nilai] ----------
function parseHash() {
    const raw = decodeURIComponent(location.hash.replace(/^#/, ''));
    const [path, query = ''] = raw.split('?');
    let [route, sub = ''] = path.split('/');
    route = ALIASES[route] || route;
    if (!PAGES[route]) route = 'ringkasan';
    return { route, sub, params: new URLSearchParams(query) };
}
window.rpRoute = parseHash;

function href(route, sub = '', params = {}) {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return `#${route}${sub ? `/${sub}` : ''}${q ? `?${q}` : ''}`;
}
window.rpHref = href;

function pillsFor({ route, sub, params }) {
    const n = (k) => (window.rpCounts ? window.rpCounts[k] ?? 0 : null);
    const classPills = (r, extra = {}) => [
        { label: 'Semua', href: href(r, '', extra), active: !params.get('class_label'), count: n('total') },
        ...CLASS_PILLS.map(([key, label, cls]) => ({
            label, swatch: cls, href: href(r, '', { ...extra, class_label: key }), active: params.get('class_label') === key, count: n(key),
        })),
    ];
    switch (route) {
        case 'ringkasan':
            return [
                { label: 'Overview', href: '#ringkasan', active: !sub || sub === 'overview' },
                { label: 'Semua Laporan', href: '#laporan', count: n('total') },
                { label: 'Kerusakan Jalan', href: '#ringkasan/kerusakan', active: sub === 'kerusakan' },
                { label: 'Lokasi', href: '#ringkasan/lokasi', active: sub === 'lokasi' },
                { label: 'Aktivitas', href: '#ringkasan/aktivitas', active: sub === 'aktivitas' },
                { label: 'Kualitas Data', href: '#ringkasan/kualitas', active: sub === 'kualitas' },
            ];
        case 'peta': return classPills('peta');
        case 'riwayat': return classPills('riwayat');
        case 'laporan': {
            const keep = Object.fromEntries([...params].filter(([k]) => k !== 'class_label'));
            const low = { ...Object.fromEntries(params) };
            if (low.confidence === 'low') delete low.confidence; else low.confidence = 'low';
            return [
                ...classPills('laporan', keep),
                { label: 'Perlu dicek ulang', href: href('laporan', '', low), active: params.get('confidence') === 'low' },
            ];
        }
        case 'pengguna':
            return [
                { label: 'Semua', href: '#pengguna', active: !params.get('role') },
                { label: 'Administrator', href: '#pengguna?role=admin', active: params.get('role') === 'admin' },
                { label: 'Pengguna', href: '#pengguna?role=user', active: params.get('role') === 'user' },
            ];
        case 'pengaturan':
            return [
                { label: 'Profil', href: '#pengaturan?s=profil', active: !params.get('s') || params.get('s') === 'profil' },
                { label: 'Hak Akses', href: '#pengaturan?s=akses', active: params.get('s') === 'akses' },
                { label: 'Preferensi', href: '#pengaturan?s=preferensi', active: params.get('s') === 'preferensi' },
            ];
        default: return [];
    }
}

function renderPills(state = parseHash()) {
    const nav = document.getElementById('pagePills');
    nav.replaceChildren(...pillsFor(state).map((p) => {
        const a = document.createElement('a');
        a.className = `pill${p.active ? ' active' : ''}`;
        a.href = p.href;
        if (p.active) a.setAttribute('aria-current', 'page');
        if (p.swatch) { const i = document.createElement('i'); i.className = `swatch ${p.swatch}`; a.append(i); }
        a.append(document.createTextNode(p.label));
        if (p.count != null) { const c = document.createElement('span'); c.className = 'count'; c.textContent = Number(p.count).toLocaleString('id-ID'); a.append(c); }
        return a;
    }));
}
window.rpRenderPills = () => renderPills();

function showRoute() {
    const state = parseHash();
    const { route, sub, params } = state;
    const page = PAGES[route];
    document.querySelectorAll('[data-view]').forEach((v) => { v.hidden = v.dataset.view !== route; });
    if (route === 'ringkasan') {
        const want = ['kerusakan', 'lokasi', 'aktivitas', 'kualitas'].includes(sub) ? sub : 'overview';
        document.querySelectorAll('[data-sub]').forEach((v) => { v.hidden = v.dataset.sub !== want; });
    }
    document.querySelectorAll('.sb-nav [data-route]').forEach((a) => {
        const active = a.dataset.route === route;
        a.classList.toggle('active', active);
        if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.getElementById('crumbCurrent').textContent = page.eyebrow;
    document.getElementById('pageTitle').textContent = page.title;
    document.getElementById('pageDesc').textContent = page.desc;
    document.getElementById('createReportBtn').hidden = route === 'deteksi';
    document.title = `${page.eyebrow} - RoadPulse`;
    renderPills(state);
    closeSidebar();
    const section = route === 'pengaturan' && params.get('s') && document.getElementById(`set-${params.get('s')}`);
    if (section && params.get('s') !== 'profil') section.scrollIntoView({ behavior: 'smooth', block: 'center' });
    else window.scrollTo(0, 0);
    window.rpTheme?.sync();   // posisi indikator switcher yang baru terlihat
    document.dispatchEvent(new CustomEvent('rp:route', { detail: state }));
}

// ---------- Sidebar ----------
const sidebar = document.getElementById('sidebar');
const backdrop = document.getElementById('sidebarBackdrop');
const openBtn = document.getElementById('openSidebarBtn');

function openSidebar() { sidebar.classList.add('open'); backdrop.hidden = false; openBtn.setAttribute('aria-expanded', 'true'); window.rpTheme?.sync(); }
function closeSidebar() { sidebar.classList.remove('open'); backdrop.hidden = true; openBtn.setAttribute('aria-expanded', 'false'); }

function setWide(wide) {
    document.getElementById('app').classList.toggle('wide', wide);
    const btn = document.getElementById('collapseBtn');
    btn.setAttribute('aria-label', wide ? 'Perkecil sidebar' : 'Tampilkan label menu');
    btn.title = btn.getAttribute('aria-label');
    document.getElementById('prefSidebar').checked = wide;
    try { localStorage.setItem('rp_sidebar_wide', wide ? '1' : '0'); } catch (_) {}
    document.dispatchEvent(new CustomEvent('rp:layout'));
}

// ---------- Identitas ----------
function initials(name) {
    return (name || '?').replace(/[^A-Za-z0-9 ]/g, '').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
}

function setAvatar(el, name, url) {
    const photo = url ? new URL(url, API_ORIGIN).href : '';
    el.textContent = initials(name);
    el.classList.toggle('has-img', !!photo);
    el.style.backgroundImage = photo ? `url("${photo}")` : '';
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', photo ? `Foto profil ${name}` : `Inisial ${name}`);
}
window.rpSetAvatar = setAvatar;

function renderUser(user) {
    currentUser = user;
    window.rpUser = user;
    const isAdmin = user.role === 'admin';
    const display = user.full_name || user.username;
    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = display; });
    document.querySelectorAll('[data-user-initial]').forEach((el) => setAvatar(el, display, user.avatar_url));
    document.querySelectorAll('[data-user-role-text]').forEach((el) => { el.textContent = ROLE_TEXT[user.role] || user.role; });
    // Badge & menu admin hanya untuk administrator (berasal dari data akun di server)
    document.querySelectorAll('[data-user-badge]').forEach((el) => { el.hidden = !isAdmin; el.textContent = isAdmin ? 'Administrator' : ''; });
    document.querySelectorAll('[data-admin-only]').forEach((el) => { el.hidden = !isAdmin; });
    document.getElementById('adminBox').hidden = !isAdmin;
    document.getElementById('avatarRemoveBtn').hidden = !user.avatar_url;

    const sub = document.getElementById('profileSub');
    sub.hidden = !user.full_name;
    sub.textContent = user.full_name ? `@${user.username}` : '';
    document.getElementById('profileUsername').textContent = user.username;
    document.getElementById('profileEmailRow').hidden = !user.email;
    document.getElementById('profileEmail').textContent = user.email || '';
    document.getElementById('profileRole').textContent = ROLE_TEXT[user.role] || user.role;
    document.getElementById('profileJoined').textContent = user.date_joined
        ? new Date(user.date_joined).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '–';

    const perms = [
        [true, 'Melihat ringkasan, peta, dan riwayat laporan'],
        [true, 'Mengunggah foto dan menjalankan deteksi AI'],
        [true, 'Mencari, menyaring, dan mengekspor laporan (CSV)'],
        [isAdmin, 'Melihat daftar pengguna RoadPulse'],
        [isAdmin, 'Mengelola pengguna & data laporan (Django Admin)'],
    ];
    document.getElementById('permList').replaceChildren(...perms.map(([ok, text]) => {
        const li = document.createElement('li');
        li.className = ok ? 'ok' : 'no';
        li.textContent = text;
        return li;
    }));
    document.dispatchEvent(new CustomEvent('rp:user', { detail: user }));
}

async function loadMe(attempt = 1) {
    let reason = '';
    try {
        const res = await authFetch(`${API_BASE_URL}/auth/me/`);
        if (res.ok) { renderUser(await res.json()); return; }
        reason = res.status === 404
            ? 'Server belum diperbarui (endpoint /auth/me/ belum ada), sehingga role & foto profil belum bisa dibaca.'
            : `Server menolak permintaan data akun (HTTP ${res.status}).`;
        if (res.status >= 500 && attempt < 4) { setTimeout(() => loadMe(attempt + 1), 1500 * attempt); return; }
    } catch (error) {
        // Server belum siap (mis. Django baru menyala): coba lagi beberapa kali
        if (attempt < 4) { setTimeout(() => loadMe(attempt + 1), 1500 * attempt); return; }
        reason = 'Tidak dapat terhubung ke server.';
    }
    console.warn('Identitas akun tidak dapat dimuat:', reason);
    // Nama dari sesi login akun ini sendiri; role TIDAK ditebak (tidak pernah "Admin").
    let name = '';
    try { name = localStorage.getItem('rp_username') || ''; } catch (_) {}
    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = name || 'Akun tidak terbaca'; });
    document.querySelectorAll('[data-user-initial]').forEach((el) => { el.textContent = initials(name); });
    document.querySelectorAll('[data-user-role-text]').forEach((el) => { el.textContent = 'Role tidak terbaca'; });
    document.getElementById('profileRole').textContent = 'Tidak terbaca';
    document.getElementById('profileUsername').textContent = name || '–';
    avatarMessage(reason, true);
}

// ---------- Foto profil ----------
function avatarMessage(text, isError = false) {
    const el = document.getElementById('avatarMsg');
    el.textContent = text;
    el.classList.toggle('err', isError);
}

async function avatarRequest(method, body) {
    const res = await authFetch(`${API_BASE_URL}/auth/me/avatar/`, { method, body });
    let data = {};
    try { data = await res.json(); } catch (_) { /* bukan JSON */ }
    if (!res.ok) throw new Error(data.error || `Gagal (HTTP ${res.status}).`);
    renderUser(data);
}

async function uploadAvatar(file) {
    if (!file) return;
    if (!/^image\/(jpeg|png)$/.test(file.type)) { avatarMessage('Gunakan foto JPEG atau PNG.', true); return; }
    if (file.size > 5 * 1024 * 1024) { avatarMessage('Ukuran foto maksimal 5 MB.', true); return; }
    avatarMessage('Mengunggah foto…');
    const form = new FormData();
    form.append('avatar', file);
    try {
        await avatarRequest('POST', form);
        avatarMessage('Foto profil diperbarui.');
    } catch (error) {
        avatarMessage(error instanceof TypeError ? 'Tidak dapat terhubung ke server.' : error.message, true);
    }
}

async function removeAvatar() {
    if (!window.confirm('Hapus foto profil? Avatar akan kembali ke inisial nama.')) return;
    avatarMessage('Menghapus foto…');
    try {
        await avatarRequest('DELETE');
        avatarMessage('Foto profil dihapus.');
    } catch (error) {
        avatarMessage(error instanceof TypeError ? 'Tidak dapat terhubung ke server.' : error.message, true);
    }
}

async function logout() {
    const token = localStorage.getItem('rp_token');
    if (token) {
        try {
            await fetch(`${API_BASE_URL}/auth/logout/`, { method: 'POST', headers: { Authorization: `Token ${token}` } });
        } catch (_) { /* tetap keluar walaupun server tidak terjangkau */ }
    }
    clearSession();
    window.location.replace('login.html');
}

// ---------- Detail laporan ----------
function osmLink(lat, lon) {
    return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=18/${lat}/${lon}`;
}
function classKey(label) {
    return { Crack: 'crack', Pothole: 'pothole', 'Surface Erosion': 'erosion', Normal: 'normal' }[label] || 'normal';
}
window.rpClassKey = classKey;

function openDetail(record) {
    const dialog = document.getElementById('detailDialog');
    document.getElementById('detailTitle').textContent = classLabel(record.class_label);
    const body = document.getElementById('detailBody');
    body.replaceChildren();
    if (record.image_url) {
        const img = document.createElement('img');
        img.src = new URL(record.image_url, API_BASE_URL).href;
        img.alt = `Foto laporan ${classLabel(record.class_label)}`;
        body.append(img);
    }
    const dl = document.createElement('dl');
    const conf = record.confidence_score;
    const rows = [
        ['Kategori', classLabel(record.class_label)],
        ['Keyakinan model', `${(conf * 100).toFixed(1)}%${conf < LOW_CONFIDENCE ? ' — perlu dicek ulang' : ''}`],
        ['Waktu foto', record.captured_at ? new Date(record.captured_at).toLocaleString('id-ID') : 'Tidak tersedia'],
        ['Waktu analisis', new Date(record.created_at).toLocaleString('id-ID')],
        ['Lokasi', record.location_name || (record.latitude != null ? `${record.latitude.toFixed(6)}, ${record.longitude.toFixed(6)}` : 'Tidak tersedia')],
        ['Status penanganan', 'Belum dicatat sistem'],
        ['ID laporan', `#${record.id}`],
    ];
    for (const [k, v] of rows) {
        const wrap = document.createElement('div');
        const dt = document.createElement('dt'); dt.textContent = k;
        const dd = document.createElement('dd'); dd.textContent = v;
        wrap.append(dt, dd);
        dl.append(wrap);
    }
    body.append(dl);
    const actions = document.createElement('div');
    actions.className = 'detail-actions';
    const addLink = (text, url) => {
        const a = document.createElement('a');
        a.className = 'btn btn-secondary sm'; a.href = url; a.target = '_blank'; a.rel = 'noreferrer'; a.textContent = text;
        actions.append(a);
    };
    if (record.latitude != null && record.longitude != null) addLink('Buka di OpenStreetMap', osmLink(record.latitude, record.longitude));
    if (record.image_url) addLink('Buka foto penuh', new URL(record.image_url, API_BASE_URL).href);
    if (currentUser?.role === 'admin') addLink('Kelola di Django Admin', `${API_ORIGIN}/admin/api/inspectionrecord/${record.id}/change/`);
    if (actions.children.length) body.append(actions);
    dialog.dataset.kind = classKey(record.class_label);
    if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
}

// ---------- Latar bergerak (video jalan / gradien / diam) ----------
const BG_KEY = 'rp_bg';
const BG_MODES = ['video', 'gradient', 'off'];
// Layar besar: video asli 1080p (tajam). HP: salinan ringan 2,4 MB (hemat kuota, tak terlihat bedanya).
const bgSrc = () => (window.matchMedia('(min-width: 900px)').matches ? 'assets/city-traffic-hero.mp4' : 'assets/city-traffic-bg.mp4');
const reducedMotion = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;

function bgPref() {
    try { const v = localStorage.getItem(BG_KEY); if (BG_MODES.includes(v)) return v; } catch (_) {}
    return navigator.connection?.saveData ? 'gradient' : 'video';   // hemat data → tanpa video
}
// startVideo=false saat halaman baru dibuka: video ditunda sampai data dashboard tampil & browser senggang
let bgVideoAllowed = false;
function applyBg() {
    const pref = bgPref();
    const mode = reducedMotion?.matches ? 'off' : pref;
    document.documentElement.dataset.bg = mode;
    document.querySelectorAll('[data-bg]').forEach((b) => {
        if (b.tagName === 'BUTTON') { b.setAttribute('aria-checked', String(b.dataset.bg === pref)); b.classList.toggle('active', b.dataset.bg === pref); }
    });
    const video = document.querySelector('.amb-video');
    if (!video) return;
    if (mode === 'video') {
        if (!bgVideoAllowed) return;
        if (!video.src) {
            video.addEventListener('playing', () => video.classList.add('ready'), { once: true });
            video.src = bgSrc();           // baru diunduh saat mode video aktif
        }
        if (!document.hidden) video.play().catch(() => { document.documentElement.dataset.bg = 'gradient'; });
    } else {
        video.pause();
        if (video.src) { video.removeAttribute('src'); video.load(); video.classList.remove('ready'); }   // bebaskan memori
    }
}
function setBg(mode) {
    try { localStorage.setItem(BG_KEY, mode); } catch (_) {}
    bgVideoAllowed = true;   // pilihan pengguna: langsung terapkan
    applyBg();
}
// Mulai video setelah dashboard siap (event rp:ready dari dashboard.js) lalu menunggu browser senggang
function startBgWhenIdle() {
    if (bgVideoAllowed) return;
    const go = () => { bgVideoAllowed = true; applyBg(); };
    if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 2500 }); else setTimeout(go, 800);
}
document.addEventListener('rp:ready', () => setTimeout(startBgWhenIdle, 400), { once: true });
window.addEventListener('load', () => setTimeout(startBgWhenIdle, 6000), { once: true });   // cadangan bila API lambat
document.addEventListener('visibilitychange', () => {
    const video = document.querySelector('.amb-video');
    if (!video?.src) return;
    if (document.hidden) video.pause(); else if (document.documentElement.dataset.bg === 'video') video.play().catch(() => {});
});
reducedMotion?.addEventListener?.('change', applyBg);

// ---------- Init ----------
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.sb-nav a, .sb-logout').forEach((a) => { a.title = a.textContent.trim(); });
    let wide = false;
    try { wide = localStorage.getItem('rp_sidebar_wide') === '1'; } catch (_) {}
    setWide(wide);
    document.getElementById('collapseBtn').addEventListener('click', () => setWide(!document.getElementById('app').classList.contains('wide')));
    document.getElementById('prefSidebar').addEventListener('change', (e) => setWide(e.target.checked));
    openBtn.addEventListener('click', openSidebar);
    document.getElementById('closeSidebarBtn').addEventListener('click', closeSidebar);
    backdrop.addEventListener('click', closeSidebar);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSidebar(); });
    document.querySelectorAll('[data-logout]').forEach((b) => b.addEventListener('click', logout));
    document.getElementById('apiOrigin').textContent = API_ORIGIN;

    const avatarInput = document.getElementById('avatarInput');
    avatarInput.addEventListener('change', () => { uploadAvatar(avatarInput.files[0]); avatarInput.value = ''; });
    document.querySelector('.avatar-actions label').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); avatarInput.click(); }
    });
    document.getElementById('avatarRemoveBtn').addEventListener('click', removeAvatar);

    const dialog = document.getElementById('detailDialog');
    document.getElementById('detailClose').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });

    document.querySelectorAll('button[data-bg]').forEach((b) => b.addEventListener('click', () => setBg(b.dataset.bg)));
    applyBg();

    window.addEventListener('hashchange', showRoute);
    loadMe();
    showRoute();
});
