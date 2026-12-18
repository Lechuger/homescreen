"""
glyphs.py  //  minimalist line icons for apps whose real icon isn't text.

Each glyph is drawn in a 0..100 unit box with round-capped white strokes,
so they read like the heavy letter codes on the other icons. These are
simple original drawings of what each app does, not copies of brand logos.

Add a glyph: write a function g_<name>(d) and set "glyph": "<name>" in apps.json.
"""
import math

W = 10  # stroke width in units (about 23px on a 512px icon)


class Pen:
    """Maps unit coords into the icon's glyph box and draws with round caps."""

    def __init__(self, draw, x0, y0, size, scale, ink, bg, font=None):
        self.d, self.x0, self.y0, self.k, self.s = draw, x0, y0, size / 100, scale
        self.ink, self.bg, self.font = ink, bg, font

    def p(self, x, y):
        return ((self.x0 + x * self.k) * self.s, (self.y0 + y * self.k) * self.s)

    def r(self, n):
        return n * self.k * self.s

    def dot(self, x, y, rad, color=None):
        cx, cy = self.p(x, y)
        rr = self.r(rad)
        self.d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=color or self.ink)

    def line(self, *pts, w=W, closed=False):
        pts = list(pts) + ([pts[0]] if closed else [])
        self.d.line([self.p(*q) for q in pts], fill=self.ink, width=round(self.r(w)), joint="curve")
        for q in pts:
            self.dot(*q, w / 2)

    def circle(self, x, y, rad, w=W):
        cx, cy = self.p(x, y)
        rr = self.r(rad)
        self.d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=self.ink, width=round(self.r(w)))

    def ellipse(self, x0, y0, x1, y1, w=W):
        self.d.ellipse([*self.p(x0, y0), *self.p(x1, y1)], outline=self.ink, width=round(self.r(w)))

    def rrect(self, x0, y0, x1, y1, rad, w=W, fill=None):
        self.d.rounded_rectangle([*self.p(x0, y0), *self.p(x1, y1)], radius=self.r(rad),
                                 outline=self.ink if fill is None else None, fill=fill,
                                 width=round(self.r(w)))

    def arc(self, x, y, rad, a0, a1, w=W):
        """Arc in degrees (0 = 3 o'clock, clockwise), with round ends."""
        cx, cy = self.p(x, y)
        rr = self.r(rad)
        self.d.arc([cx - rr, cy - rr, cx + rr, cy + rr], a0, a1, fill=self.ink, width=round(self.r(w)))
        for a in (a0, a1):
            t = math.radians(a)
            self.dot(x + (rad - w / 2) * math.cos(t), y + (rad - w / 2) * math.sin(t), w / 2)

    def poly(self, pts, w=W):
        self.line(*pts, w=w, closed=True)

    def fill_poly(self, pts):
        self.d.polygon([self.p(*q) for q in pts], fill=self.ink)

    def text(self, s, size):
        """Centered text (for symbol glyphs like $ and { })."""
        f = self.font(size)
        cx, cy = self.p(50, 50)
        self.d.text((cx, cy), s, font=f, fill=self.ink, anchor="mm")


def ngon(n, rad, rot=0, cx=50, cy=50):
    return [(cx + rad * math.cos(math.radians(rot + i * 360 / n)),
             cy + rad * math.sin(math.radians(rot + i * 360 / n))) for i in range(n)]


# ---------- money ----------
def g_wallet(d):
    d.rrect(6, 22, 94, 86, 12)
    d.line((6, 42), (94, 42))
    d.dot(76, 64, 7)

def g_dollar(d):
    d.text("$", 112)

def g_parcel(d):
    d.rrect(10, 6, 90, 62, 6)
    d.line((10, 26), (90, 26))
    d.line((40, 26), (40, 40), (60, 40), (60, 26), w=7)
    d.arc(50, 46, 46, 55, 125)
    d.line((70, 84), (80, 80), (78, 70), w=7)

def g_octagon(d):
    d.poly(ngon(8, 44, 22.5))
    d.rrect(38, 38, 62, 62, 3, fill=d.ink)

# ---------- media ----------
def g_play(d):
    d.rrect(4, 18, 96, 82, 22)
    d.fill_poly([(40, 34), (40, 66), (68, 50)])

def g_waves(d):
    for rad in (78, 58, 38):
        d.arc(50, 104, rad, 238, 302)

def g_headphones(d):
    d.arc(50, 56, 42, 180, 360)
    d.rrect(4, 54, 26, 92, 8, fill=d.ink)
    d.rrect(74, 54, 96, 92, 8, fill=d.ink)

# ---------- social ----------
def g_note(d):
    d.line((60, 8), (60, 70))
    d.line((60, 8), (84, 26))
    d.dot(42, 74, 18)

def g_gamepad(d):
    d.rrect(4, 26, 96, 80, 26)
    d.line((28, 44), (28, 62))
    d.line((19, 53), (37, 53))
    d.dot(68, 46, 6)
    d.dot(78, 60, 6)

def g_upvote(d):
    d.rrect(6, 8, 94, 72, 18)
    d.line((26, 72), (22, 92), (44, 72))
    d.line((50, 58), (50, 26))
    d.line((36, 40), (50, 26), (64, 40))

def g_hexagon(d):
    d.poly(ngon(6, 44, 0))
    d.line((34, 42), (66, 42))
    d.line((34, 58), (66, 58))

