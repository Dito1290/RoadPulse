// Data dashboard. Semua angka berasal dari API:
//   /dashboard/stats/?days=N, /dashboard/history/ (filter server), /dashboard/map/, /users/ (khusus admin).
const CLASSES = [
    { key: 'Pothole', label: 'Lubang', cls: 'pothole' },
    { key: 'Crack', label: 'Retakan', cls: 'crack' },
    { key: 'Surface Erosion', label: 'Erosi permukaan', cls: 'erosion' },
    { key: 'Normal', label: 'Normal', cls: 'normal' },
];
const CLASS_CSS = Object.fromEntries(CLASSES.map((c) => [c.key, c.cls]));
// Warna grafik & marker selalu dibaca dari token tema (css/tokens.css), bukan hardcode.
function tokens() {
    const cs = getComputedStyle(document.documentElement);
    const v = (n) => cs.getPropertyValue(n).trim();
    return {
        a: v('--chart-a'), b: v('--chart-b'), grid: v('--chart-grid'), text: v('--chart-text'),
        tipBg: v('--tooltip-bg'), tipFg: v('--tooltip-fg'), surface: v('--surface'), empty: v('--gray'),
        cat: { Pothole: v('--c-pothole'), Crack: v('--c-crack'), 'Surface Erosion': v('--c-erosion'), Normal: v('--c-normal') },
    };
}
const catColor = (key) => tokens().cat[key] || tokens().text;
const fmtNum = (n) => Number(n || 0).toLocaleString('id-ID');
const fmtDateTime = (v) => new Date(v).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
const $ = (id) => document.getElementById(id);

let coreStats = null;
let chartStats = null;
let chartMode = 'date';
let trendChart = null;
let distributionChart = null;
let sparkChart = null;
let mapPoints = [];
let inspectionMap = null;
let inspectionMarkers = null;
let mapBounds = null;
let historyPage = 1;
let totalHistoryPages = 1;
let reportPage = 1;
let reportPages = 1;
let reportTotal = 0;
let usersCache = null;

function swatchEl(label) {
    const i = document.createElement('i');
    i.className = `swatch ${CLASS_CSS[label] || ''}`;   // warna dari token CSS → ikut tema
    return i;
}
function setApiStatus(ok) {
    const el = $('apiStatus');
    el.classList.toggle('connected', ok);
    el.classList.toggle('disconnected', !ok);
    el.innerHTML = `<span class="dot"></span> ${ok ? 'API terhubung' : 'API tidak terhubung'}`;
    el.title = ok ? 'API terhubung' : 'API tidak terhubung';
}
async function getJson(path) {
    const res = await authFetch(`${API_BASE_URL}${path}`);
    if (!res.ok) { const err = new Error(`HTTP ${res.status}`); err.status = res.status; throw err; }
    return res.json();
}
function historyQuery(params, page) {
    const q = new URLSearchParams({ page: String(page) });
    ['q', 'class_label', 'date_from', 'date_to', 'confidence'].forEach((k) => { if (params.get(k)) q.set(k, params.get(k)); });
    return `/dashboard/history/?${q}`;
}

// ================= Data inti (statistik + peta) =================
async function loadCore() {
    try {
        const [stats, points] = await Promise.all([
            getJson('/dashboard/stats/?days=14'),
            getJson('/dashboard/map/').catch(() => []),
        ]);
        setApiStatus(true);
        document.body.classList.remove('loading-data');
        coreStats = stats;
        mapPoints = Array.isArray(points) ? points : [];
        const d = stats.class_distribution || {};
        window.rpCounts = { total: stats.total_inspections, ...d };
        window.rpRenderPills?.();
        renderOverview(stats);
        renderKerusakan(stats);
        renderLokasi(stats);
        renderKualitas(stats);
        renderRecentQuick(stats);
        if (Number($('periodSelect').value) === 14) { chartStats = stats; renderChart(); } else loadChart();
        if (inspectionMap || window.rpRoute().route === 'peta') updateInspectionMap();   // peta dibuat saat dibutuhkan saja
    } catch (error) {
        console.error('Dashboard error:', error);
        setApiStatus(false);
        document.body.classList.remove('loading-data');
        $('trendEmpty').textContent = 'Data tidak dapat dimuat. Periksa koneksi ke server lalu muat ulang halaman.';
        $('trendEmpty').hidden = false;
    }
    document.dispatchEvent(new CustomEvent('rp:ready'));
}

// Dipanggil app.js setelah deteksi berhasil
async function loadDashboard() {
    await loadCore();
    routeData(window.rpRoute());
}

