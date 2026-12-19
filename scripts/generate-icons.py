from __future__ import annotations

import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT_DIR = Path("assets")
OUT_DIR.mkdir(parents=True, exist_ok=True)

SIZE = 1024
SS = 3  # 3x supersampling for crisp curves & ticks at 1024px
W = SIZE * SS
H = SIZE * SS

# Palette inspired by the reference cockpit icon, elevated for MotoVault
BG_DARK = (12, 15, 22, 255)
PANEL_DARK = (21, 26, 36, 255)
TICK_DIM = (58, 69, 88, 255)
RIM_WHITE = (242, 246, 252, 255)
STEEL = (148, 163, 184, 255)
ENGINE_SLATE = (67, 79, 99, 255)

THEMES = {
    "production": {
        "primary": (255, 68, 56, 255),      # crimson-coral
        "primary_hi": (255, 130, 108, 255),
        "accent": (14, 198, 242, 255),      # cyan drop & fork highlight
        "glow": (255, 68, 56, 95),
    },
    "test": {
        "primary": (245, 158, 11, 255),     # amber-gold for QA/test builds
        "primary_hi": (253, 224, 71, 255),
        "accent": (45, 212, 191, 255),      # teal highlight
        "glow": (245, 158, 11, 95),
    },
}


def lerp_color(c1, c2, t: float):
    t = max(0.0, min(1.0, t))
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(4))


