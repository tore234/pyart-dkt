#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scene.py :: Rey Esqueleto Carmesí (Dark Gothic Pixel Art HD + Mosaico ASCII @ 30 FPS)
  - Halo carmesí-dorado pulsante sincronizado al órgano de tubos / réquiem
  - Brasas y cenizas carmesí flotando en el fondo oscuro
  - Destello sutil en la corona y la calavera sostenida en mano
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

HALO_CENTER = (101.0, 47.0)
HALO_RADIUS = 44.0
HELD_SKULL = (30.0, 83.0)
EYES_CENTER = (91.0, 79.0)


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
    return np.full((h, w, 3), [36.0, 12.0, 22.0], dtype=np.float32)


class CrimsonKingScene:
    """Escena gótica de alto detalle del Rey Esqueleto sosteniendo una calavera."""

    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.ascii_mosaic_enabled = True
        self.base = _load_base_art(self.w, self.h)

        atlas = _build_glyph_atlas()
        self.glyph_mult = np.ascontiguousarray(np.rint((0.88 + 0.12 * atlas) * 255.0).astype(np.uint8))
        self.gray_palette = [(i, i, i) for i in range(256)]

        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        hx, hy = HALO_CENTER
        r_dist = np.sqrt((xx - hx) ** 2 + (yy - hy) ** 2)

        # Máscara de anillo para el halo sagrado carmesí-dorado (excluye capucha/rostro blanco)
        ring = np.exp(-((r_dist - HALO_RADIUS) / 4.0) ** 2)
        warm_halo = (self.base[:, :, 0] > 105.0) & ((self.base[:, :, 0] - self.base[:, :, 2]) > 42.0) & (yy < 96)
        halo_only = ring * warm_halo
        self.halo_glow = halo_only[..., None] * np.array([255.0, 148.0, 74.0], dtype=np.float32)

        # Resplandor cálido de fondo detrás de la corona y la calavera sostenida
        aura = np.exp(-(r_dist / 58.0) ** 2) * (yy < 115)
        self.aura_mask = aura[..., None] * np.array([150.0, 32.0, 42.0], dtype=np.float32)

        skull_dist = np.sqrt((xx - HELD_SKULL[0]) ** 2 + (yy - HELD_SKULL[1]) ** 2)
        self.skull_glow = (np.exp(-(skull_dist / 26.0) ** 2) * (self.base[:, :, 0] > 100.0))[..., None] * np.array([210.0, 148.0, 92.0], dtype=np.float32)

        # Brasa sutil en las cuencas oscuras
        eye_l = np.exp(-(((xx - 84.0) ** 2 + (yy - 76.0) ** 2) / 5.5))
        eye_r = np.exp(-(((xx - 98.0) ** 2 + (yy - 78.0) ** 2) / 6.5))
        self.eye_embers = (eye_l + eye_r)[..., None] * np.array([255.0, 48.0, 52.0], dtype=np.float32)

        # Partículas de brasas doradas/carmesí ascendiendo en la oscuridad
        rng = np.random.default_rng(1348)
        self.ember_n = 72
        self.ex = rng.uniform(0.0, self.w, self.ember_n).astype(np.float32)
        self.ey = rng.uniform(0.0, self.h, self.ember_n).astype(np.float32)
        self.evy = rng.uniform(6.0, 17.0, self.ember_n).astype(np.float32)
        self.ephase = rng.uniform(0.0, math.tau, self.ember_n).astype(np.float32)
        self.e_warm = rng.random(self.ember_n) > 0.35

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False):
        step_dt = min(max(dt, 0.0), 0.08) if not bake else 0.033
        pulse = float(music_state.get("pulse", 0.0))
        warmth = float(music_state.get("warmth", 0.5))

        frame = self.base.copy()

        breath = 0.70 + 0.30 * math.sin(t * 1.45)
        frame += self.aura_mask * (0.06 + 0.14 * pulse)
        frame += self.halo_glow * (0.14 * breath + 0.32 * pulse * (0.7 + 0.4 * warmth))
        frame += self.skull_glow * (0.05 + 0.12 * pulse)
        frame += self.eye_embers * (0.12 + 0.34 * (pulse ** 1.4))

        # Brasas ascendentes con vaivén suave
        sway = np.sin(t * 1.9 + self.ephase) * 5.2
        self.ex = (self.ex + sway * step_dt) % self.w
        self.ey = (self.ey - self.evy * step_dt) % self.h

        ix = np.clip(self.ex.astype(np.int32), 0, self.w - 1)
        iy = np.clip(self.ey.astype(np.int32), 0, self.h - 1)
        flick = 0.5 + 0.5 * np.sin(t * 4.5 + self.ephase)
        col_gold = np.array([255.0, 206.0, 120.0], dtype=np.float32)
        col_red = np.array([224.0, 56.0, 62.0], dtype=np.float32)

        for i in range(self.ember_n):
            a = float(0.28 + 0.58 * flick[i]) * (0.75 + 0.25 * pulse)
            col = col_gold if self.e_warm[i] else col_red
            frame[iy[i], ix[i]] = frame[iy[i], ix[i]] * (1.0 - a) + col * a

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

        func_name = "pulse_crimson_halo()" if pulse > 0.45 else "drift_sanctum_embers()"
        return surface, {"particles": self.ember_n, "accent_label": "halo", "func": func_name}
