#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""main.py :: Espinas y Rosas Carmesí (Dark Terror Pixel Art HD @ 30 FPS)"""
import os, sys, pygame
from music import SpectralWhisperMusicEngine
from scene import ThornRosesScene

LOGICAL_W, LOGICAL_H, SCENE_H, EDITOR_H, TARGET_FPS = 720, 1280, 860, 420, 30
KEYWORDS = {"def","return","if","elif","else","for","in","import","from","class","self","True","False","None"}
ACCENT = (226, 62, 78)
BG_DARK = (16, 8, 12)


def load_source_lines(fn):
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), fn)
    try:
        return [l.rstrip("\n\r") for l in open(p, encoding="utf-8").readlines()]
    except OSError:
        return ["# Error leyendo " + fn]


def draw_highlighted_line(s, f, txt, x, y, act):
    if txt.lstrip().startswith("#"):
        s.blit(f.render(txt[:74], True, (116, 108, 120)), (x, y))
        return
    cx, words = x, txt[:74].split(" ")
    for i, w in enumerate(words):
        col = ACCENT if w in KEYWORDS else (238, 212, 168) if w.startswith(('"', "'")) else (188, 152, 198) if "(" in w else (244, 238, 240) if act else (188, 178, 184)
        img = f.render(w + (" " if i < len(words) - 1 else ""), True, col)
        s.blit(img, (cx, y)); cx += img.get_width()


