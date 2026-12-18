# -*- coding: utf-8 -*-
"""
scene.py :: Cabaña de la Cumbre — Réplica Pixel Art HD en NumPy
Cuadrícula lógica 180x215 -> escalado entero 4x (720x860) sin desenfoque.
Carga base_art.png y anima la estrella de la cumbre en sincronía con
"Árbol de Navidad", humo de chimenea, ventana cálida, destellos en el
charco congelado/nieve y 200 copos parallax.
"""
import math
import os
import numpy as np
import pygame

GRID_W = 180
GRID_H = 215
PIXEL_SCALE = 4

GLYPHS = " .:-=+*#%@"
_GLYPH_BITS = {
    " ": ["0000", "0000", "0000", "0000"],
    ".": ["0000", "0000", "0000", "0100"],
    ":": ["0000", "0100", "0000", "0100"],
    "-": ["0000", "0000", "1110", "0000"],
    "=": ["0000", "1110", "0000", "1110"],
    "+": ["0100", "1110", "0100", "0000"],
    "*": ["1010", "0100", "1010", "0000"],
    "#": ["1010", "1111", "1010", "1111"],
    "%": ["1001", "0010", "0100", "1001"],
    "@": ["0110", "1011", "1011", "0110"],
}

STAR_COL = np.array([255, 218, 72], dtype=np.float32)
WARM_COL = np.array([255, 174, 70], dtype=np.float32)

FUNC_NAMES = [
    "scene.render(t)",
    "pulse_summit_star(pulse)",
    "emit_chimney_smoke(t)",
    "shimmer_frozen_puddle(t)",
    "update_snow_parallax(dt)",
]


