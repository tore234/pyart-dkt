# -*- coding: utf-8 -*-
"""
music.py :: "Navidad, Navidad, Dulce Navidad" (NumPy + pygame.mixer)
Melodía completa (coro + estrofa de Jingle Bells) en timbre alegre de caja musical
con campanillas navideñas metálicas y acompañamiento cálido de bajo.
Sincroniza el rebote de la estrella roja y el titileo de las 18 luces del gatito.
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00, "B3": 246.94,
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "B5": 987.77,
    "C6": 1046.50,
}

# "Navidad, Navidad, Dulce Navidad" (Coro completo + Estrofa)
# Formato: (nota_melodía, nota_bajo | None, duración_seg)
DULCE_NAVIDAD_SCORE = [
    # --- CORO: Navidad, Navidad, hoy es Navidad... ---
    ("E5", "C4", 0.32), ("E5", None, 0.32), ("E5", "G3", 0.64),
    ("E5", "C4", 0.32), ("E5", None, 0.32), ("E5", "G3", 0.64),
    ("E5", "C4", 0.32), ("G5", None, 0.32), ("C5", "G3", 0.44), ("D5", None, 0.20), ("E5", "C4", 1.05),
    ("F5", "F3", 0.32), ("F5", None, 0.32), ("F5", "A3", 0.44), ("F5", None, 0.22),
    ("F5", "C4", 0.32), ("E5", None, 0.32), ("E5", "G3", 0.32), ("E5", None, 0.16), ("E5", None, 0.16),
    ("E5", "G3", 0.32), ("D5", None, 0.32), ("D5", "B3", 0.32), ("E5", None, 0.32),
    ("D5", "G3", 0.64), ("G5", "G4", 0.64),
    ("E5", "C4", 0.32), ("E5", None, 0.32), ("E5", "G3", 0.64),
    ("E5", "C4", 0.32), ("E5", None, 0.32), ("E5", "G3", 0.64),
    ("E5", "C4", 0.32), ("G5", None, 0.32), ("C5", "G3", 0.44), ("D5", None, 0.20), ("E5", "C4", 1.05),
    ("F5", "F3", 0.32), ("F5", None, 0.32), ("F5", "A3", 0.44), ("F5", None, 0.22),
    ("F5", "C4", 0.32), ("E5", None, 0.32), ("E5", "G3", 0.32), ("E5", None, 0.16), ("E5", None, 0.16),
    ("G5", "G3", 0.32), ("G5", None, 0.32), ("F5", "D4", 0.32), ("D5", None, 0.32),
    ("C5", "C4", 1.15),
    # --- ESTROFA: Con alegría y paz... ---
    ("G4", "C4", 0.32), ("E5", None, 0.32), ("D5", "G3", 0.32), ("C5", None, 0.32), ("G4", "C4", 0.96),
    ("G4", "C4", 0.32), ("E5", None, 0.32), ("D5", "G3", 0.32), ("C5", None, 0.32), ("A4", "F3", 0.96),
    ("A4", "F3", 0.32), ("F5", None, 0.32), ("E5", "C4", 0.32), ("D5", None, 0.32), ("B4", "G3", 0.96),
    ("G5", "G3", 0.32), ("G5", None, 0.32), ("F5", "D4", 0.32), ("D5", None, 0.32), ("E5", "C4", 0.96),
    ("G4", "C4", 0.32), ("E5", None, 0.32), ("D5", "G3", 0.32), ("C5", None, 0.32), ("G4", "C4", 0.96),
    ("G4", "C4", 0.32), ("E5", None, 0.32), ("D5", "G3", 0.32), ("C5", None, 0.32), ("A4", "F3", 0.96),
    ("A4", "F3", 0.32), ("F5", None, 0.32), ("E5", "C4", 0.32), ("D5", None, 0.32), ("G5", "G3", 0.32),
    ("G5", None, 0.32), ("G5", "B3", 0.32), ("G5", None, 0.32), ("A5", "F3", 0.32), ("G5", None, 0.32),
    ("F5", "G3", 0.32), ("D5", None, 0.32), ("C5", "C4", 1.15),
]


class DulceNavidadMusicEngine:
    """Sintetizador alegre de caja musical + campanillas navideñas en NumPy."""

    def __init__(self, sample_rate: int = 44100):
        self.sr = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.54
        self._lead = {}
        self._bass = {}

        self.step_index = 0
        self.step_timer = 0.0
        self.current_note = "E5"
        self.note_pulse = 1.0
        self.warmth = 0.5

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self.sr, size=-16, channels=2, buffer=1024)
            self.available = True
            self._prebuild()
        except pygame.error:
            self.available = False

    def _to_sound(self, left: np.ndarray, right: np.ndarray) -> pygame.mixer.Sound:
        st = np.column_stack((left, right))
        peak = max(1e-6, float(np.max(np.abs(st))))
        if peak > 0.96:
            st = st * (0.96 / peak)
        return pygame.sndarray.make_sound((st * 32767.0).astype(np.int16))

    def _make_bell_note(self, freq: float, dur: float) -> pygame.mixer.Sound:
        length = max(dur + 0.75, 1.1)
        t = np.arange(int(self.sr * length), dtype=np.float32) / self.sr
        attack = np.minimum(1.0, t / 0.008)
        env_main = attack * np.exp(-3.4 * t)
        env_bell = attack * np.exp(-10.5 * t)

        wave = (
            0.58 * np.sin(2.0 * np.pi * freq * t) * env_main
            + 0.24 * np.sin(2.0 * np.pi * (freq * 2.0) * t) * env_main * 0.85
            + 0.12 * np.sin(2.0 * np.pi * (freq * 4.0) * t) * env_bell
            + 0.08 * np.sin(2.0 * np.pi * (freq * 5.42) * t) * env_bell
        ) * 0.44

        d = int(0.009 * self.sr)
        right = np.roll(wave, d)
        right[:d] = wave[:d] * 0.45
        return self._to_sound(wave, right)

    def _make_bass_note(self, freq: float, dur: float) -> pygame.mixer.Sound:
        length = max(dur * 1.9, 1.2)
        t = np.arange(int(self.sr * length), dtype=np.float32) / self.sr
        env = np.minimum(1.0, t / 0.018) * np.exp(-2.1 * t)
        wave = (
            0.72 * np.sin(2.0 * np.pi * freq * t)
            + 0.22 * np.sin(2.0 * np.pi * (freq * 2.0) * t)
        ) * env * 0.28
        return self._to_sound(wave, wave)

    def _prebuild(self):
        for mel, bass, dur in DULCE_NAVIDAD_SCORE:
            if mel not in self._lead:
                self._lead[mel] = self._make_bell_note(NOTE_FREQS[mel], dur)
            if bass and bass not in self._bass:
                self._bass[bass] = self._make_bass_note(NOTE_FREQS[bass], dur)

    def toggle_mute(self):
        self.muted = not self.muted
        return self.muted

    def update(self, dt: float) -> dict:
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            mel, bass, dur = DULCE_NAVIDAD_SCORE[self.step_index % len(DULCE_NAVIDAD_SCORE)]
            self.current_note = mel
            self.note_pulse = 1.0
            if bass:
                self.warmth = 1.0

            if self.available and not self.muted:
                snd = self._lead.get(mel)
                if snd:
                    snd.set_volume(self.volume)
                    snd.play()
                if bass and bass in self._bass:
                    bsnd = self._bass.get(bass)
                    if bsnd:
                        bsnd.set_volume(self.volume * 0.85)
                        bsnd.play()

            self.step_index = (self.step_index + 1) % len(DULCE_NAVIDAD_SCORE)
            self.step_timer += dur
            if self.step_timer < 0:
                self.step_timer = dur

        self.note_pulse = max(0.0, self.note_pulse - dt * 2.2)
        self.warmth = max(0.25, self.warmth - dt * 0.85)
        return {
            "note": self.current_note,
            "pulse": self.note_pulse,
            "warmth": self.warmth,
            "step": self.step_index,
            "muted": self.muted,
        }
