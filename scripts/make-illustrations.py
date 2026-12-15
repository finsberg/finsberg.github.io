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


# ---------------------------------------------------------------- odezoo: a library of cell models
def odezoo() -> str:
    random.seed(7)
    shelves = [
        ["Beeler–Reuter 1977", "Noble 1962", "Luo–Rudy 1991", "FitzHugh–Nagumo", "Courtemanche 1998",
         "Nygren 1998", "Winslow 1999", "Faber–Rudy 2000", "Pandit 2001", "Fox 2002", "Bondarenko 2004"],
        ["ten Tusscher 2006", "Grandi 2010", "O'Hara–Rudy 2011", "Rice 2008", "Land 2017", "Tewari 2016",
         "ToR-ORd", "T-World", "Regazzoni 2022", "Maleckar 2008", "Stewart 2009"],
    ]
    colors = [ACCENT, "#8f2f1d", "#d9774f", "#e9b44c", "#5b6b73", "#3f4a50", "#a3593a", "#b98b5e", "#7a8b84"]
    out = []
    # bookcase
    out.append(f'<rect x="40" y="22" width="720" height="456" rx="10" fill="#f6efe4" stroke="#b98b5e" stroke-width="6"/>')
    for base in (240, 462):
        out.append(f'<rect x="40" y="{base}" width="720" height="14" fill="#b98b5e"/>')
    for row, names in enumerate(shelves):
        base = 240 if row == 0 else 462
        x = 62
        for i, name in enumerate(names):
            w = random.choice([52, 56, 58, 62])
            h = random.choice([176, 184, 192, 198])
            pulled = name == "ten Tusscher 2006"
            y = base - h - (18 if pulled else 0)
            col = colors[(i * 3 + row * 2) % len(colors)]
            lean = ' transform="rotate(-6 %d %d)"' % (x + w, base) if (row == 0 and i == len(names) - 1) else ""
            cls = ' class="pulled"' if pulled else ""
            out.append(f'<g{lean}{cls}>')
            out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4" fill="{col}"/>')
            out.append(f'<rect x="{x}" y="{y + 12}" width="{w}" height="3" fill="#fff" opacity=".35"/>')
            out.append(f'<rect x="{x}" y="{y + h - 15}" width="{w}" height="3" fill="#fff" opacity=".35"/>')
            out.append(f'<path d="{ap_path(x + 8, y + 22, w - 16, 18)}" fill="none" stroke="#fff" stroke-width="1.6" opacity=".9"/>')
            cx, cy = x + w / 2, y + h / 2 + 14
            out.append(
                f'<text x="{cx}" y="{cy}" transform="rotate(-90 {cx} {cy})" text-anchor="middle" dominant-baseline="central" '
                f'font-size="13" font-weight="600" fill="#fff">{name}</text>'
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
    out.append(f'<text x="419" y="128" text-anchor="middle" font-family="{MONO}" font-size="22" font-weight="700" fill="#fff">gotranx</text>')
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
    # thick filaments with heads
    for y in myosin_rows:
        out.append(f'<rect x="{m - 165}" y="{y - 7}" width="330" height="14" rx="7" fill="{MUTED}"/>')
        for x in range(m - 155, m + 156, 16):
            if abs(x - m) < 26:
                continue
            side = -1 if x < m else 1
            for dy in (-1, 1):
                hx, hy = x + side * 9, y + dy * 17
                out.append(
                    f'<g class="head"><line x1="{x}" y1="{y + dy * 6}" x2="{hx}" y2="{hy}" stroke="{MUTED}" stroke-width="3"/>'
                    f'<ellipse cx="{hx}" cy="{hy}" rx="6" ry="4" fill="{INK}" transform="rotate({side * dy * 30} {hx} {hy})"/></g>'
                )
    # M-line
    out.append(f'<line x1="{m}" y1="128" x2="{m}" y2="372" stroke="{INK}" stroke-width="3" stroke-dasharray="6 5"/>')
    # Z-discs + thin filaments, moving inward during contraction
    out.append('<g class="left">' + zdisc(zl) + "".join(actin(zl, zl + thin_len, y) for y in actin_rows) + "</g>")
    out.append('<g class="right">' + zdisc(zr) + "".join(actin(zr, zr - thin_len, y) for y in actin_rows) + "</g>")
    # labels
    lab = lambda x, y, tx, ty, t, anchor="middle": (
        f'<line x1="{x}" y1="{y}" x2="{tx}" y2="{ty - 14 if ty > y else ty + 6}" stroke="{MUTED}" stroke-width="1.2"/>'
        f'<text x="{tx}" y="{ty}" text-anchor="{anchor}" font-size="15" fill="{INK}">{t}</text>'
    )
    out.append(lab(zl, 372, zl, 420, "Z-disc"))
    out.append(lab(zr, 372, zr, 420, "Z-disc"))
    out.append(lab(m, 372, m, 420, "M-line"))
    out.append(lab(200, 356, 215, 455, "actin (thin filament)"))
    out.append(lab(560, 326, 585, 455, "myosin (thick filament)"))
    out.append(lab(300, 196, 300, 84, "cross-bridges"))
    out.append(f'<path d="M{zl} 58 V48 H{zr} V58" fill="none" stroke="{MUTED}" stroke-width="1.5"/>')
    out.append(f'<text x="{m}" y="40" text-anchor="middle" font-size="15" fill="{MUTED}">sarcomere ≈ 2 µm</text>')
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
    # cell loading port
    out.append(f'<line x1="98" y1="250" x2="190" y2="250" stroke="{ACCENT}" stroke-width="8" stroke-linecap="round"/>')
    out.append(f'<circle cx="92" cy="250" r="20" fill="#fff" stroke="{ACCENT}" stroke-width="3"/>')
    # labels
    out.append(f'<text x="400" y="466" text-anchor="middle" font-size="15" fill="{INK}">cardiac microphysiological system (heart-on-chip)</text>')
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
    out.append(f'<text x="70" y="96" font-size="17" font-weight="600" fill="{INK}">tissue motion from brightfield video</text>')
    out.append(f'<text x="70" y="122" font-size="14" fill="{MUTED}">optical-flow displacement field during contraction</text>')
    style = (
        ".arrow { transform-origin: 0 0; animation: beat 1.2s ease-in-out infinite; }"
        " @keyframes beat { 0%,70%,100% { transform: scaleX(.15); opacity: .35; } 22% { transform: scaleX(1); opacity: 1; } }"
    )
    return svg("\n".join(out), style)


# ---------------------------------------------------------------- FEniCS tools: logo + package name
def fenics_card(name: str, logo_b64: str) -> str:
    body = (
        f'<text x="400" y="92" text-anchor="middle" font-family="{MONO}" font-size="46" font-weight="600" fill="{INK}">{name}</text>'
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
    logo = sys.argv[1] if len(sys.argv) > 1 else None
    if logo:
        b64 = fenics_logo_b64(logo)
        for n in ("scifem", "io4dolfinx", "dolfinx-adjoint"):
            write(f"{n}.svg", fenics_card(n, b64))
