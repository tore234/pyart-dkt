#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""main.py :: Gato Negro bajo la Luna (Dark Gothic Pixel Art HD + Nocturno Lunar @ 30 FPS)"""
import os
import sys
import pygame

from music import LunarMusicEngine
from scene import MoonCatScene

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


def draw_highlighted_line(surface, font, text, x, y, is_active):
    if text.lstrip().startswith("#"):
        surface.blit(font.render(text[:74], True, (124, 128, 148)), (x, y))
        return
    cx = x
    words = text[:74].split(" ")
    for i, w in enumerate(words):
        if w in KEYWORDS:
            col = (244, 212, 134)
        elif w.startswith('"') or w.startswith("'"):
            col = (255, 232, 186)
        elif "(" in w:
            col = (146, 198, 242)
        else:
            col = (244, 240, 230) if is_active else (186, 190, 206)
        img = font.render(w + (" " if i < len(words) - 1 else ""), True, col)
        surface.blit(img, (cx, y))
        cx += img.get_width()


def render_editor_panel(canvas, fonts, active_tab, sources, t, fps, music_state, scene_stats):
    y0 = SCENE_H
    pygame.draw.rect(canvas, (11, 14, 22), pygame.Rect(0, y0, LOGICAL_W, EDITOR_H))
    pygame.draw.line(canvas, (194, 168, 114), (0, y0), (LOGICAL_W, y0), 2)
    pygame.draw.rect(canvas, (18, 22, 34), pygame.Rect(0, y0 + 2, LOGICAL_W, 42))
    pygame.draw.line(canvas, (44, 52, 72), (0, y0 + 44), (LOGICAL_W, y0 + 44), 1)

    tab_rects = {}
    tx = 16
    for tab_name in ("scene.py", "music.py"):
        sel = active_tab == tab_name
        r = pygame.Rect(tx, y0 + 7, 128, 34)
        tab_rects[tab_name] = r
        pygame.draw.rect(canvas, (34, 38, 56) if sel else (14, 18, 28), r, border_radius=5)
        if sel:
            pygame.draw.line(canvas, (242, 208, 132), (r.left + 6, r.bottom - 2), (r.right - 6, r.bottom - 2), 2)
        lbl = fonts["ui"].render(tab_name, True, (248, 240, 218) if sel else (142, 148, 174))
        canvas.blit(lbl, (r.centerx - lbl.get_width() // 2, r.centery - lbl.get_height() // 2))
        tx += 138

    mute_r = pygame.Rect(LOGICAL_W - 266, y0 + 9, 106, 30)
    tab_rects["mute"] = mute_r
    pygame.draw.rect(canvas, (42, 38, 28) if not music_state["muted"] else (26, 26, 34), mute_r, border_radius=5)
    m_lbl = fonts["small"].render("♪ AUDIO OFF" if music_state["muted"] else "♪ AUDIO ON", True, (248, 222, 154) if not music_state["muted"] else (136, 138, 152))
    canvas.blit(m_lbl, (mute_r.centerx - m_lbl.get_width() // 2, mute_r.centery - m_lbl.get_height() // 2))

    pygame.draw.circle(canvas, (248, 216, 138), (LOGICAL_W - 144, y0 + 24), 5)
    canvas.blit(fonts["small"].render(f"running · {int(round(fps))} fps", True, (226, 224, 212)), (LOGICAL_W - 132, y0 + 15))

    lines = sources[active_tab]
    vis = 14
    scroll = int(t * 2.2) % max(1, len(lines) - vis)
    active_rel = 4
    ly = y0 + 54
    for i in range(vis):
        idx = scroll + i
        if idx >= len(lines):
            break
        is_act = i == active_rel
        if is_act:
            pygame.draw.rect(canvas, (28, 32, 48), pygame.Rect(0, ly - 1, LOGICAL_W, 23))
            pygame.draw.rect(canvas, (242, 208, 132), pygame.Rect(0, ly - 1, 4, 23))
        canvas.blit(fonts["code"].render(f"{idx + 1:03d}", True, (96, 104, 128)), (14, ly + 2))
        draw_highlighted_line(canvas, fonts["code"], lines[idx], 54, ly + 2, is_act)
        ly += 24

    pygame.draw.rect(canvas, (14, 18, 28), pygame.Rect(0, LOGICAL_H - 36, LOGICAL_W, 36))
    pygame.draw.line(canvas, (52, 58, 76), (0, LOGICAL_H - 36), (LOGICAL_W, LOGICAL_H - 36), 1)
    canvas.blit(fonts["small"].render(f"♪ {music_state['note']}", True, (248, 218, 144)), (18, LOGICAL_H - 27))
    canvas.blit(fonts["small"].render(f"* {scene_stats['particles']} estrellas  |  {scene_stats['accent_label']} sync", True, (206, 210, 224)), (106, LOGICAL_H - 27))
    fn_lbl = fonts["small"].render(scene_stats["func"], True, (186, 216, 242))
    canvas.blit(fn_lbl, (LOGICAL_W - fn_lbl.get_width() - 18, LOGICAL_H - 27))
    return tab_rects


def blit_letterboxed_nearest(window, logical_canvas):
    ww, wh = window.get_size()
    if ww <= 0 or wh <= 0:
        return 1.0, 0, 0
    scale = min(ww / LOGICAL_W, wh / LOGICAL_H)
    tw, th = max(1, int(LOGICAL_W * scale)), max(1, int(LOGICAL_H * scale))
    ox, oy = (ww - tw) // 2, (wh - th) // 2
    window.fill((8, 10, 16))
    window.blit(pygame.transform.scale(logical_canvas, (tw, th)), (ox, oy))
    return scale, ox, oy


def main():
    pygame.init()
    pygame.display.set_caption("PyArt :: Gato Negro bajo la Luna (Dark Gothic Pixel Art HD)")
    info = pygame.display.Info()
    ih = min(960, max(680, int(info.current_h * 0.84)))
    iw = int(ih * (LOGICAL_W / LOGICAL_H))
    window = pygame.display.set_mode((iw, ih), pygame.RESIZABLE)
    canvas = pygame.Surface((LOGICAL_W, LOGICAL_H))
    fonts = {
        "code": pygame.font.SysFont("Consolas,JetBrains Mono,Courier New", 15),
        "ui": pygame.font.SysFont("Consolas,Segoe UI,Arial", 16, bold=True),
        "small": pygame.font.SysFont("Consolas,Segoe UI,Arial", 14),
    }
    sources = {"scene.py": load_source_lines("scene.py"), "music.py": load_source_lines("music.py")}
    scene, music, clock = MoonCatScene(), LunarMusicEngine(), pygame.time.Clock()
    active_tab, is_fs, win_sz, tabs, vt, elapsed = "scene.py", False, (iw, ih), {}, (1.0, 0, 0), 0.0
    running = True
    while running:
        dt = min(0.08, clock.tick(TARGET_FPS) / 1000.0)
        elapsed += dt
        for ev in pygame.event.get():
            if ev.type == pygame.QUIT:
                running = False
            elif ev.type == pygame.VIDEORESIZE and not is_fs:
                win_sz = (max(320, ev.w), max(480, ev.h))
                window = pygame.display.set_mode(win_sz, pygame.RESIZABLE)
            elif ev.type == pygame.KEYDOWN:
                if ev.key == pygame.K_ESCAPE and is_fs:
                    is_fs = False
                    window = pygame.display.set_mode(win_sz, pygame.RESIZABLE)
                elif ev.key == pygame.K_F11 or (ev.key == pygame.K_RETURN and (ev.mod & pygame.KMOD_ALT)):
                    is_fs = not is_fs
                    window = pygame.display.set_mode((0, 0), pygame.FULLSCREEN) if is_fs else pygame.display.set_mode(win_sz, pygame.RESIZABLE)
                elif ev.key == pygame.K_TAB:
                    active_tab = "music.py" if active_tab == "scene.py" else "scene.py"
                elif ev.key == pygame.K_m:
                    music.toggle_mute()
                elif ev.key == pygame.K_l:
                    scene.ascii_mosaic_enabled = not scene.ascii_mosaic_enabled
            elif ev.type == pygame.MOUSEBUTTONDOWN and ev.button == 1:
                s, ox, oy = vt
                if s > 0:
                    lx, ly = (ev.pos[0] - ox) / s, (ev.pos[1] - oy) / s
                    for k, r in tabs.items():
                        if r.collidepoint(lx, ly):
                            if k == "mute":
                                music.toggle_mute()
                            else:
                                active_tab = k
        ms = music.update(dt)
        surf, stats = scene.render(elapsed, dt, ms)
        canvas.blit(surf, (0, 0))
        tabs = render_editor_panel(canvas, fonts, active_tab, sources, elapsed, clock.get_fps() or TARGET_FPS, ms, stats)
        vt = blit_letterboxed_nearest(window, canvas)
        pygame.display.flip()
    pygame.quit()
    sys.exit(0)


if __name__ == "__main__":
    main()
