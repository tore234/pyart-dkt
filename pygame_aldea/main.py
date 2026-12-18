#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
main.py :: Aldea Navideña Nocturna en Pixel Art HD + Live Editor UI (720x1280 @ 30 FPS)
Control total de ventana: Minimizar, Maximizar, Redimensionar arrastrando bordes,
y pantalla completa con F11 o Alt+Enter conservando píxeles 100% nítidos.
"""
import os
import sys
import pygame

from music import CelestaMusicEngine
from scene import NocturnalVillageScene

LOGICAL_W = 720
LOGICAL_H = 1280
SCENE_H = 860      # 215 * 4 px exactos
EDITOR_H = 420     # Panel inferior estilo editor live-coding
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
    """Colorea sintaxis Python en tiempo real para el panel inferior estilo editor."""
    stripped = text.lstrip()
    if stripped.startswith("#"):
        img = font.render(text[:74], True, (104, 125, 162))
        surface.blit(img, (x, y))
        return

    cursor_x = x
    tokens = text[:74].replace("(", " ( ").replace(")", " ) ").replace(":", " : ").split(" ")
    raw_pos = 0
    # Renderizado por segmentos simples conservando indentación exacta
    indent_len = len(text) - len(stripped)
    if indent_len > 0:
        pad_img = font.render(" " * min(indent_len, 16), True, (200, 210, 230))
        surface.blit(pad_img, (cursor_x, y))
        cursor_x += pad_img.get_width()

    words = stripped[:66].split(" ")
    for idx, word in enumerate(words):
        clean = word.strip("():,=[]")
        if clean in KEYWORDS:
            col = (255, 108, 132)
        elif word.startswith(('"', "'")) or word.endswith(('"', "'")):
            col = (255, 218, 118)
        elif any(ch.isdigit() for ch in clean) and clean.replace(".", "").isdigit():
            col = (88, 224, 255)
        elif "(" in word:
            col = (130, 196, 255)
        else:
            col = (232, 238, 250) if is_active else (176, 188, 212)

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
    """Dibuja el panel inferior estilo terrydjo.arts con pestañas, código vivo y barra de estado."""
    y0 = SCENE_H
    panel_rect = pygame.Rect(0, y0, LOGICAL_W, EDITOR_H)
    pygame.draw.rect(canvas, (11, 14, 24), panel_rect)
    pygame.draw.line(canvas, (44, 56, 88), (0, y0), (LOGICAL_W, y0), 2)

    # Barra de pestañas superior
    header_rect = pygame.Rect(0, y0 + 2, LOGICAL_W, 42)
    pygame.draw.rect(canvas, (16, 21, 36), header_rect)
    pygame.draw.line(canvas, (30, 40, 66), (0, y0 + 44), (LOGICAL_W, y0 + 44), 1)

    tab_rects = {}
    tx = 16
    for tab_name in ("scene.py", "music.py"):
        is_sel = active_tab == tab_name
        tw = 128
        r = pygame.Rect(tx, y0 + 7, tw, 34)
        tab_rects[tab_name] = r
        pygame.draw.rect(canvas, (25, 34, 58) if is_sel else (14, 18, 30), r, border_radius=5)
        if is_sel:
            pygame.draw.line(canvas, (255, 194, 92), (r.left + 6, r.bottom - 2), (r.right - 6, r.bottom - 2), 2)
        lbl = fonts["ui"].render(tab_name, True, (255, 244, 218) if is_sel else (126, 140, 172))
        canvas.blit(lbl, (r.centerx - lbl.get_width() // 2, r.centery - lbl.get_height() // 2))
        tx += tw + 10

    # Botón MUTE rápido + Indicador verde ● running · 30 fps
    mute_rect = pygame.Rect(LOGICAL_W - 315, y0 + 9, 98, 28)
    tab_rects["mute"] = mute_rect
    pygame.draw.rect(canvas, (24, 31, 52), mute_rect, border_radius=4)
    mute_txt = "♪ MUTE" if music_state["muted"] else "♪ AUDIO ON"
    mute_lbl = fonts["small"].render(mute_txt, True, (130, 145, 175) if music_state["muted"] else (88, 226, 255))
    canvas.blit(mute_lbl, (mute_rect.centerx - mute_lbl.get_width() // 2, mute_rect.centery - mute_lbl.get_height() // 2))

    pygame.draw.circle(canvas, (52, 232, 138), (LOGICAL_W - 190, y0 + 23), 5)
    run_lbl = fonts["ui"].render(f"running · {int(round(fps))} fps", True, (152, 238, 188))
    canvas.blit(run_lbl, (LOGICAL_W - 176, y0 + 13))

    # Visor de código con desplazamiento automático suave y línea activa resaltada
    lines = sources.get(active_tab, [])
    visible_count = 14
    scroll_pos = int(t * 1.6) % max(1, len(lines))
    active_offset = int(t * 3.2) % visible_count

    code_y = y0 + 54
    line_h = 22
    for row in range(visible_count):
        line_idx = (scroll_pos + row) % len(lines)
        cy = code_y + row * line_h
        is_hi = row == active_offset

        if is_hi:
            hi_rect = pygame.Rect(8, cy - 1, LOGICAL_W - 16, line_h)
            pygame.draw.rect(canvas, (26, 36, 62), hi_rect, border_radius=3)
            pygame.draw.rect(canvas, (255, 188, 84), pygame.Rect(8, cy - 1, 3, line_h))

        num_lbl = fonts["code"].render(f"{line_idx + 1:03d}", True, (255, 198, 104) if is_hi else (78, 92, 124))
        canvas.blit(num_lbl, (20, cy))
        draw_highlighted_line(canvas, fonts["code"], lines[line_idx], 68, cy, is_hi)

    # Barra de estado inferior (nota musical actual, contador de copos/luces y función activa)
    status_rect = pygame.Rect(0, LOGICAL_H - 38, LOGICAL_W, 38)
    pygame.draw.rect(canvas, (17, 23, 40), status_rect)
    pygame.draw.line(canvas, (42, 56, 88), (0, LOGICAL_H - 38), (LOGICAL_W, LOGICAL_H - 38), 1)

    note_badge = fonts["ui"].render(f"♪ {music_state['note']}", True, (255, 214, 102))
    canvas.blit(note_badge, (18, LOGICAL_H - 29))

    # Mini icono pixel-art de copo de nieve
    ix, iy = 108, LOGICAL_H - 19
    pygame.draw.line(canvas, (130, 214, 255), (ix - 4, iy), (ix + 4, iy), 1)
    pygame.draw.line(canvas, (130, 214, 255), (ix, iy - 4), (ix, iy + 4), 1)
    snow_txt = f"{scene_stats['snowflakes']} copos   |   * {scene_stats['active_lights']} luces"
    snow_lbl = fonts["small"].render(snow_txt, True, (156, 196, 242))
    canvas.blit(snow_lbl, (118, LOGICAL_H - 27))

    fn_lbl = fonts["small"].render(scene_stats["func"], True, (124, 224, 186))
    canvas.blit(fn_lbl, (LOGICAL_W - fn_lbl.get_width() - 18, LOGICAL_H - 27))

    return tab_rects


def blit_letterboxed_nearest(window: pygame.Surface, logical_canvas: pygame.Surface) -> tuple[float, int, int]:
    """Escala el lienzo 720x1280 sin deformar ni difuminar píxeles (nearest-neighbor)."""
    win_w, win_h = window.get_size()
    if win_w <= 0 or win_h <= 0:
        return 1.0, 0, 0

    scale = min(win_w / LOGICAL_W, win_h / LOGICAL_H)
    target_w = max(1, int(LOGICAL_W * scale))
    target_h = max(1, int(LOGICAL_H * scale))
    ox = (win_w - target_w) // 2
    oy = (win_h - target_h) // 2

    window.fill((6, 8, 16))
    # pygame.transform.scale usa nearest-neighbor, preservando bordes pixel-art nítidos
    scaled = pygame.transform.scale(logical_canvas, (target_w, target_h))
    window.blit(scaled, (ox, oy))
    return scale, ox, oy


def main():
    pygame.init()
    pygame.display.set_caption("PyArt :: Aldea Navideña Nocturna (Pixel Art HD + Celesta Sync)")

    # Tamaño inicial cómodo en pantallas de escritorio manteniendo proporción 9:16 y RESIZABLE nativo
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

    scene = NocturnalVillageScene()
    music = CelestaMusicEngine()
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
