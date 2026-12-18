#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scene.py :: Catedral Nocturna (Dark Gothic Pixel Art HD + Mosaico ASCII @ 30 FPS)
  - Antorcha encendida en primer plano con parpadeo vivo y chispas ascendentes
  - Halo lunar plateado pulsante sobre la aguja de la catedral
  - Murciélagos cruzando suavemente frente a la luna y bruma nocturna sutil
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

MOON_CENTER = (116.0, 21.0)
TORCH_CENTER = (48.0, 188.0)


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
    return np.full((h, w, 3), [18.0, 22.0, 24.0], dtype=np.float32)


class GothicCathedralScene:
    """Escena nocturna gótica con catedral, luna llena, antorcha y murciélagos."""

    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.ascii_mosaic_enabled = True
        self.base = _load_base_art(self.w, self.h)

        atlas = _build_glyph_atlas()
        self.glyph_mult = np.ascontiguousarray(np.rint((0.88 + 0.12 * atlas) * 255.0).astype(np.uint8))
        self.gray_palette = [(i, i, i) for i in range(256)]

        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)

        # Halo lunar plateado-marfil
        md = np.sqrt((xx - MOON_CENTER[0]) ** 2 + (yy - MOON_CENTER[1]) ** 2)
        self.moon_halo = (np.exp(-(md / 42.0) ** 2))[..., None] * np.array([224.0, 214.0, 182.0], dtype=np.float32)

        # Halo cálido pulsante de la antorcha en primer plano
        td = np.sqrt((xx - TORCH_CENTER[0]) ** 2 + (yy - TORCH_CENTER[1]) ** 2)
        self.torch_halo = (np.exp(-(td / 24.0) ** 2))[..., None] * np.array([255.0, 148.0, 56.0], dtype=np.float32)
        self.torch_core = (np.exp(-(td / 7.5) ** 2))[..., None] * np.array([255.0, 232.0, 146.0], dtype=np.float32)

        # Bruma fría baja en el callejón
        mist = np.exp(-((yy - 165.0) / 34.0) ** 2) * (xx > 30) * (xx < 155)
        self.mist_mask = mist[..., None] * np.array([98.0, 118.0, 116.0], dtype=np.float32)

        # Chispas cálidas de la antorcha
        rng = np.random.default_rng(1888)
        self.spark_n = 36
        self.s_age = rng.uniform(0.0, 1.0, self.spark_n).astype(np.float32)
        self.s_off = rng.uniform(-5.5, 5.5, self.spark_n).astype(np.float32)
        self.s_spd = rng.uniform(0.45, 0.95, self.spark_n).astype(np.float32)
        self.s_phase = rng.uniform(0.0, math.tau, self.spark_n).astype(np.float32)

        # 5 murciélagos con silueta pixel art
        self.bats = [
            {"x": 20.0, "y": 34.0, "vx": 15.0, "amp": 3.5, "ph": 0.2},
            {"x": 92.0, "y": 19.0, "vx": 11.5, "amp": 2.4, "ph": 1.7},
            {"x": 146.0, "y": 46.0, "vx": -13.0, "amp": 3.0, "ph": 3.1},
            {"x": 58.0, "y": 66.0, "vx": 10.0, "amp": 2.0, "ph": 4.5},
            {"x": 168.0, "y": 28.0, "vx": -14.5, "amp": 3.2, "ph": 2.2},
        ]

    def _draw_bat(self, frame: np.ndarray, bx: int, by: int, flap: float):
        wing = 1 if flap > 0 else -1
        pts = [(0, 0), (-1, 0), (1, 0), (-2, wing), (2, wing), (-3, wing * 1), (3, wing * 1)]
        col = np.array([18.0, 16.0, 22.0], dtype=np.float32)
        for dx, dy in pts:
            x, y = bx + dx, by + dy
            if 0 <= x < self.w and 0 <= y < self.h:
                frame[y, x] = frame[y, x] * 0.18 + col * 0.82

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False):
        step_dt = min(max(dt, 0.0), 0.08) if not bake else 0.033
        pulse = float(music_state.get("pulse", 0.0))

        frame = self.base.copy()
        flick = 0.72 + 0.16 * math.sin(t * 7.8) + 0.12 * math.sin(t * 17.5)

        frame += self.moon_halo * (0.08 + 0.14 * pulse)
        frame += self.torch_halo * (0.16 * flick + 0.24 * pulse)
        frame += self.torch_core * (0.18 * flick + 0.16 * pulse)
        frame += self.mist_mask * (0.04 + 0.03 * math.sin(t * 0.8))

        # Murciélagos cruzando la catedral y la luna
        for b in self.bats:
            b["x"] = (b["x"] + b["vx"] * step_dt) % self.w
            by = int(b["y"] + math.sin(t * 2.1 + b["ph"]) * b["amp"])
            flap = math.sin(t * 12.0 + b["ph"])
            self._draw_bat(frame, int(b["x"]), by, flap)

        # Chispas de la antorcha
        self.s_age = (self.s_age + self.s_spd * step_dt) % 1.0
        col_hot = np.array([255.0, 224.0, 128.0], dtype=np.float32)
        col_amb = np.array([255.0, 124.0, 48.0], dtype=np.float32)
        for i in range(self.spark_n):
            age = float(self.s_age[i])
            px = TORCH_CENTER[0] + float(self.s_off[i]) * (0.5 + 0.9 * age) + math.sin(t * 5.2 + float(self.s_phase[i])) * 2.4
            py = TORCH_CENTER[1] - age * 42.0
            ix, iy = int(np.clip(px, 0, self.w - 1)), int(np.clip(py, 0, self.h - 1))
            a = math.sin(age * math.pi) * (0.72 + 0.28 * flick)
            col = col_hot if age < 0.38 else col_amb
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

        func_name = "flicker_cathedral_torch()" if pulse > 0.4 else "flight_of_bats()"
        return surface, {"particles": self.spark_n, "accent_label": "antorcha", "func": func_name}
