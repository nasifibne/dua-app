// Forgiving search text: people spell surah names many ways (ইয়াসিন/ইয়াসীন, yasin/yaseen, baqarah/baqara).
// Both the surah names and the query go through the same folding, then we match by substring.
import { toEn } from './store.js';

export function fold(s) {
  return toEn(String(s))
    .normalize('NFD')
    .toLowerCase()
    .split(/[\s\-‐–—_/,.()]+/)
    .map((w) => w
      // Bangla
      .replace(/ক্ব/g, 'ক').replace(/ত্ব/g, 'ত')
      .replace(/[়্ঃঁ‌‍]/g, '') // nukta, hasanta, visarga, chandrabindu, ZWNJ/ZWJ
      .replace(/ী/g, 'ি').replace(/ূ/g, 'ু').replace(/ণ/g, 'ন').replace(/[শষ]/g, 'স').replace(/ৎ/g, 'ত')
      .replace(/ঈ/g, 'ই').replace(/ঊ/g, 'উ').replace(/^এ/, 'ই').replace(/ে/g, 'ি').replace(/য়/g, 'য').replace(/ড়/g, 'ড').replace(/ঢ়/g, 'ঢ')
      // Latin transliteration
      .replace(/[̀-ͯ'’‘`ʿʾ]/g, '')
      .replace(/q/g, 'k').replace(/ee|ii/g, 'i').replace(/oo|uu|ou/g, 'u').replace(/aa/g, 'a').replace(/dh/g, 'd').replace(/th/g, 't')
      // a final h is often added or dropped (baqarah, বাকারাহ)
      .replace(/(.{3,})[hহ]$/, '$1'))
    .join('');
}
