#!/usr/bin/env python3
"""Draws the Urdu names on the award medallions as outlines and puts them in web/emblems.js.

Run it again after changing a name:
    pip install fonttools brotli uharfbuzz
    npm pack @fontsource/aref-ruqaa      # the font, OFL licence
    python3 tools/award-names.py aref-ruqaa-arabic-700-normal.woff2
Change the same name in ACAD in web/app.js too.
"""
import io, json, math, pathlib, re, sys
import uharfbuzz as hb
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.statisticsPen import StatisticsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

# key: name, without the small zer to keep the medallion clear. A second word goes below the first.
NAMES = {
    "sabaq": "صبح نور", "sabqi": "شمع حفظ", "manzil": "مشعل منزل", "tarjama": "نور فہم",
    "cal": "نور قلم", "tajweed": "ضیائے تجوید", "crown": "سراج العلم",
    # the special awards and the older kinds of award
    "week": "ستارہ", "voice": "حسن قرأت", "makhraj": "تجوید", "better": "ترقی", "adab": "ادب",
    "khat": "خوش خط", "effort": "محنت", "again": "دہرائی", "meaning": "ترجمہ", "present": "حاضری",
    "hafiz": "حافظ", "well": "شاباش",
}

font = TTFont(sys.argv[1])
font.flavor = None
raw = io.BytesIO()
font.save(raw)
shaper, glyphs, order = hb.Font(hb.Face(raw.getvalue())), font.getGlyphSet(), font.getGlyphOrder()


def word(text):
    """A function that draws the word with a pen and an offset, its bounds, and the middle of its ink."""
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    buf.language = "ur"
    hb.shape(shaper, buf)
    placed = [(order[i.codepoint], p) for i, p in zip(buf.glyph_infos, buf.glyph_positions)]
    if any(name == ".notdef" for name, _ in placed):
        sys.exit(f"The font has no letter for part of {text}")

    def draw(pen, dx=0, dy=0):
        x, y = dx, dy
        for name, p in placed:
            glyphs[name].draw(TransformPen(pen, (1, 0, 0, 1, x + p.x_offset, y + p.y_offset)))
            x, y = x + p.x_advance, y + p.y_advance

    bounds, ink = BoundsPen(glyphs), StatisticsPen(glyphs)
    draw(bounds)
    draw(ink)
    return draw, bounds.bounds, ink.meanX


def outline(draw, x, y):
    """Points along a word."""
    pen = DecomposingRecordingPen(glyphs)
    draw(pen, x, y)
    pts = []
    for _, line in pen.value:
        for q in line:
            if pts and line and q is not line[0]:
                pts.append(((pts[-1][0] + q[0]) / 2, (pts[-1][1] + q[1]) / 2))
            pts.append(q)
    return pts


def circle(pts):
    """The smallest circle round the points, by walking towards the farthest one."""
    x, y = pts[0]
    for i in range(1, 4000):
        fx, fy = max(pts, key=lambda q: math.hypot(q[0] - x, q[1] - y))
        x, y = x + (fx - x) / (i + 1), y + (fy - y) / (i + 1)
    return x, y, max(math.hypot(q[0] - x, q[1] - y) for q in pts)


out = {}
for key, name in NAMES.items():
    words = [word(w) for w in name.split()]
    # each word is centred between the middle of its ink and the middle of its width, so a long tail does not pull it aside
    parts = [(draw, -(mid + (b[0] + b[2]) / 2) / 2, -(b[1] + b[3]) / 2) for draw, b, mid in words]
    if len(words) > 1:  # as close together as they can be with a clear space between them
        high = sum(b[3] - b[1] for _, b, _ in words) / 2
        (d1, x1, y1), (d2, x2, y2) = parts
        first, second, down = outline(d1, x1, y1), outline(d2, x2, y2), high * 1.2
        while min(math.hypot(p[0] - q[0], p[1] - q[1] + down) for p in first for q in second) > high * .13:
            down -= high * .02
        parts[1] = (d2, x2, y2 - down)
    # the name fills a circle of radius 50 round the middle of the medallion
    x, y, r = circle([q for part in parts for q in outline(*part)])
    # then half way to the middle of its ink, which is what the eye sees as the centre
    ink = StatisticsPen(glyphs)
    for draw, dx, dy in parts:
        draw(ink, dx, dy)
    x, y, k = (x + ink.meanX) / 2, (y + ink.meanY) / 2, 50 / r
    svg = SVGPathPen(glyphs, ntos=lambda v: ("%.1f" % v).rstrip("0").rstrip(".") or "0")
    for draw, dx, dy in parts:
        draw(TransformPen(svg, (k, 0, 0, -k, -k * x, k * y)), dx, dy)
    out[key] = svg.getCommands()

js = pathlib.Path(__file__).parent.parent / "web" / "emblems.js"
text = js.read_text()
js.write_text(re.sub(r"/\*NAMES\*/.*?/\*END\*/", lambda m: "/*NAMES*/" + json.dumps(out, separators=(",\n", ":")) + "/*END*/", text, flags=re.S))