// ================= Overview (bento) =================
function deltaInfo(key, isDamage) {
    const w = coreStats?.weekly_change?.[key];
    if (!w) return null;
    const diff = w.current - w.previous;
    if (diff === 0) return { cls: '', icon: '', text: w.current ? 'Stabil vs minggu lalu' : 'Belum ada minggu ini' };
    const up = diff > 0;
    return {
        cls: isDamage ? (up ? 'up' : 'down') : (up ? 'neutral-up' : ''),
        icon: up ? 'i-trend-up' : 'i-trend-down',
        text: `${up ? '+' : ''}${fmtNum(diff)} vs minggu lalu`,
    };
}

function renderOverview(stats) {
    const d = stats.class_distribution || {};
    const total = stats.total_inspections || 0;
    $('totalInspections').textContent = fmtNum(total);
    $('potholeCount').textContent = fmtNum(d.Pothole);
    $('crackCount').textContent = fmtNum(d.Crack);
    $('erosionCount').textContent = fmtNum(d['Surface Erosion']);
    document.querySelectorAll('[data-share]').forEach((el) => {
        const n = d[el.dataset.share] || 0;
        el.textContent = total ? `${((n / total) * 100).toFixed(0)}% dari total` : 'Belum ada laporan';
    });
    document.querySelectorAll('[data-meter]').forEach((el) => {
        el.style.width = total ? `${((d[el.dataset.meter] || 0) / total) * 100}%` : '0';
    });
    document.querySelectorAll('[data-delta]').forEach((el) => {
        const key = el.dataset.delta;
        const info = deltaInfo(key, key !== 'total');
        el.className = `delta ${info?.cls || ''}`;
        el.innerHTML = '';
        if (!info) return;
        if (info.icon) el.insertAdjacentHTML('beforeend', `<svg><use href="#${info.icon}"/></svg>`);
        el.append(document.createTextNode(info.text));
    });

    // Highlight card
    const week = stats.weekly_change?.total?.current;
    $('hlGeo').textContent = stats.geotagged_count != null ? fmtNum(stats.geotagged_count) : '–';
    $('hlConf').textContent = stats.average_confidence != null ? `${(stats.average_confidence * 100).toFixed(0)}%` : '–';
    $('hlWeek').textContent = week != null ? fmtNum(week) : '–';

    // Quick access (ringkas, dari data asli)
    $('qaGeo').textContent = `${fmtNum(stats.geotagged_count)} titik ber-GPS di peta`;
    $('qaLow').textContent = `${fmtNum(stats.low_confidence_count)} laporan keyakinan < 50%`;
    $('qaQuality').textContent = total ? `${Math.round((stats.geotagged_count / total) * 100)}% laporan punya GPS` : 'Belum ada laporan';

    // Sparkline total (14 hari)
    const daily = stats.daily_counts || [];
    const canvas = $('sparkTotal');
    if (typeof Chart !== 'undefined' && canvas && daily.length) {
        const t = tokens();
        sparkChart?.destroy();
        sparkChart = new Chart(canvas, {
            type: 'bar',
            data: { labels: daily.map((x) => x.date), datasets: [{ data: daily.map((x) => x.count), backgroundColor: t.b, hoverBackgroundColor: t.a, borderRadius: 3, borderSkipped: 'bottom', maxBarThickness: 8 }] },
            options: {
                responsive: true, maintainAspectRatio: false, animation: { duration: 500 },
                plugins: { legend: { display: false }, tooltip: { backgroundColor: t.tipBg, titleColor: t.tipFg, bodyColor: t.tipFg, callbacks: { title: (i) => labelDate(daily[i[0].dataIndex].date), label: (c) => ` ${fmtNum(c.raw)} laporan` } } },
                scales: { x: { display: false }, y: { display: false, beginAtZero: true } },
            },
        });
    }
}

function renderRecentQuick(stats) {
    const r = stats.recent_inspections?.[0];
    $('qaRecent').textContent = r ? `${classLabel(r.class_label)} · ${r.location_name || 'lokasi tidak tersedia'}` : 'Belum ada laporan';
    $('qaActivity').textContent = r ? `Terakhir ${fmtDateTime(r.created_at)}` : 'Belum ada aktivitas';
}

// ================= Grafik besar =================
const labelDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

async function loadChart() {
    const days = Number($('periodSelect').value);
    try {
        chartStats = days === 14 && coreStats ? coreStats : await getJson(`/dashboard/stats/?days=${days}`);
        renderChart();
    } catch (error) {
        console.error('Grafik gagal dimuat:', error);
    }
}

