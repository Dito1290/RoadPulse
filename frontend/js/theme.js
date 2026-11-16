// Tema RoadPulse: "light" | "dark" | "system". Dimuat di <head> (sinkron) agar tema terpasang
// sebelum halaman digambar (tanpa kedipan putih). Preferensi disimpan di localStorage dan
// TIDAK dihapus saat logout, sehingga tetap berlaku setelah refresh, login ulang, dan buka ulang.
(function () {
    const KEY = 'rp_theme';
    const PREFS = ['light', 'dark', 'system'];
    const media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

    function readPref() {
        try { const v = localStorage.getItem(KEY); return PREFS.includes(v) ? v : 'system'; } catch (_) { return 'system'; }
    }
    function resolve(pref) {
        return pref === 'system' ? (media && media.matches ? 'dark' : 'light') : pref;
    }
    function apply(pref, animate) {
        const root = document.documentElement;
        const theme = resolve(pref);
        const changed = root.dataset.theme !== theme;
        if (animate && changed && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
            root.classList.add('theme-anim');
            clearTimeout(apply.t);
            apply.t = setTimeout(() => root.classList.remove('theme-anim'), 380);
        }
        root.dataset.theme = theme;
        root.dataset.themePref = pref;
        syncSwitches();
        if (changed) document.dispatchEvent(new CustomEvent('rp:theme', { detail: { theme, pref } }));
    }

    // Tombol switcher: <div class="theme-switch" data-theme-switch></div> (tambahkan class "labeled" untuk teks)
    const ICONS = {
        light: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
        dark: '<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
        system: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
    };
    const LABELS = { light: 'Terang', dark: 'Gelap', system: 'Sistem' };

    function buildSwitch(el) {
        if (el.dataset.ready) return;
        el.dataset.ready = '1';
        el.setAttribute('role', 'radiogroup');
        el.setAttribute('aria-label', 'Tema tampilan');
        el.innerHTML = PREFS.map((p) => `<button type="button" role="radio" data-pref="${p}" title="Tema ${LABELS[p]}" aria-label="Tema ${LABELS[p]}">${ICONS[p]}<span class="ts-label">${LABELS[p]}</span></button>`).join('');
        el.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-pref]');
            if (btn) setPref(btn.dataset.pref);
        });
        el.addEventListener('keydown', (e) => {
            if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
            const i = PREFS.indexOf(readPref());
            const next = PREFS[(i + (e.key === 'ArrowRight' ? 1 : PREFS.length - 1)) % PREFS.length];
            setPref(next);
            el.querySelector(`[data-pref="${next}"]`).focus();
        });
    }
    function syncSwitches() {
        const pref = document.documentElement.dataset.themePref || readPref();
        document.querySelectorAll('[data-theme-switch]').forEach((el) => {
            buildSwitch(el);
            el.querySelectorAll('[data-pref]').forEach((b) => {
                const on = b.dataset.pref === pref;
                b.setAttribute('aria-checked', String(on));
                b.tabIndex = on ? 0 : -1;
                if (on) { el.style.setProperty('--ts-x', `${b.offsetLeft - 4}px`); el.style.setProperty('--ts-w', `${b.offsetWidth}px`); }
            });
        });
    }
    function setPref(pref) {
        if (!PREFS.includes(pref)) return;
        try { localStorage.setItem(KEY, pref); } catch (_) {}
        apply(pref, true);
    }

    // Ikuti perubahan tema sistem operasi bila preferensi = system
    if (media) {
        const onChange = () => { if (readPref() === 'system') apply('system', true); };
        if (media.addEventListener) media.addEventListener('change', onChange); else if (media.addListener) media.addListener(onChange);
    }
    // Sinkron antar-tab
    window.addEventListener('storage', (e) => { if (e.key === KEY) apply(readPref(), true); });

    apply(readPref(), false);
    document.addEventListener('DOMContentLoaded', syncSwitches);
    window.addEventListener('load', syncSwitches);   // posisi indikator setelah font dimuat
    window.addEventListener('resize', syncSwitches);

    window.rpTheme = { get: readPref, resolved: () => document.documentElement.dataset.theme, set: setPref, sync: syncSwitches };
})();
