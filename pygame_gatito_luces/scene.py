# -*- coding: utf-8 -*-
"""
scene.py :: Gatito Negro con Luces Navideñas — Réplica Pixel Art HD en NumPy
Cuadrícula lógica 180x215 -> escalado entero 4x (720x860) sin desenfoque.
Carga base_art.png (réplica fiel pixel a pixel sobre tartán cálido) y anima en
tiempo real las 19 bombillas navideñas, los ojos dorado-ámbar parpadeantes y el
pulso luminoso de la estrella roja en sincronía con "Navidad, Navidad, Dulce Navidad".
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

FUNC_NAMES = [
    "scene.render(t)",
    "draw_fairy_lights(step, pulse)",
    "pulse_spring_star(pulse)",
    "blink_amber_eyes(t)",
]


class FairyLightsKittenScene:
    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.ascii_mosaic_enabled = True

        atlas = np.array([[[int(c) for c in row] for row in _GLYPH_BITS[g]] for g in GLYPHS], dtype=np.float32)
        self.glyph_mult = np.rint((0.89 + 0.11 * atlas) * 255).astype(np.uint8)
        self.gray_palette = [(i, i, i) for i in range(256)]

        self._load_base_art()
        self._init_lights()

    def _load_base_art(self):
        base_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "base_art.png")
        if os.path.isfile(base_path):
            surf = pygame.image.load(base_path)
            if surf.get_size() != (self.w, self.h):
                surf = pygame.transform.scale(surf, (self.w, self.h))
            arr = pygame.surfarray.array3d(surf)  # (W, H, 3)
            self.static_bg = np.transpose(arr, (1, 0, 2)).astype(np.float32)
        else:
            # Respaldo sólido cálido si faltara base_art.png
            self.static_bg = np.full((self.h, self.w, 3), (224, 198, 162), dtype=np.float32)

    def _init_lights(self):
        """19 bombillas exactas sobre la guirnalda del gatito y el cable del suelo."""
        self.bulbs = [
            (59, 134, (239, 68, 68), 0),
            (106, 135, (239, 68, 68), 1),
            (114, 142, (74, 222, 128), 2),
            (86, 144, (253, 224, 71), 3),
            (100, 147, (56, 189, 248), 4),
            (79, 156, (74, 222, 128), 0),
            (103, 157, (249, 115, 22), 1),
            (62, 157, (239, 68, 68), 2),
            (89, 160, (250, 204, 21), 3),
            (120, 158, (74, 222, 128), 4),
            (52, 169, (134, 239, 172), 0),
            (114, 171, (239, 68, 68), 1),
            (100, 176, (56, 189, 248), 2),
            (83, 180, (74, 222, 128), 3),
            (69, 181, (239, 68, 68), 4),
            (42, 189, (134, 239, 172), 0),
            (31, 193, (253, 224, 71), 1),
            (38, 201, (56, 189, 248), 2),
            (48, 209, (249, 115, 22), 3),
        ]

    def _blink_eyes(self, frame: np.ndarray, t: float):
        """Parpadeo natural periódico sobre los dos ojos dorado-ámbar (y=106..117)."""
        if (t % 3.5) >= 0.14:
            return
        for cx in (76, 103):
            for dy in range(-5, 6):
                for dx in range(-6, 7):
                    if (dx / 6.2) ** 2 + (dy / 5.4) ** 2 <= 1.0:
                        x, y = cx + dx, 111 + dy
                        if 0 <= x < self.w and 0 <= y < self.h:
                            if abs(dy - 1) <= 0 and abs(dx) <= 4:
                                frame[y, x] = (5, 5, 8)
                            else:
                                frame[y, x] = (19, 20, 27)

    def _pulse_star(self, frame: np.ndarray, t: float, pulse: float):
        """Resplandor cálido en la estrella roja del resorte (cx=89, cy=58)."""
        glow = 0.25 + 0.55 * pulse + 0.10 * math.sin(t * 4.5)
        cx, cy = 89, 58
        for dy in range(-9, 10):
            for dx in range(-9, 10):
                d = math.hypot(dx, dy)
                if d <= 9.0:
                    nx, ny = cx + dx, cy + dy
                    if 0 <= nx < self.w and 0 <= ny < self.h:
                        k = (1.0 - d / 9.0) * 0.36 * glow
                        frame[ny, nx] = np.clip(frame[ny, nx] + np.array([255, 92, 66]) * k, 0, 255)

    def _animate_bulbs(self, frame: np.ndarray, t: float, step_idx: int, pulse: float) -> int:
        lit_count = 0
        for bx, by, col, grp in self.bulbs:
            hit = grp == (step_idx % 5)
            intensity = 0.42 + 0.35 * math.sin(t * 4.4 + bx * 0.31) + (0.72 * pulse if hit else 0.12 * pulse)
            if intensity > 0.6:
                lit_count += 1
            c_arr = np.array(col, dtype=np.float32)

            if intensity > 0.62:
                strength = min(0.55, (intensity - 0.5) * 0.58)
                for dy in range(-4, 5):
                    for dx in range(-4, 5):
                        d = math.hypot(dx, dy)
                        if d <= 4.2:
                            nx, ny = bx + dx, by + dy
                            if 0 <= nx < self.w and 0 <= ny < self.h:
                                fall = (1.0 - d / 4.4) * strength
                                frame[ny, nx] = np.clip(frame[ny, nx] + c_arr * fall, 0, 255)
                # Núcleo brillante en el centro de la bombilla
                frame[by, bx] = np.clip(frame[by, bx] * 0.45 + np.array([255, 255, 240]) * (0.65 * min(1.0, intensity)), 0, 255)
        return lit_count

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False) -> tuple[pygame.Surface, dict]:
        pulse = 0.0 if bake else float(music_state.get("pulse", 0.0))
        step_idx = int(music_state.get("step", 0))

        frame = self.static_bg.copy()
        lit_count = len(self.bulbs)
        if not bake:
            self._blink_eyes(frame, t)
            self._pulse_star(frame, t, pulse)
            lit_count = self._animate_bulbs(frame, t, step_idx, pulse)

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
            "snowflakes": len(self.bulbs),
            "sparkles": lit_count,
            "func": FUNC_NAMES[int(t / 2.0) % len(FUNC_NAMES)],
        }
        return surface, stats