function renderChart() {
    const canvas = $('trendChart');
    if (!chartStats || typeof Chart === 'undefined') return;
    const daily = chartStats.daily_counts || [];
    const days = chartStats.period_days || daily.length;
    const total = daily.reduce((a, x) => a + x.count, 0);
    $('trendEmpty').hidden = total > 0;
    $('trendEmpty').textContent = 'Belum ada laporan pada periode ini.';
    canvas.parentElement.style.opacity = total > 0 ? '1' : '.35';
    const legend = $('chartLegend');
    const t = tokens();
    trendChart?.destroy();

    const common = {
        responsive: true, maintainAspectRatio: false,
        animation: { duration: 550, easing: 'easeOutQuart' },
        plugins: { legend: { display: false }, tooltip: { backgroundColor: t.tipBg, titleColor: t.tipFg, bodyColor: t.tipFg, footerColor: t.tipFg, borderColor: t.grid, borderWidth: 1, padding: 10, cornerRadius: 10, titleFont: { family: 'Outfit', weight: '600' }, bodyFont: { family: 'Outfit' }, footerFont: { family: 'Outfit' } } },
        scales: {
            x: { grid: { display: false }, border: { display: false }, ticks: { color: t.text, font: { family: 'Outfit' }, maxRotation: 0, autoSkipPadding: 14 } },
            y: { beginAtZero: true, grid: { color: t.grid }, border: { display: false }, ticks: { precision: 0, color: t.text, font: { family: 'Outfit' } } },
        },
    };

    if (chartMode === 'date') {
        const damaged = daily.map((x) => (x.by_class ? x.count - (x.by_class.Normal || 0) : x.count));
        const normal = daily.map((x) => (x.by_class ? x.by_class.Normal || 0 : 0));
        const sum = (arr) => arr.reduce((a, b) => a + b, 0);
        $('chartSub').textContent = `Laporan rusak vs normal per tanggal · ${days} hari terakhir`;
        legend.innerHTML = '';
        [['Rusak (lubang, retakan, erosi)', t.a, sum(damaged)], ['Normal', t.b, sum(normal)]].forEach(([name, color, v]) => {
            const li = document.createElement('li');
            li.innerHTML = `<i class="swatch" style="background:${color}"></i>${name} <b>${fmtNum(v)}</b>`;
            legend.append(li);
        });
        trendChart = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: daily.map((x) => labelDate(x.date)),
                datasets: [
                    { label: 'Rusak', data: damaged, backgroundColor: t.a, borderRadius: 6, borderSkipped: false, maxBarThickness: 26, stack: 's' },
                    { label: 'Normal', data: normal, backgroundColor: t.b, borderRadius: 6, borderSkipped: false, maxBarThickness: 26, stack: 's' },
                ],
            },
            options: {
                ...common,
                interaction: { mode: 'index', intersect: false },
                plugins: { ...common.plugins, tooltip: { ...common.plugins.tooltip, callbacks: { footer: (items) => `Total: ${fmtNum(items.reduce((a, i) => a + i.raw, 0))}` } } },
                scales: { x: { ...common.scales.x, stacked: true }, y: { ...common.scales.y, stacked: true } },
            },
        });
    } else {
        const totals = CLASSES.map((c) => daily.reduce((a, x) => a + (x.by_class?.[c.key] || 0), 0));
        $('chartSub').textContent = `Jumlah laporan per kategori · ${days} hari terakhir`;
        legend.innerHTML = '';
        CLASSES.forEach((c, i) => {
            const li = document.createElement('li');
            li.innerHTML = `<i class="swatch ${c.cls}"></i>${c.label} <b>${fmtNum(totals[i])}</b>`;
            legend.append(li);
        });
        trendChart = new Chart(canvas, {
            type: 'bar',
            data: { labels: CLASSES.map((c) => c.label), datasets: [{ label: 'Laporan', data: totals, backgroundColor: CLASSES.map((c) => t.cat[c.key]), borderRadius: 10, borderSkipped: 'bottom', maxBarThickness: 72 }] },
            options: { ...common, plugins: { ...common.plugins, tooltip: { ...common.plugins.tooltip, callbacks: { label: (c) => ` ${fmtNum(c.raw)} laporan` } } } },
        });
    }
}

