"""Adds the numbered orange arrows to the installation guide's screenshots.
python3 arrows.py <folder with the screenshots and marks.json> <folder for the finished pictures>"""
import json, math, sys, os
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
ORANGE, S = (232, 72, 16), 3  # drawn three times too big, then shrunk, for smooth edges
font = lambda n: ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', n)

def arrow(d, a, b, k, colour, grow=0):
    """From a to b. k is the size, in final pixels."""
    ang = math.atan2(b[1] - a[1], b[0] - a[0]); c, s = math.cos(ang), math.sin(ang); L = math.hypot(b[0] - a[0], b[1] - a[1])
    head, half, w = k * 2.1, k * 1.25, k * .42
    pts = [(-0, -w), (L - head, -w), (L - head, -half), (L, 0), (L - head, half), (L - head, w), (0, w)]
    q = [((a[0] + x * c - y * s) * S, (a[1] + x * s + y * c) * S) for x, y in pts]
    d.polygon(q, fill=colour)
    if grow: d.line(q + [q[0], q[1]], fill=colour, width=int(grow * 2 * S), joint='curve')

def mark(name, img, spots, k=15, cross=None, frame=True):
    """spots: (x, y, w, h of the target, side the arrow comes from, its length)"""
    big = Image.new('RGBA', (img.width * S, img.height * S), (0, 0, 0, 0)); d = ImageDraw.Draw(big)
    for n, (x, y, w, h, side, L) in enumerate(spots, 1):
        g = 7
        if frame: 
            for wide, col in ((9, 'white'), (5, ORANGE)): d.rounded_rectangle([(x - g) * S, (y - g) * S, (x + w + g) * S, (y + h + g) * S], radius=14 * S, outline=col, width=wide * S)
        dx, dy = {'left': (-1, 0), 'right': (1, 0), 'top': (0, -1), 'bottom': (0, 1), 'bottomleft': (-.6, .8), 'topleft': (-.6, -.8), 'bottomright': (.6, .8)}[side]
        px = x + w / 2 + (w / 2 + g + 6) * (0 if dx == 0 else math.copysign(1, dx) * (1 if dy == 0 else .5)); py = y + h / 2 + (h / 2 + g + 6) * (0 if dy == 0 else math.copysign(1, dy))
        tail = (px + dx * L, py + dy * L)
        arrow(d, tail, (px, py), k, 'white', 4); arrow(d, tail, (px, py), k, ORANGE)
        if len(spots) > 1:
            r = k * 1.5
            d.ellipse([(tail[0] - r - 4) * S, (tail[1] - r - 4) * S, (tail[0] + r + 4) * S, (tail[1] + r + 4) * S], fill='white')
            d.ellipse([(tail[0] - r) * S, (tail[1] - r) * S, (tail[0] + r) * S, (tail[1] + r) * S], fill=ORANGE)
            d.text((tail[0] * S, tail[1] * S), str(n), font=font(int(r * 1.35 * S)), fill='white', anchor='mm')
    if cross:
        x, y, r = cross
        for wide, col in ((16, 'white'), (9, (200, 20, 20))):
            for m in (1, -1): d.line([((x - r) * S, (y - r * m) * S), ((x + r) * S, (y + r * m) * S)], fill=col, width=wide * S)
    img = Image.alpha_composite(img.convert('RGBA'), big.resize(img.size, Image.LANCZOS)).convert('RGB')
    img.save(os.path.join(out, name + '.webp'), quality=86, method=6); print(name, img.size, os.path.getsize(os.path.join(out, name + '.webp')) // 1024, 'KB')

load = lambda n: Image.open(os.path.join(src, n + '.png')).convert('RGBA')
def on(colour, img): b = Image.new('RGBA', img.size, colour); b.alpha_composite(img); return b

dmg = load('dmg').crop((0, 136, 1280, 840))
# The window's own hand-drawn arrow is covered: one arrow is clearer than two.
ImageDraw.Draw(dmg).rectangle([505, 430, 770, 510], fill=dmg.getpixel((640, 420)))
mark('mac-1-drag', dmg.crop((0, 0, 1280, 680)), [(825, 390, 206, 166, 'left', 340)], k=20, frame=False)
b = on('#E9ECF3', load('blocked').crop((100, 100, 720, 770)))
mark('mac-2-done', b, [(264, 541, 92, 34, 'left', 130)], k=17, cross=(505, 490, 20))
s = load('settings2').crop((530, 930, 1510, 1300))
mark('mac-3-anyway', s, [(738, 180, 214, 48, 'bottomleft', 95)], k=17)
w = load('windows')
z = w.width / 1100
mark('win-1-more', w.crop((0, 0, int(520 * z), int(400 * z))), [(36 * z, 149 * z, 72 * z, 24 * z, 'right', 170)], k=19)
mark('win-2-run', w.crop((int(560 * z), 0, int(1080 * z), int(400 * z))), [((520 - 30 - 312) * z, (400 - 26 - 40) * z, 150 * z, 40 * z, 'top', 120)], k=19)
M = json.load(open(os.path.join(src, 'marks.json')))
def app(name, sides, crop=None):
    i = load(name); f = i.width / 1280
    sp = [[v * f for v in r] + list(sd) for r, sd in zip(M[name], sides) if r]
    if crop: x0, y0, x1, y1 = [v * f for v in crop]; i = i.crop((int(x0), int(y0), int(x1), int(y1))); sp = [[p[0] - x0, p[1] - y0] + p[2:] for p in sp]
    mark(name, i, sp, k=17)
app('app-1-agree', [('right', 150)])
app('app-2-practice', [('bottomleft', 90), ('right', 90), ('bottom', 120)], (0, 0, 1280, 640))
app('app-3-photo', [('bottomleft', 60), ('right', 72), ('right', 110)], (0, 0, 1280, 700))
app('app-4-use', [('left', 170)], (0, 0, 1280, 640))
app('app-5-studio', [('right', 110), ('left', 130), ('bottomleft', 90)])
