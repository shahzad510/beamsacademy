#!/usr/bin/env python3
"""Turn the QUL downloads into the files the app reads, checking them on the way.

  python3 tools/build_quran.py LAYOUT.db WORDS.db FONT.woff2 [--compare OTHER.json]

LAYOUT.db  Indopak 16 lines layout (Taj company), sqlite, CC BY 4.0
WORDS.db   Indopak Nastaleeq script, word by word, sqlite or json
FONT       Indopak Nastaleeq font
OTHER      a second copy of the text, {"1:1": "..."}; every ayah that differs is listed

Nothing is written unless every check passes. The Quran text is copied as it is.
"""
import argparse, hashlib, json, pathlib, re, shutil, sqlite3, sys, unicodedata, tempfile, zipfile

AYAHS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]
# Para starts of the Indo-Pak print. Seven of them differ from the Madinah print.
PARA_STARTS = ["1:1","2:142","2:253","3:92","4:24","4:148","5:83","6:111","7:88","8:41","9:94","11:6","12:53","15:2","17:1","18:75","21:1","23:1","25:21","27:60","29:45","33:31","36:22","39:32","41:47","46:1","51:31","58:1","67:1","78:1"]
# Ruku ends carry the sign U+06E0, except these six, where another sign takes its place.
RUKU_END_NO_SIGN = ["3:171","7:206","16:50","25:60","53:62","96:19"]
RUKUS = 558
PAGES, LINES = 548, 16
SHORT = {1: 7, 2: 7, 529: 15, 530: 15, 548: 10}   # library pages with fewer lines; 529 and 530 need checking against the print
PRINT_OFFSET = 1   # the academy's print numbers Al-Fatihah as page 2

def rows(db, table):
    if db.endswith(".json"): return sorted(json.loads(pathlib.Path(db).read_text(encoding="utf8")).values(), key=lambda r: r["id"])
    c = sqlite3.connect(f"file:{db}?mode=ro", uri=True); c.row_factory = sqlite3.Row
    return [dict(r) for r in c.execute(f"select * from {table}")]

# Codes in the library's text that stand for whole letters, for search. Every other private code is a sign or an ayah number.
LETTERS = {"\uf61f": "\u0627", "\uf658": "\u0648\u0644\u06cc\u062a\u0644\u0637\u0641", "\uf664": "\u0646\u062b\u06cc", "\uf665": "\u0646\u062b\u06cc",
           "\uf666": "\u062b\u0644\u062b\u06cc", "\uf667": "\u0644\u06cc", "\uf668": "\u0641\u06cc", "\uf669": "\u0643\u06cc"}

def has_letters(t): return any(unicodedata.category(c) == "Lo" or c in LETTERS for c in t)