// ================= Kerusakan =================
function renderKerusakan(stats) {
    const d = stats.class_distribution || {};
    const total = stats.total_inspections || 0;
    const values = CLASSES.map((c) => d[c.key] || 0);
    $('donutTotal').textContent = fmtNum(total);
    $('distributionLegend').replaceChildren(...CLASSES.map((c, i) => {
        const li = document.createElement('li');
        const name = document.createElement('span'); name.textContent = c.label;
        const val = document.createElement('b'); val.textContent = fmtNum(values[i]);
        const pct = document.createElement('small'); pct.textContent = total ? `${((values[i] / total) * 100).toFixed(0)}%` : '0%';
        li.append(swatchEl(c.key), name, val, pct);
        return li;
    }));
    $('distributionEmpty').hidden = total > 0;
    // Donut hanya digambar saat sub-halaman Kerusakan terlihat (hemat kerja saat dashboard dibuka)
    const visible = !document.querySelector('[data-sub="kerusakan"]').hidden && !document.getElementById('dashboard-section').hidden;
    if (typeof Chart !== 'undefined' && visible) {
        const t = tokens();
        distributionChart?.destroy();
        distributionChart = new Chart($('distributionChart'), {
            type: 'doughnut',
            data: { labels: CLASSES.map((c) => c.label), datasets: [{ data: total ? values : [1], backgroundColor: total ? CLASSES.map((c) => t.cat[c.key]) : [t.empty], borderColor: t.surface, borderWidth: 3, hoverOffset: 4 }] },
            options: { responsive: true, maintainAspectRatio: false, cutout: '72%', animation: { duration: 600 }, plugins: { legend: { display: false }, tooltip: { backgroundColor: t.tipBg, titleColor: t.tipFg, bodyColor: t.tipFg, enabled: total > 0, callbacks: { label: (c) => ` ${c.label}: ${fmtNum(c.raw)} (${((c.raw / total) * 100).toFixed(1)}%)` } } } },
        });
    }
    $('categoryList').replaceChildren(...CLASSES.map((c, i) => {
        const a = document.createElement('a');
        a.className = 'cat-row';
        a.href = window.rpHref('laporan', '', { class_label: c.key });
        a.innerHTML = `<span class="stat-ic" style="background:color-mix(in srgb, var(--c-${c.cls}) 16%, transparent);color:var(--c-${c.cls})"><svg><use href="#i-${c.cls === 'normal' ? 'road' : c.cls}"/></svg></span>
            <span><strong>${c.label}</strong><div class="meter"><i style="width:${total ? (values[i] / total) * 100 : 0}%;background:var(--c-${c.cls})"></i></div></span>
            <span style="text-align:right"><b>${fmtNum(values[i])}</b><br><small>${total ? ((values[i] / total) * 100).toFixed(0) : 0}%</small></span>
            <svg><use href="#i-chevron"/></svg>`;
        return a;
    }));
}

// ================= Lokasi =================
function renderLokasi(stats) {
    const total = stats.total_inspections || 0;
    const groups = new Map();
    for (const p of mapPoints) {
        const name = (p.location_name || '').trim() || 'Tanpa nama lokasi';
        const g = groups.get(name) || { name, count: 0, by: {} };
        g.count += 1;
        g.by[p.class_label] = (g.by[p.class_label] || 0) + 1;
        groups.set(name, g);
    }
    const top = [...groups.values()].sort((a, b) => b.count - a.count).slice(0, 8);
    const list = $('topLocations');
    if (!top.length) {
        list.innerHTML = '<li class="empty">Belum ada laporan dengan titik GPS.</li>';
    } else {
        list.replaceChildren(...top.map((g) => {
            const li = document.createElement('li');
            const name = document.createElement('div'); name.className = 'loc-name';
            const b = document.createElement('b'); b.textContent = g.name; b.title = g.name;
            const chips = document.createElement('span');
            CLASSES.filter((c) => g.by[c.key]).forEach((c) => {
                const chip = document.createElement('i'); chip.className = 'mini-chip'; chip.style.fontStyle = 'normal';
                chip.append(swatchEl(c.key), document.createTextNode(`${c.label} ${g.by[c.key]}`));
                chips.append(chip);
            });
            name.append(b, chips);
            const count = document.createElement('span'); count.className = 'loc-count'; count.textContent = fmtNum(g.count);
            li.append(name, count);
            return li;
        }));
    }
    const geo = stats.geotagged_count || 0;
    const pct = total ? Math.round((geo / total) * 100) : 0;
    $('coverage').innerHTML = `<div><span class="big">${pct}%</span></div>
        <div class="meter"><i style="width:${pct}%"></i></div>
        <p><b>${fmtNum(geo)}</b> dari ${fmtNum(total)} laporan memiliki koordinat GPS dan tampil di peta.
        ${total - geo ? `${fmtNum(total - geo)} laporan tanpa GPS — aktifkan lokasi saat memotret agar titik tercatat.` : ''}</p>
        <a class="btn btn-secondary sm" href="#peta" style="align-self:flex-start"><svg><use href="#i-map"/></svg>Buka peta</a>`;
}