def draw_rounded_rect(draw: ImageDraw.ImageDraw, box, radius: int, fill=None, outline=None, width: int = 1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def draw_gauge_arc(base_rgba: Image.Image, theme: dict) -> None:
    """Arched fuel/RPM arc with tick marks, vault notches, glow, and needle."""
    cx = W // 2
    cy = int(H * 0.43)
    radius = int(W * 0.34)
    start_deg, end_deg = 198, 342
    total_ticks = 19
    redline_from = 13

    # Soft glow layer behind the redline/accent sweep
    glow_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gdraw = ImageDraw.Draw(glow_layer)
    for i in range(redline_from, total_ticks):
        t = i / (total_ticks - 1)
        ang = math.radians(start_deg + (end_deg - start_deg) * t)
        x = cx + math.cos(ang) * radius
        y = cy + math.sin(ang) * radius
        r = int(W * 0.032)
        gdraw.ellipse([x - r, y - r, x + r, y + r], fill=theme["glow"])
    glow_layer = glow_layer.filter(ImageFilter.GaussianBlur(radius=int(W * 0.025)))
    base_rgba.alpha_composite(glow_layer)

    draw = ImageDraw.Draw(base_rgba)

    # Background arc track
    track_w = int(W * 0.022)
    draw.arc(
        [cx - radius, cy - radius, cx + radius, cy + radius],
        start=start_deg,
        end=end_deg,
        fill=TICK_DIM,
        width=track_w,
    )

    # Active sweep arc (first ~70% to redline)
    sweep_end = start_deg + (end_deg - start_deg) * 0.72
    draw.arc(
        [cx - radius, cy - radius, cx + radius, cy + radius],
        start=start_deg,
        end=sweep_end,
        fill=theme["primary"],
        width=track_w,
    )

    # Radial gauge ticks
    for i in range(total_ticks):
        t = i / (total_ticks - 1)
        ang = math.radians(start_deg + (end_deg - start_deg) * t)
        major = (i % 3 == 0) or (i >= redline_from)
        inner_r = radius - (int(W * 0.056) if major else int(W * 0.036))
        outer_r = radius + int(W * 0.014)
        color = theme["primary_hi"] if i >= redline_from else (RIM_WHITE if major else TICK_DIM)
        width = int(W * 0.011) if major else int(W * 0.0065)

        x1, y1 = cx + math.cos(ang) * inner_r, cy + math.sin(ang) * inner_r
        x2, y2 = cx + math.cos(ang) * outer_r, cy + math.sin(ang) * outer_r
        draw.line([(x1, y1), (x2, y2)], fill=color, width=width)

    # Gauge needle pointing toward the upper-right sweep
    needle_ang = math.radians(296)
    nx = cx + math.cos(needle_ang) * (radius * 0.78)
    ny = cy + math.sin(needle_ang) * (radius * 0.78)
    draw.line([(cx, cy + int(H * 0.03)), (nx, ny)], fill=theme["primary_hi"], width=int(W * 0.011))

    # Sculpted fuel drop in the center of the gauge
    drop_cx, drop_cy = cx, int(H * 0.255)
    drop_r = int(W * 0.052)
    top_pt = (drop_cx, drop_cy - int(drop_r * 1.95))
    left_pt = (drop_cx - drop_r, drop_cy + int(drop_r * 0.25))
    right_pt = (drop_cx + drop_r, drop_cy + int(drop_r * 0.25))
    draw.polygon([top_pt, left_pt, right_pt], fill=theme["accent"])
    draw.pieslice(
        [drop_cx - drop_r, drop_cy - int(drop_r * 0.75), drop_cx + drop_r, drop_cy + int(drop_r * 1.25)],
        start=0,
        end=180,
        fill=theme["accent"],
    )
    # Specular highlight on drop
    draw.ellipse(
        [
            drop_cx - int(drop_r * 0.52),
            drop_cy - int(drop_r * 0.15),
            drop_cx - int(drop_r * 0.12),
            drop_cy + int(drop_r * 0.55),
        ],
        fill=(224, 248, 255, 190),
    )


def draw_wheel(draw: ImageDraw.ImageDraw, cx: int, cy: int, outer_r: int, theme: dict) -> None:
    tire_w = int(outer_r * 0.30)
    draw.ellipse([cx - outer_r, cy - outer_r, cx + outer_r, cy + outer_r], outline=RIM_WHITE, width=tire_w)

    inner_r = outer_r - tire_w + int(outer_r * 0.02)
    draw.ellipse([cx - inner_r, cy - inner_r, cx + inner_r, cy + inner_r], fill=PANEL_DARK)

    # Brake rotor ring & spokes
    rotor_r = int(inner_r * 0.78)
    draw.ellipse([cx - rotor_r, cy - rotor_r, cx + rotor_r, cy + rotor_r], outline=theme["primary"], width=int(outer_r * 0.06))
    for k in range(5):
        ang = math.radians(k * 72 - 18)
        x2 = cx + math.cos(ang) * rotor_r
        y2 = cy + math.sin(ang) * rotor_r
        draw.line([(cx, cy), (x2, y2)], fill=STEEL, width=max(4, int(outer_r * 0.055)))

    hub_r = int(outer_r * 0.18)
    draw.ellipse([cx - hub_r, cy - hub_r, cx + hub_r, cy + hub_r], fill=theme["primary"])
    draw.ellipse([cx - hub_r // 2, cy - hub_r // 2, cx + hub_r // 2, cy + hub_r // 2], fill=BG_DARK)


def draw_streetfighter(base_rgba: Image.Image, theme: dict) -> None:
    """Aggressive streetfighter motorcycle layered over the lower cockpit."""
    # Headlight beam cone
    beam = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    bdraw = ImageDraw.Draw(beam)
    bdraw.polygon(
        [
            (int(W * 0.72), int(H * 0.51)),
            (int(W * 0.96), int(H * 0.41)),
            (int(W * 0.96), int(H * 0.64)),
        ],
        fill=(theme["accent"][0], theme["accent"][1], theme["accent"][2], 55),
    )
    beam = beam.filter(ImageFilter.GaussianBlur(radius=int(W * 0.02)))
    base_rgba.alpha_composite(beam)

    draw = ImageDraw.Draw(base_rgba)

    rear_x, rear_y = int(W * 0.27), int(H * 0.72)
    front_x, front_y = int(W * 0.73), int(H * 0.72)
    wheel_r = int(W * 0.135)

    # Wheels first
    draw_wheel(draw, rear_x, rear_y, wheel_r, theme)
    draw_wheel(draw, front_x, front_y, wheel_r, theme)

    # Twin-spar swingarm & underbelly engine
    draw.line([(rear_x, rear_y), (int(W * 0.49), int(H * 0.71))], fill=STEEL, width=int(W * 0.024))
    draw.polygon(
        [
            (int(W * 0.40), int(H * 0.61)),
            (int(W * 0.58), int(H * 0.61)),
            (int(W * 0.60), int(H * 0.74)),
            (int(W * 0.42), int(H * 0.75)),
        ],
        fill=ENGINE_SLATE,
    )

    # Upside-down front forks (accent colored)
    draw.line(
        [(int(W * 0.64), int(H * 0.46)), (front_x, front_y)],
        fill=theme["accent"],
        width=int(W * 0.032),
    )

    # Swept exhaust silencer
    draw.polygon(
        [
            (int(W * 0.52), int(H * 0.69)),
            (int(W * 0.23), int(H * 0.61)),
            (int(W * 0.24), int(H * 0.66)),
            (int(W * 0.51), int(H * 0.73)),
        ],
        fill=STEEL,
    )

    # Sculpted tank & tail cowl
    draw.polygon(
        [
            (int(W * 0.18), int(H * 0.51)),  # sharp tail tip
            (int(W * 0.37), int(H * 0.56)),
            (int(W * 0.47), int(H * 0.49)),  # tank peak
            (int(W * 0.63), int(H * 0.51)),
            (int(W * 0.58), int(H * 0.62)),
            (int(W * 0.36), int(H * 0.62)),
        ],
        fill=theme["primary"],
    )

    # Rider seat step
    draw.polygon(
        [
            (int(W * 0.26), int(H * 0.54)),
            (int(W * 0.44), int(H * 0.55)),
            (int(W * 0.42), int(H * 0.59)),
            (int(W * 0.28), int(H * 0.58)),
        ],
        fill=BG_DARK,
    )

    # Angular LED headlamp mask
    draw.polygon(
        [
            (int(W * 0.63), int(H * 0.45)),
            (int(W * 0.75), int(H * 0.48)),
            (int(W * 0.71), int(H * 0.58)),
            (int(W * 0.62), int(H * 0.55)),
        ],
        fill=RIM_WHITE,
    )


def render_icon(theme_name: str, adaptive_foreground_only: bool = False) -> Image.Image:
    theme = THEMES[theme_name]
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(canvas)

    if not adaptive_foreground_only:
        pad = int(W * 0.04)
        radius = int(W * 0.22)
        draw_rounded_rect(
            draw,
            [pad, pad, W - pad, H - pad],
            radius=radius,
            fill=BG_DARK,
            outline=theme["primary"],
            width=int(W * 0.022),
        )
        # Subtle vault corner rivets
        inset = int(W * 0.095)
        for rx, ry in [
            (inset, inset),
            (W - inset, inset),
            (inset, H - inset),
            (W - inset, H - inset),
        ]:
            rr = int(W * 0.012)
            draw.ellipse([rx - rr, ry - rr, rx + rr, ry + rr], fill=STEEL)

    draw_gauge_arc(canvas, theme)
    draw_streetfighter(canvas, theme)

    out = canvas.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
    return out


def main() -> None:
    # Default production icons used by Expo prebuild
    render_icon("production", adaptive_foreground_only=False).convert("RGB").save(OUT_DIR / "icon.png")
    render_icon("production", adaptive_foreground_only=True).save(OUT_DIR / "adaptive-icon.png")
    render_icon("production", adaptive_foreground_only=True).save(OUT_DIR / "splash-icon.png")

    # Separate test variants if you want to swap in app.config.ts for test builds
    render_icon("test", adaptive_foreground_only=False).convert("RGB").save(OUT_DIR / "icon-test.png")
    render_icon("test", adaptive_foreground_only=True).save(OUT_DIR / "adaptive-icon-test.png")

    print("Generated MotoVault cockpit icons in assets/: icon.png, adaptive-icon.png, splash-icon.png, icon-test.png, adaptive-icon-test.png")


if __name__ == "__main__":
    main()