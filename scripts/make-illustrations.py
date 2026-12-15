"""Generate the hand-made SVG illustrations for software cards (public/software/*.svg).

Run:  python3 scripts/make-illustrations.py   (needs ffmpeg for the FEniCS logo embedding)
Colours follow the site palette; all drawings sit on white (cards show figures on white).
Animations are CSS-only and disabled under prefers-reduced-motion.
"""
import base64
import math
import os
import random
import subprocess
import tempfile

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "software")
INK, MUTED, LINE, ACCENT = "#1d1b18", "#6b655c", "#e7e0d4", "#c8442b"
SANS = "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
NO_MOTION = "@media (prefers-reduced-motion: reduce) { * { animation: none !important; } }"


def svg(body: str, style: str = "", w: int = 800, h: int = 500) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" '
        f'font-family="{SANS}">\n<style>{style} {NO_MOTION}</style>\n'
        f'<rect width="{w}" height="{h}" fill="#fff"/>\n{body}\n</svg>\n'
    )


def title(name: str, y: int = 92) -> str:
    return f'<text x="400" y="{y}" text-anchor="middle" font-family="{MONO}" font-size="46" font-weight="600" fill="{INK}">{name}</text>'


def write(name: str, content: str) -> None:
    with open(os.path.join(OUT, name), "w") as f:
        f.write(content)
    print("wrote", name, len(content), "bytes")


def ap(p: float) -> float:
    if p < 0.03:
        return -85 + p / 0.03 * 125
    if p < 0.06:
        return 40 - (p - 0.03) / 0.03 * 25
    if p < 0.32:
        return 15 - (p - 0.06) / 0.26 * 15
    if p < 0.45:
        return -85 * (1 - math.cos((p - 0.32) / 0.13 * math.pi)) / 2
    return -85


def ap_path(x0, y0, w, h, beats=1, n=60) -> str:
    pts = []
    for i in range(n + 1):
        f = i / n
        v = ap(((f * beats) % 1) * 0.9 + 0.0)
        pts.append(f"{x0 + f * w:.1f},{y0 + h - (v + 85) / 125 * h:.1f}")
    return "M" + " L".join(pts)


# ---------------------------------------------------------------- odezoo: a library of cell models, name carved in the shelf
def odezoo() -> str:
    random.seed(7)
    shelves = [
        ["Beeler–Reuter", "Noble 1962", "Luo–Rudy 1991", "FitzHugh–Nagumo", "Courtemanche",
         "Nygren 1998", "Winslow 1999", "Faber–Rudy 2000", "Pandit 2001", "Fox 2002", "Bondarenko 2004"],
        ["ten Tusscher 2006", "Grandi 2010", "O'Hara–Rudy 2011", "Rice 2008", "Land 2017", "Tewari 2016",
         "ToR-ORd", "T-World", "Regazzoni 2022", "Maleckar 2008", "Stewart 2009"],
    ]
    heights = [[160, 166, 172, 176], [164, 170, 176, 184]]
    colors = [ACCENT, "#8f2f1d", "#d9774f", "#e9b44c", "#5b6b73", "#3f4a50", "#a3593a", "#b98b5e", "#7a8b84"]
    wood, wood_d, wood_l = "#b98b5e", "#6e4e31", "#e6caa6"
    top_base, plank_h, bot_base = 206, 46, 462
    out = []
    out.append(f'<rect x="40" y="22" width="720" height="456" rx="10" fill="#f6efe4" stroke="{wood}" stroke-width="6"/>')
    out.append(f'<rect x="40" y="{top_base}" width="720" height="{plank_h}" fill="{wood}"/>')
    out.append(f'<rect x="40" y="{top_base}" width="720" height="4" fill="{wood_l}" opacity=".5"/>')
    out.append(f'<rect x="40" y="{top_base + plank_h - 4}" width="720" height="4" fill="{wood_d}" opacity=".35"/>')
    for gy, op in ((top_base + 12, 0.22), (top_base + plank_h - 13, 0.18)):
        out.append(f'<path d="M48 {gy} C 200 {gy - 3}, 320 {gy + 3}, 470 {gy} S 700 {gy - 2}, 752 {gy}" stroke="{wood_d}" stroke-width="1.2" fill="none" opacity="{op}"/>')
    out.append(f'<rect x="40" y="{bot_base}" width="720" height="14" fill="{wood}"/>')
    # the name, carved into the middle shelf: a light lower lip under a dark recess
    ty = top_base + plank_h / 2 + 12
    carve = f'text-anchor="middle" font-family="{MONO}" font-size="34" font-weight="700" letter-spacing="8"'
    out.append(f'<text x="400" y="{ty + 1.6}" {carve} fill="{wood_l}">odezoo</text>')
    out.append(f'<text x="400" y="{ty}" {carve} fill="{wood_d}">odezoo</text>')
    for row, names in enumerate(shelves):
        base = top_base if row == 0 else bot_base
        x = 62
        for i, name in enumerate(names):
            w = random.choice([52, 56, 58, 62])
            h = random.choice(heights[row])
            pulled = name == "ten Tusscher 2006"
            y = base - h - (18 if pulled else 0)
            col = colors[(i * 3 + row * 2) % len(colors)]
            lean = ' transform="rotate(-6 %d %d)"' % (x + w, base) if (row == 0 and i == len(names) - 1) else ""
            cls = ' class="pulled"' if pulled else ""
            out.append(f'<g{lean}{cls}>')
            out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4" fill="{col}"/>')
            out.append(f'<rect x="{x}" y="{y + 12}" width="{w}" height="3" fill="#fff" opacity=".35"/>')
            out.append(f'<rect x="{x}" y="{y + h - 10}" width="{w}" height="3" fill="#fff" opacity=".35"/>')
            out.append(f'<path d="{ap_path(x + 8, y + 19, w - 16, 13)}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".9"/>')
            cx, cy = x + w / 2, y + (34 + h - 10) / 2
            out.append(
                f'<text x="{cx}" y="{cy}" transform="rotate(-90 {cx} {cy})" text-anchor="middle" dominant-baseline="central" '
                f'font-size="11.5" font-weight="600" fill="#fff">{name}</text>'
            )
            out.append("</g>")
            x += w + 6
    style = ".pulled { animation: pull 4s ease-in-out infinite; } @keyframes pull { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }"
    return svg("\n".join(out), style)


