from __future__ import annotations

import argparse
import io
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

WIDTH = 1920
HEIGHT = 1080

INTENSITY = (
    {"seed": 1101, "chroma_w": 4, "chroma_h": 2, "chroma_shift": 1, "chroma_mix": 0.78, "chroma_noise": 0.017, "chroma_shift_c": 1, "softness": 0.35, "soft_mix": 0.72, "unsharp_radius": 1.1, "unsharp_percent": 42, "luma_grain": 0.010, "luma_mottle": 0.014, "scanline": 0.042, "wobble": 0.55, "band_count": 2, "band_height": (4, 12), "band_shift": (10, 28), "tracking_count": 1, "tracking_height": (5, 10), "tracking_alpha": 0.16, "dropouts": 28, "dust": 90, "scratches": 1, "scratch_alpha": 0.10, "block_bands": 0, "jpeg_quality": 58, "jpeg_blend": 0.24, "vignette": 0.20, "head_height": 8},
    {"seed": 2202, "chroma_w": 5, "chroma_h": 2, "chroma_shift": 2, "chroma_mix": 0.72, "chroma_noise": 0.022, "chroma_shift_c": 2, "softness": 0.48, "soft_mix": 0.66, "unsharp_radius": 1.25, "unsharp_percent": 50, "luma_grain": 0.013, "luma_mottle": 0.018, "scanline": 0.052, "wobble": 0.75, "band_count": 3, "band_height": (5, 16), "band_shift": (16, 44), "tracking_count": 1, "tracking_height": (6, 13), "tracking_alpha": 0.20, "dropouts": 40, "dust": 130, "scratches": 2, "scratch_alpha": 0.14, "block_bands": 0, "jpeg_quality": 46, "jpeg_blend": 0.32, "vignette": 0.27, "head_height": 12},
    {"seed": 3303, "chroma_w": 6, "chroma_h": 3, "chroma_shift": 3, "chroma_mix": 0.66, "chroma_noise": 0.028, "chroma_shift_c": 3, "softness": 0.62, "soft_mix": 0.60, "unsharp_radius": 1.45, "unsharp_percent": 58, "luma_grain": 0.016, "luma_mottle": 0.023, "scanline": 0.062, "wobble": 0.95, "band_count": 4, "band_height": (6, 21), "band_shift": (22, 66), "tracking_count": 2, "tracking_height": (7, 16), "tracking_alpha": 0.24, "dropouts": 54, "dust": 175, "scratches": 3, "scratch_alpha": 0.18, "block_bands": 1, "jpeg_quality": 36, "jpeg_blend": 0.42, "vignette": 0.34, "head_height": 16},
    {"seed": 4404, "chroma_w": 8, "chroma_h": 3, "chroma_shift": 4, "chroma_mix": 0.60, "chroma_noise": 0.035, "chroma_shift_c": 4, "softness": 0.82, "soft_mix": 0.54, "unsharp_radius": 1.7, "unsharp_percent": 66, "luma_grain": 0.020, "luma_mottle": 0.029, "scanline": 0.074, "wobble": 1.18, "band_count": 5, "band_height": (8, 28), "band_shift": (30, 96), "tracking_count": 2, "tracking_height": (8, 21), "tracking_alpha": 0.29, "dropouts": 70, "dust": 230, "scratches": 4, "scratch_alpha": 0.23, "block_bands": 2, "jpeg_quality": 28, "jpeg_blend": 0.50, "vignette": 0.42, "head_height": 21},
)


def to_uint8(arr: np.ndarray) -> np.ndarray:
    return np.clip(arr * 255.0 + 0.5, 0, 255).astype(np.uint8)


def low_freq_noise(rng: np.random.Generator, grid_w: int, grid_h: int) -> np.ndarray:
    raw = rng.normal(0.0, 0.24, (grid_h, grid_w)).astype(np.float32)
    img = Image.fromarray(to_uint8(raw * 0.5 + 0.5)).resize(
        (WIDTH, HEIGHT), Image.Resampling.BICUBIC
    )
    return np.asarray(img, dtype=np.float32) / 127.5 - 1.0


