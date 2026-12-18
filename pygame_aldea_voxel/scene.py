#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scene.py :: Aldea Voxel Navideña (Pixel Art HD + Mosaico ASCII @ 30 FPS)
Motor gráfico vectorizado NumPy + Pygame sobre base_art.png (180x215 -> 720x860).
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

HALOS = [(123, 34, 22, (255, 226, 112), 0.36), (48, 154, 18, (255, 182, 86), 0.28), (35, 125, 26, (255, 192, 92), 0.16)]
BULBS = [(118, 60, (255, 86, 86)), (127, 68, (112, 232, 255)), (113, 76, (255, 224, 92)), (132, 82, (255, 128, 72)), (108, 92, (118, 244, 152)), (124, 96, (255, 224, 92)), (138, 102, (112, 232, 255)), (104, 112, (255, 86, 86)), (120, 118, (255, 186, 82)), (142, 122, (118, 244, 152))]
WIN_BOX = None
STEAM_PT = None
PARTICLE_MODE = 'snow'
PARTICLE_COUNT = 90
Y_MIN, Y_MAX = 17, 197
FUNC_A = 'pulse_voxel_tree()'
FUNC_B = 'snow_over_village()'
ACCENT_LABEL = 'aldea'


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
    return np.zeros((h, w, 3), dtype=np.float32)


class VoxelVillageScene:
    """Escena Pixel Art HD sincronizada con música procedural."""

    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.ascii_mosaic_enabled = True
        self.base = _load_base_art(self.w, self.h)

        atlas = _build_glyph_atlas()
        self.glyph_mult = np.ascontiguousarray(np.rint((0.89 + 0.11 * atlas) * 255.0).astype(np.uint8))
        self.gray_palette = [(i, i, i) for i in range(256)]

        self.halo_patches = []
        for idx, (hx, hy, rad, col, strength) in enumerate(HALOS):
            x0, x1 = max(0, int(hx - rad)), min(self.w, int(hx + rad + 1))
            y0, y1 = max(Y_MIN, int(hy - rad)), min(Y_MAX, int(hy + rad + 1))
            py, px = np.mgrid[y0:y1, x0:x1].astype(np.float32)
            d = np.sqrt((px - hx) ** 2 + (py - hy) ** 2)
            fall = (np.clip(1.0 - d / float(rad), 0.0, 1.0) ** 2.0)[..., None]
            self.halo_patches.append((y0, y1, x0, x1, fall, np.array(col, dtype=np.float32), float(strength), idx))

        rng = np.random.default_rng(3101)
        self.p_n = PARTICLE_COUNT
        xlo, ylo, xhi, yhi = WIN_BOX if WIN_BOX else (0, Y_MIN, self.w, Y_MAX)
        self.px = rng.uniform(xlo, xhi, self.p_n).astype(np.float32)
        self.py = rng.uniform(ylo, yhi, self.p_n).astype(np.float32)
        self.pvx = rng.uniform(-5.5, -1.5, self.p_n).astype(np.float32) if PARTICLE_MODE == "wind_snow" else rng.uniform(-2.5, 2.5, self.p_n).astype(np.float32)
        self.pvy = rng.uniform(8.0, 19.0, self.p_n).astype(np.float32) if "snow" in PARTICLE_MODE else rng.uniform(-20.0, -7.0, self.p_n).astype(np.float32)
        self.pph = rng.uniform(0.0, math.tau, self.p_n).astype(np.float32)
        self.pbig = rng.random(self.p_n) < 0.20

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False):
        step_dt = min(max(dt, 0.0), 0.08) if not bake else 0.033
        pulse = float(music_state.get("pulse", 0.0))
        step = int(music_state.get("step", 0))

        frame = self.base.copy()
        flick = 0.72 + 0.16 * math.sin(t * 6.8) + 0.12 * math.sin(t * 14.9)

        for y0, y1, x0, x1, fall, col, strength, idx in self.halo_patches:
            hit = 0.18 if (step % max(1, len(self.halo_patches)) == idx) else 0.0
            frame[y0:y1, x0:x1] += fall * col * (strength * (0.55 * flick + 0.72 * pulse + hit))

        for idx, (bx, by, col) in enumerate(BULBS):
            hit = 0.42 if (step % max(1, len(BULBS)) == idx) else 0.0
            a = min(1.0, 0.35 + 0.32 * (0.5 + 0.5 * math.sin(t * 4.2 + idx * 0.9)) + 0.32 * pulse + hit)
            c = np.array(col, dtype=np.float32)
            frame[by, bx] = frame[by, bx] * (1.0 - a) + c * a
            if a > 0.75:
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = bx + dx, by + dy
                    if 0 <= nx < self.w and Y_MIN <= ny < Y_MAX:
                        frame[ny, nx] = frame[ny, nx] * 0.65 + c * 0.35

        xlo, ylo, xhi, yhi = WIN_BOX if WIN_BOX else (0, Y_MIN, self.w, Y_MAX)
        pw = max(1.0, float(xhi - xlo))
        ph = max(1.0, float(yhi - ylo))
        self.px = xlo + ((self.px - xlo + (self.pvx + np.sin(t * 1.6 + self.pph) * 2.8) * step_dt) % pw)
        self.py = ylo + ((self.py - ylo + self.pvy * step_dt) % ph)

        pcol_map = {
            "snow": (236.0, 244.0, 255.0),
            "wind_snow": (232.0, 242.0, 255.0),
            "ice_snow": (146.0, 224.0, 255.0),
            "embers": (255.0, 178.0, 82.0),
            "fire_embers": (255.0, 118.0, 48.0),
            "motes": (142.0, 214.0, 255.0),
        }
        pcol = np.array(pcol_map.get(PARTICLE_MODE, (240.0, 246.0, 255.0)), dtype=np.float32)
        for i in range(self.p_n):
            ix, iy = int(self.px[i]), int(self.py[i])
            if 0 <= ix < self.w and Y_MIN <= iy < Y_MAX:
                tw = 0.45 + 0.55 * (0.5 + 0.5 * math.sin(t * 3.8 + float(self.pph[i])))
                a = tw * (0.72 + 0.28 * pulse)
                frame[iy, ix] = frame[iy, ix] * (1.0 - a) + pcol * a
                if self.pbig[i]:
                    for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                        nx, ny = ix + dx, iy + dy
                        if xlo <= nx < xhi and ylo <= ny < yhi:
                            frame[ny, nx] = frame[ny, nx] * 0.62 + pcol * 0.38

        if STEAM_PT is not None:
            sx0, sy0 = STEAM_PT
            st_col = np.array([234.0, 236.0, 244.0], dtype=np.float32)
            for i in range(9):
                age = (t * 0.36 + i / 9.0) % 1.0
                sx = int(np.clip(sx0 + math.sin(t * 2.5 + i * 1.3) * (1.5 + age * 2.5), 0, self.w - 1))
                sy = int(np.clip(sy0 - age * 22.0, Y_MIN, Y_MAX - 1))
                a = math.sin(age * math.pi) * 0.48
                frame[sy, sx] = frame[sy, sx] * (1.0 - a) + st_col * a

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

        return surface, {"particles": self.p_n, "accent_label": ACCENT_LABEL, "func": FUNC_A if pulse > 0.42 else FUNC_B}