def unzipped(path, tmp):
    """The library's downloads are zips with one file inside. Take either the zip or the file."""
    if not zipfile.is_zipfile(path): return path
    with zipfile.ZipFile(path) as z:
        names = [n for n in z.namelist() if not n.endswith("/") and not n.startswith("__MACOSX")]
        if len(names) != 1: sys.exit(f"{path} has {len(names)} files inside, expected 1")
        to = pathlib.Path(tmp) / f"{len(list(pathlib.Path(tmp).iterdir()))}{pathlib.PurePath(names[0]).suffix}"; to.write_bytes(z.read(names[0])); return str(to)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("layout"); ap.add_argument("words"); ap.add_argument("font")
    ap.add_argument("--compare"); ap.add_argument("--tarjama"); ap.add_argument("--tarjama-name"); ap.add_argument("--tarjama-link", default=""); ap.add_argument("--fixes", default=str(pathlib.Path(__file__).parent / "print_fixes.json")); ap.add_argument("--out", default=str(pathlib.Path(__file__).parent.parent / "web" / "quran"))
    a = ap.parse_args(); bad = []
    tmp = tempfile.TemporaryDirectory()
    for k in ("layout", "words", "font", "tarjama"):
        if getattr(a, k): setattr(a, k, unzipped(getattr(a, k), tmp.name))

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
    lasts = {(s, y): n for s, y, n, t in words.values() if not has_letters(t)}
    size = {}
    for s, y, n, t in words.values(): size[(s, y)] = max(n, size.get((s, y), 0))
    if lasts != size or sum(not has_letters(w[3]) for w in words.values()) != len(size): bad.append("an ayah does not end with exactly one ayah-end sign")
    if seen != want: bad.append(f"ayahs are not the full 1:1 to 114:6 in order (got {len(seen)}, need {len(want)})")

    # 2. every page has its lines, and every word is on exactly one line, in order
    lines = {}
    for r in rows(a.layout, "pages"): lines.setdefault(int(r["page_number"]), []).append(r)
    if sorted(lines) != list(range(1, PAGES + 1)): bad.append(f"pages are not 1 to {PAGES}")
    placed, out, headers, hdr = [], {}, [], []
    for p in sorted(lines):
        ls = sorted(lines[p], key=lambda r: int(r["line_number"])); page = []
        nums = [int(r["line_number"]) for r in ls]
        if len(set(nums)) != len(nums) or max(nums) > LINES: bad.append(f"page {p}: line numbers {nums}")
        if nums != list(range(1, SHORT.get(p, LINES) + 1)): bad.append(f"page {p}: {len(nums)} lines, expected {SHORT.get(p, LINES)}")
        for r in ls:
            k = r["line_type"]
            if k == "surah_name": headers.append(int(r["surah_number"])); page.append({"t": "s", "s": int(r["surah_number"])}); hdr.append((p, page[-1]))
            elif k == "basmallah": page.append({"t": "b"}); hdr.append((p, page[-1]))
            elif k == "ayah":
                ids = range(int(r["first_word_id"]), int(r["last_word_id"]) + 1); placed += ids; ws = []
                for i in ids:
                    if i not in words: bad.append(f"page {p}: word {i} is missing from the words file"); continue
                    s, y, n, t = words[i]
                    letters = has_letters(t)   # ayah-end signs have none
                    ws.append([f"{s}:{y}:{n}", t] + ([] if letters else [1]))
                page.append({"t": "a", "c": int(bool(int(r["is_centered"] or 0))), "w": ws})
            else: bad.append(f"page {p}: unknown line type {k}")
        out[p] = page
    if placed != sorted(words): bad.append(f"words on the pages ({len(placed)}) are not exactly the words in the text ({len(words)}), in order")
    if headers != list(range(1, 115)): bad.append("surah headings are not 1 to 114 in order")

    # The layout file does not say so, but most headings share their line with the bismillah.
    # So a heading with no bismillah line after it carries one, except Al-Fatihah and At-Tawbah.
    for i, (p, l) in enumerate(hdr):
        if l["t"] == "s" and l["s"] not in (1, 9) and not (i + 1 < len(hdr) and hdr[i + 1][1]["t"] == "b"): l["b"] = 1

    # ruku numbers for the margin: [ruku of the surah, ayahs in it, ruku of the para]
    ends = {f"{s}:{y}" for s, y, n, t in words.values() if "\u06e0" in t} | set(RUKU_END_NO_SIGN)
    if len(ends) != RUKUS: bad.append(f"{len(ends)} rukus found, expected {RUKUS}")
    if not all(f"{s+1}:{n}" in ends for s, n in enumerate(AYAHS)): bad.append("a surah does not end with a ruku")
    ruku, per_surah, in_para, prev = {}, [0] * 114, 0, 0
    for s, y in want:
        k = f"{s}:{y}"
        if k in PARA_STARTS: in_para = 0
        if y == 1: prev = 0
        if k in ends: per_surah[s-1] += 1; in_para += 1; ruku[k] = [per_surah[s-1], y - prev, in_para]; prev = y
    last_word = {}
    for i in sorted(words): s, y, n, t = words[i]; last_word[f"{s}:{y}"] = f"{s}:{y}:{n}"
    at_word = {last_word[k]: r for k, r in ruku.items() if k in last_word}
    for pg in out.values():
        for l in pg:
            r = [at_word[w[0]] for w in l.get("w", []) if w[0] in at_word]
            if r: l["r"] = r

    # Places where the academy's print ends a line with a lone waw that belongs to the next word.
    fixes = json.loads(pathlib.Path(a.fixes).read_text())
    for at in fixes["waw_at_line_end"]:
        p, n = map(int, at.split(":")); p -= PRINT_OFFSET
        a_, b_ = out[p][n - 1], out[p][n]; k, t = b_["w"][0][:2]; m = re.match("و[\u064b-\u0652]*", t)
        if not m: bad.append(f"print fix {at}: the next line does not start with waw"); continue
        a_["w"].append([k, m[0]]); b_["w"][0] = [k, t[m.end():]]

    # every letter and sign must exist in the font, or it would be missing on screen
    try: from fontTools.ttLib import TTFont
    except ImportError: sys.exit("Please run: pip install fonttools brotli")
    have = TTFont(a.font).getBestCmap()
    gone = sorted({hex(ord(c)) for w in words.values() for c in w[3] if not c.isspace() and ord(c) not in have})
    if gone: bad.append(f"the font has no shape for {gone}")

    # word-by-word tarjama: every meaning must belong to a real word, and nearly every word needs one
    tar = None
    if a.tarjama:
        if not a.tarjama_name: sys.exit("Please give --tarjama-name, whose tarjama this is. It is shown in the app.")
        tar = {k: (v if isinstance(v, str) else v["text"]).strip() for k, v in json.loads(pathlib.Path(a.tarjama).read_text(encoding="utf8")).items()}
        real = {w[0]: len(w) > 2 for pg in out.values() for l in pg for w in l.get("w", [])}
        extra = [k for k in tar if k not in real]; tar = {k: v for k, v in tar.items() if v and not real.get(k)}
        none = [k for k, end in real.items() if not end and k not in tar]
        if extra: bad.append(f"tarjama: {len(extra)} meanings belong to no word, so the word numbers do not match: {extra[:8]}")
        if len(none) > 800: bad.append(f"tarjama: {len(none)} words have no meaning")
        print(f"tarjama: {len(tar)} meanings, {len(none)} words without one", none[:20])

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
    extra_meta = {}
    if tar:
        tsha = []
        for i, f in enumerate(sha):
            keys = {w[0] for p in range(f["from"], f["to"] + 1) for l in out[p] for w in l.get("w", [])}
            body = json.dumps({k: tar[k] for k in sorted(keys & tar.keys())}, ensure_ascii=False, separators=(",", ":")).encode()
            (dst / f"tarjama-{i+1:02}.json").write_bytes(body); tsha.append(hashlib.sha256(body).hexdigest())
        extra_meta["tarjama"] = {"name": a.tarjama_name, "link": a.tarjama_link, "files": tsha}
    shutil.copy(a.font, dst / "indopak.woff2")
    (dst / "meta.json").write_text(json.dumps({"pages": PAGES, "offset": PRINT_OFFSET, "rukus": per_surah, "letters": LETTERS, "para": para, "surah": surah, "files": sha, **extra_meta}, separators=(",", ":")))
    print(f"OK: 114 surahs, {len(seen)} ayahs, {len(words)} words, {PAGES} pages written to {dst}")

def page_first(out, p):
    for l in out[p]:
        if l.get("w"):
            s, y, n = l["w"][0][0].split(":"); return f"{s}:{y}" if n == "1" else None

if __name__ == "__main__": main()
