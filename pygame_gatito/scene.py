#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
scene.py :: Gatito en la Ventana Nevada (Pixel Art HD + Mosaico ASCII @ 30 FPS)
Motor gráfico vectorizado con NumPy + Pygame sobre escena base de alto detalle:
  - 6 estrellas colgantes iluminadas con halo cálido sincronizado con music.py
  - Nieve en parallax estrictamente detrás de los 6 cristales exteriores de la ventana
  - Vapor cálido animado elevándose de la taza humeante (esquina inferior derecha)
  - Destellos exteriores sutiles y mosaico ASCII C-blitted (' .:-=+*#%@')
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

STAR_COORDS = [
    (1, 40, 13, 0.00),
    (17, 27, 15, 1.05),
    (49, 34, 16, 2.10),
    (104, 42, 16, 3.15),
    (147, 26, 15, 4.20),
    (167, 37, 14, 5.25),
]

MUG_STEAM_CENTER = (161.0, 168.0)


def _build_glyph_atlas() -> np.ndarray:
    """Construye máscara 4x4 (0.0..1.0) para los 10 caracteres ASCII de luminancia."""
    atlas = np.ones((len(GLYPHS), PIXEL_SCALE, PIXEL_SCALE), dtype=np.float32) * 0.42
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
    for idx, ch in enumerate(GLYPHS):
        pat = np.array(patterns[ch], dtype=np.float32)
        atlas[idx] = 0.25 + 0.75 * pat
    return atlas


def _load_base_art(w: int, h: int) -> np.ndarray:
    """Carga base_art.png en tamaño exacto (180x215) para máxima nitidez pixel art."""
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "base_art.png")
    if os.path.exists(path):
        im = Image.open(path).convert("RGB")
        if im.size != (w, h):
            im = im.resize((w, h), Image.Resampling.NEAREST)
        return np.array(im, dtype=np.float32)

    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    fallback = np.zeros((h, w, 3), dtype=np.float32)
    fallback[:, :, 0] = 26.0 + 18.0 * (yy / h)
    fallback[:, :, 1] = 36.0 + 22.0 * (yy / h)
    fallback[:, :, 2] = 68.0 + 28.0 * (yy / h)
    return fallback