# ---------------------------------------------------------------- gotranx: ODE → code generation flow
def gotranx() -> str:
    out = []
    # input .ode file
    out.append(f'<rect x="28" y="70" width="250" height="230" rx="10" fill="#fbf8f3" stroke="{LINE}" stroke-width="2"/>')
    out.append(f'<rect x="28" y="70" width="250" height="34" rx="10" fill="{INK}"/><rect x="28" y="92" width="250" height="12" fill="{INK}"/>')
    out.append(f'<text x="44" y="93" font-family="{MONO}" font-size="15" fill="#fff">model.ode</text>')
    code = [
        ("states(v=-85, m=0, h=0.75)", INK),
        ("parameters(g_Na=23, E_Na=54)", INK),
        ("", INK),
        ("i_Na = g_Na*m**3*h*(v - E_Na)", INK),
        ("dv_dt = -(i_Na + i_K + i_L)", ACCENT),
        ("dm_dt = (m_inf - m)/tau_m", ACCENT),
        ("dh_dt = (h_inf - h)/tau_h", ACCENT),
    ]
    for i, (line, col) in enumerate(code):
        out.append(f'<text x="44" y="{132 + i * 22}" font-family="{MONO}" font-size="12.5" fill="{col}">{line}</text>')
    # CellML input
    out.append(f'<rect x="28" y="340" width="250" height="56" rx="10" fill="#fbf8f3" stroke="{LINE}" stroke-width="2" stroke-dasharray="6 4"/>')
    out.append(f'<text x="44" y="366" font-family="{MONO}" font-size="14" fill="{INK}">model.cellml</text>')
    out.append(f'<text x="44" y="385" font-size="12" fill="{MUTED}">converted with myokit</text>')
    out.append(f'<path class="flow" d="M153 340 V306" stroke="{MUTED}" stroke-width="2" fill="none" marker-end="url(#ah)"/>')
    # gotranx engine
    out.append(f'<path class="flow" d="M280 185 H330" stroke="{INK}" stroke-width="2.5" fill="none" marker-end="url(#ah)"/>')
    out.append(f'<rect x="334" y="90" width="170" height="250" rx="14" fill="{ACCENT}"/>')
    out.append(f'<text x="419" y="133" text-anchor="middle" font-family="{MONO}" font-size="30" font-weight="700" fill="#fff">gotranx</text>')
    for i, (step, sub) in enumerate([("parse", "Lark grammar"), ("symbolic", "SymPy"), ("scheme", "Euler · Rush–Larsen")]):
        y = 150 + i * 62
        out.append(f'<rect x="352" y="{y}" width="134" height="46" rx="8" fill="#fff" opacity=".95"/>')
        out.append(f'<text x="419" y="{y + 20}" text-anchor="middle" font-size="14" font-weight="600" fill="{INK}">{step}</text>')
        out.append(f'<text x="419" y="{y + 37}" text-anchor="middle" font-size="11" fill="{MUTED}">{sub}</text>')
        if i < 2:
            out.append(f'<path d="M419 {y + 46} V{y + 62}" stroke="#fff" stroke-width="2"/>')
    # targets
    targets = [("Python", "model.py"), ("C", "model.h"), ("C++", "model.cpp"), ("CUDA", "model.cu"), ("Julia", "model.jl"), ("UFL", "model_ufl.py")]
    for i, (lang, fname) in enumerate(targets):
        y = 52 + i * 66
        out.append(f'<path class="flow" d="M504 215 C 560 215, 560 {y + 24}, 600 {y + 24}" stroke="{MUTED}" stroke-width="2" fill="none" marker-end="url(#am)"/>')
        out.append(f'<rect x="606" y="{y}" width="166" height="48" rx="10" fill="#fbf8f3" stroke="{LINE}" stroke-width="2"/>')
        out.append(f'<text x="622" y="{y + 21}" font-size="15" font-weight="600" fill="{INK}">{lang}</text>')
        out.append(f'<text x="622" y="{y + 39}" font-family="{MONO}" font-size="12" fill="{MUTED}">{fname}</text>')
    out.append(f'<text x="400" y="470" text-anchor="middle" font-size="15" fill="{MUTED}">write the ODE once, generate solvers for many languages</text>')
    defs = (
        f'<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
        f'<path d="M0 0 L10 5 L0 10 z" fill="{INK}"/></marker>'
        f'<marker id="am" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
        f'<path d="M0 0 L10 5 L0 10 z" fill="{MUTED}"/></marker></defs>'
    )
    style = ".flow { stroke-dasharray: 6 5; animation: flow 1.2s linear infinite; } @keyframes flow { to { stroke-dashoffset: -22; } }"
    return svg(defs + "\n".join(out), style)