// ================= Kualitas data =================
function renderKualitas(stats) {
    const total = stats.total_inspections || 0;
    const geo = stats.geotagged_count || 0;
    $('geoCount').textContent = `${fmtNum(geo)} / ${fmtNum(total)}`;
    $('geoMeter').style.width = total ? `${(geo / total) * 100}%` : '0';
    const avg = stats.average_confidence;
    $('avgConfidence').textContent = avg != null ? `${(avg * 100).toFixed(1)}%` : '–';
    $('confMeter').style.width = avg != null ? `${avg * 100}%` : '0';
    $('lowConfCount').textContent = fmtNum(stats.low_confidence_count);
}

// ================= Aktivitas =================
async function loadActivity() {
    const list = $('recentActivity');
    try {
        const data = await getJson('/dashboard/history/?page=1');
        if (!data.results.length) { list.innerHTML = '<li class="empty">Belum ada laporan. Mulai dari menu Deteksi Jalan.</li>'; return; }
        list.replaceChildren(...data.results.map((r) => {
            const li = document.createElement('li');
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.setAttribute('aria-label', `Detail laporan ${classLabel(r.class_label)}`);
            const thumb = r.image_url ? Object.assign(document.createElement('img'), { src: new URL(r.image_url, API_BASE_URL).href, alt: '', loading: 'lazy' }) : document.createElement('span');
            thumb.className = 'act-thumb';
            const main = document.createElement('div'); main.className = 'act-main';
            const title = document.createElement('strong');
            title.append(swatchEl(r.class_label), document.createTextNode(classLabel(r.class_label)));
            const loc = document.createElement('span');
            loc.textContent = r.location_name || (r.latitude != null ? `${r.latitude.toFixed(5)}, ${r.longitude.toFixed(5)}` : 'Lokasi tidak tersedia');
            main.append(title, loc);
            const side = document.createElement('div'); side.className = 'act-side';
            const conf = document.createElement('b');
            conf.textContent = `${(r.confidence_score * 100).toFixed(0)}%`;
            if (r.confidence_score < LOW_CONFIDENCE) conf.classList.add('low');
            side.append(conf, document.createTextNode(fmtDateTime(r.created_at)));
            btn.append(thumb, main, side);
            btn.addEventListener('click', () => openDetail(r));
            li.append(btn);
            return li;
        }));
    } catch (error) {
        list.innerHTML = '<li class="empty">Aktivitas tidak dapat dimuat. Periksa koneksi ke server.</li>';
    }
}

// ================= Peta =================
function updateInspectionMap(keepView = false) {
    const mapStatus = $('mapStatus');
    const mapElement = $('inspectionMap');
    if (typeof L === 'undefined' || !mapElement) { mapStatus.textContent = 'Peta tidak dapat dimuat. Periksa koneksi internet.'; return; }
    if (!inspectionMap) {
        inspectionMap = L.map(mapElement).setView([-5.429, 105.262], 12);
        inspectionMarkers = L.featureGroup().addTo(inspectionMap);
        // OSM menolak (403 "Access blocked") request tile tanpa Referer. Server mengirim
        // Referrer-Policy: same-origin, jadi izinkan domain (tanpa path) khusus untuk tile.
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19, referrerPolicy: 'strict-origin-when-cross-origin', attribution: '&copy; OpenStreetMap contributors',
        }).addTo(inspectionMap);
    }
    const filter = window.rpRoute().route === 'peta' ? window.rpRoute().params.get('class_label') : null;
    inspectionMarkers.clearLayers();
    const t = tokens();
    const valid = mapPoints.filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude) && (!filter || p.class_label === filter));
    for (const point of valid) {
        const popup = document.createElement('div');
        popup.className = 'map-popup';
        const title = document.createElement('strong'); title.textContent = classLabel(point.class_label);
        const location = document.createElement('span'); location.textContent = point.location_name || `${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}`;
        const captured = document.createElement('span');
        captured.textContent = point.captured_at ? `Foto: ${new Date(point.captured_at).toLocaleString('id-ID')}` : `Analisis: ${new Date(point.created_at).toLocaleString('id-ID')}`;
        const detail = document.createElement('button'); detail.type = 'button'; detail.textContent = 'Lihat detail';
        detail.addEventListener('click', () => openDetail(point));
        const link = document.createElement('a');
        link.href = `https://www.openstreetmap.org/?mlat=${point.latitude}&mlon=${point.longitude}#map=18/${point.latitude}/${point.longitude}`;
        link.target = '_blank'; link.rel = 'noreferrer'; link.textContent = 'Buka peta';
        popup.append(title, location, captured, detail, link);
        L.circleMarker([point.latitude, point.longitude], { radius: 9, color: t.surface, weight: 2.5, fillColor: t.cat[point.class_label] || t.text, fillOpacity: 0.95 })
            .bindPopup(popup).addTo(inspectionMarkers);
    }
    mapStatus.textContent = valid.length
        ? `${fmtNum(valid.length)} titik ${filter ? classLabel(filter).toLowerCase() : 'laporan'} ber-GPS ditampilkan.`
        : (filter ? 'Belum ada titik ber-GPS untuk kategori ini.' : 'Belum ada foto dengan data GPS. Aktifkan lokasi saat mengambil atau mengunggah foto.');
    mapBounds = valid.length ? valid.map((p) => [p.latitude, p.longitude]) : null;
    if (!keepView) fitMap();
}
function fitMap() {
    if (!inspectionMap) return;
    inspectionMap.invalidateSize();
    if (mapBounds) inspectionMap.fitBounds(mapBounds, { maxZoom: 15, padding: [24, 24] });
    else inspectionMap.setView([-5.429, 105.262], 12);
}