def decimate_plane(plane: np.ndarray, denom_w: int, denom_h: int) -> np.ndarray:
    small = Image.fromarray(to_uint8(plane)).resize(
        (max(64, WIDTH // denom_w), max(64, HEIGHT // denom_h)),
        Image.Resampling.BILINEAR,
    )
    return np.asarray(
        small.resize((WIDTH, HEIGHT), Image.Resampling.BICUBIC), dtype=np.float32
    ) / 255.0


def shift_plane(plane: np.ndarray, dx: int) -> np.ndarray:
    if dx == 0:
        return plane
    idx = np.clip(np.arange(WIDTH) - dx, 0, WIDTH - 1)
    if plane.ndim == 2 and plane.shape[0] == HEIGHT:
        return plane[:, idx]
    return plane[idx]


def grade(rgb: np.ndarray, strength: float) -> np.ndarray:
    luma = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    saturation = 0.94 - 0.10 * strength
    out = luma[..., None] * (1.0 - saturation) + rgb * saturation
    out = out * 0.93 + 0.025
    out[..., 0] += 0.007 + 0.002 * strength
    out[..., 1] += 0.008 + 0.001 * strength
    out[..., 2] += 0.012 + 0.002 * strength
    contrast = 1.04 + 0.02 * strength
    out = (out - 0.34) * contrast + 0.34 + 0.008
    return np.clip(out, 0.0, 1.0)


def tape_signal(rgb: np.ndarray, rng: np.random.Generator, cfg: dict, strength: float) -> np.ndarray:
    ycbcr = Image.fromarray(to_uint8(rgb), "RGB").convert("YCbCr")
    data = np.asarray(ycbcr, dtype=np.float32) / 255.0
    y = data[..., 0]
    cb = decimate_plane(data[..., 1], cfg["chroma_w"], cfg["chroma_h"])
    cr = decimate_plane(data[..., 2], cfg["chroma_w"], cfg["chroma_h"])
    cb = cb * cfg["chroma_mix"] + data[..., 1] * (1.0 - cfg["chroma_mix"])
    cr = cr * cfg["chroma_mix"] + data[..., 2] * (1.0 - cfg["chroma_mix"])

    chroma_shift = cfg["chroma_shift_c"]
    cb = shift_plane(cb, chroma_shift)
    cr = shift_plane(cr, -chroma_shift)

    chroma_mottle = low_freq_noise(rng, 28, 18)
    cb = cb + chroma_mottle * cfg["chroma_noise"]
    cr = cr - chroma_mottle * cfg["chroma_noise"] * 0.85

    y_img = Image.fromarray(to_uint8(y), "L")
    soft = np.asarray(
        y_img.filter(ImageFilter.GaussianBlur(cfg["softness"])), dtype=np.float32
    ) / 255.0
    y = soft * cfg["soft_mix"] + y * (1.0 - cfg["soft_mix"])
    y = np.asarray(
        Image.fromarray(to_uint8(y), "L").filter(
            ImageFilter.UnsharpMask(
                radius=cfg["unsharp_radius"],
                percent=cfg["unsharp_percent"],
                threshold=2,
            )
        ),
        dtype=np.float32,
    ) / 255.0

    luma_mottle = low_freq_noise(rng, 38, 24) * cfg["luma_mottle"]
    luma_noise = rng.normal(0.0, cfg["luma_grain"], (HEIGHT, WIDTH)).astype(np.float32)
    row_noise = rng.normal(0.0, 0.004 + 0.002 * strength, (HEIGHT, 1)).astype(np.float32)
    y = y + luma_mottle + luma_noise + row_noise

    cb = np.clip(cb, 0.0, 1.0)
    cr = np.clip(cr, 0.0, 1.0)
    y = np.clip(y, 0.0, 1.0)
    merged = np.stack([y, cb, cr], axis=-1)
    rgb_out = np.asarray(
        Image.fromarray(to_uint8(merged), "YCbCr").convert("RGB"), dtype=np.float32
    ) / 255.0

    rgb_shift = max(1, int(round(1.0 + strength * 0.9)))
    rgb_out[..., 0] = shift_plane(rgb_out[..., 0], rgb_shift)
    rgb_out[..., 2] = shift_plane(rgb_out[..., 2], -rgb_shift)
    return np.clip(rgb_out, 0.0, 1.0)


def row_wobble(rgb: np.ndarray, rng: np.random.Generator, amp: float) -> np.ndarray:
    rows = np.arange(HEIGHT, dtype=np.float32)
    phase = rng.uniform(0.0, math.tau)
    offsets = np.round(
        amp * 1.7 * np.sin(rows / (HEIGHT / 6.5) + phase)
        + 0.65 * np.sin(rows / (HEIGHT / 23.0) + phase * 0.4)
    ).astype(int)
    jitter = rng.choice(np.array([-1, 0, 1]), size=HEIGHT, p=[0.045, 0.91, 0.045])
    offsets = offsets + jitter
    out = rgb.copy()
    for y, offset in enumerate(offsets):
        if offset:
            out[y] = shift_plane(out[y], int(offset))
    return out


def pick_band_y(rng: np.random.Generator, height: int) -> int:
    protected_top = int(HEIGHT * 0.40)
    protected_bottom = int(HEIGHT * 0.62)
    for _ in range(12):
        y = int(rng.integers(int(HEIGHT * 0.03), HEIGHT - height - int(HEIGHT * 0.04)))
        if y + height <= protected_top or y >= protected_bottom:
            return y
    return int(rng.choice([int(HEIGHT * 0.13), int(HEIGHT * 0.82)]))


def tracking_bands(rgb: np.ndarray, rng: np.random.Generator, cfg: dict) -> np.ndarray:
    out = rgb.copy()
    for _ in range(cfg["band_count"]):
        y0 = pick_band_y(rng, cfg["band_height"][1])
        height = int(rng.integers(cfg["band_height"][0], cfg["band_height"][1] + 1))
        y1 = min(HEIGHT - 1, y0 + height)
        shift_start = int(rng.integers(cfg["band_shift"][0], cfg["band_shift"][1] + 1))
        shift_end = int(rng.integers(cfg["band_shift"][0], cfg["band_shift"][1] + 1))
        if rng.random() < 0.5:
            shift_start = -shift_start
        if rng.random() < 0.5:
            shift_end = -shift_end
        for y in range(y0, y1):
            t = (y - y0) / max(1, y1 - y0 - 1)
            dx = int(round(shift_start + (shift_end - shift_start) * t))
            out[y] = shift_plane(out[y], dx)
        edge_dark = 0.65 + 0.35 * rng.random()
        out[y0] *= edge_dark
        if y1 + 1 < HEIGHT:
            out[y1 + 1] *= 0.72
    return out


def tracking_noise(rgb: np.ndarray, rng: np.random.Generator, cfg: dict) -> np.ndarray:
    out = rgb.copy()
    for _ in range(cfg["tracking_count"]):
        height = int(rng.integers(cfg["tracking_height"][0], cfg["tracking_height"][1] + 1))
        y0 = pick_band_y(rng, height)
        y1 = min(HEIGHT, y0 + height)
        raw = rng.random((y1 - y0, WIDTH // 4), dtype=np.float32)
        streaks = np.repeat(raw, 4, axis=1)[:, :WIDTH]
        streaks = (streaks + np.roll(streaks, 1, axis=1) + np.roll(streaks, -1, axis=1)) / 3.0
        sparks = np.clip((rng.random((y1 - y0, WIDTH // 3), dtype=np.float32) - 0.80) / 0.20, 0.0, 1.0)
        sparks = np.repeat(sparks, 3, axis=1)[:, :WIDTH]
        grain = rng.normal(0.0, 0.11, (y1 - y0, WIDTH)).astype(np.float32)
        alpha = cfg["tracking_alpha"]
        band = out[y0:y1]
        luma = band.mean(axis=-1, keepdims=True)
        static = (streaks[..., None] * 0.20 + sparks[..., None] * 0.70 + grain[..., None])
        out[y0:y1] = np.clip(
            band * (1.0 - alpha * 0.55) + luma * alpha * 0.35 + static * alpha * 0.8,
            0.0,
            1.0,
        )
    return out


def dropouts(rgb: np.ndarray, rng: np.random.Generator, cfg: dict) -> np.ndarray:
    out = rgb.copy()
    protected_top = int(HEIGHT * 0.41)
    protected_bottom = int(HEIGHT * 0.60)
    for _ in range(cfg["dropouts"]):
        y = int(rng.integers(2, HEIGHT - 3))
        if protected_top < y < protected_bottom and rng.random() < 0.86:
            y = int(rng.choice([rng.integers(2, protected_top), rng.integers(protected_bottom, HEIGHT - 3)]))
        length = int(rng.integers(10, 220))
        x0 = int(rng.integers(-30, WIDTH))
        x1 = min(WIDTH, x0 + length)
        x0 = max(0, x0)
        thickness = 1 if rng.random() < 0.82 else 2
        bright = rng.random() < 0.66
        tint = np.array([0.86, 0.85, 0.80], dtype=np.float32) if bright else np.array([0.10, 0.11, 0.10], dtype=np.float32)
        if rng.random() < 0.22:
            tint = np.array([0.75, 0.82, 0.95], dtype=np.float32)
        alpha = float(rng.uniform(0.24, 0.72))
        out[y : min(HEIGHT, y + thickness), x0:x1] = (
            out[y : min(HEIGHT, y + thickness), x0:x1] * (1.0 - alpha) + tint * alpha
        )
    return out


def dust_and_scratches(rgb: np.ndarray, rng: np.random.Generator, cfg: dict) -> np.ndarray:
    out = rgb.copy()
    count = cfg["dust"]
    ys = rng.integers(0, HEIGHT, count)
    xs = rng.integers(0, WIDTH, count)
    alphas = rng.uniform(0.18, 0.62, count).astype(np.float32)
    for y, x, alpha in zip(ys, xs, alphas):
        size = 1 if rng.random() < 0.82 else 2
        tint = np.array([0.84, 0.82, 0.75], dtype=np.float32)
        if rng.random() < 0.25:
            tint = np.array([0.16, 0.15, 0.14], dtype=np.float32)
        out[y : min(HEIGHT, y + size), x : min(WIDTH, x + size)] = (
            out[y : min(HEIGHT, y + size), x : min(WIDTH, x + size)] * (1.0 - alpha) + tint * alpha
        )

    for _ in range(cfg["scratches"]):
        x = int(rng.integers(30, WIDTH - 30))
        y0 = int(rng.integers(0, int(HEIGHT * 0.35)))
        length = int(rng.integers(int(HEIGHT * 0.25), int(HEIGHT * 0.85)))
        y1 = min(HEIGHT, y0 + length)
        alpha = cfg["scratch_alpha"] * float(rng.uniform(0.55, 1.0))
        sway = float(rng.uniform(1.0, 4.0))
        phase = rng.uniform(0, math.tau)
        for y in range(y0, y1):
            xx = int(round(x + math.sin(y / 75.0 + phase) * sway))
            if 0 <= xx < WIDTH:
                out[y, xx] = out[y, xx] * (1.0 - alpha) + np.array([0.78, 0.77, 0.70], dtype=np.float32) * alpha
                if 1 < xx < WIDTH - 1 and rng.random() < 0.08:
                    out[y, xx - 1] = out[y, xx - 1] * (1.0 - alpha * 0.45) + 0.72 * alpha * 0.45
    return out


def digital_corruption(rgb: np.ndarray, rng: np.random.Generator, cfg: dict) -> np.ndarray:
    out = rgb.copy()
    for _ in range(cfg["block_bands"]):
        height = int(rng.choice([8, 16, 24]))
        y0 = pick_band_y(rng, height)
        y0 = (y0 // 8) * 8
        y1 = min(HEIGHT, y0 + height)
        x0 = int(rng.integers(15, WIDTH // 2))
        x1 = min(WIDTH, x0 + int(rng.integers(120, 520)))
        shift = int(rng.choice([-8, 8, -16, 16, -24, 24]))
        region = out[y0:y1, x0:x1].copy()
        if shift > 0:
            out[y0:y1, x0:x1] = np.concatenate(
                [region[:, :1].repeat(shift, axis=1), region[:, :-shift]], axis=1
            )
        else:
            s = -shift
            out[y0:y1, x0:x1] = np.concatenate(
                [region[:, s:], region[:, -1:].repeat(s, axis=1)], axis=1
            )
        out[y0] = out[y0] * 0.82
        out[y1 - 1] = out[y1 - 1] * 1.06
    return out


def jpeg_degrade(rgb: np.ndarray, quality: int, blend: float) -> np.ndarray:
    img = Image.fromarray(to_uint8(rgb), "RGB")
    buffer = io.BytesIO()
    img.save(buffer, format="JPEG", quality=quality, subsampling=2, optimize=True)
    buffer.seek(0)
    degraded = np.asarray(Image.open(buffer).convert("RGB"), dtype=np.float32) / 255.0
    return np.clip(rgb * (1.0 - blend) + degraded * blend, 0.0, 1.0)


def head_switching(rgb: np.ndarray, rng: np.random.Generator, cfg: dict) -> np.ndarray:
    out = rgb.copy()
    height = cfg["head_height"]
    y0 = HEIGHT - height
    for idx, y in enumerate(range(y0, HEIGHT)):
        t = idx / max(1, height - 1)
        dx = int(round((10 + 18 * t) + rng.uniform(-3, 3)))
        row = shift_plane(out[y], dx)
        raw = rng.random(WIDTH // 3, dtype=np.float32)
        noise = np.repeat(raw, 3)[:WIDTH]
        noise = (noise + np.roll(noise, 1) + np.roll(noise, -1)) / 3.0
        noise = np.clip((noise - 0.28) / 0.72, 0.0, 1.0)
        alpha = 0.18 + 0.52 * t
        gray = noise[..., None] * 0.72 + 0.05
        out[y] = np.clip(row * (1.0 - alpha) + gray * alpha, 0.0, 1.0)
    if height >= 8:
        out[HEIGHT - 2 : HEIGHT] = out[HEIGHT - 2 : HEIGHT] * 0.55 + 0.12
    return out


def vignette(rgb: np.ndarray, strength: float) -> np.ndarray:
    yy, xx = np.mgrid[0:HEIGHT, 0:WIDTH].astype(np.float32)
    nx = (xx / (WIDTH - 1) - 0.5) * 2.0
    ny = (yy / (HEIGHT - 1) - 0.5) * 2.0
    radius = np.sqrt((nx * 0.92) ** 2 + ny**2)
    falloff = np.clip((radius - 0.34) / 0.92, 0.0, 1.0) ** 1.45
    mask = 1.0 - strength * falloff
    return np.clip(rgb * mask[..., None], 0.0, 1.0)


def scanlines(rgb: np.ndarray, strength: float) -> np.ndarray:
    rows = np.arange(HEIGHT, dtype=np.float32)
    wave = 0.52 + 0.48 * np.cos(rows * (math.tau / 4.0))
    mask = 1.0 - strength * wave
    return np.clip(rgb * mask[:, None, None], 0.0, 1.0)


def process_image(source_path: Path, output_path: Path, cfg: dict, strength: float) -> None:
    rng = np.random.default_rng(cfg["seed"])
    source = Image.open(source_path).convert("RGB")
    if source.size != (WIDTH, HEIGHT):
        source = source.resize((WIDTH, HEIGHT), Image.Resampling.LANCZOS)
    rgb = np.asarray(source, dtype=np.float32) / 255.0
    rgb = grade(rgb, strength)
    rgb = tape_signal(rgb, rng, cfg, strength)
    rgb = row_wobble(rgb, rng, cfg["wobble"])
    rgb = tracking_bands(rgb, rng, cfg)
    rgb = tracking_noise(rgb, rng, cfg)
    rgb = dropouts(rgb, rng, cfg)
    rgb = dust_and_scratches(rgb, rng, cfg)
    rgb = digital_corruption(rgb, rng, cfg)
    rgb = jpeg_degrade(rgb, cfg["jpeg_quality"], cfg["jpeg_blend"])
    rgb = head_switching(rgb, rng, cfg)
    rgb = scanlines(rgb, cfg["scanline"])
    rgb = vignette(rgb, cfg["vignette"])
    final = Image.fromarray(to_uint8(rgb), "RGB")
    output_path.parent.mkdir(parents=True, exist_ok=True)
    final.save(
        output_path,
        format="JPEG",
        quality=88,
        subsampling=2,
        optimize=True,
        progressive=True,
    )


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input-dir", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    args = parser.parse_args()
    for index, cfg in enumerate(INTENSITY, start=1):
        name = f"fake-phrase-{index:02d}.jpg"
        process_image(args.input_dir / name, args.output_dir / name, cfg, index - 1)
        print(f"{name} -> {args.output_dir / name}")


if __name__ == "__main__":
    main()
