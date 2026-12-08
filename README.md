# Mehrab (মেহরাব)

Prayer times for all 64 districts of Bangladesh, and the Quran in Arabic with Bangla meaning. A static Astro site with no backend: it works offline and keeps nothing about the user except what is stored on their own device.

## Run it

```
npm install
npm run data     # downloads the Quran text and translation (only needed once; already done)
npm run build    # builds 120 static pages into dist/
npm run verify   # checks every built ayah against the Tanzil source, letter for letter
npm run pron     # regenerates the draft Bangla pronunciation (public/data/pron/)
npm run preview  # serves dist/ at http://localhost:4321
```

Deploy by uploading `dist/` to Netlify, Vercel, Cloudflare Pages or any static host.

## Pages

| URL | What it is |
| --- | --- |
| `/` | Next prayer with live countdown, today's six times, three dates, Sehri/Iftar (large during Ramadan), forbidden times |
| `/timetable/` | Monthly timetable, printable / save as PDF |
| `/quran/` | 114 surahs and 30 paras, search, continue reading |
| `/quran/1/` to `/quran/114/` | One pre-built page per surah |
| `/bookmarks/` | Saved ayahs |
| `/settings/` | Language, numerals, location, method, Asr school, minute and Hijri adjustments, reading options |
| `/about/` | Sources, licences, how times are calculated |

## Where things are

- `src/lib/prayer.js`: calculation (adhan-js, Karachi 18°/18°, Hanafi Asr, Dhuhr +2 and Maghrib +2 min, Sehri = Fajr − 1 min)
- `src/lib/dates.js`: English, Bangla (revised 2019 calendar) and Hijri (Umm al-Qura, default offset −1 day)
- `src/data/districts.js`: 64 districts with Bangla names and coordinates
- `src/data/surah-bn.js`: Bangla surah names and meanings
- `scripts/fetch-data.mjs`: fetches Tanzil Uthmani 1.1 and the QuranEnc Zakaria translation; footnotes go to `public/data/notes/` and load only when opened
- `public/sw.js`: offline cache

## Not done yet (open questions from the draft)

- **Bangla pronunciation (উচ্চারণ):** no free, licensed source exists, so `scripts/pronounce.mjs` generates a draft by rule from the Arabic harakat, in the usual Bangladeshi spelling (বিসমিল্লাহির রাহমানির রাহীম). Readers do not see it until an alem approves it. To review: open `/review/` and turn on review mode (or add `?review=1` to any URL). To publish: add approved surah numbers to `PRONUNCIATION_APPROVED` in `src/config.js` (or `'all'`), then rebuild. Reviewer corrections go in `src/data/pron-fixes.json` as `{"2:255": "corrected text"}` (`"36:0"` for a surah's Bismillah line); then run `npm run pron` and rebuild. If the same mistake shows up in many places, fix the rule in `scripts/pronounce.mjs` instead.
- **IndoPak script:** needs a licensed source; shown as "soon".
- **Launch gates:** compare a full month against the Islamic Foundation table for Dhaka, Chattogram, Sylhet, Rajshahi; have an alem review the Quran pages and surah names; confirm the default Hijri offset (−1).
- **Version 2:** Qibla, Adhan reminders, audio, word-by-word, tafsir, reading goals.