// ================= Riwayat (galeri) =================
async function loadGallery(page = 1) {
    const { params } = window.rpRoute();
    const gallery = $('historyGallery');
    try {
        const data = await getJson(historyQuery(params, page));
        historyPage = data.page; totalHistoryPages = data.total_pages;
        const f = params.get('class_label');
        $('historySummary').textContent = `${fmtNum(data.total_records)} laporan${f ? ` kategori ${classLabel(f).toLowerCase()}` : ''}`;
        $('historyPageLabel').textContent = `Halaman ${historyPage} dari ${totalHistoryPages}`;
        $('historyPrevious').disabled = historyPage <= 1;
        $('historyNext').disabled = historyPage >= totalHistoryPages;
        if (!data.results.length) { gallery.innerHTML = '<div class="empty">Belum ada laporan untuk kategori ini.</div>'; return; }
        gallery.replaceChildren(...data.results.map((r) => {
            const card = document.createElement('button');
            card.type = 'button'; card.className = 'g-card';
            card.setAttribute('aria-label', `Detail laporan ${classLabel(r.class_label)} #${r.id}`);
            const img = document.createElement('div'); img.className = 'g-img';
            if (r.image_url) img.append(Object.assign(document.createElement('img'), { src: new URL(r.image_url, API_BASE_URL).href, alt: '', loading: 'lazy' }));
            const badge = document.createElement('span'); badge.className = 'g-badge';
            badge.append(swatchEl(r.class_label), document.createTextNode(classLabel(r.class_label)));
            const conf = document.createElement('span');
            conf.className = `g-conf${r.confidence_score < LOW_CONFIDENCE ? ' low' : ''}`;
            conf.textContent = `${(r.confidence_score * 100).toFixed(0)}%`;
            conf.title = r.confidence_score < LOW_CONFIDENCE ? 'Keyakinan di bawah 50%: perlu dicek ulang' : 'Keyakinan model AI';
            img.append(badge, conf);
            const body = document.createElement('div'); body.className = 'g-body';
            const loc = document.createElement('b'); loc.textContent = r.location_name || 'Lokasi tidak tersedia';
            const time = document.createElement('span'); time.textContent = fmtDateTime(r.created_at);
            body.append(loc, time);
            card.append(img, body);
            card.addEventListener('click', () => openDetail(r));
            return card;
        }));
    } catch (error) {
        $('historySummary').textContent = 'Riwayat tidak dapat dimuat. Periksa koneksi ke server.';
        gallery.innerHTML = '<div class="empty">Data belum tersedia.</div>';
    }
}

// ================= Manajemen laporan (tabel) =================
function syncReportForm(params) {
    $('fQuery').value = params.get('q') || '';
    $('fFrom').value = params.get('date_from') || '';
    $('fTo').value = params.get('date_to') || '';
    $('fConfidence').value = params.get('confidence') || '';
}
function formToHash() {
    const { params } = window.rpRoute();
    const next = {
        class_label: params.get('class_label') || '',
        q: $('fQuery').value.trim(),
        date_from: $('fFrom').value,
        date_to: $('fTo').value,
        confidence: $('fConfidence').value,
    };
    location.hash = window.rpHref('laporan', '', next);
}

