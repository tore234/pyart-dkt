#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scene.py :: Gato Negro bajo la Luna (Dark Gothic Pixel Art HD + Mosaico ASCII @ 30 FPS)
  - Halo lunar dorado-crema pulsante sincronizado al nocturno gótico
  - Polvo estelar / luciérnagas flotando en el cielo (evitando la silueta del gato)
  - Destello sutil en el borde del muro de piedra y el minarete nocturno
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

MOON_CENTER = (75.0, 88.0)
CAT_CENTER = (89.0, 129.0)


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
    return np.full((h, w, 3), [18.0, 26.0, 38.0], dtype=np.float32)


class MoonCatScene:
    """Escena nocturna del gato negro en silueta frente a la luna llena."""

    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.ascii_mosaic_enabled = True
        self.base = _load_base_art(self.w, self.h)

        atlas = _build_glyph_atlas()
        self.glyph_mult = np.ascontiguousarray(np.rint((0.88 + 0.12 * atlas) * 255.0).astype(np.uint8))
        self.gray_palette = [(i, i, i) for i in range(256)]

        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        lum = 0.299 * self.base[:, :, 0] + 0.587 * self.base[:, :, 1] + 0.114 * self.base[:, :, 2]

        # Silueta oscura del gato para protegerla de partículas
        self.cat_mask = (lum < 34.0) & (xx > 62) & (xx < 120) & (yy > 88) & (yy < 158)

        # Halo lunar dorado-crema alrededor de la luna llena (excluyendo al gato)
        md = np.sqrt((xx - MOON_CENTER[0]) ** 2 + (yy - MOON_CENTER[1]) ** 2)
        moon_aura = np.exp(-((md - 50.0) / 18.0) ** 2) * (~self.cat_mask) * (yy < 156)
        self.moon_halo = moon_aura[..., None] * np.array([255.0, 224.0, 158.0], dtype=np.float32)

        # Brillo sutil del borde superior del muro iluminado por la luna
        rim = np.exp(-((yy - 157.0) / 3.0) ** 2) * (~self.cat_mask)
        self.wall_rim = rim[..., None] * np.array([235.0, 198.0, 132.0], dtype=np.float32)

        # Polvo estelar / luciérnagas nocturnas flotando sobre el cielo
        rng = np.random.default_rng(909)
        self.firefly_n = 48
        self.fx = rng.uniform(4.0, self.w - 4.0, self.firefly_n).astype(np.float32)
        self.fy = rng.uniform(4.0, 150.0, self.firefly_n).astype(np.float32)
        self.fvx = rng.uniform(-3.0, 3.0, self.firefly_n).astype(np.float32)
        self.fphase = rng.uniform(0.0, math.tau, self.firefly_n).astype(np.float32)
        self.f_warm = rng.random(self.firefly_n) < 0.55

        # Destellos en los pináculos del minarete y la cúpula
        self.spires = [(138, 33), (156, 108)]

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False):
        step_dt = min(max(dt, 0.0), 0.08) if not bake else 0.033
        pulse = float(music_state.get("pulse", 0.0))

        frame = self.base.copy()
        breath = 0.72 + 0.28 * math.sin(t * 1.35)
        frame += self.moon_halo * (0.09 * breath + 0.16 * pulse)
        frame += self.wall_rim * (0.08 + 0.12 * pulse)

        # Polvo estelar nocturno fuera de la silueta del gato
        self.fx = (self.fx + self.fvx * step_dt) % self.w
        self.fy = 4.0 + ((self.fy - 4.0 + np.sin(t * 1.1 + self.fphase) * 3.0 * step_dt) % 146.0)
        col_cream = np.array([255.0, 238.0, 186.0], dtype=np.float32)
        col_star = np.array([218.0, 232.0, 255.0], dtype=np.float32)

        for i in range(self.firefly_n):
            ix, iy = int(self.fx[i]), int(self.fy[i])
            if self.cat_mask[iy, ix]:
                continue
            tw = 0.2 + 0.8 * (0.5 + 0.5 * math.sin(t * 2.6 + float(self.fphase[i])))
            a = tw * (0.65 + 0.35 * pulse)
            col = col_cream if self.f_warm[i] else col_star
            frame[iy, ix] = frame[iy, ix] * (1.0 - a) + col * a

        # Destellos tenues sobre los crecientes del minarete y cúpula
        for sx, sy in self.spires:
            g = 0.4 + 0.6 * (0.5 + 0.5 * math.sin(t * 2.2 + sx * 0.2))
            if g > 0.65:
                frame[sy, sx] = frame[sy, sx] * 0.3 + col_cream * 0.7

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

        func_name = "glow_harvest_moon()" if pulse > 0.45 else "drift_lunar_fireflies()"
        return surface, {"particles": self.firefly_n, "accent_label": "luna", "func": func_name}
