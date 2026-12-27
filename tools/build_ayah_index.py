"""Builds web/quran/ayahs.json from the para files: for each page, the first ayah
that starts on it and the last ayah on it ("surah:ayah"), and how many ayat each surah has. The app uses
it to turn a surah + ayat into page numbers, and pages into surah + ayat.
Run after build_quran.py:  python3 tools/build_ayah_index.py"""
import json, glob, os
root = os.path.join(os.path.dirname(__file__), '..', 'web', 'quran')
meta = json.load(open(os.path.join(root, 'meta.json')))
pages, counts = {}, [0] * 114
for f in sorted(glob.glob(os.path.join(root, 'para-*.json'))):
    d = json.load(open(f))
    for i, page in enumerate(d['pages']):
        keys = [w[0] for l in page if l.get('t') == 'a' for w in l['w']]
        # first ayah that starts on this page (a page can open with the end of the ayah before)
        starts = [k for k in keys if k.split(':')[2] == '1']
        ay = []
        for k in keys:
            s, a = map(int, k.split(':')[:2])
            if not ay or ay[-1] != (s, a): ay.append((s, a))
            counts[s - 1] = max(counts[s - 1], a)
        if ay:
            first = ':'.join(starts[0].split(':')[:2]) if starts else f'{ay[0][0]}:{ay[0][1]}'
            pages[d['from'] + i] = [first, f'{ay[-1][0]}:{ay[-1][1]}']
first = min(pages)
out = {'from': first, 'pages': [pages.get(p) for p in range(first, max(pages) + 1)], 'counts': counts}
json.dump(out, open(os.path.join(root, 'ayahs.json'), 'w'), separators=(',', ':'))
print('pages', len(out['pages']), 'ayat', sum(counts))
