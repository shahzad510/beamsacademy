# 16-line Quran files

The reader (`web/mushaf.js`) stays hidden while `QURAN` is `'off'` in `web/config.js`.

1. Download from the Quranic Universal Library (free account):
   [16-line layout](https://qul.tarteel.ai/resources/mushaf-layout/indopak-16-lines-layout-taj-company) (sqlite),
   [words](https://qul.tarteel.ai/resources/quran-script/59) (sqlite or json),
   [font](https://qul.tarteel.ai/resources/font/242) (woff2).
2. `pip install fonttools brotli`, then `python3 tools/build_quran.py LAYOUT.db WORDS.db FONT.woff2 --compare OTHER.json`
   The downloads can be given as they are, still zipped. It checks surahs, ayahs, word order, lines and pages, and writes `web/quran/` only if all of it is right.
   Word-by-word tarjama is optional: add `--tarjama FILE.json --tarjama-name "Whose it is" --tarjama-link URL`.
   The file is `{"2:255:1": "meaning"}` with the same word numbers as the words file. Use only text we have permission to publish.
   Without it the tarjama button does not appear.
3. Run `supabase/migrations/0004_quran_marks.sql`.
4. Set `QURAN: 'staff'` so a hafiz can check the pages, then `'all'` once they are approved.

`print_fixes.json` lists the places (printed page:line) where the academy's print ends a line with a
lone waw that the library puts at the start of the next line. Add to it as pages are checked.

Never edit the files in `web/quran/` by hand. The app refuses any file whose fingerprint does not match.