class WinterKittenScene:
    """Escena pixel art de alto detalle del gatito durmiendo en la ventana nevada."""

    def __init__(self):
        self.w = GRID_W
        self.h = GRID_H
        self.ascii_mosaic_enabled = True

        self.base = _load_base_art(self.w, self.h)

        # Atlas precalculado para blitting en C con Pygame (30 FPS fluidos)
        atlas = _build_glyph_atlas()
        self.glyph_mult = np.ascontiguousarray(np.rint((0.89 + 0.11 * atlas) * 255.0).astype(np.uint8))
        self.gray_palette = [(i, i, i) for i in range(256)]

        # Máscara exacta de los 6 paneles de vidrio exteriores (evita marcos, gato y estrellas)
        yy, xx = np.mgrid[0:self.h, 0:self.w]
        in_x_panes = ((xx >= 35) & (xx <= 90)) | ((xx >= 101) & (xx <= 152))
        in_y_panes = (yy <= 21) | ((yy >= 38) & (yy <= 103)) | ((yy >= 111) & (yy <= 164))
        cat_ellipse = (((xx - 103.0) / 46.0) ** 2 + ((yy - 160.0) / 27.0) ** 2) <= 1.0
        cat_silhouette = (yy >= 133) & cat_ellipse

        self.glass_mask = in_x_panes & in_y_panes & (~cat_silhouette)
        for sx, sy, _, _ in STAR_COORDS:
            star_dist2 = (xx - sx) ** 2 + (yy - sy) ** 2
            self.glass_mask &= star_dist2 > 42

        # Precalcular recortes radiales para los halos de las 6 estrellas colgantes
        self.star_patches = []
        for sx, sy, rad, phase in STAR_COORDS:
            x0 = max(0, sx - rad)
            x1 = min(self.w, sx + rad + 1)
            y0 = max(0, sy - rad)
            y1 = min(self.h, sy + rad + 1)
            py, px = np.mgrid[y0:y1, x0:x1].astype(np.float32)
            dist = np.sqrt((px - sx) ** 2 + (py - sy) ** 2)
            falloff = np.clip(1.0 - dist / float(rad), 0.0, 1.0) ** 2.2
            core = np.clip(1.0 - dist / 4.2, 0.0, 1.0) ** 1.4
            self.star_patches.append((y0, y1, x0, x1, falloff[..., None], core[..., None], phase))

        # Reflejo cálido sobre el gato, la manta y el borde superior de la ventana
        glow_zone = np.exp(-(((xx - 92.0) / 55.0) ** 2 + ((yy - 152.0) / 28.0) ** 2)).astype(np.float32)
        self.cozy_cat_mask = glow_zone[..., None] * np.array([1.0, 0.72, 0.34], dtype=np.float32)

        # Partículas de nieve cayendo en 3 capas de profundidad detrás del cristal
        rng = np.random.default_rng(2026)
        self.snow_n = 148
        self.snow_x = rng.uniform(35.0, 152.0, self.snow_n).astype(np.float32)
        self.snow_y = rng.uniform(0.0, 165.0, self.snow_n).astype(np.float32)
        self.snow_layer = rng.choice([0, 1, 2], size=self.snow_n, p=[0.48, 0.36, 0.16])
        self.snow_vx = np.where(self.snow_layer == 0, -2.6, np.where(self.snow_layer == 1, -4.4, -6.2)).astype(np.float32)
        self.snow_vy = np.where(self.snow_layer == 0, 9.5, np.where(self.snow_layer == 1, 16.0, 23.0)).astype(np.float32)
        self.snow_phase = rng.uniform(0.0, math.tau, self.snow_n).astype(np.float32)

        # Destellos exteriores en el pino nevado y la nieve tras el cristal
        glass_pts = np.argwhere(self.glass_mask & (yy >= 42) & (yy <= 160))
        pick = rng.choice(len(glass_pts), size=min(28, len(glass_pts)), replace=False)
        chosen = glass_pts[pick]
        self.spark_y = chosen[:, 0]
        self.spark_x = chosen[:, 1]
        self.spark_phase = rng.uniform(0.0, math.tau, len(chosen)).astype(np.float32)

        # Partículas de vapor suave elevándose desde la taza caliente
        self.steam_n = 18
        self.steam_age = rng.uniform(0.0, 1.0, self.steam_n).astype(np.float32)
        self.steam_offset_x = rng.uniform(-4.5, 4.5, self.steam_n).astype(np.float32)
        self.steam_speed = rng.uniform(0.28, 0.45, self.steam_n).astype(np.float32)
        self.steam_freq = rng.uniform(2.2, 3.8, self.steam_n).astype(np.float32)

        # Región del vapor sobre la taza para animar halo tenue
        sy0, sy1 = 132, 171
        sx0, sx1 = 149, 174
        self.steam_box = (sy0, sy1, sx0, sx1)
        self.steam_gy, self.steam_gx = np.mgrid[sy0:sy1, sx0:sx1].astype(np.float32)

    def _animate_hanging_stars(self, frame: np.ndarray, t: float, pulse: float, step: int, warmth: float):
        """Aplica brillo cálido y halos dorados pulsantes a las 6 estrellas navideñas."""
        for idx, (y0, y1, x0, x1, falloff, core, phase) in enumerate(self.star_patches):
            twinkle = 0.55 + 0.45 * math.sin(t * 2.4 + phase)
            note_boost = 0.35 if (step % len(self.star_patches) == idx) else 0.0
            energy = (0.38 + 0.42 * twinkle + 0.48 * pulse + note_boost) * (0.85 + 0.25 * warmth)

            patch = frame[y0:y1, x0:x1]
            halo_col = np.array([255.0, 198.0, 96.0], dtype=np.float32)
            core_col = np.array([255.0, 244.0, 190.0], dtype=np.float32)
            patch += falloff * halo_col * (0.28 * energy)
            patch += core * core_col * (0.24 * energy)

    def _render_window_snow(self, frame: np.ndarray, t: float, dt: float, pulse: float) -> int:
        """Renderiza nieve en parallax y destellos exclusivamente dentro de los cristales."""
        sway = np.sin(t * 1.45 + self.snow_phase) * 3.8
        self.snow_x = 35.0 + ((self.snow_x - 35.0 + (self.snow_vx + sway) * dt) % 118.0)
        self.snow_y = (self.snow_y + self.snow_vy * dt) % 165.0

        ix = np.clip(self.snow_x.astype(np.int32), 0, self.w - 1)
        iy = np.clip(self.snow_y.astype(np.int32), 0, self.h - 1)
        visible = self.glass_mask[iy, ix]

        ix_v = ix[visible]
        iy_v = iy[visible]
        layer_v = self.snow_layer[visible]

        col_far = np.array([186.0, 208.0, 238.0], dtype=np.float32)
        col_mid = np.array([224.0, 238.0, 255.0], dtype=np.float32)
        col_near = np.array([248.0, 252.0, 255.0], dtype=np.float32)

        m0 = layer_v == 0
        m1 = layer_v == 1
        m2 = layer_v == 2

        if m0.any():
            frame[iy_v[m0], ix_v[m0]] = 0.45 * frame[iy_v[m0], ix_v[m0]] + 0.55 * col_far
        if m1.any():
            frame[iy_v[m1], ix_v[m1]] = 0.25 * frame[iy_v[m1], ix_v[m1]] + 0.75 * col_mid
        if m2.any():
            x2 = ix_v[m2]
            y2 = iy_v[m2]
            frame[y2, x2] = col_near
            for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                nx = np.clip(x2 + dx, 0, self.w - 1)
                ny = np.clip(y2 + dy, 0, self.h - 1)
                ok = self.glass_mask[ny, nx]
                if ok.any():
                    frame[ny[ok], nx[ok]] = 0.40 * frame[ny[ok], nx[ok]] + 0.60 * col_mid

        # Destellos suaves sobre la nieve exterior tras la ventana
        spark_wave = np.sin(t * 3.1 + self.spark_phase) * 0.5 + 0.5
        spark_amp = np.clip((spark_wave - 0.58) / 0.42, 0.0, 1.0) * (0.45 + 0.55 * pulse)
        active = spark_amp > 0.08
        if active.any():
            sy = self.spark_y[active]
            sx = self.spark_x[active]
            sa = spark_amp[active][:, None]
            spark_col = np.array([240.0, 246.0, 255.0], dtype=np.float32)
            frame[sy, sx] = np.clip(frame[sy, sx] * (1.0 - sa * 0.65) + spark_col * (sa * 0.85), 0.0, 255.0)
        return int(active.sum())

    def _animate_mug_steam(self, frame: np.ndarray, t: float, dt: float):
        """Dibuja suaves volutas de vapor elevándose desde la taza caliente."""
        self.steam_age = (self.steam_age + self.steam_speed * dt) % 1.0
        sy0, sy1, sx0, sx1 = self.steam_box
        steam_patch = frame[sy0:sy1, sx0:sx1]

        cx0, cy0 = MUG_STEAM_CENTER
        steam_color = np.array([228.0, 232.0, 246.0], dtype=np.float32)
        for idx in range(self.steam_n):
            age = float(self.steam_age[idx])
            px = cx0 + float(self.steam_offset_x[idx]) * (0.65 + 0.6 * age) + math.sin(t * float(self.steam_freq[idx]) + idx) * (1.8 + 1.6 * age)
            py = cy0 - age * 33.0
            fade = math.sin(age * math.pi) ** 1.25
            alpha = 0.24 * fade
            dist2 = (self.steam_gx - px) ** 2 + (self.steam_gy - py) ** 2
            wisp = np.exp(-dist2 / (3.2 + 4.5 * age))[..., None] * alpha
            steam_patch += (steam_color - steam_patch) * wisp

    def render(self, t: float, dt: float, music_state: dict, bake: bool = False):
        """Renderiza un fotograma nítido 720x860 con animaciones sincronizadas al audio."""
        step_dt = min(max(dt, 0.0), 0.08) if not bake else 0.033
        pulse = float(music_state.get("pulse", 0.0))
        warmth = float(music_state.get("warmth", 0.5))
        step = int(music_state.get("step", 0))

        frame = self.base.copy()

        # 1. Estrellas navideñas colgantes y reflejo cálido sobre el gatito/manta
        self._animate_hanging_stars(frame, t, pulse, step, warmth)
        frame += self.cozy_cat_mask * (5.5 + 9.0 * pulse * warmth)

        # 2. Nieve en parallax estrictamente dentro de los cristales exteriores
        active_sparkles = self._render_window_snow(frame, t, step_dt, pulse)

        # 3. Vapor tibio subiendo de la taza caliente
        self._animate_mug_steam(frame, t, step_dt)

        # 4. Escalado nearest-neighbor 4x y mosaico ASCII opcional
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

        func_name = (
            "animate_hanging_stars()" if pulse > 0.45
            else "render_window_snow()" if (step % 2 == 0)
            else "animate_mug_steam()"
        )
        stats = {
            "snowflakes": int(self.snow_n),
            "sparkles": active_sparkles,
            "func": func_name,
        }
        return surface, stats
