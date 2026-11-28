import io, math, os, random
import numpy as np
import cairosvg
from PIL import Image, ImageFilter
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

OUT = "/home/ubuntu/namma/assets_hud_audio"
os.makedirs(OUT, exist_ok=True)

INK = "#1E1E24"; YEL = "#FFD100"; BLUE = "#0077CC"; RED = "#E63946"
GREEN = "#2A9D8F"; CREAM = "#FFF8E7"
GOLD_D = "#F2A900"; GOLD_DD = "#C98200"

FONT = TTFont("/usr/share/fonts/truetype/noto/NotoSans-Black.ttf")
CMAP = FONT.getBestCmap(); GS = FONT.getGlyphSet(); UPM = FONT["head"].unitsPerEm
HMTX = FONT["hmtx"]


def text_width(s, size, track=0):
    w = sum(HMTX[CMAP[ord(c)]][0] for c in s) * size / UPM
    return w + track * (len(s) - 1)


def glyph_d(ch, size, x, y, rot=0, cx=None):
    """Path for one glyph; (x,y) = baseline-left; optional rotation (deg) about (x,y)."""
    pen = SVGPathPen(GS)
    s = size / UPM
    a = math.radians(rot)
    ca, sa = math.cos(a), math.sin(a)
    # font units -> y-down, scaled, rotated, translated
    t = (s * ca, s * sa, s * sa, -s * ca, x, y)
    GS[CMAP[ord(ch)]].draw(TransformPen(pen, t))
    return pen.getCommands()


def text_d(s, size, x, y, anchor="middle", track=0):
    w = text_width(s, size, track)
    cx = x - w / 2 if anchor == "middle" else x
    out = []
    for c in s:
        if c != " ":
            out.append(glyph_d(c, size, cx, y))
        cx += HMTX[CMAP[ord(c)]][0] * size / UPM + track
    return " ".join(out)


def fit_size(s, max_w, max_size, track=0):
    size = max_size
    while text_width(s, size, track) > max_w:
        size -= 1
    return size


def arc_text_d(s, size, cx, cy, r, center_deg, top=True, track=0):
    """Text along a circle. top=True reads clockwise across the top (baseline outside->in)."""
    total = text_width(s, size, track)
    ang_total = total / r  # radians
    out = []
    if top:
        a = math.radians(center_deg) - ang_total / 2
        for c in s:
            adv = HMTX[CMAP[ord(c)]][0] * size / UPM
            mid = a + (adv / 2) / r
            # glyph baseline-left point so the glyph centre sits at angle mid
            gx = cx + r * math.sin(mid) - (adv / 2) * math.cos(mid)
            gy = cy - r * math.cos(mid) - (adv / 2) * math.sin(mid)
            if c != " ":
                out.append(glyph_d(c, size, gx, gy, math.degrees(mid)))
            a += (adv + track) / r
    else:  # bottom, reads left->right (counter-clockwise), letters upright
        a = math.radians(center_deg) + ang_total / 2
        for c in s:
            adv = HMTX[CMAP[ord(c)]][0] * size / UPM
            mid = a - (adv / 2) / r
            rot = math.degrees(mid) - 180
            # baseline radius r, glyph extends outward->inward? place baseline on outer side
            gx = cx + r * math.sin(mid) + (adv / 2) * math.cos(mid)
            gy = cy - r * math.cos(mid) + (adv / 2) * math.sin(mid)
            if c != " ":
                out.append(glyph_d(c, size, gx, gy, rot))
            a -= (adv + track) / r
    return " ".join(out)


def star_pts(cx, cy, R, r, n=5, rot=-90):
    pts = []
    for i in range(n * 2):
        rad = R if i % 2 == 0 else r
        a = math.radians(rot + i * 180 / n)
        pts.append(f"{cx + rad * math.cos(a):.2f},{cy + rad * math.sin(a):.2f}")
    return " ".join(pts)


