#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PyArt :: Obra #03 - Aldea Navideña (Invierno Oscuro & Neón)
Escena invernal con nevada procedural, humo de chimenea y pino iluminado a 30 FPS.
"""
import math
import os
import sys
import time

WIDTH, HEIGHT = 64, 22
LOOP_FRAMES = 90

VILLAGE_ART = [
    "                                                                ",
    "                                                                ",
    "                             ★                                  ",
    "                            / \\                _                ",
    "          /\\               /o  \\              | |               ",
    "         /  \\             /  *  \\            _| |_              ",
    "        / /\\ \\           / *   o \\          /     \\             ",
    "       / /  \\ \\         /   o   * \\        /_______\\            ",
    "      / /    \\ \\       /  *   o    \\      /#########\\           ",
    "     /_/______\\_\\     /______o______\\    /###########\\          ",
    "     |  _    _  |           |||          |  []   []  |          ",
    "     | |_|  |_| |           |||          |    ___    |          ",
    "     |    __    |     _     |||     _    |   |   |   |          ",
    "  ___|___|  |___|____|_|____|||____|_|___|___|   |___|______    ",
    " /~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~\\   ",
    "/~~~~~~~~~~~~~~~~~~~~~~  .  *  .  *  ~~~~~~~~~~~~~~~~~~~~~~~~\\  ",
    "================================================================",
    "  *  .    *     .    *     .     *    .    *     .    *    .    ",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
    "################################################################",
    "================================================================",
    "****************************************************************",
]

SNOW_SEEDS = [
    (3, 0), (9, 4), (15, 2), (21, 7), (27, 1), (34, 5),
    (40, 3), (46, 8), (53, 2), (59, 6), (7, 10), (18, 12),
    (37, 11), (50, 9), (61, 13), (12, 6), (25, 9), (43, 1),
]


def render_frame(frame: int = 0) -> dict:
    """Renderiza un fotograma RGB de la Aldea Navideña a 30 FPS."""
    f = frame % LOOP_FRAMES
    theta = (f / LOOP_FRAMES) * (2.0 * math.pi)
    lines = [list(row.ljust(WIDTH)[:WIDTH]) for row in VILLAGE_ART[:HEIGHT]]

    # Humo cálido saliendo de la chimenea derecha (x=46..48, y=0..2)
    smoke_coords = set()
    for sy in range(3):
        drift = int(round(math.sin(theta * 2 + sy * 1.3)))
        sx = 47 + drift
        if 0 <= sx < WIDTH and lines[sy][sx] == " ":
            lines[sy][sx] = "(" if (sy + (f // 15)) % 2 == 0 else ")"
            smoke_coords.add((sx, sy))

    # Copos de nieve cayendo suavemente en bucle continuo (altura 15)
    snow_coords = set()
    fall_steps = f // 6  # 15 pasos por ciclo de 90 frames = loop exacto
    for bx, by in SNOW_SEEDS:
        ny = (by + fall_steps) % 15
        nx = (bx + int(round(math.sin(theta + by)))) % WIDTH
        if lines[ny][nx] == " ":
            lines[ny][nx] = "*" if (bx + ny) % 3 == 0 else "."
            snow_coords.add((nx, ny))

    cells = []
    for y, row in enumerate(lines):
        row_cells = []
        for x, ch in enumerate(row):
            if ch == " ":
                row_cells.append([" ", None])
                continue
            color = "#cbd5e1"

            if (x, y) in smoke_coords:
                color = "#94a3b8"
            elif (x, y) in snow_coords:
                color = "#e0f2fe" if ch == "*" else "#06b6d4"
            elif ch == "★" or (y == 2 and x == 29):
                color = "#fde047"
            elif 3 <= y <= 9 and 20 <= x <= 38:
                # Gran pino navideño central con guirnaldas RGB parpadeantes
                if ch in ("o", "*"):
                    phase = (x + y + (f // 10)) % 3
                    color = ["#ef4444", "#06b6d4", "#facc15"][phase]
                else:
                    color = "#10b981" if y % 2 == 0 else "#059669"
            elif 10 <= y <= 13 and 28 <= x <= 30 and ch == "|":
                color = "#92400e"
            elif ch == "#":
                color = "#991b1b" if y < 16 else "#1e293b"
            elif ch in ("[", "]") or (10 <= y <= 11 and 7 <= x <= 15 and ch in "|_"):
                # Ventanas acogedoras iluminadas
                color = "#fbbf24"
            elif ch == "~":
                color = "#e2e8f0" if y <= 15 else "#06b6d4"
            elif y >= 16:
                color = "#334155" if ch == "=" else "#94a3b8"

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
