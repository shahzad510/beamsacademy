#!/usr/bin/env python3
"""Turn the QUL downloads into the files the app reads, checking them on the way.

  python3 tools/build_quran.py LAYOUT.db WORDS.db FONT.woff2 [--compare OTHER.json]

LAYOUT.db  Indopak 16 lines layout (Taj company), sqlite, CC BY 4.0
WORDS.db   Indopak Nastaleeq script, word by word, sqlite
FONT       Indopak Nastaleeq font
OTHER      a second copy of the text, {"1:1": "..."}; every ayah that differs is listed

Nothing is written unless every check passes. The Quran text is copied as it is.
"""
import argparse, hashlib, json, pathlib, re, shutil, sqlite3, sys, unicodedata

AYAHS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]
PARA_STARTS = ["1:1","2:142","2:253","3:93","4:24","4:148","5:82","6:111","7:88","8:41","9:93","11:6","12:53","15:1","17:1","18:75","21:1","23:1","25:21","27:56","29:46","33:31","36:28","39:32","41:47","46:1","51:31","58:1","67:1","78:1"]
PAGES, LINES = 548, 16

def rows(db, table):
    c = sqlite3.connect(f"file:{db}?mode=ro", uri=True); c.row_factory = sqlite3.Row
    return [dict(r) for r in c.execute(f"select * from {table}")]

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("layout"); ap.add_argument("words"); ap.add_argument("font")
    ap.add_argument("--compare"); ap.add_argument("--out", default=str(pathlib.Path(__file__).parent.parent / "web" / "quran"))
    a = ap.parse_args(); bad = []

    words = {}
    for r in rows(a.words, "words"):
        i = r.get("word_index", r.get("id")); s, y = int(r["surah"]), int(r["ayah"])
        loc = r.get("location") or r.get("word_key") or ""
        n = int(r["word"]) if r.get("word") is not None else int(loc.split(":")[2])
        words[int(i)] = (s, y, n, r["text"])

    # 1. every surah, ayah and word number, in order
    want = [(s + 1, y + 1) for s, n in enumerate(AYAHS) for y in range(n)]; seen = []; last = None
    for i in sorted(words):
        s, y, n, t = words[i]
        if not t.strip(): bad.append(f"word {i} is empty")
        if (s, y) != last:
            seen.append((s, y)); last = (s, y); exp = 1
        if n != exp: bad.append(f"{s}:{y} word number {n}, expected {exp}")
        exp = n + 1
    if seen != want: bad.append(f"ayahs are not the full 1:1 to 114:6 in order (got {len(seen)}, need {len(want)})")

    # 2. every page has its lines, and every word is on exactly one line, in order
    lines = {}
    for r in rows(a.layout, "pages"): lines.setdefault(int(r["page_number"]), []).append(r)
    if sorted(lines) != list(range(1, PAGES + 1)): bad.append(f"pages are not 1 to {PAGES}")
    placed, out, headers = [], {}, []
    for p in sorted(lines):
        ls = sorted(lines[p], key=lambda r: int(r["line_number"])); page = []
        nums = [int(r["line_number"]) for r in ls]
        if len(set(nums)) != len(nums) or max(nums) > LINES: bad.append(f"page {p}: line numbers {nums}")
        if 2 < p < PAGES and nums != list(range(1, LINES + 1)): bad.append(f"page {p}: {len(nums)} lines, expected {LINES}")
        for r in ls:
            k = r["line_type"]
            if k == "surah_name": headers.append(int(r["surah_number"])); page.append({"t": "s", "s": int(r["surah_number"])})
            elif k == "basmallah": page.append({"t": "b"})
            elif k == "ayah":
                ids = range(int(r["first_word_id"]), int(r["last_word_id"]) + 1); placed += ids; ws = []
                for i in ids:
                    if i not in words: bad.append(f"page {p}: word {i} is missing from the words file"); continue
                    s, y, n, t = words[i]
                    letters = any(unicodedata.category(c) == "Lo" for c in t)   # ayah-end signs have none
                    ws.append([f"{s}:{y}:{n}", t] + ([] if letters else [1]))
                page.append({"t": "a", "c": int(bool(int(r["is_centered"] or 0))), "w": ws})
            else: bad.append(f"page {p}: unknown line type {k}")
        out[p] = page
    if placed != sorted(words): bad.append(f"words on the pages ({len(placed)}) are not exactly the words in the text ({len(words)}), in order")
    if headers != list(range(1, 115)): bad.append("surah headings are not 1 to 114 in order")

    # 3. against a second copy
    if a.compare:
        other = json.loads(pathlib.Path(a.compare).read_text(encoding="utf8")); mine = {}
        for i in sorted(words): s, y, n, t = words[i]; mine.setdefault(f"{s}:{y}", []).append(t)
        sq = lambda t: re.sub(r"\s+", "", t)
        diff = [k for k in mine if sq("".join(mine[k])) != sq(other.get(k, ""))]
        print(f"second copy: {len(mine) - len(diff)} ayahs the same, {len(diff)} different")
        for k in diff: print("  differs", k)

    if bad:
        print(f"\nSTOPPED, nothing written. {len(bad)} problems:"); [print(" -", b) for b in bad[:40]]; sys.exit(1)

    page_of = {}
    for p, pg in out.items():
        for l in pg:
            for w in l.get("w", []): page_of.setdefault(w[0].rsplit(":", 1)[0], p)
    para = [page_of[k] for k in PARA_STARTS]
    surah = [next(p for p in out if any(l["t"] == "s" and l["s"] == s for l in out[p])) for s in range(1, 115)]
    dst = pathlib.Path(a.out); dst.mkdir(parents=True, exist_ok=True); sha = []
    for i in range(30):
        # a page shared by two paras lives in the file of the earlier one
        lo = 1 if i == 0 else para[i] + (1 if page_first(out, para[i]) != PARA_STARTS[i] else 0)
        hi = PAGES if i == 29 else para[i + 1] - (1 if page_first(out, para[i + 1]) == PARA_STARTS[i + 1] else 0)
        body = json.dumps({"from": lo, "pages": [out[p] for p in range(lo, hi + 1)]}, ensure_ascii=False, separators=(",", ":")).encode()
        (dst / f"para-{i+1:02}.json").write_bytes(body); sha.append({"from": lo, "to": hi, "sha": hashlib.sha256(body).hexdigest()})
    shutil.copy(a.font, dst / "indopak.woff2")
    (dst / "meta.json").write_text(json.dumps({"pages": PAGES, "para": para, "surah": surah, "files": sha}, separators=(",", ":")))
    print(f"OK: 114 surahs, {len(seen)} ayahs, {len(words)} words, {PAGES} pages written to {dst}")

def page_first(out, p):
    for l in out[p]:
        if l.get("w"):
            s, y, n = l["w"][0][0].split(":"); return f"{s}:{y}" if n == "1" else None

if __name__ == "__main__": main()
