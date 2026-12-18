# -*- coding: utf-8 -*-
"""
scene.py :: Caballero en la Fogata — Réplica Pixel Art HD en NumPy
Cuadrícula lógica 180x215 -> escalado entero 4x (720x860) sin desenfoque.
Carga base_art.png y anima las llamas de la fogata (x=142, y=150),
chispas en espiral, reflejo cálido en el río y armadura sincronizados a
"Ambiente Navideño de Jazz" + crepitar, y 180 copos parallax.
"""
import math
import os
import numpy as np
import pygame

GRID_W = 180
GRID_H = 215
PIXEL_SCALE = 4

BAYER_4X4 = (
    np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]], dtype=np.float32) / 16.0
    - 0.46875
)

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

FIRE_COL = np.array([255, 142, 42], dtype=np.float32)

FUNC_NAMES = [
    "scene.render(t)",
    "update_fire_flames(t, energy)",
    "reflect_armor_glow(pulse)",
    "spiral_sparks(dt, crackle)",
    "update_snow_parallax(dt)",
]


class KnightBonfireScene:
    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.yy, self.xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        self.bayer = np.tile(BAYER_4X4, (self.h // 4 + 1, self.w // 4 + 1))[:self.h, :self.w]
        self.rng = np.random.default_rng(1225)
        self.ascii_mosaic_enabled = True

        atlas = np.array([[[int(c) for c in row] for row in _GLYPH_BITS[g]] for g in GLYPHS], dtype=np.float32)
        self.glyph_mult = np.rint((0.89 + 0.11 * atlas) * 255).astype(np.uint8)
        self.gray_palette = [(i, i, i) for i in range(256)]

        self._load_base_art()
        self._build_glow_maps()
        self._init_sparks(52)
        self._init_snow(180)

    def _load_base_art(self):
        base_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "base_art.png")
        if os.path.isfile(base_path):
            surf = pygame.image.load(base_path)
            if surf.get_size() != (self.w, self.h):
                surf = pygame.transform.scale(surf, (self.w, self.h))
            self.static_bg = np.transpose(pygame.surfarray.array3d(surf), (1, 0, 2)).astype(np.float32)
        else:
            self.static_bg = np.full((self.h, self.w, 3), (18, 30, 56), dtype=np.float32)

    def _build_glow_maps(self):
        # Fogata centrada en (142, 150), río en (121, 143), reflejo en armadura (64, 114)
        fire_d2 = ((self.xx - 142.0) / 38.0) ** 2 + ((self.yy - 152.0) / 34.0) ** 2
        snow_ring = ((self.xx - 142.0) / 48.0) ** 2 + ((self.yy - 172.0) / 18.0) ** 2
        armor_d2 = ((self.xx - 64.0) / 26.0) ** 2 + ((self.yy - 114.0) / 40.0) ** 2
        self.fire_glow = (
            np.exp(-fire_d2 * 1.6) * 0.34
            + np.exp(-snow_ring * 1.7) * 0.22
            + np.exp(-armor_d2 * 1.8) * 0.14
        ).astype(np.float32)[:, :, None]

        # Píxeles del río congelado detectados para reflejar el fuego suavemente
        r = self.static_bg[:, :, 0]
        b = self.static_bg[:, :, 2]
        river_m = (self.xx >= 85) & (self.yy >= 126) & (self.yy <= 167) & (b > 110) & (r < 105)
        self.river_coords = np.argwhere(river_m)

    def _init_sparks(self, n: int):
        self.sp_life = self.rng.uniform(0.0, 1.0, n).astype(np.float32)
        self.sp_speed = self.rng.uniform(0.32, 0.65, n).astype(np.float32)
        self.sp_phase = self.rng.uniform(0.0, math.tau, n).astype(np.float32)
        self.sp_rad = self.rng.uniform(4.0, 13.0, n).astype(np.float32)

    def _init_snow(self, n: int):
        self.snow_x = self.rng.uniform(0, self.w, n).astype(np.float32)
        self.snow_y = self.rng.uniform(0, self.h, n).astype(np.float32)
        self.snow_layer = self.rng.choice([0, 1, 2], size=n, p=[0.50, 0.36, 0.14])
        self.snow_speed = np.array([7.5, 13.5, 21.0], np.float32)[self.snow_layer]
        self.snow_phase = self.rng.uniform(0, math.tau, n).astype(np.float32)

    def _draw_flames(self, frame: np.ndarray, t: float, energy: float):
        x0, x1 = 122, 162
        y0, y1 = 114, 168
        ly, lx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
        rel_y = (166.0 - ly) / 48.0
        sway = np.sin(ly * 0.25 - t * 9.0) * (1.4 + 2.2 * rel_y) + np.cos(ly * 0.45 - t * 14.0) * 1.0 * rel_y
        flame_h = 0.95 + 0.34 * energy + 0.12 * math.sin(t * 7.5)
        rel_pos = np.maximum(0.0, rel_y / flame_h)
        half_w = np.maximum(1.2, 12.0 * (1.0 - rel_pos ** 0.72))
        dx = np.abs(lx - 142.0 - sway) / half_w
        noise = 0.20 * np.sin(lx * 0.55 + ly * 0.35 - t * 11.0) + 0.12 * np.cos(lx * 0.9 - ly * 0.6 + t * 15.0)
        heat = (1.0 - dx) * (1.0 - rel_pos * 0.92) + noise + self.bayer[y0:y1, x0:x1] * 0.16
        sub = frame[y0:y1, x0:x1]

        sub[heat > 0.22] = (218, 48, 18)
        sub[heat > 0.42] = (248, 122, 26)
        sub[heat > 0.62] = (255, 206, 66)
        sub[heat > 0.80] = (255, 248, 198)

    def _draw_sparks(self, frame: np.ndarray, t: float, dt: float, energy: float):
        self.sp_life = (self.sp_life + self.sp_speed * dt) % 1.0
        a = self.sp_life
        sx = np.clip((142.0 + np.sin(t * 3.5 + self.sp_phase + a * 6.5) * self.sp_rad * (0.4 + a)).astype(np.int32), 0, self.w - 1)
        sy = np.clip((158.0 - a * (52.0 + 18.0 * energy)).astype(np.int32), 0, self.h - 1)
        fade = np.clip(1.0 - a, 0.0, 1.0)[:, None]
        cols = np.where((a < 0.45)[:, None], np.array([255, 232, 120], np.float32), np.array([255, 110, 38], np.float32))
        frame[sy, sx] = frame[sy, sx] * (1.0 - fade) + cols * fade

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False) -> tuple[pygame.Surface, dict]:
        pulse = 0.0 if bake else float(music_state.get("pulse", 0.0))
        energy = 0.35 if bake else float(music_state.get("energy", 0.5))
        crackle = 0.25 if bake else float(music_state.get("crackle", 0.3))

        frame = self.static_bg.copy()

        if not bake:
            # 1. Reflejo cálido en el río
            if len(self.river_coords) > 0:
                ry_r = self.river_coords[:, 0]
                rx_r = self.river_coords[:, 1]
                rip = np.sin(ry_r * 0.65 + t * 5.0 + np.sin(rx_r * 0.18 + t * 2.0) * 1.5) > 0.42
                ref_k = 0.22 + 0.28 * energy
                frame[ry_r[rip], rx_r[rip]] = frame[ry_r[rip], rx_r[rip]] * (1.0 - ref_k) + FIRE_COL * ref_k

            # 2. Glow dinámico sobre la fogata, nieve y armadura del caballero
            frame += self.fire_glow * (FIRE_COL * (0.28 + 0.55 * energy + 0.25 * pulse))

            # 3. Llamas ondulantes y chispas
            self._draw_flames(frame, t, energy)
            self._draw_sparks(frame, t, dt, crackle)

            # 4. Nieve parallax
            wind = 4.5 + 1.8 * math.sin(t * 0.5)
            self.snow_y = (self.snow_y + self.snow_speed * dt) % self.h
            self.snow_x = (
                self.snow_x + (wind * (0.45 + 0.35 * self.snow_layer) + np.sin(t * 1.6 + self.snow_phase) * 2.8) * dt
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
            "snowflakes": 0 if bake else len(self.snow_x),
            "sparkles": int(round(energy * 100)),
            "func": FUNC_NAMES[int(t / 2.0) % len(FUNC_NAMES)],
        }
        return surface, stats
