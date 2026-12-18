#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""scene.py :: Rosa del Guantelete (Dark Terror Pixel Art HD + Mosaico ASCII @ 30 FPS)"""
import math
import os
import numpy as np
import pygame
from PIL import Image

GRID_W, GRID_H, PIXEL_SCALE = 180, 215, 4
GLYPHS = " .:-=+*#%@"
HALOS = [(88, 42, 34, (226, 228, 232), 0.16), (105, 92, 12, (255, 255, 255), 0.28), (50, 204, 12, (255, 255, 255), 0.24)]
X_MIN, X_MAX = 0, 180
P_COUNT = 48
P_COL = (224, 226, 232)
P_DIR = 1
FUNC_A = 'glint_iron_gauntlet()'
FUNC_B = 'drift_pale_mist()'
ACCENT_LABEL = 'rosa'


def _build_glyph_atlas() -> np.ndarray:
    patterns = {
        " ": [[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]], ".": [[0,0,0,0],[0,0,0,0],[0,1,0,0],[0,0,0,0]],
        ":": [[0,0,0,0],[0,1,0,0],[0,0,0,0],[0,1,0,0]], "-": [[0,0,0,0],[1,1,1,0],[0,0,0,0],[0,0,0,0]],
        "=": [[1,1,1,0],[0,0,0,0],[1,1,1,0],[0,0,0,0]], "+": [[0,1,0,0],[1,1,1,0],[0,1,0,0],[0,0,0,0]],
        "*": [[1,0,1,0],[0,1,0,0],[1,0,1,0],[0,1,0,0]], "#": [[1,0,1,0],[1,1,1,1],[1,0,1,0],[1,1,1,1]],
        "%": [[1,0,0,1],[0,1,1,0],[0,1,1,0],[1,0,0,1]], "@": [[0,1,1,0],[1,1,1,1],[1,0,1,1],[0,1,1,0]],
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


class GauntletRoseScene:
    def __init__(self):
        self.w, self.h = GRID_W, GRID_H
        self.ascii_mosaic_enabled = True
        self.base = _load_base_art(self.w, self.h)
        atlas = _build_glyph_atlas()
        self.glyph_mult = np.ascontiguousarray(np.rint((0.88 + 0.12 * atlas) * 255.0).astype(np.uint8))
        self.gray_palette = [(i, i, i) for i in range(256)]

        self.halo_patches = []
        for idx, (hx, hy, rad, col, strength) in enumerate(HALOS):
            x0, x1 = max(X_MIN, int(hx - rad)), min(X_MAX, int(hx + rad + 1))
            y0, y1 = max(0, int(hy - rad)), min(self.h, int(hy + rad + 1))
            py, px = np.mgrid[y0:y1, x0:x1].astype(np.float32)
            d = np.sqrt((px - hx) ** 2 + (py - hy) ** 2)
            fall = (np.clip(1.0 - d / float(rad), 0.0, 1.0) ** 2.0)[..., None]
            self.halo_patches.append((y0, y1, x0, x1, fall, np.array(col, dtype=np.float32), float(strength), idx))

        rng = np.random.default_rng(4006)
        self.p_n = P_COUNT
        self.px = rng.uniform(X_MIN, X_MAX, self.p_n).astype(np.float32)
        self.py = rng.uniform(0.0, self.h, self.p_n).astype(np.float32)
        self.pvy = rng.uniform(6.0, 16.0, self.p_n).astype(np.float32) * P_DIR
        self.pph = rng.uniform(0.0, math.tau, self.p_n).astype(np.float32)
        self.pbig = rng.random(self.p_n) < 0.22

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False):
        step_dt = min(max(dt, 0.0), 0.08) if not bake else 0.033
        pulse = float(music_state.get("pulse", 0.0))
        frame = self.base.copy()
        flick = 0.68 + 0.18 * math.sin(t * 4.2) + 0.14 * math.sin(t * 11.4)

        for y0, y1, x0, x1, fall, col, strength, idx in self.halo_patches:
            frame[y0:y1, x0:x1] += fall * col * (strength * (0.48 * flick + 0.78 * pulse))

        pw = max(1.0, float(X_MAX - X_MIN))
        self.px = X_MIN + ((self.px - X_MIN + np.sin(t * 1.5 + self.pph) * 3.8 * step_dt) % pw)
        self.py = (self.py + self.pvy * step_dt) % self.h
        pc = np.array(P_COL, dtype=np.float32)
        for i in range(self.p_n):
            ix, iy = int(self.px[i]), int(self.py[i])
            if X_MIN <= ix < X_MAX and 0 <= iy < self.h:
                tw = 0.3 + 0.7 * (0.5 + 0.5 * math.sin(t * 3.4 + float(self.pph[i])))
                a = tw * (0.7 + 0.3 * pulse)
                frame[iy, ix] = frame[iy, ix] * (1.0 - a) + pc * a
                if self.pbig[i]:
                    for dx, dy in [(-1,0),(1,0),(0,-1),(0,1)]:
                        nx, ny = ix + dx, iy + dy
                        if X_MIN <= nx < X_MAX and 0 <= ny < self.h:
                            frame[ny, nx] = frame[ny, nx] * 0.65 + pc * 0.35

        small = np.clip(frame, 0, 255).astype(np.uint8)
        W, H = self.w * PIXEL_SCALE, self.h * PIXEL_SCALE
        surface = pygame.transform.scale(pygame.image.frombytes(small.tobytes(), (self.w, self.h), "RGB"), (W, H))
        if self.ascii_mosaic_enabled:
            idx = np.minimum((small.astype(np.uint16).sum(axis=2) * len(GLYPHS)) // 768, len(GLYPHS) - 1)
            mask = np.ascontiguousarray(self.glyph_mult[idx].transpose(0, 2, 1, 3)).reshape(H, W)
            msurf = pygame.image.frombytes(mask.tobytes(), (W, H), "P")
            msurf.set_palette(self.gray_palette)
            surface.blit(msurf, (0, 0), special_flags=pygame.BLEND_RGB_MULT)

        return surface, {"particles": self.p_n, "accent_label": ACCENT_LABEL, "func": FUNC_A if pulse > 0.4 else FUNC_B}
