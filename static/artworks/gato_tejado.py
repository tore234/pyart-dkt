#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PyArt :: Obra #01 - Gato en el Tejado (Nocturno Gótico)
Ejecutable en terminal con soporte ANSI TrueColor (24-bit RGB) a 30 FPS.
"""
import math
import os
import sys
import time

WIDTH, HEIGHT = 64, 22
LOOP_FRAMES = 90

SKY_ART = [
    "                                              .---.             ",
    "       *                  .                  /   _ \\     *      ",
    "                  .                         |   (_) |           ",
    "    .                       *                \\     /            ",
    "              *                               '---'        .    ",
    "                                   .                            ",
    "         .            *                          *              ",
    "                                        |\\__/,|   (`\\           ",
    "                      _.-.              |_ _  |.--.) )          ",
    "                    .'  _ '.            ( T   )     /           ",
    "                   /   |_|  \\          (((^_(((/(((_/           ",
    "        /\\        /__________\\      ________________________    ",
    "       /  \\      /|   _  _   |\\    /########################\\   ",
    "      / /\\ \\    /_|  | || |  |_\\  /##########################\\  ",
    "     / /__\\ \\     |  |_||_|  |   /############################\\ ",
    "    /_/____\\_\\    |    __    |  |==============================|",
    "    |  _  _  |    |   |  |   |  |  []    []    []    []    []  |",
    "  __| | || | |____|___|__|___|__|______________________________|",
    " /##| |_||_| |##################################################",
    "/###|________|##################################################",
    "================================================================",
    "||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||",
]


def render_frame(frame: int = 0) -> dict:
    """Calcula un fotograma RGB de la escena para el motor PyArt."""
    f = frame % LOOP_FRAMES
    theta = (f / LOOP_FRAMES) * (2.0 * math.pi)
    lines = [list(row.ljust(WIDTH)[:WIDTH]) for row in SKY_ART[:HEIGHT]]

    # Parpadeo del gato gótico
    blink = f in (0, 1, 2, 3)
    lines[8][41] = "-" if blink else "o"
    lines[8][43] = "-" if blink else "o"

    # Movimiento suave de la cola
    tail_frames = ["(`\\", "( `\\", " ('\\", "(`\\ ", "( `\\", "(`\\ "]
    tail = tail_frames[(f // 15) % len(tail_frames)]
    for idx, ch in enumerate(tail):
        if 50 + idx < WIDTH:
            lines[7][50 + idx] = ch

    # Estrella fugaz cian en el cielo nocturno
    comet_coords = set()
    if f < 22:
        cx = 5 + f * 2
        cy = 1 + (f // 5)
        if 0 <= cy < 7 and 0 <= cx < WIDTH:
            lines[cy][cx] = "*"
            comet_coords.add((cx, cy))
            if cx - 1 >= 0:
                lines[cy][cx - 1] = "~"
                comet_coords.add((cx - 1, cy))

    cells = []
    for y, row in enumerate(lines):
        row_cells = []
        for x, ch in enumerate(row):
            if ch == " ":
                row_cells.append([" ", None])
                continue
            color = "#9ca3af"
            if (x, y) in comet_coords:
                color = "#06b6d4"
            elif y <= 4 and 44 <= x <= 53 and ch in ".-/|\\_()":
                pulse = int(225 + 28 * math.sin(theta * 2))
                color = f"#{pulse:02x}d8e4"
            elif ch == "*" or (y < 7 and ch == "."):
                twinkle = 0.5 + 0.5 * math.sin(theta * 3 + x * 1.7 + y)
                color = "#06b6d4" if twinkle > 0.66 else "#e5e7eb"
            elif 7 <= y <= 10 and 39 <= x <= 55:
                if y == 8 and x in (41, 43) and not blink:
                    color = "#ef4444"
                elif y == 9 and x == 42:
                    color = "#f87171"
                else:
                    color = "#e2e8f0"
            elif ch == "#":
                color = "#7f1d1d" if (x + y) % 2 == 0 else "#991b1b"
            elif ch in ("=", "|") and y >= 15:
                color = "#4b5563"
            elif ch in ("_", "[", "]") and 12 <= y <= 19:
                glow = math.sin(theta + x * 0.4) > -0.6
                color = "#f59e0b" if (ch in "[]" and glow) else "#6b7280"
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
