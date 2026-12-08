// English, Bangla (Bongabdo, revised 2019 calendar used in Bangladesh) and Hijri dates.
import { num, t, getSettings } from './store.js';

export const TZ = 'Asia/Dhaka';

// Year/month/day of an instant as seen in Dhaka (UTC+6, no DST).
export function dhakaParts(date = new Date()) {
  const d = new Date(date.getTime() + 6 * 3600 * 1000);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), wd: d.getUTCDay() };
}

const EN_MONTHS_BN = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const monthName = (m) => t(EN_MONTHS_BN[m - 1], EN_MONTHS[m - 1]);
export const weekday = (wd) => t(WEEKDAYS_BN[wd], WEEKDAYS[wd]);

export function englishDate(p) {
  return `${weekday(p.wd)}, ${num(p.d)} ${monthName(p.m)} ${num(p.y)}`;
}

// --- Bangla calendar ---
const BANGLA_MONTHS = ['বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন', 'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র'];
const BANGLA_MONTHS_EN = ['Boishakh', 'Joishtho', 'Asharh', 'Srabon', 'Bhadro', 'Ashwin', 'Kartik', 'Agrahayan', 'Poush', 'Magh', 'Falgun', 'Choitro'];
const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function banglaDate({ y, m, d }) {
  const startYear = m > 4 || (m === 4 && d >= 14) ? y : y - 1; // 1 Boishakh = 14 April
  const day = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(startYear, 3, 14)) / 86400000);
  const lens = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, isLeap(startYear + 1) ? 30 : 29, 30];
  let rest = day, mi = 0;
  while (rest >= lens[mi]) { rest -= lens[mi]; mi++; }
  return { d: rest + 1, m: mi, y: startYear - 593 };
}
export function banglaDateText(p) {
  const b = banglaDate(p);
  return `${num(b.d)} ${t(BANGLA_MONTHS[b.m], BANGLA_MONTHS_EN[b.m])} ${num(b.y)} ${t('বঙ্গাব্দ', '')}`.trim();
}

// --- Hijri ---
const HIJRI_BN = ['মুহাররম', 'সফর', 'রবিউল আউয়াল', 'রবিউস সানি', 'জমাদিউল আউয়াল', 'জমাদিউস সানি', 'রজব', 'শাবান', 'রমজান', 'শাওয়াল', 'জিলকদ', 'জিলহজ'];
const HIJRI_EN = ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Ula', 'Jumada al-Akhirah', 'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', "Dhu al-Qa'dah", 'Dhu al-Hijjah'];

export function hijri({ y, m, d }, offset = getSettings().hijriOffset) {
  const date = new Date(Date.UTC(y, m - 1, d + offset, 12));
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' }).formatToParts(date);
    const g = (k) => parseInt(parts.find((p) => p.type === k)?.value, 10);
    return { d: g('day'), m: g('month'), y: g('year') };
  } catch {
    return null;
  }
}
export function hijriText(p) {
  const h = hijri(p);
  if (!h) return '';
  return `${num(h.d)} ${t(HIJRI_BN[h.m - 1], HIJRI_EN[h.m - 1])} ${num(h.y)} ${t('হিজরি', 'AH')}`;
}
