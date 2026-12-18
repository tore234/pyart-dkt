#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PyArt :: Obra #02 - Caballero en la Fogata (Santuario Carmesí)
Inspirado en Dark Gothic Fantasy / Souls-like Pixel ASCII a 30 FPS.
"""
import math
import os
import sys
import time

WIDTH, HEIGHT = 64, 22
LOOP_FRAMES = 90

BASE_SCENE = [
    "      .            *             .                  *           ",
    "   |\\      /|               .             *              |\\     ",
    "   | \\____/ |      *                              .      | \\    ",
    "   |  /  \\  |                                            |  |   ",
    "   | |    | |                                            |  |   ",
    "   | |    | |                    ||                      |  |   ",
    "   | |    | |                   _||_                     |  |   ",
    "                 .---.          \\||/                            ",
    "                /_____\\          ||                             ",
    "                | ._. |          ||            .                ",
    "               /|  V  |\\         ||                             ",
    "              / |_____| \\       /||\\                            ",
    "             / /|  |  |\\ \\     ( || )                           ",
    "            /_/ |__|__| \\_\\   (_/||\\_)                          ",
    "              /  /   \\  \\    _.-'  '-._                         ",
    "             /__/_____\\__\\  (  ~    ~  )                        ",
    "           ================= `-.____.-' =================       ",
    "        .:'                                              ':.    ",
    "      .:'    .  *   .    '   .  '  .   '    .   *   .      ':.  ",
    "================================================================",
    "################################################################",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
]

FLAME_PATTERNS = [
    [
        "         )(         ",
        "        (  )        ",
        "       ( /\\ )       ",
    ],
    [
        "        (  )        ",
        "       ( )( )       ",
        "      ( /  \\ )      ",
    ],
    [
        "         ()         ",
        "       ((  ))       ",
        "       (/  \\)       ",
    ],
]


def render_frame(frame: int = 0) -> dict:
    """Genera fotograma RGB del Caballero descansando frente a la espada-hoguera."""
    f = frame % LOOP_FRAMES
    theta = (f / LOOP_FRAMES) * (2.0 * math.pi)
    lines = [list(row.ljust(WIDTH)[:WIDTH]) for row in BASE_SCENE[:HEIGHT]]

    # Animación de llamas alrededor de la espada clavada (x=24..43, y=11..13)
    pat = FLAME_PATTERNS[(f // 4) % len(FLAME_PATTERNS)]
    for dy, f_row in enumerate(pat):
        y = 11 + dy
        for dx, f_ch in enumerate(f_row):
            x = 23 + dx
            if f_ch != " " and lines[y][x] == " ":
                lines[y][x] = f_ch

    # Chispas ascendentes deterministas en ciclo perfecto
    sparks = set()
    for s_id in range(7):
        progress = (f + s_id * 13) % 45
        sy = 12 - (progress // 4)
        sx = 33 + int(math.sin(progress * 0.45 + s_id) * 4)
        if 2 <= sy <= 11 and 0 <= sx < WIDTH and lines[sy][sx] == " ":
            lines[sy][sx] = "'" if progress > 22 else "*"
            sparks.add((sx, sy))

    # Respiración sutil del yelmo/capa del caballero
    breath = (f // 22) % 2 == 1
    if breath:
        lines[9][18] = "-"
        lines[9][20] = "-"

    fire_intensity = 0.75 + 0.25 * math.sin(theta * 4)

    cells = []
    for y, row in enumerate(lines):
        row_cells = []
        for x, ch in enumerate(row):
            if ch == " ":
                row_cells.append([" ", None])
                continue
            color = "#9ca3af"

            if (x, y) in sparks:
                color = "#fde047" if y > 7 else "#ef4444"
            elif 5 <= y <= 13 and 31 <= x <= 34 and ch in "|_\\/":
                # Espada ritual clavada en la hoguera
                color = "#06b6d4" if y in (5, 6) else "#e2e8f0"
            elif 11 <= y <= 15 and 27 <= x <= 39 and ch in "()~":
                # Fuego vivo RGB
                if y >= 14:
                    color = "#f97316"
                elif (x + y + (f // 3)) % 2 == 0:
                    color = "#ef4444"
                else:
                    color = "#facc15"
            elif 7 <= y <= 15 and 11 <= x <= 26:
                # Caballero gótico iluminado por el resplandor carmesí
                dist_to_fire = abs(28 - x)
                if y == 9 and x in (18, 20):
                    color = "#ef4444"
                elif dist_to_fire < 8 and fire_intensity > 0.7:
                    color = "#fca5a5"
                else:
                    color = "#cbd5e1"
            elif 1 <= y <= 6 and (x <= 13 or x >= 55):
                # Pilares de catedral en ruinas
                color = "#374151"
            elif y >= 16:
                if ch == "=":
                    color = "#7f1d1d" if 24 <= x <= 41 else "#4b5563"
                elif ch == "#":
                    color = "#1f2937"
                elif ch == "~":
                    color = "#7f1d1d"
                else:
                    color = "#b91c1c"
            elif ch in ("*", "."):
                color = "#64748b"

            row_cells.append([ch, color])
        cells.append(row_cells)

    return {
        "width": WIDTH,
        "height": HEIGHT,
        "frame": frame,
        "fps": 30,
        "cells": cells,
    }


def main():
    os.system("")
    sys.stdout.write("\033[?25l\033[2J")
    try:
        frame = 0
        while True:
            data = render_frame(frame)
            buf = ["\033[H"]
            for row in data["cells"]:
                for ch, hex_col in row:
                    if not hex_col:
                        buf.append(" ")
                    else:
                        r, g, b = int(hex_col[1:3], 16), int(hex_col[3:5], 16), int(hex_col[5:7], 16)
                        buf.append(f"\033[38;2;{r};{g};{b}m{ch}")
                buf.append("\033[0m\n")
            sys.stdout.write("".join(buf))
            sys.stdout.flush()
            frame += 1
            time.sleep(1 / 30)
    except KeyboardInterrupt:
        sys.stdout.write("\033[0m\033[?25h\n")


if __name__ == "__main__":
    main()
