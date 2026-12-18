#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scene.py :: Gatito en la Chimenea (Pixel Art HD + Mosaico ASCII @ 30 FPS)
  - Chimenea encendida con parpadeo vivo y chispas doradas
  - Guirnalda de luces cálidas en la ventana sincronizadas a Hogar de Navidad
  - Nieve cayendo detrás del cristal (protegiendo la silueta del gatito negro)
  - Vapor suave elevándose desde la taza roja con malvavisco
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

FIREPLACE_CENTER = (159.0, 125.0)
MUG_STEAM = (85.0, 138.0)
BULBS = [
    (37, 65), (44, 66), (55, 67), (66, 68), (79, 68), (92, 66), (106, 63),
    (138, 69), (153, 72), (165, 67),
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
    return np.full((h, w, 3), [16.0, 11.0, 10.0], dtype=np.float32)


class HearthCatScene:
    """Escena acogedora del gatito negro junto a la taza roja y chimenea encendida."""

    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.ascii_mosaic_enabled = True
        self.base = _load_base_art(self.w, self.h)

        atlas = _build_glyph_atlas()
        self.glyph_mult = np.ascontiguousarray(np.rint((0.89 + 0.11 * atlas) * 255.0).astype(np.uint8))
        self.gray_palette = [(i, i, i) for i in range(256)]

        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        in_frame = (yy >= 57.0) & (yy < 158.0)

        # Halo cálido de la chimenea
        fd = np.sqrt((xx - FIREPLACE_CENTER[0]) ** 2 + (yy - FIREPLACE_CENTER[1]) ** 2)
        self.fire_halo = (np.exp(-(fd / 36.0) ** 2) * in_frame)[..., None] * np.array([255.0, 148.0, 56.0], dtype=np.float32)

        # Máscara de cristal de la ventana exterior (evita silueta del gato)
        lum = 0.299 * self.base[:, :, 0] + 0.587 * self.base[:, :, 1] + 0.114 * self.base[:, :, 2]
        cat_body = (lum < 34.0) & (xx > 34) & (xx < 76) & (yy > 92) & (yy < 146)
        self.glass_mask = (xx >= 31) & (xx <= 108) & (yy >= 58) & (yy <= 116) & (~cat_body)

        # Halos de bombillas cálidas precalculados en parches
        self.bulb_patches = []
        for idx, (bx, by) in enumerate(BULBS):
            x0, x1 = max(0, bx - 7), min(self.w, bx + 8)
            y0, y1 = max(57, by - 7), min(158, by + 8)
            py, px = np.mgrid[y0:y1, x0:x1].astype(np.float32)
            d = np.sqrt((px - bx) ** 2 + (py - by) ** 2)
            fall = (np.clip(1.0 - d / 7.5, 0.0, 1.0) ** 2.1)[..., None]
            self.bulb_patches.append((y0, y1, x0, x1, fall, idx))

        rng = np.random.default_rng(2412)
        self.snow_n = 72
        self.sx = rng.uniform(31.0, 108.0, self.snow_n).astype(np.float32)
        self.sy = rng.uniform(58.0, 116.0, self.snow_n).astype(np.float32)
        self.svy = rng.uniform(6.0, 14.0, self.snow_n).astype(np.float32)
        self.sph = rng.uniform(0.0, math.tau, self.snow_n).astype(np.float32)

        self.spark_n = 24
        self.em_age = rng.uniform(0.0, 1.0, self.spark_n).astype(np.float32)
        self.em_off = rng.uniform(-10.0, 10.0, self.spark_n).astype(np.float32)

        self.steam_n = 10
        self.st_age = rng.uniform(0.0, 1.0, self.steam_n).astype(np.float32)

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False):
        step_dt = min(max(dt, 0.0), 0.08) if not bake else 0.033
        pulse = float(music_state.get("pulse", 0.0))
        step = int(music_state.get("step", 0))

        frame = self.base.copy()
        flick = 0.72 + 0.16 * math.sin(t * 7.2) + 0.12 * math.sin(t * 15.6)
        frame += self.fire_halo * (0.14 * flick + 0.22 * pulse)

        # Guirnalda de bombillas cálidas sincronizadas
        warm_col = np.array([255.0, 206.0, 116.0], dtype=np.float32)
        for y0, y1, x0, x1, fall, idx in self.bulb_patches:
            hit = 0.35 if (step % len(BULBS) == idx) else 0.0
            e = 0.16 + 0.16 * math.sin(t * 3.1 + idx) + 0.24 * pulse + hit
            frame[y0:y1, x0:x1] += fall * warm_col * e

        # Nieve cayendo dentro de la ventana exterior
        self.sx = 31.0 + ((self.sx - 31.0 + (np.sin(t * 1.3 + self.sph) * 3.0 - 2.2) * step_dt) % 77.0)
        self.sy = 58.0 + ((self.sy - 58.0 + self.svy * step_dt) % 58.0)
        col_snow = np.array([240.0, 246.0, 255.0], dtype=np.float32)
        for i in range(self.snow_n):
            ix, iy = int(self.sx[i]), int(self.sy[i])
            if self.glass_mask[iy, ix]:
                frame[iy, ix] = frame[iy, ix] * 0.25 + col_snow * 0.75

        # Chispas de la chimenea
        self.em_age = (self.em_age + 0.55 * step_dt) % 1.0
        col_em = np.array([255.0, 204.0, 108.0], dtype=np.float32)
        for i in range(self.spark_n):
            age = float(self.em_age[i])
            px = FIREPLACE_CENTER[0] + float(self.em_off[i]) + math.sin(t * 4.5 + i) * 2.2
            py = FIREPLACE_CENTER[1] + 8.0 - age * 26.0
            ix, iy = int(np.clip(px, 0, self.w - 1)), int(np.clip(py, 57, 157))
            a = math.sin(age * math.pi) * 0.85
            frame[iy, ix] = frame[iy, ix] * (1.0 - a) + col_em * a

        # Vapor de la taza roja
        self.st_age = (self.st_age + 0.35 * step_dt) % 1.0
        col_st = np.array([232.0, 234.0, 242.0], dtype=np.float32)
        for i in range(self.steam_n):
            age = float(self.st_age[i])
            px = MUG_STEAM[0] + math.sin(t * 2.6 + i * 1.4) * (1.5 + age * 2.8) + age * 3.5
            py = MUG_STEAM[1] - age * 22.0
            ix, iy = int(np.clip(px, 0, self.w - 1)), int(np.clip(py, 57, 157))
            a = math.sin(age * math.pi) * 0.48
            frame[iy, ix] = frame[iy, ix] * (1.0 - a) + col_st * a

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

        func_name = "warm_hearth_glow()" if pulse > 0.45 else "snow_by_window()"
        return surface, {"particles": self.snow_n + self.spark_n, "accent_label": "hogar", "func": func_name}