# ---------------------------------------------------------------- crossbridge: a sarcomere
def crossbridge() -> str:
    out = []
    zl, zr, m = 90, 710, 400
    actin_rows = [150, 210, 290, 350]
    myosin_rows = [180, 250, 320]
    thin_len = 250

    def zdisc(x):
        pts = " ".join(f"{x + (8 if i % 2 else -8)},{120 + i * 15}" for i in range(18))
        return f'<polyline points="{pts}" fill="none" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>'

    def actin(x0, x1, y):
        beads = []
        step = 9
        n = int(abs(x1 - x0) / step)
        d = 1 if x1 > x0 else -1
        for i in range(n):
            x = x0 + d * i * step
            off = 3.2 * math.sin(i * 0.55)
            beads.append(f'<circle cx="{x:.1f}" cy="{y + off:.1f}" r="4.6" fill="#d9774f"/>')
            beads.append(f'<circle cx="{x + d * 4.5:.1f}" cy="{y - off:.1f}" r="4.6" fill="#e9a07a"/>')
        return "".join(beads)

    # titin (behind)
    for y in myosin_rows:
        for x0, x1 in ((zl, m - 150), (zr, m + 150)):
            pts = " ".join(f"{x0 + (x1 - x0) * i / 40:.1f},{y + 4 * math.sin(i * 1.6):.1f}" for i in range(41))
            out.append(f'<polyline points="{pts}" fill="none" stroke="{LINE}" stroke-width="2"/>')
    # M-line (behind the filaments)
    out.append(f'<line x1="{m}" y1="128" x2="{m}" y2="372" stroke="{INK}" stroke-width="3" stroke-dasharray="6 5"/>')
    # thick filaments with heads; the middle one is thicker and carries the name
    for y in myosin_rows:
        hh = 18 if y == 250 else 7
        out.append(f'<rect x="{m - 165}" y="{y - hh}" width="330" height="{2 * hh}" rx="{hh}" fill="{MUTED if hh == 7 else INK}"/>')
        for x in range(m - 155, m + 156, 16):
            if abs(x - m) < 26:
                continue
            side = -1 if x < m else 1
            for dy in (-1, 1):
                hx, hy = x + side * 9, y + dy * (hh + 10)
                out.append(
                    f'<g class="head"><line x1="{x}" y1="{y + dy * (hh - 1)}" x2="{hx}" y2="{hy}" stroke="{MUTED}" stroke-width="3"/>'
                    f'<ellipse cx="{hx}" cy="{hy}" rx="6" ry="4" fill="{INK}" transform="rotate({side * dy * 30} {hx} {hy})"/></g>'
                )
    out.append(f'<text x="{m}" y="259" text-anchor="middle" font-family="{MONO}" font-size="26" font-weight="700" letter-spacing="1" fill="#fff">crossbridge</text>')
    # Z-discs + thin filaments, moving inward during contraction
    out.append('<g class="left">' + zdisc(zl) + "".join(actin(zl, zl + thin_len, y) for y in actin_rows) + "</g>")
    out.append('<g class="right">' + zdisc(zr) + "".join(actin(zr, zr - thin_len, y) for y in actin_rows) + "</g>")
    style = (
        ".left { animation: inL 2.4s ease-in-out infinite; } .right { animation: inR 2.4s ease-in-out infinite; }"
        " @keyframes inL { 0%,100% { transform: translateX(0); } 45%,60% { transform: translateX(22px); } }"
        " @keyframes inR { 0%,100% { transform: translateX(0); } 45%,60% { transform: translateX(-22px); } }"
    )
    return svg("\n".join(out), style)


# ---------------------------------------------------------------- tissue texture (used by mps and mps-motion)
def tissue(x0, y0, x1, y1, seed, tone):
    random.seed(seed)
    cells = []
    for _ in range(int((x1 - x0) * (y1 - y0) / 260)):
        cx, cy = random.uniform(x0, x1), random.uniform(y0, y1)
        rx, ry = random.uniform(12, 22), random.uniform(4, 6.5)
        rot = random.uniform(-14, 14)
        fill = random.choice(tone)
        cells.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{ry:.1f}" transform="rotate({rot:.1f} {cx:.1f} {cy:.1f})" fill="{fill}" opacity=".85"/>')
    return "".join(cells)


# ---------------------------------------------------------------- mps: cardiac microphysiological system
def mps() -> str:
    out = []
    blue, blue_l = "#4f7fa8", "#d6e5f2"
    out.append(f'<rect x="40" y="40" width="720" height="380" rx="26" fill="#f3f1ee" stroke="#cfc8bd" stroke-width="3"/>')
    out.append('<defs><clipPath id="chamber"><rect x="190" y="214" width="430" height="72" rx="36"/></clipPath></defs>')
    # media channels + ports
    for y, label in ((140, "media channel"), (360, "media channel")):
        out.append(f'<rect x="150" y="{y - 17}" width="500" height="34" rx="17" fill="{blue_l}" stroke="{blue}" stroke-width="2"/>')
        out.append(f'<line class="flow" x1="168" y1="{y}" x2="632" y2="{y}" stroke="{blue}" stroke-width="3" stroke-linecap="round"/>')
        for x in (130, 670):
            out.append(f'<circle cx="{x}" cy="{y}" r="26" fill="#fff" stroke="{blue}" stroke-width="3"/>')
    out.append(f'<text x="130" y="{140 - 36}" text-anchor="middle" font-size="13" fill="{MUTED}">inlet</text>')
    out.append(f'<text x="670" y="{140 - 36}" text-anchor="middle" font-size="13" fill="{MUTED}">outlet</text>')
    # micro-channels (diffusion barrier)
    for x in range(214, 600, 13):
        out.append(f'<rect x="{x}" y="157" width="5" height="57" fill="{blue_l}" stroke="{blue}" stroke-width=".8"/>')
        out.append(f'<rect x="{x}" y="286" width="5" height="57" fill="{blue_l}" stroke="{blue}" stroke-width=".8"/>')
    # cell chamber + tissue
    out.append(f'<rect x="190" y="214" width="430" height="72" rx="36" fill="#f6ddd5" stroke="{ACCENT}" stroke-width="2.5"/>')
    out.append(f'<g clip-path="url(#chamber)" class="beat">{tissue(190, 214, 620, 286, 3, [ACCENT, "#d9774f", "#a63a24", "#e9a07a"])}</g>')
    out.append(f'<rect x="190" y="214" width="430" height="72" rx="36" fill="none" stroke="{ACCENT}" stroke-width="2.5"/>')
    out.append(f'<text x="405" y="266" text-anchor="middle" font-family="{MONO}" font-size="46" font-weight="800" letter-spacing="6" fill="#fff" stroke="#8f2f1d" stroke-width="6" stroke-linejoin="round" paint-order="stroke">mps</text>')
    # cell loading port
    out.append(f'<line x1="98" y1="250" x2="190" y2="250" stroke="{ACCENT}" stroke-width="8" stroke-linecap="round"/>')
    out.append(f'<circle cx="92" cy="250" r="20" fill="#fff" stroke="{ACCENT}" stroke-width="3"/>')
    # labels
    out.append(f'<text x="400" y="100" text-anchor="middle" font-size="14" fill="{blue}">media channels feed the tissue through micro-channels</text>')
    out.append(f'<text x="92" y="292" text-anchor="middle" font-size="12" fill="{ACCENT}">cell</text><text x="92" y="306" text-anchor="middle" font-size="12" fill="{ACCENT}">loading</text>')
    out.append(f'<text x="705" y="255" text-anchor="middle" font-size="13" fill="{ACCENT}">hiPSC-CM</text><text x="705" y="271" text-anchor="middle" font-size="13" fill="{ACCENT}">tissue</text>')
    out.append(f'<line x1="660" y1="258" x2="624" y2="252" stroke="{ACCENT}" stroke-width="1.2"/>')
    style = (
        ".flow { stroke-dasharray: 2 14; animation: flow 1.6s linear infinite; } @keyframes flow { to { stroke-dashoffset: -32; } }"
        " .beat { transform-origin: 405px 250px; animation: beat 1.2s ease-in-out infinite; }"
        " @keyframes beat { 0%,60%,100% { transform: scaleX(1); } 20% { transform: scaleX(.975); } }"
    )
    return svg("\n".join(out), style)


