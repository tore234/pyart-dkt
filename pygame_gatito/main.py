#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
main.py :: Gatito Negro en la Nieve (Pixel Art HD + Lo-Fi Music Box @ 30 FPS)
Ventana vertical 720x1280 totalmente redimensionable (Minimizar, Maximizar, arrastrar bordes)
y soporte Pantalla Completa con F11 o Alt+Enter sin difuminar píxeles.
"""
import os
import sys
import pygame

from music import WinterLofiMusicEngine
from scene import WinterKittenScene

LOGICAL_W = 720
LOGICAL_H = 1280
SCENE_H = 860
EDITOR_H = 420
TARGET_FPS = 30

KEYWORDS = {"def", "return", "if", "elif", "else", "for", "in", "import", "from", "class", "self", "True", "False", "None"}


def load_source_lines(filename: str) -> list[str]:
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), filename)
    try:
        with open(path, "r", encoding="utf-8") as fh:
            return [line.rstrip("\n\r") for line in fh.readlines()]
    except OSError:
        return ["# No se pudo leer " + filename]


def draw_highlighted_line(surface: pygame.Surface, font: pygame.font.Font, text: str, x: int, y: int, is_active: bool):
    stripped = text.lstrip()
    if stripped.startswith("#"):
        img = font.render(text[:74], True, (110, 134, 168))
        surface.blit(img, (x, y))
        return

    cursor_x = x
    indent_len = len(text) - len(stripped)
    if indent_len > 0:
        pad_img = font.render(" " * min(indent_len, 16), True, (200, 212, 232))
        surface.blit(pad_img, (cursor_x, y))
        cursor_x += pad_img.get_width()

    words = stripped[:66].split(" ")
    for idx, word in enumerate(words):
        clean = word.strip("():,=[]")
        if clean in KEYWORDS:
            col = (255, 118, 146)
        elif word.startswith(('"', "'")) or word.endswith(('"', "'")):
            col = (255, 222, 130)
        elif any(ch.isdigit() for ch in clean) and clean.replace(".", "").isdigit():
            col = (104, 226, 255)
        elif "(" in word:
            col = (142, 202, 255)
        else:
            col = (238, 244, 255) if is_active else (180, 194, 216)

        seg = word + (" " if idx < len(words) - 1 else "")
        img = font.render(seg, True, col)
        surface.blit(img, (cursor_x, y))
        cursor_x += img.get_width()


def render_editor_panel(
    canvas: pygame.Surface,
    fonts: dict,
    active_tab: str,
    sources: dict,
    t: float,
    fps: float,
    music_state: dict,
    scene_stats: dict,
) -> dict:
    y0 = SCENE_H
    pygame.draw.rect(canvas, (13, 17, 27), pygame.Rect(0, y0, LOGICAL_W, EDITOR_H))
    pygame.draw.line(canvas, (62, 82, 118), (0, y0), (LOGICAL_W, y0), 2)

    pygame.draw.rect(canvas, (19, 25, 40), pygame.Rect(0, y0 + 2, LOGICAL_W, 42))
    pygame.draw.line(canvas, (34, 46, 72), (0, y0 + 44), (LOGICAL_W, y0 + 44), 1)

    tab_rects = {}
    tx = 16
    for tab_name in ("scene.py", "music.py"):
        is_sel = active_tab == tab_name
        r = pygame.Rect(tx, y0 + 7, 128, 34)
        tab_rects[tab_name] = r
        pygame.draw.rect(canvas, (30, 42, 68) if is_sel else (15, 20, 33), r, border_radius=5)
        if is_sel:
            pygame.draw.line(canvas, (132, 214, 255), (r.left + 6, r.bottom - 2), (r.right - 6, r.bottom - 2), 2)
        lbl = fonts["ui"].render(tab_name, True, (244, 250, 255) if is_sel else (134, 152, 184))
        canvas.blit(lbl, (r.centerx - lbl.get_width() // 2, r.centery - lbl.get_height() // 2))
        tx += 138

    mute_rect = pygame.Rect(LOGICAL_W - 315, y0 + 9, 98, 28)
    tab_rects["mute"] = mute_rect
    pygame.draw.rect(canvas, (26, 35, 56), mute_rect, border_radius=4)
    mute_txt = "♪ MUTE" if music_state["muted"] else "♪ AUDIO ON"
    mute_lbl = fonts["small"].render(mute_txt, True, (136, 152, 182) if music_state["muted"] else (120, 228, 255))
    canvas.blit(mute_lbl, (mute_rect.centerx - mute_lbl.get_width() // 2, mute_rect.centery - mute_lbl.get_height() // 2))

    pygame.draw.circle(canvas, (52, 232, 138), (LOGICAL_W - 190, y0 + 23), 5)
    run_lbl = fonts["ui"].render(f"running · {int(round(fps))} fps", True, (156, 240, 192))
    canvas.blit(run_lbl, (LOGICAL_W - 176, y0 + 13))

    lines = sources.get(active_tab, [])
    visible_count = 14
    scroll_pos = int(t * 1.5) % max(1, len(lines))
    active_offset = int(t * 3.0) % visible_count

    code_y = y0 + 54
    line_h = 22
    for row in range(visible_count):
        line_idx = (scroll_pos + row) % len(lines)
        cy = code_y + row * line_h
        is_hi = row == active_offset
        if is_hi:
            pygame.draw.rect(canvas, (28, 40, 68), pygame.Rect(8, cy - 1, LOGICAL_W - 16, line_h), border_radius=3)
            pygame.draw.rect(canvas, (132, 214, 255), pygame.Rect(8, cy - 1, 3, line_h))

        num_lbl = fonts["code"].render(f"{line_idx + 1:03d}", True, (144, 220, 255) if is_hi else (82, 98, 130))
        canvas.blit(num_lbl, (20, cy))
        draw_highlighted_line(canvas, fonts["code"], lines[line_idx], 68, cy, is_hi)

    pygame.draw.rect(canvas, (19, 26, 44), pygame.Rect(0, LOGICAL_H - 38, LOGICAL_W, 38))
    pygame.draw.line(canvas, (46, 62, 96), (0, LOGICAL_H - 38), (LOGICAL_W, LOGICAL_H - 38), 1)

    note_badge = fonts["ui"].render(f"♪ {music_state['note']}", True, (255, 220, 122))
    canvas.blit(note_badge, (18, LOGICAL_H - 29))

    # Mini icono pixel-art de copo de nieve
    ix, iy = 108, LOGICAL_H - 19
    pygame.draw.line(canvas, (144, 220, 255), (ix - 4, iy), (ix + 4, iy), 1)
    pygame.draw.line(canvas, (144, 220, 255), (ix, iy - 4), (ix, iy + 4), 1)
    snow_txt = f"{scene_stats['snowflakes']} copos   |   * {scene_stats['sparkles']} destellos"
    snow_lbl = fonts["small"].render(snow_txt, True, (172, 212, 250))
    canvas.blit(snow_lbl, (118, LOGICAL_H - 27))

    fn_lbl = fonts["small"].render(scene_stats["func"], True, (136, 228, 194))
    canvas.blit(fn_lbl, (LOGICAL_W - fn_lbl.get_width() - 18, LOGICAL_H - 27))

    return tab_rects


def blit_letterboxed_nearest(window: pygame.Surface, logical_canvas: pygame.Surface) -> tuple[float, int, int]:
    win_w, win_h = window.get_size()
    if win_w <= 0 or win_h <= 0:
        return 1.0, 0, 0

    scale = min(win_w / LOGICAL_W, win_h / LOGICAL_H)
    target_w = max(1, int(LOGICAL_W * scale))
    target_h = max(1, int(LOGICAL_H * scale))
    ox = (win_w - target_w) // 2
    oy = (win_h - target_h) // 2

    window.fill((9, 12, 20))
    scaled = pygame.transform.scale(logical_canvas, (target_w, target_h))
    window.blit(scaled, (ox, oy))
    return scale, ox, oy


def main():
    pygame.init()
    pygame.display.set_caption("PyArt :: Gatito Negro en la Nieve (Pixel Art HD + Lo-Fi Sync)")

    info = pygame.display.Info()
    init_h = min(960, max(680, int(info.current_h * 0.84)))
    init_w = int(init_h * (LOGICAL_W / LOGICAL_H))
    window = pygame.display.set_mode((init_w, init_h), pygame.RESIZABLE)

    logical_canvas = pygame.Surface((LOGICAL_W, LOGICAL_H))
    fonts = {
        "code": pygame.font.SysFont("Consolas,JetBrains Mono,Courier New", 15),
        "ui": pygame.font.SysFont("Consolas,Segoe UI,Arial", 16, bold=True),
        "small": pygame.font.SysFont("Consolas,Segoe UI,Arial", 14),
    }

    sources = {
        "scene.py": load_source_lines("scene.py"),
        "music.py": load_source_lines("music.py"),
    }

    scene = WinterKittenScene()
    music = WinterLofiMusicEngine()
    clock = pygame.time.Clock()

    active_tab = "scene.py"
    is_fullscreen = False
    windowed_size = (init_w, init_h)
    tab_rects = {}
    view_transform = (1.0, 0, 0)
    elapsed_t = 0.0

    running = True
    while running:
        dt = min(0.08, clock.tick(TARGET_FPS) / 1000.0)
        elapsed_t += dt

        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            elif event.type == pygame.VIDEORESIZE:
                if not is_fullscreen:
                    windowed_size = (max(320, event.w), max(480, event.h))
                    window = pygame.display.set_mode(windowed_size, pygame.RESIZABLE)
            elif event.type == pygame.KEYDOWN:
                alt_pressed = bool(event.mod & pygame.KMOD_ALT)
                if event.key == pygame.K_ESCAPE and is_fullscreen:
                    is_fullscreen = False
                    window = pygame.display.set_mode(windowed_size, pygame.RESIZABLE)
                elif event.key == pygame.K_F11 or (event.key == pygame.K_RETURN and alt_pressed):
                    is_fullscreen = not is_fullscreen
                    if is_fullscreen:
                        window = pygame.display.set_mode((0, 0), pygame.FULLSCREEN)
                    else:
                        window = pygame.display.set_mode(windowed_size, pygame.RESIZABLE)
                elif event.key == pygame.K_TAB:
                    active_tab = "music.py" if active_tab == "scene.py" else "scene.py"
                elif event.key == pygame.K_m:
                    music.toggle_mute()
                elif event.key == pygame.K_l:
                    scene.ascii_mosaic_enabled = not scene.ascii_mosaic_enabled
            elif event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
                scale, ox, oy = view_transform
                if scale > 0:
                    lx = (event.pos[0] - ox) / scale
                    ly = (event.pos[1] - oy) / scale
                    for key, rect in tab_rects.items():
                        if rect.collidepoint(lx, ly):
                            if key == "mute":
                                music.toggle_mute()
                            else:
                                active_tab = key

        music_state = music.update(dt)
        scene_surf, scene_stats = scene.render(elapsed_t, dt, music_state)
        logical_canvas.blit(scene_surf, (0, 0))

        fps_now = clock.get_fps() or TARGET_FPS
        tab_rects = render_editor_panel(
            logical_canvas, fonts, active_tab, sources, elapsed_t, fps_now, music_state, scene_stats
        )

        view_transform = blit_letterboxed_nearest(window, logical_canvas)
        pygame.display.flip()

    pygame.quit()
    sys.exit(0)


if __name__ == "__main__":
    main()
