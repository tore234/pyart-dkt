# -*- coding: utf-8 -*-
"""
PyArt - Dark Gothic Pixel Art HD & Interactive Python Shader Gallery
Backend Serverless en Flask optimizado para despliegue gratuito en Vercel.
"""
import json
import os
import platform
import time
from flask import Flask, jsonify, render_template, request

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARTWORKS_DIR = os.path.join(BASE_DIR, "static", "artworks")
CATALOG_PATH = os.path.join(ARTWORKS_DIR, "catalog.json")

app = Flask(
    __name__,
    template_folder=os.path.join(BASE_DIR, "templates"),
    static_folder=os.path.join(BASE_DIR, "static"),
    static_url_path="/static",
)

SESSION_ARTWORKS = []


def _read_text_file(rel_dir: str, filename: str) -> str:
    safe_name = os.path.basename(filename)
    full_path = os.path.join(BASE_DIR, rel_dir, safe_name)
    if not os.path.isfile(full_path):
        return f"# Archivo {safe_name} no encontrado."
    with open(full_path, "r", encoding="utf-8") as fh:
        return fh.read()


def load_catalog() -> list:
    """Carga el catálogo con el código completo de scene.py, music.py y main.py."""
    items = []
    if os.path.isfile(CATALOG_PATH):
        with open(CATALOG_PATH, "r", encoding="utf-8") as fh:
            raw_items = json.load(fh)
        for entry in raw_items:
            item = dict(entry)
            source_files = {}
            if item.get("project_dir") and item.get("files"):
                pdir = item["project_dir"]
                for fname in item["files"]:
                    source_files[fname] = _read_text_file(pdir, fname)
                item["code"] = source_files.get("scene.py", "")
            elif item.get("script_file"):
                code_txt = _read_text_file(os.path.join("static", "artworks"), item["script_file"])
                source_files[item["script_file"]] = code_txt
                item["code"] = code_txt
            item["source_files"] = source_files
            item["builtin"] = True
            items.append(item)
    return items + SESSION_ARTWORKS


@app.route("/")
def index():
    artworks = load_catalog()
    return render_template("index.html", initial_artworks=artworks)


@app.route("/api/artworks", methods=["GET", "POST"])
def api_artworks():
    if request.method == "GET":
        return jsonify({"ok": True, "artworks": load_catalog()})

    payload = request.get_json(silent=True) or {}
    title = (payload.get("title") or "").strip()[:60]
    description = (payload.get("description") or "").strip()[:240]
    ascii_art = (payload.get("ascii_art") or "").rstrip()
    code = (payload.get("code") or "").strip()
    raw_tags = payload.get("tags") or ["#pixel", "#music", "#ascii"]
    effect_mode = payload.get("effect_mode") or "embers"
    music_preset = payload.get("music_preset") or ("lofi" if effect_mode == "snow" else "gothic")

    if not title or not ascii_art:
        return jsonify({"ok": False, "error": "El título y el arte ASCII/Pixel son obligatorios."}), 400

    if isinstance(raw_tags, str):
        tags = [t.strip() if t.strip().startswith("#") else f"#{t.strip()}" for t in raw_tags.split(",") if t.strip()]
    else:
        tags = [str(t).strip() for t in raw_tags if str(t).strip()]
    if not tags:
        tags = ["#pixel", "#custom"]

    art_id = f"custom-{int(time.time() * 1000)}"
    preview_lines = [line[:34] for line in ascii_art.splitlines() if line.strip()][:10]

    if not code:
        escaped_art = ascii_art.replace('"""', '\\"\\"\\"')
        code = (
            '#!/usr/bin/env python3\n'
            '# -*- coding: utf-8 -*-\n'
            f'"""PyArt :: {title}"""\n'
            'import time\n\n'
            f'ART = """\n{escaped_art}\n"""\n\n'
            'if __name__ == "__main__":\n'
            '    for line in ART.splitlines():\n'
            '        print("\\033[38;2;239;68;68m" + line + "\\033[0m")\n'
            '        time.sleep(0.03)\n'
        )

    new_item = {
        "id": art_id,
        "title": title,
        "description": description or "Obra personalizada con soporte musical en PyArt Studio.",
        "tags": tags[:6],
        "shader_id": "custom",
        "music_preset": music_preset,
        "effect_mode": effect_mode if effect_mode in ("embers", "snow", "night") else "embers",
        "accent": "#ef4444",
        "author": "Usuario // Local & Session",
        "fps": 30,
        "resolution": "Custom Matrix",
        "preview": preview_lines or ["[ ARTE PERSONALIZADO ]"],
        "ascii_art": ascii_art,
        "code": code,
        "source_files": {"scene.py": code},
        "builtin": False,
    }

    if len(SESSION_ARTWORKS) >= 25:
        SESSION_ARTWORKS.pop(0)
    SESSION_ARTWORKS.append(new_item)

    return jsonify({
        "ok": True,
        "artwork": new_item,
        "persistence_note": (
            "Guardado en localStorage y en memoria activa de Flask. "
            "En Vercel Serverless el sistema de archivos es de solo lectura en producción."
        ),
    }), 201


@app.route("/api/run/<art_id>", methods=["GET", "POST"])
def api_run(art_id: str):
    """Devuelve configuración de shader Pixel Art HD, partitura musical y archivos fuente."""
    t0 = time.perf_counter()
    catalog = load_catalog()
    artwork = next((item for item in catalog if item["id"] == art_id), None)

    if request.method == "POST" and not artwork:
        payload = request.get_json(silent=True) or {}
        elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
        return jsonify({
            "ok": True,
            "id": art_id,
            "title": payload.get("title", "Arte Personalizado"),
            "shader_id": "custom",
            "music_preset": payload.get("music_preset", "lofi"),
            "effect_mode": payload.get("effect_mode", "embers"),
            "ascii_art": payload.get("ascii_art", ""),
            "telemetry": {
                "engine": f"Python {platform.python_version()} // Pixel Shader + Audio Sync",
                "compute_ms": elapsed_ms,
                "target_fps": 30,
            },
        })

    if not artwork:
        return jsonify({"ok": False, "error": f"Obra '{art_id}' no encontrada."}), 404

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 2)
    return jsonify({
        "ok": True,
        "id": artwork["id"],
        "title": artwork["title"],
        "shader_id": artwork.get("shader_id", "aldea"),
        "music_preset": artwork.get("music_preset", "celesta"),
        "thumbnail": artwork.get("thumbnail"),
        "effect_mode": artwork.get("effect_mode", "snow"),
        "ascii_art": artwork.get("ascii_art", ""),
        "source_files": artwork.get("source_files", {}),
        "telemetry": {
            "engine": f"Python {platform.python_version()} // NumPy Pixel HD + Audio Sync",
            "compute_ms": elapsed_ms,
            "target_fps": 30,
        },
    })


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="127.0.0.1", port=port, debug=True)
