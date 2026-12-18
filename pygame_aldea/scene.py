# -*- coding: utf-8 -*-
"""
scene.py :: Aldea Navideña Nocturna — Réplica Pixel Art HD en NumPy
Cuadrícula lógica 180x215 -> escalado entero 4x (720x860) sin desenfoque.
Carga base_art.png y anima estrellas, halos dorados en farol/ventanas/sendero,
luces navideñas en los pinos sincronizadas a "Campanas de Navidad" y 190 copos parallax.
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

WARM_COL = np.array([255, 184, 84], dtype=np.float32)

FUNC_NAMES = [
    "scene.render(t)",
    "apply_lantern_bloom(pulse)",
    "twinkle_tree_lights(step)",
    "update_parallax_snow(dt)",
]


class NocturnalVillageScene:
    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.yy, self.xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        self.ascii_mosaic_enabled = True
        self.rng = np.random.default_rng(20261225)

        atlas = np.array([[[int(c) for c in row] for row in _GLYPH_BITS[g]] for g in GLYPHS], dtype=np.float32)
        self.glyph_mult = np.rint((0.89 + 0.11 * atlas) * 255).astype(np.uint8)
        self.gray_palette = [(i, i, i) for i in range(256)]

        self._load_base_art()
        self._build_glow_maps()
        self._init_stars_and_lights()
        self._init_parallax_snow(190)

    def _load_base_art(self):
        base_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "base_art.png")
        if os.path.isfile(base_path):
            surf = pygame.image.load(base_path)
            if surf.get_size() != (self.w, self.h):
                surf = pygame.transform.scale(surf, (self.w, self.h))
            self.static_bg = np.transpose(pygame.surfarray.array3d(surf), (1, 0, 2)).astype(np.float32)
        else:
            self.static_bg = np.full((self.h, self.w, 3), (14, 22, 48), dtype=np.float32)

    def _build_glow_maps(self):
        # Coordenadas exactas: farol (171, 113), ventana izq (45, 159), farolillo fondo (141, 134), sendero (98, 184)
        lan = np.exp(-(((self.xx - 171.0) / 18.0) ** 2 + ((self.yy - 113.0) / 18.0) ** 2) * 1.8) * 0.42
        win = np.exp(-(((self.xx - 45.0) / 20.0) ** 2 + ((self.yy - 159.0) / 18.0) ** 2) * 1.9) * 0.34
        mid = np.exp(-(((self.xx - 141.0) / 11.0) ** 2 + ((self.yy - 134.0) / 11.0) ** 2) * 1.8) * 0.22
        path = np.exp(-(((self.xx - 98.0) / 36.0) ** 2 + ((self.yy - 184.0) / 20.0) ** 2) * 1.6) * 0.16
        self.warm_glow = (lan + win + mid + path).astype(np.float32)[:, :, None]

    def _init_stars_and_lights(self):
        stars = []
        for _ in range(55):
            sx = int(self.rng.integers(22, 160))
            sy = int(self.rng.integers(4, 58))
            if sy < 110 - 0.5 * max(0, sx - 45):
                stars.append((sx, sy, float(self.rng.uniform(0, math.tau)), bool(self.rng.random() < 0.25)))
        self.stars = stars

        palette = [(255, 72, 96), (255, 214, 74), (58, 232, 132), (66, 220, 255), (255, 120, 226)]
        bulbs = []
        # Pino navideño derecho (cx=170, y=42..188) evitando la ventana del farol (161..179, 102..126)
        for i in range(40):
            rel = i / 39.0
            by = int(44 + rel * 144)
            bx = int(168 + math.sin(i * 2.15) * (4.0 + rel * 22.0))
            bx = min(self.w - 2, max(138, bx))
            if not (160 <= bx <= 179 and 100 <= by <= 128):
                bulbs.append((bx, by, palette[i % len(palette)], i % 5))
        # Alero cabaña izquierda
        for lx in range(28, 76, 6):
            bulbs.append((lx, 137, (255, 210, 118), lx % 5))
        self.tree_bulbs = bulbs

    def _init_parallax_snow(self, count: int):
        self.snow_x = self.rng.uniform(0, self.w, count).astype(np.float32)
        self.snow_y = self.rng.uniform(0, self.h, count).astype(np.float32)
        self.snow_layer = self.rng.choice([0, 1, 2], size=count, p=[0.50, 0.36, 0.14])
        self.snow_speed = np.array([8.0, 14.0, 22.0], np.float32)[self.snow_layer]
        self.snow_phase = self.rng.uniform(0, math.tau, count).astype(np.float32)

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False) -> tuple[pygame.Surface, dict]:
        pulse = 0.0 if bake else float(music_state.get("pulse", 0.0))
        warmth = float(music_state.get("warmth", 0.5))
        step_idx = int(music_state.get("step", 0))

        frame = self.static_bg.copy()
        active_lights = len(self.tree_bulbs)

        if not bake:
            # 1. Estrellas titilantes
            for sx, sy, ph, is_cross in self.stars:
                tw = 0.45 + 0.55 * math.sin(t * 2.8 + ph)
                col = np.array([232, 242, 255], dtype=np.float32)
                frame[sy, sx] = np.clip(frame[sy, sx] * (1.0 - 0.55 * tw) + col * (0.75 * tw), 0, 255)
                if is_cross and tw > 0.78:
                    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        frame[sy + dy, sx + dx] = np.clip(frame[sy + dy, sx + dx] + col * (0.35 * tw), 0, 255)

            # 2. Glow cálido reactivo a Campanas de Navidad
            frame += self.warm_glow * (WARM_COL * (0.28 + 0.62 * pulse + 0.15 * warmth))

            # 3. Luces del pino y alero sincronizadas
            active_lights = 0
            for bx, by, col, grp in self.tree_bulbs:
                hit = grp == (step_idx % 5)
                val = 0.42 + 0.36 * math.sin(t * 4.5 + bx * 0.35) + (0.68 * pulse if hit else 0.14 * pulse)
                if val > 0.6:
                    active_lights += 1
                c_arr = np.array(col, dtype=np.float32)
                frame[by, bx] = np.clip(frame[by, bx] * 0.3 + c_arr * min(1.25, val), 0, 255)
                if val > 0.75:
                    for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                        nx, ny = bx + dx, by + dy
                        if 0 <= nx < self.w and 0 <= ny < self.h:
                            frame[ny, nx] = np.clip(frame[ny, nx] + c_arr * (0.22 * val), 0, 255)

            # 4. Nieve parallax
            wind = 5.0 + 2.0 * math.sin(t * 0.45)
            self.snow_y = (self.snow_y + self.snow_speed * dt) % self.h
            self.snow_x = (
                self.snow_x + (wind * (0.4 + 0.35 * self.snow_layer) + np.sin(t * 1.8 + self.snow_phase) * 3.0) * dt
            ) % self.w
            xi = self.snow_x.astype(np.int32) % self.w
            yi = self.snow_y.astype(np.int32) % self.h
            l0 = self.snow_layer == 0
            frame[yi[l0], xi[l0]] = frame[yi[l0], xi[l0]] * 0.4 + np.array([196, 214, 248], np.float32) * 0.6
            l1 = self.snow_layer == 1
            frame[yi[l1], xi[l1]] = (240, 246, 255)
            l2 = self.snow_layer == 2
            y2, x2 = yi[l2], xi[l2]
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                ny, nx = np.clip(y2 + dy, 0, self.h - 1), np.clip(x2 + dx, 0, self.w - 1)
                frame[ny, nx] = frame[ny, nx] * 0.4 + np.array([216, 232, 255], np.float32) * 0.6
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
            "snowflakes": len(self.snow_x),
            "active_lights": active_lights,
            "func": FUNC_NAMES[int(t / 2.0) % len(FUNC_NAMES)],
        }
        return surface, stats
