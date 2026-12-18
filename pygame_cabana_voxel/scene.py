#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scene.py :: Cabaña Voxel Navideña (Pixel Art HD + Mosaico ASCII @ 30 FPS)
  - Estrella dorada del árbol y 5 linternas voxel pulsando al ritmo de Voxel Navideño
  - Parpadeo cálido en la chimenea y velas de la repisa
  - Nieve suave tras la ventana izquierda y partículas brillantes sobre el árbol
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

TREE_STAR = (100.0, 73.0)
FIREPLACE = (148.0, 136.0)
LANTERNS = [(12, 74, 15), (86, 86, 13), (137, 68, 16), (77, 113, 14), (84, 158, 18)]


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
    return np.full((h, w, 3), [17.0, 12.0, 10.0], dtype=np.float32)


class VoxelCabinScene:
    """Cabaña navideña voxel de alto detalle con chimenea, árbol y linternas."""

    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.ascii_mosaic_enabled = True
        self.base = _load_base_art(self.w, self.h)

        atlas = _build_glyph_atlas()
        self.glyph_mult = np.ascontiguousarray(np.rint((0.89 + 0.11 * atlas) * 255.0).astype(np.uint8))
        self.gray_palette = [(i, i, i) for i in range(256)]

        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        in_frame = (yy >= 35.0) & (yy < 179.0)

        # Halos de la estrella y la chimenea
        sd = np.sqrt((xx - TREE_STAR[0]) ** 2 + (yy - TREE_STAR[1]) ** 2)
        self.star_halo = (np.exp(-(sd / 16.0) ** 2) * in_frame)[..., None] * np.array([255.0, 232.0, 138.0], dtype=np.float32)
        fd = np.sqrt((xx - FIREPLACE[0]) ** 2 + (yy - FIREPLACE[1]) ** 2)
        self.fire_halo = (np.exp(-(fd / 30.0) ** 2) * in_frame)[..., None] * np.array([255.0, 154.0, 58.0], dtype=np.float32)

        # Parches de linternas voxel
        self.lantern_patches = []
        for idx, (lx, ly, rad) in enumerate(LANTERNS):
            x0, x1 = max(0, lx - rad), min(self.w, lx + rad + 1)
            y0, y1 = max(35, ly - rad), min(179, ly + rad + 1)
            py, px = np.mgrid[y0:y1, x0:x1].astype(np.float32)
            d = np.sqrt((px - lx) ** 2 + (py - ly) ** 2)
            fall = (np.clip(1.0 - d / float(rad), 0.0, 1.0) ** 2.0)[..., None]
            self.lantern_patches.append((y0, y1, x0, x1, fall, idx))

        # Nieve suave visible en la ventana izquierda
        rng = np.random.default_rng(1225)
        self.snow_n = 58
        self.sx = rng.uniform(22.0, 78.0, self.snow_n).astype(np.float32)
        self.sy = rng.uniform(66.0, 118.0, self.snow_n).astype(np.float32)
        self.svy = rng.uniform(5.0, 12.0, self.snow_n).astype(np.float32)
        self.sph = rng.uniform(0.0, math.tau, self.snow_n).astype(np.float32)

        # Destellos sobre el árbol de Navidad
        self.spark_n = 28
        self.tx = rng.integers(82, 120, self.spark_n)
        self.ty = rng.integers(82, 136, self.spark_n)
        self.tph = rng.uniform(0.0, math.tau, self.spark_n).astype(np.float32)

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False):
        step_dt = min(max(dt, 0.0), 0.08) if not bake else 0.033
        pulse = float(music_state.get("pulse", 0.0))
        step = int(music_state.get("step", 0))

        frame = self.base.copy()
        flick = 0.72 + 0.16 * math.sin(t * 6.5) + 0.12 * math.sin(t * 14.2)

        frame += self.star_halo * (0.14 + 0.34 * pulse)
        frame += self.fire_halo * (0.12 * flick + 0.22 * pulse)

        warm_col = np.array([255.0, 198.0, 108.0], dtype=np.float32)
        for y0, y1, x0, x1, fall, idx in self.lantern_patches:
            hit = 0.24 if (step % len(LANTERNS) == idx) else 0.0
            frame[y0:y1, x0:x1] += fall * warm_col * (0.10 * flick + 0.18 * pulse + hit)

        # Nieve tras la ventana izquierda
        self.sx = 22.0 + ((self.sx - 22.0 + (np.sin(t * 1.4 + self.sph) * 2.5 - 2.0) * step_dt) % 56.0)
        self.sy = 66.0 + ((self.sy - 66.0 + self.svy * step_dt) % 52.0)
        col_snow = np.array([228.0, 238.0, 255.0], dtype=np.float32)
        for i in range(self.snow_n):
            ix, iy = int(self.sx[i]), int(self.sy[i])
            if not (45 <= ix <= 48) and not (62 <= ix <= 65) and not (88 <= iy <= 91):
                frame[iy, ix] = frame[iy, ix] * 0.35 + col_snow * 0.65

        # Micro-destellos en las luces del árbol
        col_sp = np.array([255.0, 240.0, 182.0], dtype=np.float32)
        for i in range(self.spark_n):
            g = 0.5 + 0.5 * math.sin(t * 3.4 + float(self.tph[i]))
            if g > 0.72:
                a = (g - 0.72) / 0.28 * (0.55 + 0.45 * pulse)
                frame[self.ty[i], self.tx[i]] = frame[self.ty[i], self.tx[i]] * (1.0 - a) + col_sp * a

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

        func_name = "pulse_voxel_lanterns()" if pulse > 0.42 else "twinkle_tree_star()"
        return surface, {"particles": self.snow_n + self.spark_n, "accent_label": "voxel", "func": func_name}
