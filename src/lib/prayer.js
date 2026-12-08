// Prayer time calculation on the device with adhan-js. Defaults follow common practice in Bangladesh.
import { Coordinates, CalculationMethod, PrayerTimes, Madhab } from 'adhan';
import { getSettings, num, t } from './store.js';
import { DISTRICTS } from '../data/districts.js';
import { dhakaParts, TZ } from './dates.js';

export const METHODS = {
  Karachi: ['ইউনিভার্সিটি অব ইসলামিক সায়েন্সেস, করাচি (ফজর ১৮°, এশা ১৮°)', 'University of Islamic Sciences, Karachi (18°, 18°)'],
  MuslimWorldLeague: ['মুসলিম ওয়ার্ল্ড লীগ (১৮°, ১৭°)', 'Muslim World League (18°, 17°)'],
  Egyptian: ['মিশরীয় জেনারেল অথরিটি (১৯.৫°, ১৭.৫°)', 'Egyptian General Authority (19.5°, 17.5°)'],
  UmmAlQura: ['উম্মুল কুরা, মক্কা', 'Umm al-Qura, Makkah'],
  NorthAmerica: ['ইসনা, উত্তর আমেরিকা (১৫°, ১৫°)', 'ISNA, North America (15°, 15°)'],
};

// Safety margins matching how local mosques publish times (to confirm against the Islamic Foundation table).
// adhan's Karachi method already adds +1 min to Dhuhr.
const SAFETY = { dhuhr: 1, maghrib: 2 };
export const SEHRI_MARGIN_MIN = 1; // Sehri ends 1 minute before Fajr begins

export const PRAYERS = [
  { key: 'fajr', bn: 'ফজর', en: 'Fajr' },
  { key: 'sunrise', bn: 'সূর্যোদয়', en: 'Sunrise' },
  { key: 'dhuhr', bn: 'যোহর', en: 'Dhuhr' },
  { key: 'asr', bn: 'আসর', en: 'Asr' },
  { key: 'maghrib', bn: 'মাগরিব', en: 'Maghrib' },
  { key: 'isha', bn: 'এশা', en: 'Isha' },
];
export const prayerName = (key, isFriday = false) => {
  if (key === 'dhuhr' && isFriday) return t('জুমআ', "Jumu'ah");
  const p = PRAYERS.find((x) => x.key === key);
  return t(p.bn, p.en);
};

export function currentPlace(s = getSettings()) {
  if (s.place?.type === 'gps') {
    const near = nearestDistrict(s.place.lat, s.place.lng);
    return { lat: s.place.lat, lng: s.place.lng, label: t(`${near[1]} (আপনার অবস্থান)`, `${near[2]} (your location)`), district: near };
  }
  const d = DISTRICTS.find((x) => x[0] === s.place?.id) || DISTRICTS[0];
  return { lat: d[4], lng: d[5], label: t(d[1], d[2]), district: d };
}

export function nearestDistrict(lat, lng) {
  let best = DISTRICTS[0], bd = Infinity;
  for (const d of DISTRICTS) {
    const dist = (d[4] - lat) ** 2 + ((d[5] - lng) * Math.cos((lat * Math.PI) / 180)) ** 2;
    if (dist < bd) { bd = dist; best = d; }
  }
  return best;
}

function params(s) {
  const p = (CalculationMethod[s.method] || CalculationMethod.Karachi)();
  p.madhab = s.madhab === 'shafi' ? Madhab.Shafi : Madhab.Hanafi;
  const a = s.adjust || {};
  p.adjustments = {
    fajr: +a.fajr || 0,
    sunrise: +a.sunrise || 0,
    dhuhr: (+a.dhuhr || 0) + SAFETY.dhuhr,
    asr: +a.asr || 0,
    maghrib: (+a.maghrib || 0) + SAFETY.maghrib,
    isha: +a.isha || 0,
  };
  return p;
}