# ---------------------------------------------------------------- mps-motion: tissue with displacement arrows
def mps_motion() -> str:
    out = []
    out.append('<defs><clipPath id="band"><rect x="70" y="160" width="660" height="180" rx="90"/></clipPath></defs>')
    out.append(f'<rect x="30" y="30" width="740" height="440" rx="18" fill="#e9e6e1"/>')
    out.append(f'<rect x="70" y="160" width="660" height="180" rx="90" fill="#d3cec6"/>')
    out.append(f'<g clip-path="url(#band)">{tissue(70, 160, 730, 340, 11, ["#b3ada4", "#9d978e", "#c4bfb7", "#8c867e"])}</g>')
    out.append(f'<rect x="70" y="160" width="660" height="180" rx="90" fill="none" stroke="#8c867e" stroke-width="2"/>')
    cx, cy = 400, 250
    for gx in range(120, 700, 52):
        for gy in (190, 228, 272, 310):
            if 280 < gx < 520 and 220 < gy < 280:
                continue  # leave room for the name
            dx, dy = (cx - gx) * 0.12, (cy - gy) * 0.18
            L = math.hypot(dx, dy)
            if L < 6:
                out.append(f'<circle cx="{gx}" cy="{gy}" r="2.5" fill="{INK}" opacity=".5"/>')
                continue
            ang = math.degrees(math.atan2(dy, dx))
            t = min(1, L / 36)
            col = f"rgb({int(233 - t * 90)},{int(160 - t * 110)},{int(122 - t * 95)})"
            out.append(
                f'<g transform="translate({gx} {gy}) rotate({ang:.1f})"><g class="arrow">'
                f'<line x1="0" y1="0" x2="{L - 6:.1f}" y2="0" stroke="{col}" stroke-width="3" stroke-linecap="round"/>'
                f'<path d="M{L:.1f} 0 L{L - 9:.1f} -5 L{L - 9:.1f} 5 z" fill="{col}"/></g></g>'
            )
    # colour bar
    out.append('<defs><linearGradient id="cb"><stop offset="0" stop-color="rgb(233,160,122)"/><stop offset="1" stop-color="rgb(143,50,27)"/></linearGradient></defs>')
    out.append(f'<rect x="560" y="400" width="170" height="12" rx="6" fill="url(#cb)"/>')
    out.append(f'<text x="560" y="436" font-size="13" fill="{MUTED}">small</text><text x="730" y="436" text-anchor="end" font-size="13" fill="{MUTED}">large</text>')
    out.append(f'<text x="645" y="392" text-anchor="middle" font-size="13" fill="{MUTED}">displacement</text>')
    out.append(f'<text x="400" y="264" text-anchor="middle" font-family="{MONO}" font-size="40" font-weight="700" fill="{INK}" stroke="#fff" stroke-width="9" stroke-linejoin="round" paint-order="stroke">mps-motion</text>')
    out.append(f'<text x="70" y="428" font-size="14" fill="{MUTED}">optical-flow displacement during contraction</text>')
    style = (
        ".arrow { transform-origin: 0 0; animation: beat 1.2s ease-in-out infinite; }"
        " @keyframes beat { 0%,70%,100% { transform: scaleX(.15); opacity: .35; } 22% { transform: scaleX(1); opacity: 1; } }"
    )
    return svg("\n".join(out), style)



# ---------------------------------------------------------------- shared helpers for the new logos
def polyline(pts) -> str:
    return "M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in pts)


def length(pts) -> float:
    return sum(math.dist(pts[i], pts[i + 1]) for i in range(len(pts) - 1))


def quad(p0, c, p2, t):
    return tuple((1 - t) ** 2 * p0[k] + 2 * t * (1 - t) * c[k] + t ** 2 * p2[k] for k in (0, 1))


DRAW = ".draw { stroke-dasharray: 1; animation: draw 3.2s ease-in-out infinite; } @keyframes draw { 0% { stroke-dashoffset: 1; } 55%,100% { stroke-dashoffset: 0; } }"
ARROWS = (
    f'<defs><marker id="aa" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">'
    f'<path d="M0 0 L10 5 L0 10 z" fill="{ACCENT}"/></marker>'
    f'<marker id="ai" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">'
    f'<path d="M0 0 L10 5 L0 10 z" fill="{MUTED}"/></marker></defs>'
)


