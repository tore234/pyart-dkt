#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scene.py :: Atardecer Carmesí Pixel (Pixel Art HD + Mosaico ASCII @ 30 FPS)
  - Halo dorado-naranja pulsante alrededor del sol cuadrado inclinado
  - Estrella y luces multicolores del pino navideño sincronizadas a Atardecer Pixel
  - Copos pixel art ('+' y puntos) cayendo suavemente por el cielo carmesí
"""
import math
import os
import numpy as np
import pygame
from PIL import Image

GRID_W = 180
GRID_H = 215
PIXEL_SCALE = 4
GLYPHS = " .:-=+*#%@"

SUN_CENTER = (114.0, 97.0)
TREE_STAR = (24.0, 89.0)
TREE_LIGHTS = [
    (20, 102, (255, 76, 86)), (28, 104, (255, 224, 92)),
    (17, 111, (98, 240, 138)), (25, 113, (255, 138, 72)), (31, 115, (255, 76, 86)),
    (14, 121, (255, 224, 92)), (22, 122, (98, 240, 138)), (32, 124, (255, 198, 86)),
    (18, 130, (255, 148, 62)), (29, 131, (255, 76, 86)),
]


def _build_glyph_atlas() -> np.ndarray:
    patterns = {
        " ": [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
        ".": [[0, 0, 0, 0], [0, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 0]],
        ":": [[0, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 0], [0, 1, 0, 0]],
        "-": [[0, 0, 0, 0], [1, 1, 1, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
        "=": [[1, 1, 1, 0], [0, 0, 0, 0], [1, 1, 1, 0], [0, 0, 0, 0]],
        "+": [[0, 1, 0, 0], [1, 1, 1, 0], [0, 1, 0, 0], [0, 0, 0, 0]],
        "*": [[1, 0, 1, 0], [0, 1, 0, 0], [1, 0, 1, 0], [0, 1, 0, 0]],
        "#": [[1, 0, 1, 0], [1, 1, 1, 1], [1, 0, 1, 0], [1, 1, 1, 1]],
        "%": [[1, 0, 0, 1], [0, 1, 1, 0], [0, 1, 1, 0], [1, 0, 0, 1]],
        "@": [[0, 1, 1, 0], [1, 1, 1, 1], [1, 0, 1, 1], [0, 1, 1, 0]],
    }
    atlas = np.zeros((len(GLYPHS), PIXEL_SCALE, PIXEL_SCALE), dtype=np.float32)
    for idx, ch in enumerate(GLYPHS):
        atlas[idx] = 0.25 + 0.75 * np.array(patterns[ch], dtype=np.float32)
    return atlas


def _load_base_art(w: int, h: int) -> np.ndarray:
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "base_art.png")
    if os.path.exists(path):
        im = Image.open(path).convert("RGB")
        if im.size != (w, h):
            im = im.resize((w, h), Image.Resampling.NEAREST)
        return np.array(im, dtype=np.float32)
    return np.full((h, w, 3), [22.0, 7.0, 12.0], dtype=np.float32)


class CrimsonSunsetScene:
    """Atardecer pixel art carmesí con sol cuadrado inclinado y pino iluminado."""

    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.ascii_mosaic_enabled = True
        self.base = _load_base_art(self.w, self.h)

        atlas = _build_glyph_atlas()
        self.glyph_mult = np.ascontiguousarray(np.rint((0.89 + 0.11 * atlas) * 255.0).astype(np.uint8))
        self.gray_palette = [(i, i, i) for i in range(256)]

        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        in_frame = (yy >= 40.0) & (yy < 175.0)

        sd = np.sqrt((xx - SUN_CENTER[0]) ** 2 + (yy - SUN_CENTER[1]) ** 2)
        self.sun_halo = (np.exp(-(sd / 46.0) ** 2) * in_frame)[..., None] * np.array([255.0, 152.0, 62.0], dtype=np.float32)

        td = np.sqrt((xx - TREE_STAR[0]) ** 2 + (yy - TREE_STAR[1]) ** 2)
        self.star_halo = (np.exp(-(td / 12.0) ** 2) * in_frame)[..., None] * np.array([255.0, 232.0, 128.0], dtype=np.float32)

        rng = np.random.default_rng(2099)
        self.snow_n = 76
        self.sx = rng.uniform(0.0, self.w, self.snow_n).astype(np.float32)
        self.sy = rng.uniform(40.0, 174.0, self.snow_n).astype(np.float32)
        self.svy = rng.uniform(6.0, 16.0, self.snow_n).astype(np.float32)
        self.s_plus = rng.random(self.snow_n) < 0.25
        self.sph = rng.uniform(0.0, math.tau, self.snow_n).astype(np.float32)

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False):
        step_dt = min(max(dt, 0.0), 0.08) if not bake else 0.033
        pulse = float(music_state.get("pulse", 0.0))
        step = int(music_state.get("step", 0))

        frame = self.base.copy()
        breath = 0.72 + 0.28 * math.sin(t * 1.4)
        frame += self.sun_halo * (0.09 * breath + 0.16 * pulse)
        frame += self.star_halo * (0.18 + 0.34 * pulse)

        # Luces navideñas multicolores del pino izquierdo
        for idx, (lx, ly, col) in enumerate(TREE_LIGHTS):
            hit = 0.45 if (step % len(TREE_LIGHTS) == idx) else 0.0
            a = min(1.0, 0.35 + 0.35 * (0.5 + 0.5 * math.sin(t * 4.2 + idx)) + 0.35 * pulse + hit)
            c = np.array(col, dtype=np.float32)
            frame[ly, lx] = frame[ly, lx] * (1.0 - a) + c * a
            if a > 0.72:
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    frame[ly + dy, lx + dx] = frame[ly + dy, lx + dx] * 0.65 + c * 0.35

        # Copos pixel art cruz ('+') y puntos flotando dentro del cuadro
        self.sx = (self.sx + (np.sin(t * 1.4 + self.sph) * 3.2 - 1.5) * step_dt) % self.w
        self.sy = 40.0 + ((self.sy - 40.0 + self.svy * step_dt) % 134.0)
        col_snow = np.array([255.0, 238.0, 240.0], dtype=np.float32)
        for i in range(self.snow_n):
            ix, iy = int(self.sx[i]), int(self.sy[i])
            if 40 <= iy < 175:
                frame[iy, ix] = frame[iy, ix] * 0.2 + col_snow * 0.8
                if self.s_plus[i]:
                    for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                        nx, ny = ix + dx, iy + dy
                        if 0 <= nx < self.w and 40 <= ny < 175:
                            frame[ny, nx] = frame[ny, nx] * 0.52 + col_snow * 0.48

        small = np.clip(frame, 0, 255).astype(np.uint8)
        W, H = self.w * PIXEL_SCALE, self.h * PIXEL_SCALE
        small_surf = pygame.image.frombytes(small.tobytes(), (self.w, self.h), "RGB")
        surface = pygame.transform.scale(small_surf, (W, H))

        if self.ascii_mosaic_enabled:
            idx = np.minimum((small.astype(np.uint16).sum(axis=2) * len(GLYPHS)) // 768, len(GLYPHS) - 1)
            mask = np.ascontiguousarray(self.glyph_mult[idx].transpose(0, 2, 1, 3)).reshape(H, W)
            mask_surf = pygame.image.frombytes(mask.tobytes(), (W, H), "P")
            mask_surf.set_palette(self.gray_palette)
            surface.blit(mask_surf, (0, 0), special_flags=pygame.BLEND_RGB_MULT)

        func_name = "pulse_voxel_sun()" if pulse > 0.42 else "twinkle_crimson_snow()"
        return surface, {"particles": self.snow_n, "accent_label": "sol", "func": func_name}