def sparkle_d(cx, cy, R, r):
    pts = []
    for i in range(8):
        rad = R if i % 2 == 0 else r
        a = math.radians(-90 + i * 45)
        pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
    d = f"M{pts[0][0]:.1f},{pts[0][1]:.1f} "
    for i in range(1, 9):
        p = pts[i % 8]
        d += f"Q{cx:.1f},{cy:.1f} {p[0]:.1f},{p[1]:.1f} " if i % 2 == 1 else ""
        if i % 2 == 0:
            d += f"Q{cx:.1f},{cy:.1f} {p[0]:.1f},{p[1]:.1f} "
    return d + "Z"


def sparkle(cx, cy, R, fill=CREAM, sw=7):
    # 4-point curved sparkle
    r = R * 0.28
    d = (f"M{cx},{cy-R} Q{cx+r},{cy-r} {cx+R},{cy} Q{cx+r},{cy+r} {cx},{cy+R} "
         f"Q{cx-r},{cy+r} {cx-R},{cy} Q{cx-r},{cy-r} {cx},{cy-R} Z")
    return f'<path d="{d}" fill="{fill}" stroke="{INK}" stroke-width="{sw}" stroke-linejoin="round"/>'


def svg(w, h, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" '
            f'viewBox="0 0 {w} {h}">{body}</svg>')


def render(svgtxt, size):
    png = cairosvg.svg2png(bytestring=svgtxt.encode(), output_width=size, output_height=size)
    return Image.open(io.BytesIO(png)).convert("RGBA")


def render_ss(svgtxt, size, ss=2):
    return render(svgtxt, size * ss).resize((size, size), Image.LANCZOS)


S = 'stroke="%s" stroke-linejoin="round" stroke-linecap="round"' % INK

# ---------------------------------------------------------------- HUD ICONS (256)

def icon_rupee():
    rup = text_d("\u20b9", 118, 128, 171)
    b = f'''
    <ellipse cx="128" cy="140" rx="98" ry="98" fill="{GOLD_DD}" {S} stroke-width="10"/>
    <circle cx="128" cy="130" r="98" fill="{YEL}" {S} stroke-width="10"/>
    <circle cx="128" cy="130" r="74" fill="{GOLD_D}" stroke="{GOLD_DD}" stroke-width="6"/>
    <path d="M70 108 A66 66 0 0 1 120 64" fill="none" stroke="{CREAM}" stroke-width="10" stroke-linecap="round" opacity="0.9"/>
    <path d="{rup}" transform="translate(4,5)" fill="{GOLD_DD}"/>
    <path d="{rup}" fill="{YEL}" {S} stroke-width="7" paint-order="stroke"/>
    <path d="M44 150 A86 86 0 0 0 100 212" fill="none" stroke="{GOLD_DD}" stroke-width="8" stroke-linecap="round" opacity="0.55"/>
    {sparkle(200, 52, 34)}
    {sparkle(222, 104, 14, sw=5)}
    '''
    return svg(256, 256, b)


def icon_star():
    p = star_pts(128, 136, 112, 50)
    hl = star_pts(128, 136, 80, 36)
    b = f'''
    <polygon points="{star_pts(128, 146, 112, 50)}" fill="{GOLD_DD}" {S} stroke-width="11"/>
    <polygon points="{p}" fill="{YEL}" {S} stroke-width="11"/>
    <polyline points="{" ".join(hl.split()[7:10])}" fill="none" stroke="{GOLD_D}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M100 96 L118 58" stroke="{CREAM}" stroke-width="10" stroke-linecap="round"/>
    <path d="M66 112 L92 112" stroke="{CREAM}" stroke-width="9" stroke-linecap="round" opacity="0.9"/>
    <circle cx="110" cy="138" r="7" fill="{INK}"/><circle cx="146" cy="138" r="7" fill="{INK}"/>
    <path d="M114 156 Q128 168 142 156" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>
    <ellipse cx="96" cy="156" rx="9" ry="5" fill="{RED}" opacity="0.55"/>
    <ellipse cx="160" cy="156" rx="9" ry="5" fill="{RED}" opacity="0.55"/>
    '''
    return svg(256, 256, b)