class SummitCabinScene:
    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.yy, self.xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        self.ascii_mosaic_enabled = True
        self.rng = np.random.default_rng(1224)

        atlas = np.array([[[int(c) for c in row] for row in _GLYPH_BITS[g]] for g in GLYPHS], dtype=np.float32)
        self.glyph_mult = np.rint((0.89 + 0.11 * atlas) * 255).astype(np.uint8)
        self.gray_palette = [(i, i, i) for i in range(256)]

        self._load_base_art()
        self._build_glow_maps()
        self._init_sparkles_and_snow()

    def _load_base_art(self):
        base_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "base_art.png")
        if os.path.isfile(base_path):
            surf = pygame.image.load(base_path)
            if surf.get_size() != (self.w, self.h):
                surf = pygame.transform.scale(surf, (self.w, self.h))
            self.static_bg = np.transpose(pygame.surfarray.array3d(surf), (1, 0, 2)).astype(np.float32)
        else:
            self.static_bg = np.full((self.h, self.w, 3), (48, 76, 140), dtype=np.float32)

    def _build_glow_maps(self):
        # Coordenadas exactas detectadas: estrella (103, 51), ventana (67, 136), luna (145, 22)
        sd = np.hypot(self.xx - 103.0, self.yy - 51.0)
        self.star_glow = np.exp(-(sd / 11.0) ** 2).astype(np.float32)[:, :, None]

        wd2 = ((self.xx - 67.0) / 14.0) ** 2 + ((self.yy - 136.0) / 13.0) ** 2
        self.win_glow = np.exp(-wd2 * 1.6).astype(np.float32)[:, :, None]

        md = np.hypot(self.xx - 145.0, self.yy - 22.0)
        self.moon_glow = np.where(md > 11.0, np.exp(-(md - 11.0) / 6.5) * 0.25, 0.0).astype(np.float32)[:, :, None]

    def _init_sparkles_and_snow(self):
        sp = []
        for _ in range(44):
            sx = int(self.rng.integers(4, self.w - 4))
            sy = int(self.rng.integers(164, self.h - 4))
            if not (48 <= sx <= 82 and 170 <= sy <= 198):
                sp.append((sx, sy, float(self.rng.uniform(0, math.tau))))
        self.sparkles = sp

        n = 200
        self.snow_x = self.rng.uniform(0, self.w, n).astype(np.float32)
        self.snow_y = self.rng.uniform(0, self.h, n).astype(np.float32)
        self.snow_layer = self.rng.choice([0, 1, 2], size=n, p=[0.50, 0.36, 0.14])
        self.snow_speed = np.array([8.0, 14.0, 22.0], np.float32)[self.snow_layer]
        self.snow_phase = self.rng.uniform(0, math.tau, n).astype(np.float32)

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False) -> tuple[pygame.Surface, dict]:
        pulse = 0.0 if bake else float(music_state.get("pulse", 0.0))
        warmth = float(music_state.get("warmth", 0.5))

        frame = self.static_bg.copy()
        active_sp = 0

        if not bake:
            # 1. Luna y estrella de la cumbre pulsando al ritmo de Árbol de Navidad
            frame += self.moon_glow * np.array([236, 236, 212], np.float32) * (0.7 + 0.2 * math.sin(t * 1.2))
            frame += self.star_glow * (STAR_COL * (0.20 + 0.65 * pulse + 0.08 * math.sin(t * 3.0)))
            if pulse > 0.35:
                for d in (5, 6):
                    for dx, dy in ((d, 0), (-d, 0), (0, d), (0, -d)):
                        nx, ny = 103 + dx, 51 + dy
                        if 0 <= nx < self.w and 0 <= ny < self.h:
                            frame[ny, nx] = np.clip(frame[ny, nx] + STAR_COL * (pulse * (0.7 if d == 5 else 0.4)), 0, 255)

            # 2. Ventana cálida de la cabaña
            flick = 0.85 + 0.12 * math.sin(t * 6.5) + 0.25 * pulse
            frame += self.win_glow * (WARM_COL * (0.28 * flick + 0.08 * warmth))

            # 3. Humo suave saliendo de la chimenea (x=62, y=94)
            for i in range(9):
                age = (t * 0.5 + i / 9.0) % 1.0
                sy = int(92 - age * 26)
                sx = int(63 + math.sin(t * 1.3 + i * 1.7) * age * 3 + age * 6)
                if 0 <= sx < self.w - 1 and 0 <= sy < self.h - 1:
                    a = (1.0 - age) * 0.5
                    s = 1 if age < 0.38 else 2
                    frame[sy:sy + s, sx:sx + s] = frame[sy:sy + s, sx:sx + s] * (1 - a) + np.array([224, 232, 250], np.float32) * a

            # 4. Reflejo en el charco congelado (x=76..136, y=205..214)
            rx = int(80 + (t * 14.0) % 52)
            for ry in range(206, 214):
                cx = min(self.w - 1, rx + (ry - 206))
                if frame[ry, cx, 2] > frame[ry, cx, 0]:
                    frame[ry, cx] = np.clip(frame[ry, cx] * 0.5 + np.array([210, 232, 255]) * 0.6, 0, 255)

            # 5. Destellos en la nieve
            for sx, sy, ph in self.sparkles:
                g = math.sin(t * 3.4 + ph) + pulse * 0.85
                if g > 0.82:
                    active_sp += 1
                    frame[sy, sx] = (255, 255, 240)

            # 6. Nieve parallax
            wind = 5.5 + 2.0 * math.sin(t * 0.45)
            self.snow_y = (self.snow_y + self.snow_speed * dt) % self.h
            self.snow_x = (
                self.snow_x + (wind * (0.45 + 0.35 * self.snow_layer) + np.sin(t * 1.7 + self.snow_phase) * 3.0) * dt
            ) % self.w
            xi = self.snow_x.astype(np.int32) % self.w
            yi = self.snow_y.astype(np.int32) % self.h
            l0 = self.snow_layer == 0
            frame[yi[l0], xi[l0]] = frame[yi[l0], xi[l0]] * 0.4 + np.array([204, 220, 252], np.float32) * 0.6
            l1 = self.snow_layer == 1
            frame[yi[l1], xi[l1]] = (242, 248, 255)
            l2 = self.snow_layer == 2
            y2, x2 = yi[l2], xi[l2]
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                ny, nx = np.clip(y2 + dy, 0, self.h - 1), np.clip(x2 + dx, 0, self.w - 1)
                frame[ny, nx] = frame[ny, nx] * 0.4 + np.array([220, 234, 255], np.float32) * 0.6
            frame[y2, x2] = (255, 255, 255)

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

        stats = {
            "snowflakes": 0 if bake else len(self.snow_x),
            "sparkles": active_sp,
            "func": FUNC_NAMES[int(t / 2.0) % len(FUNC_NAMES)],
        }
        return surface, stats