// Times for a calendar day (y, m, d as in Dhaka).
export function timesFor({ y, m, d }, place = currentPlace(), s = getSettings()) {
  const pt = new PrayerTimes(new Coordinates(place.lat, place.lng), new Date(y, m - 1, d), params(s));
  const out = {};
  for (const p of PRAYERS) out[p.key] = pt[p.key];
  out.sehri = new Date(pt.fajr.getTime() - SEHRI_MARGIN_MIN * 60000);
  out.iftar = pt.maghrib;
  // Unadjusted sunset for the forbidden-time note
  const raw = new PrayerTimes(new Coordinates(place.lat, place.lng), new Date(y, m - 1, d), (CalculationMethod[s.method] || CalculationMethod.Karachi)());
  out.sunset = new Date(raw.maghrib.getTime() - (raw.maghrib.getTime() % 60000));
  out.solarNoon = new Date(raw.dhuhr.getTime() - 60000); // Karachi adds 1 min to transit
  return out;
}

export function addDays({ y, m, d }, n) {
  const x = new Date(Date.UTC(y, m - 1, d + n));
  return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, d: x.getUTCDate(), wd: x.getUTCDay() };
}

// Which prayer is current and which is next, crossing midnight when needed.
export function prayerState(now = new Date()) {
  const today = dhakaParts(now);
  const tt = timesFor(today);
  const order = PRAYERS.map((p) => p.key);
  let next = order.find((k) => tt[k] > now);
  let nextTime, nextDay = today;
  if (next) nextTime = tt[next];
  else {
    nextDay = addDays(today, 1);
    next = 'fajr';
    nextTime = timesFor(nextDay).fajr;
  }
  // Current prayer = latest one already started (the sunrise→dhuhr gap has none).
  let current = null;
  for (const k of order) if (tt[k] <= now) current = k;
  if (current === 'sunrise') current = null;
  if (!current && now < tt.fajr) current = 'isha'; // after midnight, still Isha time
  return { today, times: tt, next, nextTime, nextDay, current };
}

// "4:56" style time in Dhaka, with a Bangla day-part word (ভোর, সকাল…) or AM/PM.
// Pass the prayer key so each prayer gets its usual word (Maghrib is always সন্ধ্যা, even at 5:14 in winter).
const PERIOD_BY_PRAYER = { fajr: 'ভোর', sehri: 'ভোর', sunrise: 'সকাল', dhuhr: 'দুপুর', asr: 'বিকাল', maghrib: 'সন্ধ্যা', iftar: 'সন্ধ্যা', isha: 'রাত' };
export function fmtTime(date, withPeriod = true, key = null) {
  const parts = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: false, timeZone: TZ }).formatToParts(date);
  const h = +parts.find((p) => p.type === 'hour').value % 24;
  const mm = parts.find((p) => p.type === 'minute').value;
  const h12 = h % 12 || 12;
  const time = num(`${h12}:${mm}`);
  if (!withPeriod) return time;
  const p = getSettings().lang !== 'en' && PERIOD_BY_PRAYER[key] ? PERIOD_BY_PRAYER[key] : period(h, +mm);
  return { time, period: p };
}
function period(h, m) {
  if (getSettings().lang === 'en') return h < 12 ? 'AM' : 'PM';
  const x = h + m / 60;
  if (x >= 4 && x < 6) return 'ভোর';
  if (x >= 6 && x < 11.5) return 'সকাল';
  if (x >= 11.5 && x < 15.5) return 'দুপুর';
  if (x >= 15.5 && x < 17.75) return 'বিকাল';
  if (x >= 17.75 && x < 19) return 'সন্ধ্যা';
  return 'রাত';
}
export const fmtTimeText = (date, key = null) => { const f = fmtTime(date, true, key); return `${f.period} ${f.time}`; };

export function fmtCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  if (getSettings().lang === 'en') return `${h ? `${h} hr ` : ''}${m} min ${num(String(s).padStart(2, '0'))} s left`.replace(/\d+/g, (x) => num(x));
  return `${h ? `${num(h)} ঘণ্টা ` : ''}${num(m)} মিনিট ${num(String(s).padStart(2, '0'))} সেকেন্ড বাকি`;
}