def icon_timer():
    b = f'''
    <g {S} stroke-width="9" fill="none">
      <path d="M22 110 Q14 140 24 168"/><path d="M38 122 Q34 140 40 158"/>
      <path d="M234 110 Q242 140 232 168"/><path d="M218 122 Q222 140 216 158"/>
    </g>
    <g transform="rotate(-10 128 140)">
      <rect x="110" y="22" width="36" height="22" rx="6" fill="{YEL}" {S} stroke-width="9"/>
      <rect x="118" y="40" width="20" height="20" fill="{RED}" {S} stroke-width="9"/>
      <rect x="176" y="50" width="26" height="18" rx="5" transform="rotate(40 189 59)" fill="{YEL}" {S} stroke-width="9"/>
      <circle cx="128" cy="146" r="88" fill="{RED}" {S} stroke-width="10"/>
      <circle cx="128" cy="146" r="66" fill="{CREAM}" {S} stroke-width="8"/>
      <path d="M128 146 L128 80 A66 66 0 0 1 185 113 Z" fill="{YEL}" opacity="0.9"/>
      <g stroke="{INK}" stroke-width="7" stroke-linecap="round">
        <line x1="128" y1="88" x2="128" y2="100"/><line x1="128" y1="192" x2="128" y2="204"/>
        <line x1="70" y1="146" x2="82" y2="146"/><line x1="174" y1="146" x2="186" y2="146"/>
      </g>
      <line x1="128" y1="146" x2="166" y2="112" stroke="{INK}" stroke-width="9" stroke-linecap="round"/>
      <line x1="128" y1="146" x2="128" y2="108" stroke="{RED}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="128" cy="146" r="10" fill="{INK}"/>
      <path d="M62 102 A80 80 0 0 1 96 70" fill="none" stroke="{CREAM}" stroke-width="9" stroke-linecap="round" opacity="0.85"/>
    </g>
    '''
    return svg(256, 256, b)


def icon_carrybag():
    tag = text_d("\u20b95", 30, 196, 205)
    b = f'''
    <path d="M58 70 L58 40 Q58 22 76 22 L96 22 Q112 22 112 40 L112 70 L144 70 L144 40 Q144 22 160 22 L180 22 Q198 22 198 40 L198 70
             Q214 72 214 92 L222 214 Q224 236 200 236 L56 236 Q32 236 34 214 L42 92 Q42 72 58 70 Z
             M78 70 L92 70 L92 46 Q92 42 88 42 L82 42 Q78 42 78 46 Z M164 70 L178 70 L178 46 Q178 42 174 42 L168 42 Q164 42 164 46 Z"
          fill="#FFFFFF" fill-rule="evenodd" {S} stroke-width="10"/>
    <path d="M44 108 L212 108 L214 130 L42 130 Z" fill="{BLUE}"/>
    <path d="M40 160 L216 160 L217 176 L39 176 Z" fill="{BLUE}"/>
    <path d="M70 92 Q84 150 66 222" fill="none" stroke="#C9D6E3" stroke-width="6" stroke-linecap="round"/>
    <path d="M150 196 Q160 210 152 226" fill="none" stroke="#C9D6E3" stroke-width="5" stroke-linecap="round"/>
    <path d="M58 70 L58 40 Q58 22 76 22 L96 22 Q112 22 112 40 L112 70 L144 70 L144 40 Q144 22 160 22 L180 22 Q198 22 198 40 L198 70
             Q214 72 214 92 L222 214 Q224 236 200 236 L56 236 Q32 236 34 214 L42 92 Q42 72 58 70 Z" fill="none" {S} stroke-width="10"/>
    <circle cx="104" cy="140" r="0" />
    <g transform="rotate(14 196 196)">
      <path d="M160 176 L218 176 Q226 176 226 184 L226 212 Q226 220 218 220 L160 220 L146 198 Z" fill="{YEL}" {S} stroke-width="8"/>
      <circle cx="160" cy="198" r="5" fill="{CREAM}" stroke="{INK}" stroke-width="4"/>
      <path d="{tag}" transform="translate(-4,0)" fill="{INK}"/>
    </g>
    '''
    return svg(256, 256, b)