# ---------------------------------------------------------------- ap_features: an annotated action potential, name resting on V_rest
def ap_features() -> str:
    x0, x1, yr, yp = 70, 730, 392, 108
    k = 0.45 / 0.56  # the AP fills t in [0.08, 0.64]; the rest is the resting line
    ts = [i / 600 for i in range(601)]
    vs = [ap((t - 0.08) * k) if t >= 0.08 else -85 for t in ts]
    X = lambda t: x0 + t * (x1 - x0)
    Y = lambda v: yr - (v + 85) / 125 * (yr - yp)
    pts = [(X(t), Y(v)) for t, v in zip(ts, vs)]
    out = [ARROWS]
    out.append(f'<line x1="{x0}" y1="{yr}" x2="{x1}" y2="{yr}" stroke="{LINE}" stroke-width="2"/>')

    def crossing(level):
        up = next(t for t, v in zip(ts, vs) if v >= level)
        ipeak = vs.index(max(vs))
        down = next(t for t, v in zip(ts[ipeak:], vs[ipeak:]) if v <= level)
        return X(up), X(down)

    for frac, name in ((0.5, "APD50"), (0.9, "APD90")):
        level = 40 - frac * 125
        a, b = crossing(level)
        y = Y(level)
        out.append(f'<line x1="{a + 4:.1f}" y1="{y:.1f}" x2="{b - 4:.1f}" y2="{y:.1f}" stroke="{ACCENT}" stroke-width="2" marker-start="url(#aa)" marker-end="url(#aa)"/>')
        out.append(f'<text x="{(a + b) / 2 + 40:.1f}" y="{y - 9:.1f}" text-anchor="middle" font-size="16" font-weight="600" fill="{ACCENT}">{name}</text>')
    # steepest upstroke tangent
    ua, ub = X(0.08), X(0.08 + 0.03 / k)
    slope = (yp - yr) / (ub - ua)
    out.append(f'<line x1="{ua - 30 / slope:.1f}" y1="{yr + 30}" x2="{ub + 30 / slope:.1f}" y2="{yp - 30}" stroke="{MUTED}" stroke-width="1.6" stroke-dasharray="5 4"/>')
    out.append(f'<text x="{ua - 14:.1f}" y="250" text-anchor="end" font-size="16" fill="{MUTED}">dV/dt</text>')
    out.append(f'<text x="{ua - 14:.1f}" y="270" text-anchor="end" font-size="16" fill="{MUTED}">max</text>')
    out.append(f'<path class="draw" pathLength="1" d="{polyline(pts)}" fill="none" stroke="{INK}" stroke-width="4" stroke-linejoin="round"/>')
    out.append(f'<circle cx="{ub:.1f}" cy="{yp}" r="6" fill="{ACCENT}"/>')
    out.append(f'<text x="{ub + 12:.1f}" y="{yp - 4}" font-size="16" font-weight="600" fill="{ACCENT}">peak</text>')
    out.append(f'<text x="{x1}" y="{yr - 12}" text-anchor="end" font-family="{MONO}" font-size="32" font-weight="700" fill="{INK}">ap_features</text>')
    return svg("\n".join(out), DRAW)


# ---------------------------------------------------------------- cardiac-coordinates: a ventricle with coordinate lines; the name is one of the rings
def cardiac_coordinates() -> str:
    cx, base, depth, a, ai = 400, 96, 332, 200, 148
    W = lambda s, a=a: a * math.sqrt(max(0.0, 1 - s * s))
    Yb = lambda s: base + s * depth
    RY = lambda w: w * 0.17
    ss = [i / 120 for i in range(121)]
    left = [(cx - W(s), Yb(s)) for s in ss]
    right = [(cx + W(s), Yb(s)) for s in reversed(ss)]
    out = ['<defs><linearGradient id="lg" x1="0" y1="1" x2="0" y2="0">'
           f'<stop offset="0" stop-color="{ACCENT}"/><stop offset=".55" stop-color="#d9774f"/><stop offset="1" stop-color="#e9b44c"/></linearGradient></defs>']
    body = polyline(left + right) + f" A{a},{RY(a):.1f} 0 0 0 {cx - a},{base} Z"
    out.append(f'<path d="{body}" fill="url(#lg)" stroke="{INK}" stroke-width="2.5" stroke-linejoin="round"/>')
    # circumferential lines (meridians)
    for deg in range(-75, 90, 25):
        th = math.radians(deg)
        pts = [(cx + W(s) * math.sin(th), Yb(s) + RY(W(s)) * math.cos(th)) for s in ss[:-1]]
        out.append(f'<path class="mer" d="{polyline(pts)}" fill="none" stroke="#fff" stroke-width="1.4" opacity=".6"/>')
    # longitudinal rings; s=0.38 carries the name
    for s in (0.18, 0.58, 0.76, 0.9):
        w = W(s)
        out.append(f'<path d="M{cx - w:.1f},{Yb(s):.1f} A{w:.1f},{RY(w):.1f} 0 0 0 {cx + w:.1f},{Yb(s):.1f}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".75"/>')
    w = W(0.38)
    out.append(f'<path id="ring" d="M{cx - w:.1f},{Yb(0.38):.1f} A{w:.1f},{RY(w):.1f} 0 0 0 {cx + w:.1f},{Yb(0.38):.1f}" fill="none"/>')
    out.append(f'<text font-family="{MONO}" font-size="27" font-weight="700" fill="#fff" stroke="#7d2a17" stroke-width="5" stroke-linejoin="round" paint-order="stroke">'
               '<textPath href="#ring" startOffset="50%" text-anchor="middle">cardiac-coordinates</textPath></text>')
    # base: the wall (transmural) and the cavity
    out.append(f'<ellipse cx="{cx}" cy="{base}" rx="{a}" ry="{RY(a):.1f}" fill="#f1cf86" stroke="{INK}" stroke-width="2.5"/>')
    out.append(f'<ellipse cx="{cx}" cy="{base + 4}" rx="{ai}" ry="{RY(ai):.1f}" fill="#3a1f17"/>')
    style = ".mer { stroke-dasharray: 6 5; animation: flow 2.4s linear infinite; } @keyframes flow { to { stroke-dashoffset: -22; } }"
    return svg("\n".join(out), style)


