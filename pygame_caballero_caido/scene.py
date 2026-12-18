#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scene.py :: Caballero Caído (Grafito / Dark Fantasy Pixel Art HD + Mosaico ASCII @ 30 FPS)
  - Pulso plateado solemne en el halo y leve brillo metálico en la espada
  - Cenizas y motas de grafito arrastradas por el viento de batalla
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

HALO_CENTER = (86.0, 58.0)
HALO_RADIUS = 36.0
SWORD_POINT = (159.0, 140.0)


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
    return np.full((h, w, 3), [22.0, 21.0, 24.0], dtype=np.float32)


class FallenKnightScene:
    """Escena monocromática solemne del Caballero Caído con halo y cenizas."""

    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.ascii_mosaic_enabled = True
        self.base = _load_base_art(self.w, self.h)

        atlas = _build_glyph_atlas()
        self.glyph_mult = np.ascontiguousarray(np.rint((0.89 + 0.11 * atlas) * 255.0).astype(np.uint8))
        self.gray_palette = [(i, i, i) for i in range(256)]

        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        in_frame = (yy >= 17.0) & (yy < 197.0)

        # Halo plateado fino detrás del yelmo
        r = np.sqrt((xx - HALO_CENTER[0]) ** 2 + (yy - HALO_CENTER[1]) ** 2)
        ring = np.exp(-((r - HALO_RADIUS) / 2.2) ** 2) * in_frame * (yy < 90.0)
        self.halo_mask = ring[..., None] * np.array([232.0, 228.0, 242.0], dtype=np.float32)

        # Reflejo metálico suave a lo largo del filo de la espada
        sd = np.exp(-(((xx - SWORD_POINT[0]) / 6.0) ** 2 + ((yy - SWORD_POINT[1]) / 36.0) ** 2)) * in_frame
        self.sword_glint = sd[..., None] * np.array([220.0, 226.0, 236.0], dtype=np.float32)

        # Cenizas / motas de viento cruzando en diagonal
        rng = np.random.default_rng(1415)
        self.ash_n = 76
        self.ax = rng.uniform(0.0, self.w, self.ash_n).astype(np.float32)
        self.ay = rng.uniform(18.0, 196.0, self.ash_n).astype(np.float32)
        self.avx = rng.uniform(6.0, 15.0, self.ash_n).astype(np.float32)
        self.avy = rng.uniform(-7.0, 3.0, self.ash_n).astype(np.float32)
        self.aph = rng.uniform(0.0, math.tau, self.ash_n).astype(np.float32)
        self.a_light = rng.random(self.ash_n) > 0.38

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False):
        step_dt = min(max(dt, 0.0), 0.08) if not bake else 0.033
        pulse = float(music_state.get("pulse", 0.0))

        frame = self.base.copy()
        breath = 0.65 + 0.35 * math.sin(t * 1.2)
        frame += self.halo_mask * (0.14 * breath + 0.32 * pulse)
        glint_wave = max(0.0, math.sin(t * 1.7)) ** 3
        frame += self.sword_glint * (0.06 + 0.14 * glint_wave + 0.08 * pulse)

        # Cenizas en el viento dentro del lienzo 180x180
        self.ax = (self.ax + self.avx * step_dt) % self.w
        self.ay = 18.0 + ((self.ay - 18.0 + (self.avy + np.sin(t * 1.8 + self.aph) * 3.0) * step_dt) % 178.0)

        col_light = np.array([228.0, 226.0, 232.0], dtype=np.float32)
        col_dark = np.array([62.0, 58.0, 66.0], dtype=np.float32)
        for i in range(self.ash_n):
            ix, iy = int(self.ax[i]), int(self.ay[i])
            if 17 <= iy < 197:
                a = 0.35 + 0.42 * (0.5 + 0.5 * math.sin(t * 3.2 + float(self.aph[i])))
                col = col_light if self.a_light[i] else col_dark
                frame[iy, ix] = frame[iy, ix] * (1.0 - a) + col * a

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

        func_name = "pulse_fallen_halo()" if pulse > 0.45 else "drift_battle_ash()"
        return surface, {"particles": self.ash_n, "accent_label": "cenizas", "func": func_name}