async function loadReports(page = 1) {
    const { params } = window.rpRoute();
    syncReportForm(params);
    const body = $('historyTableBody');
    try {
        const data = await getJson(historyQuery(params, page));
        reportPage = data.page; reportPages = data.total_pages; reportTotal = data.total_records;
        const active = ['q', 'class_label', 'date_from', 'date_to', 'confidence'].filter((k) => params.get(k)).length;
        $('reportSummary').textContent = `${fmtNum(data.total_records)} laporan${active ? ' cocok dengan filter' : ' tersimpan'}`;
        $('reportPage').textContent = `Halaman ${reportPage} dari ${reportPages}`;
        $('reportPrev').disabled = reportPage <= 1;
        $('reportNext').disabled = reportPage >= reportPages;
        $('downloadReportBtn').disabled = data.total_records === 0;
        body.replaceChildren();
        if (!data.results.length) {
            const td = body.insertRow().insertCell(); td.colSpan = 7;
            td.textContent = active ? 'Tidak ada laporan yang cocok dengan filter.' : 'Belum ada laporan.';
            return;
        }
        const isAdmin = window.rpUser?.role === 'admin';
        for (const r of data.results) {
            const row = body.insertRow();
            const cell = (label) => { const c = row.insertCell(); c.dataset.label = label; return c; };
            cell('ID').textContent = `#${r.id}`;
            const photo = cell('Foto');
            if (r.image_url) photo.append(Object.assign(document.createElement('img'), { className: 'thumb', src: new URL(r.image_url, API_BASE_URL).href, alt: '', loading: 'lazy' }));
            else photo.textContent = '-';
            const cls = cell('Kategori'); const pill = document.createElement('span'); pill.className = 'class-pill';
            pill.append(swatchEl(r.class_label), document.createTextNode(classLabel(r.class_label))); cls.append(pill);
            const conf = cell('Keyakinan'); conf.textContent = `${(r.confidence_score * 100).toFixed(1)}%`;
            if (r.confidence_score < LOW_CONFIDENCE) { conf.classList.add('low-confidence'); conf.title = 'Perlu dicek ulang'; }
            cell('Lokasi').textContent = r.location_name || (r.latitude != null ? `${r.latitude.toFixed(5)}, ${r.longitude.toFixed(5)}` : 'Tidak tersedia');
            cell('Waktu').textContent = fmtDateTime(r.created_at);
            const act = cell('Aksi'); const wrap = document.createElement('div'); wrap.className = 'actions';
            const detail = document.createElement('button'); detail.type = 'button'; detail.className = 'btn btn-secondary sm'; detail.textContent = 'Detail';
            detail.addEventListener('click', () => openDetail(r));
            wrap.append(detail);
            if (isAdmin) {
                const edit = document.createElement('a'); edit.className = 'btn btn-secondary sm'; edit.textContent = 'Kelola';
                edit.href = `${API_ORIGIN}/admin/api/inspectionrecord/${r.id}/change/`; edit.target = '_blank'; edit.rel = 'noreferrer';
                edit.title = 'Ubah atau hapus di Django Admin';
                wrap.append(edit);
            }
            act.append(wrap);
        }
    } catch (error) {
        $('reportSummary').textContent = error.status === 400 ? 'Format tanggal tidak valid.' : 'Laporan tidak dapat dimuat. Periksa koneksi ke server.';
        body.innerHTML = '<tr><td colspan="7">Data belum tersedia.</td></tr>';
    }
}

async function downloadReport() {
    const button = $('downloadReportBtn');
    button.disabled = true;
    const { params } = window.rpRoute();
    try {
        const first = await getJson(historyQuery(params, 1));
        const records = [...first.results];
        for (let page = 2; page <= first.total_pages; page += 1) records.push(...(await getJson(historyQuery(params, page))).results);
        const columns = ['id', 'kelas', 'confidence', 'waktu_foto', 'waktu_analisis', 'lokasi_jalan', 'latitude', 'longitude', 'image_url'];
        const csv = [columns, ...records.map((r) => [r.id, r.class_label, r.confidence_score, r.captured_at ?? '', r.created_at, r.location_name ?? '', r.latitude ?? '', r.longitude ?? '', r.image_url ?? ''])]
            .map((row) => row.map(csvValue).join(',')).join('\r\n');
        const url = URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }));
        const anchor = Object.assign(document.createElement('a'), { href: url, download: 'roadpulse-laporan.csv' });
        anchor.click();
        URL.revokeObjectURL(url);
    } catch (error) {
        $('reportSummary').textContent = 'Gagal mengunduh CSV. Coba lagi.';
    } finally {
        button.disabled = reportTotal === 0;
    }
}
function csvValue(value) { return `"${String(value).replaceAll('"', '""')}"`; }