# ---------------------------------------------------------------- cardiac-geometriesx: heart → surface → mesh, the name carried by the process arrow
def ventricle_grid(cx, base, depth, a, ns=12, nt=12):
    """Front half of a truncated ellipsoid: rows over s (base→apex), columns over theta (left→right)."""
    W = lambda s: a * math.sqrt(max(0.0, 1 - s * s))
    P = lambda s, th: (cx + W(s) * math.sin(th), base + s * depth + 0.2 * W(s) * math.cos(th))
    ss = [0.985 * i / ns for i in range(ns + 1)]
    ths = [-math.pi / 2 + math.pi * j / nt for j in range(nt + 1)]
    return [[P(s, th) for th in ths] for s in ss], ths, W


def heart_stage(cx, base, depth, a, mode, colour=None, tilt=-18):
    parts = []
    for (dx, scale, behind) in ((-0.62 * a, 0.7, True), (0, 1.0, False)):
        x0, aa, dd = cx + dx, a * scale, depth * (0.78 if behind else 1)
        grid, ths, W = ventricle_grid(x0, base + (8 if behind else 0), dd, aa)
        y0 = base + (8 if behind else 0)
        sil = [row[0] for row in grid] + [row[-1] for row in reversed(grid)]
        back = [(x0 + aa * math.sin(t), y0 + 0.2 * aa * math.cos(t)) for t in [math.pi / 2 + math.pi * i / 24 for i in range(25)]]
        outline = polyline(sil + back) + " Z"
        rim = f'<ellipse cx="{x0:.1f}" cy="{y0}" rx="{aa:.1f}" ry="{0.2 * aa:.1f}" fill="#3a1f17" stroke="{INK}" stroke-width="2"/>'
        if mode == "outline":
            parts.append(f'<path d="{outline}" fill="none" stroke="{MUTED}" stroke-width="1.3" opacity=".35"/>')
        elif mode == "mean":
            parts.append(f'<path d="{outline}" fill="#f6ddd5" fill-opacity=".85" stroke="{INK}" stroke-width="2.2"/>{rim}')
        elif mode == "smooth":
            parts.append(f'<path d="{outline}" fill="url(#{"hr" if behind else "hl"})" stroke="{INK}" stroke-width="2"/>{rim}')
        elif mode == "surface":
            lines = [polyline(row) for row in grid[2::2]] + [polyline([row[j] for row in grid]) for j in range(2, len(ths) - 1, 2)]
            parts.append(f'<path d="{outline}" fill="#fbf8f3" stroke="{INK}" stroke-width="2"/>'
                         f'<path d="{" ".join(lines)}" fill="none" stroke="{INK}" stroke-width="1" opacity=".55"/>{rim}')
        else:
            tris = []
            for i in range(len(grid) - 1):
                for j in range(len(ths) - 1):
                    shade = 0.45 + 0.55 * math.cos((ths[j] + ths[j + 1]) / 2 + 0.35)
                    base_rgb = (0xe0, 0x8a, 0x62) if behind else (0xc8, 0x44, 0x2b)
                    col = "#" + "".join(f"{round(c * (0.55 + 0.45 * shade) + 255 * 0.12 * shade):02x}" for c in base_rgb)
                    if colour:
                        col = colour((i + 0.5) / (len(grid) - 1), shade, behind)
                    p00, p01, p10, p11 = grid[i][j], grid[i][j + 1], grid[i + 1][j], grid[i + 1][j + 1]
                    for tri in ((p00, p01, p11), (p00, p11, p10)):
                        tris.append(f'<path d="{polyline(tri)} Z" fill="{col}"/>')
            parts.append(f'<g stroke="#fff" stroke-width=".9" stroke-linejoin="round">{"".join(tris)}</g>'
                         f'<path d="{outline}" fill="none" stroke="{INK}" stroke-width="2"/>{rim}')
    return f'<g transform="rotate({tilt} {cx} {base + depth / 2})">{"".join(parts)}</g>'


