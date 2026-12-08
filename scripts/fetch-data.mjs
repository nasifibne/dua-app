// Downloads the Quran data the site is built from. Run once: `npm run data`.
// - Arabic: Tanzil Quran Text, Uthmani v1.1 (CC BY 3.0), kept verbatim.
// - Bangla meaning: Dr. Abu Bakr Muhammad Zakaria, via QuranEnc.com API, kept verbatim.
// - Surah/juz metadata: Tanzil quran-data.js (CC BY 3.0).
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import vm from 'node:vm';

const OUT = new URL('../src/data/', import.meta.url);
const NOTES = new URL('../public/data/notes/', import.meta.url);
const SURAHS = new URL('../src/data/surahs/', import.meta.url);
await mkdir(SURAHS, { recursive: true });
await mkdir(NOTES, { recursive: true });

async function get(url, as = 'text') {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'mehrab-build/1.0' } });
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      return as === 'json' ? r.json() : r.text();
    } catch (e) {
      if (i === 3) throw e;
      await new Promise((res) => setTimeout(res, 1500 * (i + 1)));
    }
  }
}

// 1. Metadata
const metaJs = await get('https://tanzil.net/res/text/metadata/quran-data.js');
const ctx = {};
vm.runInNewContext(metaJs + ';this.Q = QuranData;', ctx);
const Q = ctx.Q;
const surahs = Q.Sura.slice(1, 115).map((s, i) => ({
  n: i + 1, start: s[0], ayahs: s[1], order: s[2], rukus: s[3],
  ar: s[4], tname: s[5], en: s[6], type: s[7] === 'Meccan' ? 'makki' : 'madani',
}));
const juz = Q.Juz.slice(1, 31).map(([s, a], i) => ({ n: i + 1, s, a }));
const sajda = (Q.Sajda || []).slice(1).map(([s, a, t]) => ({ s, a, t }));

// 2. Arabic text
const tz = await get('https://tanzil.net/pub/download/index.php?marks=true&sajdah=true&rub=true&tatweel=true&quranType=uthmani&outType=txt-2&agree=true');
const lines = tz.split(/\r?\n/);
const arabic = {};
let count = 0;
for (const line of lines) {
  const m = /^(\d+)\|(\d+)\|(.*)$/.exec(line);
  if (!m) continue;
  (arabic[m[1]] ??= [])[+m[2] - 1] = m[3];
  count++;
}
const license = lines.filter((l) => l.startsWith('#')).join('\n');
if (count !== 6236) throw new Error(`Expected 6236 ayahs, got ${count}`);
for (const s of surahs) {
  if (arabic[s.n]?.length !== s.ayahs) throw new Error(`Ayah count mismatch in surah ${s.n}`);
}

// 3. Bangla translation, per surah (cached so reruns are cheap)
const CACHE = new URL('../.cache/quranenc/', import.meta.url);
await mkdir(CACHE, { recursive: true });
let translationVersion = '';
for (const s of surahs) {
  const cacheFile = new URL(`${s.n}.json`, CACHE);
  let data;
  if (existsSync(cacheFile)) data = JSON.parse(await readFile(cacheFile, 'utf8'));
  else {
    data = await get(`https://quranenc.com/api/v1/translation/sura/bengali_zakaria/${s.n}`, 'json');
    await writeFile(cacheFile, JSON.stringify(data));
    process.stdout.write(`.${s.n}`);
  }
  const rows = data.result;
  if (rows.length !== s.ayahs) throw new Error(`Translation count mismatch in surah ${s.n}`);
  const notes = {};
  const ayahs = rows.map((r, i) => {
    if (r.footnotes && r.footnotes.trim()) notes[i + 1] = r.footnotes.trim();
    return { a: i + 1, ar: arabic[s.n][i], bn: r.translation.trim(), fn: !!notes[i + 1] };
  });
  await writeFile(new URL(`${s.n}.json`, SURAHS), JSON.stringify(ayahs));
  // Footnotes are long, so they are split into chunks of 10 ayahs, loaded only when opened.
  const chunks = {};
  for (const [a, text] of Object.entries(notes)) (chunks[Math.floor((a - 1) / 10)] ??= {})[a] = text;
  await mkdir(new URL(`${s.n}/`, NOTES), { recursive: true });
  for (const [c, obj] of Object.entries(chunks)) await writeFile(new URL(`${s.n}/${c}.json`, NOTES), JSON.stringify(obj));
}
try {
  const info = await get('https://quranenc.com/api/v1/translations/list/bn', 'json');
  const t = info.translations?.find((x) => x.key === 'bengali_zakaria');
  if (t) translationVersion = `${t.version} (${new Date(t.last_update * 1000).toISOString().slice(0, 10)})`;
} catch {}

await writeFile(new URL('meta.json', OUT), JSON.stringify({ surahs, juz, sajda, tanzilLicense: license, translationVersion, fetched: new Date().toISOString().slice(0, 10) }, null, 1));
console.log(`\nDone: ${count} ayahs, ${surahs.length} surahs, ${juz.length} juz.`);
