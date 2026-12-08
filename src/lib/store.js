// Everything the site remembers lives in localStorage on the device. No login, no server.
const KEY = 'mehrab.settings';

export const DEFAULTS = {
  lang: 'bn',            // 'bn' | 'en'
  numerals: 'bn',        // 'bn' | 'en'
  theme: 'light',        // 'light' | 'sepia' | 'dark'
  // Prayer
  place: null,           // { type: 'district', id } | { type: 'gps', lat, lng, near }
  method: 'Karachi',
  madhab: 'hanafi',      // 'hanafi' | 'shafi'
  adjust: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  hijriOffset: -1,       // Bangladesh usually begins the month one day after the Umm al-Qura calendar
  // Quran
  arSize: 30,
  bnSize: 18,
  layers: 'ar-bn',       // 'ar' | 'ar-bn'
};

export function getSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...DEFAULTS, ...s, adjust: { ...DEFAULTS.adjust, ...(s.adjust || {}) } };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(patch) {
  const next = { ...getSettings(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  applyDocumentSettings(next);
  window.dispatchEvent(new CustomEvent('mehrab:settings', { detail: next }));
  return next;
}

// Mirrors the inline script in Base.astro so changes apply without a reload.
export function applyDocumentSettings(s = getSettings()) {
  const d = document.documentElement;
  d.lang = s.lang;
  d.dataset.lang = s.lang;
  d.dataset.theme = s.theme;
  d.dataset.layers = s.layers;
  d.dataset.numerals = s.numerals;
  d.style.setProperty('--ar-size', s.arSize + 'px');
  d.style.setProperty('--bn-size', s.bnSize + 'px');
  convertNumerals();
}

// --- Reading progress and bookmarks ---
export function getJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
export function setJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

// Review mode: reviewers see the draft pronunciation before it is approved (open any page with ?review=1).
export const isReviewMode = () => localStorage.getItem('mehrab.review') === '1';

export const getLastRead = () => getJSON('mehrab.lastRead', null);
export const setLastRead = (v) => setJSON('mehrab.lastRead', { ...v, t: Date.now() });
export const getBookmarks = () => getJSON('mehrab.bookmarks', []);
export const setBookmarks = (v) => setJSON('mehrab.bookmarks', v);

// --- Numerals and language helpers ---
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
export const toBn = (x) => String(x).replace(/[0-9]/g, (d) => BN_DIGITS[d]);
export const toEn = (x) => String(x).replace(/[০-৯]/g, (d) => BN_DIGITS.indexOf(d));
export const num = (x) => (getSettings().numerals === 'en' ? toEn(x) : toBn(x));
export const lang = () => getSettings().lang;
export const t = (bn, en) => (lang() === 'en' ? en : bn);

// Static pages are rendered with Bangla digits inside [data-num]; switch them when English numerals are chosen.
export function convertNumerals(root = document) {
  const conv = getSettings().numerals === 'en' ? toEn : toBn;
  root.querySelectorAll('[data-num]').forEach((el) => { el.textContent = conv(el.textContent); });
}
