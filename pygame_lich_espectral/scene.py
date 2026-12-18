#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scene.py :: Lich Espectral (Dark Gothic Pixel Art HD + Mosaico ASCII @ 30 FPS)
  - Llamas espectrales cian/hielo ondulando sobre la corona y el cetro izquierdo
  - Chispas heladas ascendentes y estrellas parpadeando en el marco nocturno
  - Destello sutil en las cuencas oscuras sincronizado a Llama Espectral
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

STAFF_FLAME = (21.0, 52.0)
CROWN_FLAME = (134.0, 53.0)
LICH_EYE_L = (102.0, 89.0)
LICH_EYE_R = (114.0, 90.0)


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
    return np.full((h, w, 3), [14.0, 17.0, 32.0], dtype=np.float32)


class SpectralLichScene:
    """Escena espectral de alto detalle del Lich con llama cian y cetro rúnico."""

    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.ascii_mosaic_enabled = True
        self.base = _load_base_art(self.w, self.h)

        atlas = _build_glyph_atlas()
        self.glyph_mult = np.ascontiguousarray(np.rint((0.88 + 0.12 * atlas) * 255.0).astype(np.uint8))
        self.gray_palette = [(i, i, i) for i in range(256)]

        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)

        # Halo de la antorcha espectral izquierda
        sd = np.sqrt((xx - STAFF_FLAME[0]) ** 2 + (yy - STAFF_FLAME[1]) ** 2)
        self.staff_halo = (np.exp(-(sd / 28.0) ** 2))[..., None] * np.array([120.0, 210.0, 255.0], dtype=np.float32)

        # Halo de la llama de la corona derecha
        cd = np.sqrt(((xx - CROWN_FLAME[0]) / 1.35) ** 2 + (yy - CROWN_FLAME[1]) ** 2)
        self.crown_halo = (np.exp(-(cd / 36.0) ** 2))[..., None] * np.array([72.0, 232.0, 255.0], dtype=np.float32)

        # Destello helado en cuencas oscuras
        el = np.exp(-(((xx - LICH_EYE_L[0]) ** 2 + (yy - LICH_EYE_L[1]) ** 2) / 5.5))
        er = np.exp(-(((xx - LICH_EYE_R[0]) ** 2 + (yy - LICH_EYE_R[1]) ** 2) / 6.5))
        self.eye_glow = (el + er)[..., None] * np.array([110.0, 240.0, 255.0], dtype=np.float32)

        # Estrellas en el marco superior/cielo nocturno
        rng = np.random.default_rng(7701)
        self.star_n = 46
        self.stx = rng.integers(2, self.w - 2, self.star_n)
        self.sty = rng.integers(2, 58, self.star_n)
        self.stphase = rng.uniform(0.0, math.tau, self.star_n).astype(np.float32)

        # Chispas heladas ascendentes de la antorcha y la corona
        self.spark_n = 84
        self.sx = np.zeros(self.spark_n, dtype=np.float32)
        self.sy = np.zeros(self.spark_n, dtype=np.float32)
        self.svy = rng.uniform(12.0, 30.0, self.spark_n).astype(np.float32)
        self.s_age = rng.uniform(0.0, 1.0, self.spark_n).astype(np.float32)
        self.s_src = rng.random(self.spark_n) < 0.42  # True = staff, False = crown
        self.s_off = rng.uniform(-14.0, 18.0, self.spark_n).astype(np.float32)
        self.s_phase = rng.uniform(0.0, math.tau, self.spark_n).astype(np.float32)

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False):
        step_dt = min(max(dt, 0.0), 0.08) if not bake else 0.033
        pulse = float(music_state.get("pulse", 0.0))

        frame = self.base.copy()
        flick = 0.72 + 0.16 * math.sin(t * 6.8) + 0.12 * math.sin(t * 14.3)

        frame += self.staff_halo * (0.14 * flick + 0.24 * pulse)
        frame += self.crown_halo * (0.12 * flick + 0.26 * pulse)
        frame += self.eye_glow * (0.10 + 0.28 * (pulse ** 1.3))

        # Estrellas parpadeando sutilmente en el cielo superior
        star_col = np.array([210.0, 236.0, 255.0], dtype=np.float32)
        for i in range(self.star_n):
            tw = 0.25 + 0.75 * (0.5 + 0.5 * math.sin(t * 2.8 + float(self.stphase[i])))
            if tw > 0.52:
                frame[self.sty[i], self.stx[i]] = frame[self.sty[i], self.stx[i]] * (1.0 - tw * 0.7) + star_col * (tw * 0.85)

        # Chispas cian / blanco-hielo ascendiendo desde ambas llamas
        self.s_age = (self.s_age + (self.svy / 48.0) * step_dt) % 1.0
        col_ice = np.array([150.0, 244.0, 255.0], dtype=np.float32)
        col_white = np.array([232.0, 250.0, 255.0], dtype=np.float32)
        for i in range(self.spark_n):
            age = float(self.s_age[i])
            if self.s_src[i]:
                px = STAFF_FLAME[0] + float(self.s_off[i]) * 0.35 + math.sin(t * 4.0 + float(self.s_phase[i])) * 3.2
                py = STAFF_FLAME[1] + 6.0 - age * 46.0
            else:
                px = CROWN_FLAME[0] + float(self.s_off[i]) * 1.1 + age * 22.0 + math.sin(t * 3.6 + float(self.s_phase[i])) * 4.0
                py = CROWN_FLAME[1] + 10.0 - age * 44.0
            ix = int(np.clip(px, 0, self.w - 1))
            iy = int(np.clip(py, 0, self.h - 1))
            a = math.sin(age * math.pi) * (0.65 + 0.35 * pulse)
            col = col_white if age < 0.35 else col_ice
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

        func_name = "animate_spectral_flame()" if pulse > 0.4 else "drift_frost_sparks()"
        return surface, {"particles": self.spark_n, "accent_label": "llama", "func": func_name}