def icon_boost():
    bolt = "M150 8 L96 104 L132 104 L104 176 L178 78 L140 78 L170 8 Z"
    b = f'''
    <path d="M128 232 Q40 220 40 140 Q40 92 70 60 Q72 98 92 104 Q84 58 120 20 Q118 64 146 86 Q160 50 186 40 Q174 80 196 104 Q216 86 214 60 Q236 92 230 140 Q224 220 128 232 Z"
          fill="#FF9F1C" {S} stroke-width="9"/>
    <path d="M128 222 Q66 210 64 152 Q64 120 80 100 Q90 130 110 132 Q104 96 128 70 Q132 106 156 120 Q166 98 184 92 Q178 124 196 136 Q206 122 206 108 Q216 128 212 156 Q204 212 128 222 Z"
          fill="{YEL}"/>
    <g {S} stroke-width="8" fill="none">
      <path d="M104 66 Q94 54 104 42 Q114 30 104 18"/>
      <path d="M134 62 Q124 50 134 38 Q144 26 134 14"/>
    </g>
    <g stroke="{CREAM}" stroke-width="4" fill="none" stroke-linecap="round">
      <path d="M104 66 Q94 54 104 42 Q114 30 104 18"/>
      <path d="M134 62 Q124 50 134 38 Q144 26 134 14"/>
    </g>
    <path d="M48 190 Q48 170 76 168 L180 168 Q208 170 208 190 L202 214 Q198 230 176 232 L80 232 Q58 230 54 214 Z"
          fill="#B8C2CC" {S} stroke-width="9"/>
    <path d="M62 196 L194 196" stroke="#E5EAEF" stroke-width="6" stroke-linecap="round"/>
    <path d="M82 80 L174 80 L162 180 Q160 194 144 194 L112 194 Q96 194 94 180 Z" fill="#CFD7DF" {S} stroke-width="9"/>
    <ellipse cx="128" cy="82" rx="46" ry="12" fill="#8B5A2B" {S} stroke-width="8"/>
    <ellipse cx="120" cy="80" rx="22" ry="5" fill="#E8C9A0"/>
    <path d="M104 100 L110 176" stroke="#F2F5F8" stroke-width="8" stroke-linecap="round"/>
    <path d="M88 118 L168 118" stroke="#9AA6B2" stroke-width="5"/>
    <path d="M112 132 L140 132 L126 152 L142 152 L114 178 L122 158 L108 158 Z" fill="{YEL}" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
    '''
    return svg(256, 256, b)


def icon_mvp():
    mvp = text_d("MVP", 40, 128, 222, track=2)
    crown = ("M58 150 L46 70 L90 108 L128 50 L166 108 L210 70 L198 150 Z")
    b = f'''
    <circle cx="128" cy="116" r="100" fill="{BLUE}" {S} stroke-width="10"/>
    <circle cx="128" cy="116" r="82" fill="none" stroke="{CREAM}" stroke-width="5" stroke-dasharray="3 11" stroke-linecap="round"/>
    <path d="{crown}" transform="translate(0,6)" fill="{GOLD_DD}" {S} stroke-width="9"/>
    <path d="{crown}" fill="{YEL}" {S} stroke-width="9"/>
    <rect x="56" y="140" width="144" height="22" rx="6" fill="{GOLD_D}" {S} stroke-width="8"/>
    <circle cx="46" cy="66" r="11" fill="{RED}" {S} stroke-width="7"/>
    <circle cx="128" cy="44" r="12" fill="{GREEN}" {S} stroke-width="7"/>
    <circle cx="210" cy="66" r="11" fill="{RED}" {S} stroke-width="7"/>
    <circle cx="128" cy="116" r="11" fill="{RED}" {S} stroke-width="6"/>
    <circle cx="92" cy="128" r="7" fill="{GREEN}" {S} stroke-width="5"/>
    <circle cx="164" cy="128" r="7" fill="{GREEN}" {S} stroke-width="5"/>
    <path d="M70 92 L76 132" stroke="{CREAM}" stroke-width="7" stroke-linecap="round"/>
    <path d="M30 196 L52 186 L52 228 L30 238 L40 216 Z" fill="#B32632" {S} stroke-width="7"/>
    <path d="M226 196 L204 186 L204 228 L226 238 L216 216 Z" fill="#B32632" {S} stroke-width="7"/>
    <path d="M48 184 Q128 168 208 184 L208 226 Q128 210 48 226 Z" fill="{RED}" {S} stroke-width="8"/>
    <path d="{mvp}" fill="{CREAM}"/>
    {sparkle(222, 26, 18, sw=5)}
    '''
    return svg(256, 256, b)