def cardiac_geometriesx() -> str:
    out = ['<defs>'
           f'<linearGradient id="hl" x1="0" x2="1"><stop offset="0" stop-color="#e08a62"/><stop offset=".45" stop-color="{ACCENT}"/><stop offset="1" stop-color="#7d2a17"/></linearGradient>'
           '<linearGradient id="hr" x1="0" x2="1"><stop offset="0" stop-color="#f1bfa6"/><stop offset="1" stop-color="#d9774f"/></linearGradient>'
           '</defs>']
    stages = [(150, "smooth", "anatomy"), (400, "surface", "surface"), (650, "mesh", "mesh")]
    for cx, mode, label in stages:
        out.append(heart_stage(cx + 18, 78, 212, 76, mode))
        out.append(f'<text x="{cx}" y="352" text-anchor="middle" font-size="16" fill="{MUTED}">{label}</text>')
    for x in (275, 525):
        out.append(f'<path class="chev" d="M{x - 12},172 L{x + 6},190 L{x - 12},208" fill="none" stroke="{ACCENT}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
    out.append(f'<path d="M70,382 H700 L736,413 L700,444 H70 Q56,444 56,430 V396 Q56,382 70,382 Z" fill="{INK}"/>')
    out.append(f'<path class="belt" d="M84,413 H690" stroke="#fff" stroke-width="44" stroke-dasharray="2 22" opacity=".08"/>')
    out.append(f'<text x="390" y="423" text-anchor="middle" font-family="{MONO}" font-size="29" font-weight="700" letter-spacing="1" fill="#fff">cardiac-geometriesx</text>')
    style = (".chev { animation: nudge 1.6s ease-in-out infinite; } @keyframes nudge { 0%,100% { transform: translateX(0); } 50% { transform: translateX(6px); } }"
             " .belt { animation: run 1s linear infinite; } @keyframes run { to { stroke-dashoffset: -24; } }")
    return svg("\n".join(out), style)


# ---------------------------------------------------------------- fenics_beat: a spiral wave, the name riding between its arms
def fenics_beat() -> str:
    cx, cy, b = 400, 250, 14

    def spiral(off, t0, t1, n=500):
        return [(cx + (b * t + off) * math.cos(t), cy + (b * t + off) * math.sin(t)) for t in (t0 + (t1 - t0) * i / n for i in range(n + 1))]

    out = ['<defs><clipPath id="tissue"><rect x="110" y="18" width="580" height="464" rx="26"/></clipPath></defs>']
    out.append('<rect x="110" y="18" width="580" height="464" rx="26" fill="#fbf1ea"/>')
    arms = (f'<path class="tail" d="{polyline(spiral(-21, 0.9 * math.pi, 6.4 * math.pi))}" fill="none" stroke="#f1bfa6" stroke-width="22" stroke-linecap="round"/>'
            f'<path d="{polyline(spiral(0, 0.9 * math.pi, 6.4 * math.pi))}" fill="none" stroke="{ACCENT}" stroke-width="20" stroke-linecap="round"/>')
    out.append(f'<g clip-path="url(#tissue)">{arms}</g>')
    path = spiral(34, 2.4 * math.pi, 5.2 * math.pi)
    mid = length(spiral(34, 2.4 * math.pi, 3.5 * math.pi))
    out.append(f'<path id="sp" d="{polyline(path)}" fill="none"/>')
    out.append(f'<text font-family="{MONO}" font-size="30" font-weight="700" fill="{INK}">'
               f'<textPath href="#sp" startOffset="{mid:.1f}" text-anchor="middle">fenics_beat</textPath></text>')
    out.append('<rect x="110" y="18" width="580" height="464" rx="26" fill="none" stroke="#e6cfc2" stroke-width="2"/>')
    style = ".tail { animation: glow 1.4s ease-in-out infinite; } @keyframes glow { 0%,100% { opacity: .55; } 50% { opacity: 1; } }"
    return svg("\n".join(out), style)


# ---------------------------------------------------------------- simcardems: electrophysiology drives mechanics; the name bends with the beam
def simcardems() -> str:
    out = [ARROWS, '<defs><linearGradient id="vg" x1="0" x2="1">'
           f'<stop offset="0" stop-color="{ACCENT}"/><stop offset=".5" stop-color="#e08a62"/><stop offset="1" stop-color="#e9b44c"/></linearGradient></defs>']
    out.append(f'<path class="draw" pathLength="1" d="{ap_path(240, 40, 320, 110, n=120)}" fill="none" stroke="{ACCENT}" stroke-width="4" stroke-linejoin="round"/>')
    for x in (300, 400, 500):
        out.append(f'<line x1="{x}" y1="170" x2="{x}" y2="{222 + 0.4 * (1 - ((x - 400) / 290) ** 2) * 80:.0f}" stroke="{MUTED}" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#ai)"/>')
    out.append(f'<text x="414" y="200" font-size="15" fill="{MUTED}">Ca²⁺</text>')
    top = ((110, 250), (400, 330), (690, 250))
    bot = ((110, 340), (400, 420), (690, 340))
    n = 14
    T = [quad(*top, i / n) for i in range(n + 1)]
    B = [quad(*bot, i / n) for i in range(n + 1)]
    beam = [f'<path d="M110,250 Q400,330 690,250 L690,340 Q400,420 110,340 Z" fill="url(#vg)"/>']
    mesh = [f"M{T[i][0]:.1f},{T[i][1]:.1f} L{B[i][0]:.1f},{B[i][1]:.1f}" for i in range(n + 1)]
    mesh += [f"M{T[i][0]:.1f},{T[i][1]:.1f} L{B[i + 1][0]:.1f},{B[i + 1][1]:.1f}" for i in range(n)]
    beam.append(f'<path d="{" ".join(mesh)}" stroke="#fff" stroke-width="1" opacity=".35" fill="none"/>')
    beam.append(f'<path d="M110,250 Q400,330 690,250 L690,340 Q400,420 110,340 Z" fill="none" stroke="{INK}" stroke-width="2.4"/>')
    beam.append('<path id="cl" d="M110,307 Q400,387 690,307" fill="none"/>')
    beam.append(f'<text font-family="{MONO}" font-size="36" font-weight="700" letter-spacing="2" fill="#fff" stroke="#7d2a17" stroke-width="5" stroke-linejoin="round" paint-order="stroke">'
                '<textPath href="#cl" startOffset="50%" text-anchor="middle">simcardems</textPath></text>')
    out.append(f'<g class="beam">{"".join(beam)}</g>')
    for x0 in (86, 690):
        hatch = "".join(f"M{x0},{y} l24,-14" for y in range(244, 362, 14))
        out.append(f'<rect x="{x0}" y="226" width="24" height="134" fill="#fbf8f3" stroke="{INK}" stroke-width="2"/>'
                   f'<path d="{hatch}" stroke="{MUTED}" stroke-width="1.2" fill="none"/>')
    style = DRAW + (" .beam { transform-origin: 400px 330px; animation: beat 3.2s ease-in-out infinite; }"
                    " @keyframes beat { 0%,10%,70%,100% { transform: scaleY(1); } 30% { transform: scaleY(1.06); } }")
    return svg("\n".join(out), style)



# ---------------------------------------------------------------- ukb-atlas: shape atlas → mode sliders (carrying the name) → mesh
def ukb_atlas() -> str:
    random.seed(5)
    out = []
    cloud = [heart_stage(150 + random.gauss(0, 7), 112 + random.gauss(0, 6), 200 * (1 + random.gauss(0, 0.07)),
                         72 * (1 + random.gauss(0, 0.08)), "outline", tilt=-18 + random.gauss(0, 4)) for _ in range(14)]
    out.append("".join(cloud) + heart_stage(150, 112, 200, 72, "mean"))
    # control panel: the atlas' modes of variation
    out.append(f'<rect x="292" y="128" width="216" height="206" rx="16" fill="{INK}"/>')
    out.append(f'<text x="400" y="178" text-anchor="middle" font-family="{MONO}" font-size="31" font-weight="700" fill="#fff">ukb-atlas</text>')
    for i, y in enumerate((222, 260, 298)):
        out.append(f'<text x="314" y="{y + 5}" font-family="{MONO}" font-size="14" fill="#fff" opacity=".6">m{i + 1}</text>')
        out.append(f'<line x1="346" y1="{y}" x2="486" y2="{y}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".25"/>')
        out.append(f'<line x1="416" y1="{y - 7}" x2="416" y2="{y + 7}" stroke="#fff" stroke-width="1.5" opacity=".35"/>')
        out.append(f'<circle class="knob k{i}" cx="416" cy="{y}" r="9" fill="{ACCENT}" stroke="#fff" stroke-width="2"/>')
    for x in (250, 552):
        out.append(f'<path class="chev" d="M{x - 10},214 L{x + 6},231 L{x - 10},248" fill="none" stroke="{ACCENT}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>')
    out.append(f'<g class="morph">{heart_stage(660, 112, 200, 72, "mesh")}</g>')
    for x, label in ((150, "shape atlas"), (400, "modes"), (660, "mesh")):
        out.append(f'<text x="{x}" y="406" text-anchor="middle" font-size="16" fill="{MUTED}">{label}</text>')
    style = (".knob { animation: slide 3.2s ease-in-out infinite; } .k1 { animation-delay: -1.1s; } .k2 { animation-delay: -2.2s; }"
             " @keyframes slide { 0%,100% { transform: translateX(-46px); } 50% { transform: translateX(46px); } }"
             " .chev { animation: nudge 1.6s ease-in-out infinite; } @keyframes nudge { 0%,100% { transform: translateX(0); } 50% { transform: translateX(6px); } }"
             " .morph { transform-origin: 660px 220px; animation: morph 3.2s ease-in-out infinite; }"
             " @keyframes morph { 0%,100% { transform: scale(.94, 1.04); } 50% { transform: scale(1.05, .95); } }")
    return svg("\n".join(out), style)


# ---------------------------------------------------------------- zero-mech: a thick-walled spherical ventricle (the "zero"), the name and a symbolic law in its cavity
def zero_mech() -> str:
    cx, cy, ro, ri = 400, 250, 214, 152
    out = [ARROWS]
    wall = [f'<circle cx="{cx}" cy="{cy}" r="{(ro + ri) / 2}" fill="none" stroke="{ACCENT}" stroke-width="{ro - ri}"/>']
    wall += [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#fff" stroke-width="1.4" opacity=".28"/>' for r in range(ri + 10, ro - 4, 10)]
    wall.append(f'<circle cx="{cx}" cy="{cy}" r="{ro}" fill="none" stroke="{INK}" stroke-width="2.5"/>')
    wall.append(f'<circle cx="{cx}" cy="{cy}" r="{ri}" fill="#fff" stroke="{INK}" stroke-width="2.5"/>')
    for k in range(12):
        t = math.radians(15 + 30 * k)
        out_r0, out_r1 = 122, ri - 5
        wall.append(f'<line x1="{cx + out_r0 * math.cos(t):.1f}" y1="{cy + out_r0 * math.sin(t):.1f}" x2="{cx + out_r1 * math.cos(t):.1f}" y2="{cy + out_r1 * math.sin(t):.1f}" stroke="{MUTED}" stroke-width="2.4" marker-end="url(#ai)"/>')
    out.append(f'<g class="beat">{"".join(wall)}</g>')
    out.append(f'<text x="{cx}" y="{cy + 8}" text-anchor="middle" font-family="{MONO}" font-size="42" font-weight="700" fill="{INK}">zero-mech</text>')
    out.append(f'<text x="{cx}" y="{cy + 46}" text-anchor="middle" font-family="{MONO}" font-size="19" fill="{ACCENT}">σ = μ(λ³ − 1)/λ</text>')
    style = (f".beat {{ transform-origin: {cx}px {cy}px; animation: beat 2.4s ease-in-out infinite; }}"
             " @keyframes beat { 0%,60%,100% { transform: scale(1); } 25% { transform: scale(.95); } }")
    return svg("\n".join(out), style)


# ---------------------------------------------------------------- FEniCS tools: logo + package name
def fenics_card(name: str, logo_b64: str) -> str:
    body = (
        title(name) +
        f'<image x="285" y="125" width="230" height="230" href="data:image/png;base64,{logo_b64}"/>'
        f'<text x="400" y="420" text-anchor="middle" font-size="16" fill="{MUTED}">part of the FEniCSx ecosystem</text>'
    )
    return svg(body)


def fenics_logo_b64(src: str) -> str:
    with tempfile.TemporaryDirectory() as d:
        out = os.path.join(d, "logo.png")
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", src, "-vf", "scale=300:-1", out], check=True)
        return base64.b64encode(open(out, "rb").read()).decode()


if __name__ == "__main__":
    import sys

    write("odezoo.svg", odezoo())
    write("gotranx.svg", gotranx())
    write("crossbridge.svg", crossbridge())
    write("mps.svg", mps())
    write("mps-motion.svg", mps_motion())
    write("ap_features.svg", ap_features())
    write("cardiac-coordinates.svg", cardiac_coordinates())
    write("cardiac-geometriesx.svg", cardiac_geometriesx())
    write("fenics_beat.svg", fenics_beat())
    write("simcardems.svg", simcardems())
    write("ukb-atlas.svg", ukb_atlas())
    write("zero-mech.svg", zero_mech())
    logo = sys.argv[1] if len(sys.argv) > 1 else None
    if logo:
        b64 = fenics_logo_b64(logo)
        for n in ("scifem", "io4dolfinx", "dolfinx-adjoint"):
            write(f"{n}.svg", fenics_card(n, b64))
