# 16-line Quran files

The reader (`web/mushaf.js`) stays hidden while `QURAN` is `'off'` in `web/config.js`.

1. Download from the Quranic Universal Library (free account):
   [16-line layout](https://qul.tarteel.ai/resources/mushaf-layout/indopak-16-lines-layout-taj-company) (sqlite),
   [words](https://qul.tarteel.ai/resources/quran-script/59) (sqlite),
   [font](https://qul.tarteel.ai/resources/font/242) (woff2).
2. `python3 tools/build_quran.py LAYOUT.db WORDS.db FONT.woff2 --compare OTHER.json`
   It checks surahs, ayahs, word order, lines and pages, and writes `web/quran/` only if all of it is right.
3. Run `supabase/migrations/0004_quran_marks.sql`.
4. Set `QURAN: 'staff'` so a hafiz can check the pages, then `'all'` once they are approved.

Never edit the files in `web/quran/` by hand. The app refuses any file whose fingerprint does not match.