ICONS = {"icon_rupee": icon_rupee, "icon_star": icon_star, "icon_timer": icon_timer,
         "icon_carrybag": icon_carrybag, "icon_boost": icon_boost, "icon_mvp": icon_mvp}

# ---------------------------------------------------------------- STAMPS (512)

def distress(img, seed, strength=1.0):
    """Knock ink-missing blotches, specks and light dry streaks out of the alpha channel."""
    rng = np.random.default_rng(seed)
    w, h = img.size
    a = np.asarray(img).astype(np.float32)
    n = Image.fromarray((rng.random((h // 8, w // 8)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    n = np.asarray(n.filter(ImageFilter.GaussianBlur(4))).astype(np.float32) / 255
    blot = np.clip((n - 0.25) / 0.04, 0, 1)          # coarse missing-ink patches
    sp = (rng.random((h, w)) > 0.012).astype(np.float32) * 255
    sp = np.asarray(Image.fromarray(sp.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.9))).astype(np.float32) / 255
    sp = np.clip((sp - 0.35) / 0.3, 0, 1)            # fine specks
    st = Image.fromarray((rng.random((h // 3, 1)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    st = np.asarray(st).astype(np.float32) / 255
    streak = np.where(st > 0.9, 0.78, 1.0)            # faint dry-brush streaks
    m = blot * sp * streak
    a[..., 3] *= m * 0.95
    return Image.fromarray(a.astype(np.uint8))


def stamp_layers(base_body, ink_body, rot, size=512):
    base = render_ss(svg(size, size, f'<g transform="rotate({rot} 256 256)">{base_body}</g>'), size)
    ink = render_ss(svg(size, size, f'<g transform="rotate({rot} 256 256)">{ink_body}</g>'), size)
    return base, ink


def stamp_win():
    c = "#2A9D8F"
    top = arc_text_d("NAMMA MART", 34, 256, 256, 172, 0, top=True, track=4)
    bot = arc_text_d("SHIFT COMPLETE", 30, 256, 256, 196, 180, top=False, track=3)
    l1 = text_d("5-STAR", fit_size("5-STAR", 246, 84), 256, 286)
    l2 = text_d("ANNA!", fit_size("ANNA!", 176, 80), 256, 362)
    base = f'''<circle cx="256" cy="256" r="236" fill="{CREAM}" fill-opacity="0.92" stroke="{INK}" stroke-width="8"/>'''
    ink = f'''
      <circle cx="256" cy="256" r="222" fill="none" stroke="{c}" stroke-width="16"/>
      <circle cx="256" cy="256" r="150" fill="none" stroke="{c}" stroke-width="7"/>
      <circle cx="256" cy="256" r="140" fill="none" stroke="{c}" stroke-width="3"/>
      <path d="{top}" fill="{c}"/><path d="{bot}" fill="{c}"/>
      <polygon points="{star_pts(256-180, 256, 15, 6.5)}" fill="{c}"/>
      <polygon points="{star_pts(256+180, 256, 15, 6.5)}" fill="{c}"/>
      <polygon points="{star_pts(204, 200, 20, 8.5)}" fill="{c}" stroke="{c}" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="{star_pts(256, 186, 27, 11.5)}" fill="{c}" stroke="{c}" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="{star_pts(308, 200, 20, 8.5)}" fill="{c}" stroke="{c}" stroke-width="3" stroke-linejoin="round"/>
      <path d="{l1}" fill="{c}"/>
      <rect x="158" y="298" width="196" height="6" rx="3" fill="{c}"/>
      <path d="{l2}" fill="{c}"/>
    '''
    return stamp_layers(base, ink, -12)


def stamp_mid():
    c = "#F08C00"
    l1 = text_d("SWALPA", fit_size("SWALPA", 330, 92), 256, 268)
    l2 = text_d("ADJUST!", fit_size("ADJUST!", 330, 92), 256, 372)
    small = text_d("NAMMA MART", 22, 256, 186, track=8)
    small2 = text_d("OKAY-OKAY SERVICE", 22, 256, 402, track=3)
    # wavy (wobbly) rectangle shape
    def wob(x0, y0, x1, y1, amp, n=10):
        pts = []
        for i in range(n + 1):
            pts.append((x0 + (x1 - x0) * i / n, y0 + (amp if i % 2 else -amp)))
        for i in range(1, n + 1):
            pts.append((x1 + (amp if i % 2 else -amp), y0 + (y1 - y0) * i / n))
        for i in range(1, n + 1):
            pts.append((x1 - (x1 - x0) * i / n, y1 + (amp if i % 2 else -amp)))
        for i in range(1, n):
            pts.append((x0 + (amp if i % 2 else -amp), y1 - (y1 - y0) * i / n))
        return "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + " Z"
    base = f'<path d="{wob(36,108,476,432,4,22)}" fill="{CREAM}" fill-opacity="0.92" stroke="{INK}" stroke-width="8" stroke-linejoin="round"/>'
    ink = f'''
      <rect x="54" y="126" width="404" height="288" rx="26" fill="none" stroke="{c}" stroke-width="15"/>
      <rect x="72" y="144" width="368" height="252" rx="16" fill="none" stroke="{c}" stroke-width="4"/>
      <path d="{small}" fill="{c}"/>
      <path d="{l1}" fill="{c}"/>
      <path d="M106 294 Q146 278 186 294 T266 294 T346 294 T406 294" fill="none" stroke="{c}" stroke-width="8" stroke-linecap="round"/>
      <path d="{l2}" fill="{c}"/>
      <path d="M92 140 L108 120 M420 140 L404 120" stroke="{c}" stroke-width="0"/>
    '''
    return stamp_layers(base, ink, 8)


def stamp_lose():
    c = "#E63946"
    l1 = text_d("UPI FAILED", fit_size("UPI FAILED", 330, 70), 256, 250)
    l2 = text_d("CLOSED!", fit_size("CLOSED!", 350, 100), 256, 362)
    tiny = text_d("TXN DECLINED - SHUTTER DOWN", 16, 256, 390, track=2)
    tiny0 = text_d("NAMMA MART", 20, 256, 176, track=8)
    base = f'<rect x="28" y="104" width="456" height="336" rx="30" fill="{CREAM}" fill-opacity="0.92" stroke="{INK}" stroke-width="8"/>'
    ink = f'''
      <rect x="46" y="122" width="420" height="300" rx="20" fill="none" stroke="{c}" stroke-width="16"/>
      <rect x="64" y="140" width="384" height="264" rx="10" fill="none" stroke="{c}" stroke-width="4"/>
      <path d="{tiny0}" fill="{c}"/>
      <path d="{l1}" fill="{c}"/>
      <path d="M86 270 L240 270 M272 270 L426 270" stroke="{c}" stroke-width="7" stroke-linecap="round"/>
      <path d="M248 262 L264 278 M264 262 L248 278" stroke="{c}" stroke-width="6" stroke-linecap="round"/>
      <path d="{l2}" fill="{c}"/>
      <path d="{tiny}" fill="{c}"/>
    '''
    return stamp_layers(base, ink, -9)


STAMPS = {"stamp_win": (stamp_win, 11), "stamp_mid": (stamp_mid, 22), "stamp_lose": (stamp_lose, 8)}

if __name__ == "__main__":
    for name, fn in ICONS.items():
        img = render_ss(fn(), 256, 3)
        img.save(f"{OUT}/{name}.png", optimize=True)
        print("saved", name, img.size)
    for name, (fn, seed) in STAMPS.items():
        base, ink = fn()
        ink = distress(ink, seed)
        out = Image.alpha_composite(base, ink)
        out.save(f"{OUT}/{name}.png", optimize=True)
        print("saved", name, out.size)
