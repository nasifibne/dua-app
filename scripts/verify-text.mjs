// After `npm run build`: checks that the Arabic on every built surah page matches the Tanzil source
// exactly (6,236 ayahs), so no letter or mark was lost or changed on the way. Run: `npm run verify`.
import { readFile } from 'node:fs/promises';

const decode = (s) => s.replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
let total = 0, bad = 0;
for (let n = 1; n <= 114; n++) {
  const src = JSON.parse(await readFile(new URL(`../src/data/surahs/${n}.json`, import.meta.url), 'utf8'));
  const html = await readFile(new URL(`../dist/quran/${n}/index.html`, import.meta.url), 'utf8');
  const bism = /<p class="bismillah[^>]*>([^<]*)<\/p>/.exec(html)?.[1];
  const ayahs = [...html.matchAll(/<p class="ar[^>]*>([^<]*)<span class="end/g)].map((m) => decode(m[1]));
  if (ayahs.length !== src.length) { console.error(`Surah ${n}: ${ayahs.length} ayahs on page, ${src.length} in source`); bad++; continue; }
  src.forEach((x, i) => {
    total++;
    const shown = i === 0 && bism ? `${decode(bism)} ${ayahs[0]}` : ayahs[i];
    if (shown !== x.ar) { bad++; console.error(`Mismatch ${n}:${i + 1}`); }
  });
}
console.log(`${total} ayahs checked, ${bad} problems.`);
if (total !== 6236 || bad) process.exit(1);
