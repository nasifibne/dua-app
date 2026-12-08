// Build-time helpers for Quran pages.
import meta from '../data/meta.json';
import { SURAH_BN } from '../data/surah-bn.js';

const BN = '০১২৩৪৫৬৭৮৯';
export const bnNum = (x) => String(x).replace(/[0-9]/g, (d) => BN[d]);

export const SURAHS = meta.surahs.map((s) => ({ ...s, bn: SURAH_BN[s.n - 1][0], bnMeaning: SURAH_BN[s.n - 1][1] }));
export const JUZ = meta.juz;
export const SAJDA = meta.sajda;
export const META = meta;

// Para (juz) that contains surah s, ayah a.
export function juzOf(s, a) {
  let j = 1;
  for (const z of JUZ) if (z.s < s || (z.s === s && z.a <= a)) j = z.n;
  return j;
}

// Load one surah's ayahs (Arabic verbatim from Tanzil, Bangla verbatim from QuranEnc).
const files = import.meta.glob('../data/surahs/*.json', { eager: false });
export async function loadSurah(n) {
  const mod = await files[`../data/surahs/${n}.json`]();
  return mod.default;
}