def g_bubbles(d):
    d.rrect(4, 8, 64, 54, 14)
    d.rrect(36, 40, 96, 86, 14)

def g_dots3(d):
    for x in (18, 50, 82):
        d.circle(x, 50, 16)

# ---------- tools ----------
def g_waveform(d):
    for x, h in zip(range(8, 100, 14), (18, 44, 72, 38, 86, 50, 26)):
        d.line((x, 50 - h / 2), (x, 50 + h / 2))

def g_clock(d):
    d.circle(50, 50, 46)
    d.line((50, 50), (50, 24))
    d.line((50, 50), (68, 60))

def g_ruler(d):
    d.rrect(4, 30, 96, 72, 6)
    for i, x in enumerate(range(20, 90, 15)):
        d.line((x, 30), (x, 46 if i % 2 else 54), w=7)

def g_magnifier(d):
    d.circle(42, 42, 32)
    d.line((66, 66), (92, 92))

def g_calculator(d):
    d.rrect(14, 4, 86, 96, 12)
    d.line((30, 24), (70, 24))
    for y in (46, 62, 78):
        for x in (33, 50, 67):
            d.dot(x, y, 5)

def g_layers(d):
    d.rrect(6, 6, 64, 64, 14)
    d.rrect(36, 36, 94, 94, 14, w=0, fill=d.bg)
    d.rrect(36, 36, 94, 94, 14)

def g_key(d):
    d.circle(28, 50, 20)
    d.line((48, 50), (94, 50))
    d.line((80, 50), (80, 68))
    d.line((92, 50), (92, 62))

def g_globe(d):
    d.circle(50, 50, 46)
    d.ellipse(30, 4, 70, 96)
    d.line((6, 50), (94, 50))

def g_sun(d):
    d.circle(50, 50, 20)
    for i in range(8):
        t = math.radians(i * 45)
        d.line((50 + 34 * math.cos(t), 50 + 34 * math.sin(t)), (50 + 46 * math.cos(t), 50 + 46 * math.sin(t)))

def g_braces(d):
    d.text("{}", 100)

# ---------- camera ----------
def g_camera(d):
    d.rrect(4, 28, 96, 88, 14)
    d.line((32, 28), (40, 14), (60, 14), (68, 28))
    d.circle(50, 58, 18)

def g_flower(d):
    for i in range(6):
        t = math.radians(i * 60)
        d.circle(50 + 22 * math.cos(t), 50 + 22 * math.sin(t), 20, w=7)

def g_scissors(d):
    d.circle(26, 76, 14)
    d.circle(74, 76, 14)
    d.line((36, 64), (80, 8))
    d.line((64, 64), (20, 8))

def g_target(d):
    d.circle(50, 50, 46)
    d.circle(50, 50, 26)
    d.dot(50, 50, 9)

# ---------- dock ----------
def g_browser(d):
    d.rrect(4, 12, 96, 88, 12)
    d.line((4, 34), (96, 34))
    for x in (17, 29, 41):
        d.dot(x, 23, 4)

# ---------- arcade & D&D ----------
def g_steam(d):
    d.circle(22, 76, 14)
    d.circle(48, 50, 18)
    d.circle(76, 22, 18)

def g_tally(d):
    for x in (18, 36, 54, 72):
        d.line((x, 12), (x, 88))
    d.line((6, 72), (88, 28))

def g_pawn(d):
    d.circle(50, 22, 15)
    d.line((38, 42), (62, 42))
    d.line((42, 44), (36, 78))
    d.line((58, 44), (64, 78))
    d.rrect(22, 80, 78, 96, 5, fill=d.ink)

def g_orb(d):
    # The time-orb crosshair from the Revisionists video HUD.
    d.circle(50, 50, 34)
    d.dot(50, 50, 8)
    for a, b in (((50, 2), (50, 14)), ((50, 86), (50, 98)), ((2, 50), (14, 50)), ((86, 50), (98, 50))):
        d.line(a, b)

def g_d20(d):
    hexv = ngon(6, 46, -90)
    d.poly(hexv)
    tri = [(50, 26), (27, 66), (73, 66)]
    d.poly(tri, w=8)
    for t, h in zip(tri, (hexv[0], hexv[4], hexv[2])):
        d.line(t, h, w=8)

def g_runner(d):
    # Paradox Run: a dotted jump path over a barcode, the courier landing.
    for k in range(7):
        t = math.radians(200 + k * 17)
        d.dot(46 + 36 * math.cos(t), 58 + 44 * math.sin(t), 4)
    d.rrect(74, 34, 92, 54, 3, fill=d.ink)
    for x, w in ((14, 5), (23, 8), (35, 4), (43, 7), (54, 4), (62, 6)):
        d.rrect(x, 62, x + w, 96, 0, fill=d.ink)


# ---------- holiday ----------
def g_snowflake(d):
    for i in range(3):
        t = math.radians(90 + i * 60)
        c, s_ = math.cos(t), math.sin(t)
        d.line((50 - 46 * c, 50 - 46 * s_), (50 + 46 * c, 50 + 46 * s_))
        for sign in (1, -1):  # small V tips at both ends
            ex, ey = 50 + sign * 30 * c, 50 + sign * 30 * s_
            for side in (1, -1):
                tt = t + side * math.radians(50)
                d.line((ex, ey), (ex + sign * 13 * math.cos(tt), ey + sign * 13 * math.sin(tt)), w=7)


GLYPHS = {k[2:]: v for k, v in globals().items() if k.startswith("g_")}