// ================= Pengguna (khusus admin; diperiksa server) =================
async function loadUsers() {
    const { params } = window.rpRoute();
    const card = $('usersCard');
    const denied = $('usersDenied');
    try {
        if (!usersCache) usersCache = await getJson('/users/');
        card.hidden = false; denied.hidden = true;
        const role = params.get('role');
        const rows = role ? usersCache.filter((u) => u.role === role) : usersCache;
        const admins = usersCache.filter((u) => u.role === 'admin').length;
        $('usersSub').textContent = `${fmtNum(usersCache.length)} akun · ${fmtNum(admins)} administrator`;
        const body = $('usersBody');
        body.replaceChildren();
        if (!rows.length) { const td = body.insertRow().insertCell(); td.colSpan = 6; td.textContent = 'Tidak ada akun pada filter ini.'; return; }
        for (const u of rows) {
            const row = body.insertRow();
            const cell = (label) => { const c = row.insertCell(); c.dataset.label = label; return c; };
            const who = cell('Pengguna'); const box = document.createElement('div'); box.className = 'user-cell';
            const av = document.createElement('span'); av.className = 'avatar'; window.rpSetAvatar(av, u.full_name || u.username, u.avatar_url);
            const names = document.createElement('div');
            const b = document.createElement('b'); b.textContent = u.full_name || u.username;
            const s = document.createElement('small'); s.textContent = `@${u.username}`;
            names.append(b, s); box.append(av, names); who.append(box);
            const roleCell = cell('Role'); const badge = document.createElement('span');
            badge.className = `role-badge${u.role === 'admin' ? '' : ' user'}`; badge.textContent = u.role === 'admin' ? 'Administrator' : 'Pengguna';
            roleCell.append(badge);
            cell('Email').textContent = u.email || '–';
            cell('Terdaftar').textContent = new Date(u.date_joined).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
            const st = cell('Status'); const dot = document.createElement('span');
            dot.className = `status-dot${u.is_active ? '' : ' off'}`; dot.textContent = u.is_active ? 'Aktif' : 'Nonaktif'; st.append(dot);
            const act = cell('Aksi'); const a = document.createElement('a');
            a.className = 'btn btn-secondary sm'; a.textContent = 'Kelola'; a.target = '_blank'; a.rel = 'noreferrer';
            a.href = `${API_ORIGIN}/admin/auth/user/${u.id}/change/`;
            act.append(a);
        }
    } catch (error) {
        if (error.status === 403) { card.hidden = true; denied.hidden = false; return; }
        $('usersSub').textContent = 'Daftar pengguna tidak dapat dimuat.';
    }
}

// ================= Router data =================
function routeData({ route, sub }) {
    if (route === 'ringkasan' && sub === 'aktivitas') loadActivity();
    if (route === 'ringkasan' && sub === 'kerusakan' && coreStats) renderKerusakan(coreStats);
    if (route === 'peta') { updateInspectionMap(); setTimeout(fitMap, 0); }
    if (route === 'riwayat') loadGallery(1);
    if (route === 'laporan') loadReports(1);
    if (route === 'pengguna') loadUsers();
}

document.addEventListener('DOMContentLoaded', () => {
    $('historyPrevious').addEventListener('click', () => historyPage > 1 && loadGallery(historyPage - 1));
    $('historyNext').addEventListener('click', () => historyPage < totalHistoryPages && loadGallery(historyPage + 1));
    $('reportPrev').addEventListener('click', () => reportPage > 1 && loadReports(reportPage - 1));
    $('reportNext').addEventListener('click', () => reportPage < reportPages && loadReports(reportPage + 1));
    $('downloadReportBtn').addEventListener('click', downloadReport);
    let searchTimer = null;
    $('fQuery').addEventListener('input', () => { clearTimeout(searchTimer); searchTimer = setTimeout(formToHash, 400); });
    ['fFrom', 'fTo', 'fConfidence'].forEach((id) => $(id).addEventListener('change', formToHash));
    $('reportFilters').addEventListener('submit', (e) => { e.preventDefault(); formToHash(); });
    $('fReset').addEventListener('click', (e) => { e.preventDefault(); location.hash = '#laporan'; });
    document.querySelectorAll('[data-chart-mode]').forEach((b) => b.addEventListener('click', () => {
        chartMode = b.dataset.chartMode;
        document.querySelectorAll('[data-chart-mode]').forEach((x) => { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', String(x === b)); });
        renderChart();
    }));
    $('periodSelect').addEventListener('change', loadChart);
    document.addEventListener('rp:route', (e) => routeData(e.detail));
    document.addEventListener('rp:user', () => { if (window.rpRoute().route === 'laporan') loadReports(reportPage); });
    document.addEventListener('rp:theme', () => {
        if (!coreStats) return;
        renderOverview(coreStats);
        renderKerusakan(coreStats);
        renderChart();
        if (inspectionMap) updateInspectionMap(true);   // pertahankan zoom/posisi peta
    });
    document.addEventListener('rp:layout', () => setTimeout(() => { inspectionMap?.invalidateSize(); trendChart?.resize(); }, 220));
    loadCore();
    routeData(window.rpRoute());
});