def render_editor_panel(canvas, fonts, active_tab, sources, t, fps, ms, st):
    y0 = SCENE_H
    pygame.draw.rect(canvas, BG_DARK, pygame.Rect(0, y0, LOGICAL_W, EDITOR_H))
    pygame.draw.line(canvas, ACCENT, (0, y0), (LOGICAL_W, y0), 2)
    pygame.draw.rect(canvas, tuple(min(255, c+10) for c in BG_DARK), pygame.Rect(0, y0+2, LOGICAL_W, 42))
    tabs, tx = {}, 16
    for tn in ("scene.py", "music.py"):
        sel = active_tab == tn
        r = pygame.Rect(tx, y0+7, 128, 34); tabs[tn] = r
        pygame.draw.rect(canvas, tuple(min(255, c+26) for c in BG_DARK) if sel else tuple(min(255, c+8) for c in BG_DARK), r, border_radius=5)
        if sel: pygame.draw.line(canvas, ACCENT, (r.left+6, r.bottom-2), (r.right-6, r.bottom-2), 2)
        lb = fonts["ui"].render(tn, True, (246, 238, 242) if sel else (152, 138, 146))
        canvas.blit(lb, (r.centerx - lb.get_width()//2, r.centery - lb.get_height()//2)); tx += 138
    mr = pygame.Rect(LOGICAL_W-266, y0+9, 106, 30); tabs["mute"] = mr
    pygame.draw.rect(canvas, tuple(min(255, c+24) for c in BG_DARK) if not ms["muted"] else (26, 24, 28), mr, border_radius=5)
    ml = fonts["small"].render("♪ AUDIO OFF" if ms["muted"] else "♪ AUDIO ON", True, ACCENT if not ms["muted"] else (130, 126, 132))
    canvas.blit(ml, (mr.centerx - ml.get_width()//2, mr.centery - ml.get_height()//2))
    pygame.draw.circle(canvas, ACCENT, (LOGICAL_W-144, y0+24), 5)
    canvas.blit(fonts["small"].render(f"running · {int(round(fps))} fps", True, (226, 214, 218)), (LOGICAL_W-132, y0+15))
    lines, vis = sources[active_tab], 14
    sc, ly = int(t*2.2) % max(1, len(lines)-vis), y0+54
    for i in range(vis):
        idx = sc + i
        if idx >= len(lines): break
        act = i == 4
        if act:
            pygame.draw.rect(canvas, tuple(min(255, c+20) for c in BG_DARK), pygame.Rect(0, ly-1, LOGICAL_W, 23))
            pygame.draw.rect(canvas, ACCENT, pygame.Rect(0, ly-1, 4, 23))
        canvas.blit(fonts["code"].render(f"{idx+1:03d}", True, (98, 86, 94)), (14, ly+2))
        draw_highlighted_line(canvas, fonts["code"], lines[idx], 54, ly+2, act); ly += 24
    pygame.draw.rect(canvas, tuple(min(255, c+6) for c in BG_DARK), pygame.Rect(0, LOGICAL_H-36, LOGICAL_W, 36))
    canvas.blit(fonts["small"].render(f"♪ {ms['note']}", True, ACCENT), (18, LOGICAL_H-27))
    canvas.blit(fonts["small"].render(f"* {st['particles']} partículas  |  {st['accent_label']} sync", True, (214, 198, 206)), (106, LOGICAL_H-27))
    fl = fonts["small"].render(st["func"], True, ACCENT)
    canvas.blit(fl, (LOGICAL_W - fl.get_width() - 18, LOGICAL_H-27))
    return tabs


def main():
    pygame.init(); pygame.display.set_caption("PyArt :: Espinas y Rosas Carmesí (Dark Terror)")
    info = pygame.display.Info(); ih = min(960, max(680, int(info.current_h*0.84))); iw = int(ih*(LOGICAL_W/LOGICAL_H))
    win = pygame.display.set_mode((iw, ih), pygame.RESIZABLE); canvas = pygame.Surface((LOGICAL_W, LOGICAL_H))
    fonts = {"code": pygame.font.SysFont("Consolas,JetBrains Mono,Courier New", 15), "ui": pygame.font.SysFont("Consolas,Segoe UI,Arial", 16, bold=True), "small": pygame.font.SysFont("Consolas,Segoe UI,Arial", 14)}
    srcs = {"scene.py": load_source_lines("scene.py"), "music.py": load_source_lines("music.py")}
    scene, music, clock = ThornRosesScene(), SpectralWhisperMusicEngine(), pygame.time.Clock()
    tab, fs, wsz, tabs, vt, el, run = "scene.py", False, (iw, ih), {}, (1.0, 0, 0), 0.0, True
    while run:
        dt = min(0.08, clock.tick(TARGET_FPS)/1000.0); el += dt
        for ev in pygame.event.get():
            if ev.type == pygame.QUIT: run = False
            elif ev.type == pygame.VIDEORESIZE and not fs:
                wsz = (max(320, ev.w), max(480, ev.h)); win = pygame.display.set_mode(wsz, pygame.RESIZABLE)
            elif ev.type == pygame.KEYDOWN:
                if ev.key == pygame.K_ESCAPE and fs: fs = False; win = pygame.display.set_mode(wsz, pygame.RESIZABLE)
                elif ev.key == pygame.K_F11 or (ev.key == pygame.K_RETURN and (ev.mod & pygame.KMOD_ALT)):
                    fs = not fs; win = pygame.display.set_mode((0,0), pygame.FULLSCREEN) if fs else pygame.display.set_mode(wsz, pygame.RESIZABLE)
                elif ev.key == pygame.K_TAB: tab = "music.py" if tab == "scene.py" else "scene.py"
                elif ev.key == pygame.K_m: music.toggle_mute()
                elif ev.key == pygame.K_l: scene.ascii_mosaic_enabled = not scene.ascii_mosaic_enabled
            elif ev.type == pygame.MOUSEBUTTONDOWN and ev.button == 1:
                s, ox, oy = vt
                if s > 0:
                    lx, ly = (ev.pos[0]-ox)/s, (ev.pos[1]-oy)/s
                    for k, r in tabs.items():
                        if r.collidepoint(lx, ly):
                            if k == "mute": music.toggle_mute()
                            else: tab = k
        ms = music.update(dt); surf, st = scene.render(el, dt, ms); canvas.blit(surf, (0, 0))
        tabs = render_editor_panel(canvas, fonts, tab, srcs, el, clock.get_fps() or TARGET_FPS, ms, st)
        ww, wh = win.get_size(); s = min(ww/LOGICAL_W, wh/LOGICAL_H); tw, th = max(1, int(LOGICAL_W*s)), max(1, int(LOGICAL_H*s))
        ox, oy = (ww-tw)//2, (wh-th)//2; win.fill(BG_DARK); win.blit(pygame.transform.scale(canvas, (tw, th)), (ox, oy))
        vt = (s, ox, oy); pygame.display.flip()
    pygame.quit(); sys.exit(0)


if __name__ == "__main__":
    main()
