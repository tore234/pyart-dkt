# -*- coding: utf-8 -*-
"""
music.py :: Caja Musical + Chiptune Invernal (NumPy + pygame.mixer)
Timbre híbrido: caja musical (senos con armónicos metálicos) + pulso chiptune 25 %
de banda limitada, bajo triangular y eco ping-pong estéreo. Cada nota emite un
"pulse" que scene.py usa para la estrella de la cumbre, la ventana y los reflejos.
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "F3": 174.61, "G3": 196.00, "A3": 220.00, "A#3": 233.08, "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00, "A#5": 932.33, "C6": 1046.50,
}

# Árbol de Navidad (O Tannenbaum / O Christmas Tree) — compás 3/4 nostálgico
SUMMIT_SCORE = [
    ("C5", None, 0.46),
    ("F5", "F3", 0.68), ("F5", None, 0.24), ("F5", "A3", 0.88), ("G5", None, 0.46),
    ("A5", "F3", 0.68), ("A5", None, 0.24), ("A5", "C4", 0.90), ("A5", None, 0.46),
    ("G5", "C4", 0.46), ("A5", None, 0.46), ("A#5", "A#3", 0.90), ("E5", "C4", 0.46),
    ("G5", "C4", 0.46), ("F5", "F3", 1.15), ("C5", None, 0.46),
    ("F5", "F3", 0.68), ("F5", None, 0.24), ("F5", "A3", 0.88), ("G5", None, 0.46),
    ("A5", "F3", 0.68), ("A5", None, 0.24), ("A5", "C4", 0.90), ("A5", None, 0.46),
    ("G5", "C4", 0.46), ("A5", None, 0.46), ("A#5", "A#3", 0.90), ("E5", "C4", 0.46),
    ("G5", "C4", 0.46), ("F5", "F3", 1.15),
    ("C6", "A3", 0.46), ("C6", None, 0.46), ("A5", "F3", 0.46), ("D5", "A#3", 1.10),
    ("A#5", "G3", 0.46), ("A#5", None, 0.46), ("G5", "C4", 0.46), ("C5", None, 1.10),
    ("A5", "F3", 0.68), ("G5", None, 0.24), ("F5", "F3", 1.25),
]


class ChiptuneMusicBoxEngine:
    """Secuenciador por eventos con voces pre-sintetizadas en NumPy."""

    def __init__(self, sample_rate: int = 44100):
        self.sr = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.5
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

    # ---------------------------------------------------------------- síntesis
    def _to_sound(self, left: np.ndarray, right: np.ndarray) -> pygame.mixer.Sound:
        st = np.column_stack((left, right))
        peak = max(1e-6, float(np.max(np.abs(st))))
        if peak > 0.98:
            st = st * (0.98 / peak)
        return pygame.sndarray.make_sound((st * 32767.0).astype(np.int16))

    def _lead_voice(self, freq: float, dur: float) -> pygame.mixer.Sound:
        length = dur + 1.3
        t = np.arange(int(self.sr * length), dtype=np.float32) / self.sr
        attack = np.minimum(1.0, t / 0.006)
        env_box = attack * np.exp(-3.0 * t)
        env_chip = attack * np.exp(-5.5 * t)
        env_ting = attack * np.exp(-11.0 * t)

        vib = 1.0 + 0.003 * np.sin(2 * np.pi * 5.5 * t) * np.clip((t - 0.15) * 4, 0, 1)
        ph = 2 * np.pi * freq * vib * t

        music_box = np.sin(ph) + 0.30 * np.sin(2 * ph) * np.exp(-2 * t) + 0.12 * np.sin(4.02 * ph) * env_ting / np.maximum(attack, 1e-3)
        # Pulso 25 % de banda limitada (8 armónicos) -> chiptune suave sin aliasing
        pulse = np.zeros_like(t)
        for k in range(1, 9):
            pulse += (np.sin(np.pi * k * 0.25) / k) * np.sin(k * ph)
        pulse *= 2.0 / np.pi

        dry = (0.55 * music_box * env_box + 0.22 * pulse * env_chip) * 0.5

        d1 = int(0.19 * self.sr)
        d2 = int(0.38 * self.sr)
        echo1 = np.zeros_like(dry); echo1[d1:] = dry[:-d1]
        echo2 = np.zeros_like(dry); echo2[d2:] = dry[:-d2]
        left = dry + 0.16 * echo2
        right = dry * 0.85 + 0.28 * echo1
        return self._to_sound(left, right)

    def _bass_voice(self, freq: float, dur: float) -> pygame.mixer.Sound:
        length = dur * 2.2 + 0.8
        t = np.arange(int(self.sr * length), dtype=np.float32) / self.sr
        env = np.minimum(1.0, t / 0.02) * np.exp(-1.5 * t)
        tri = np.zeros_like(t)
        for i, k in enumerate((1, 3, 5, 7)):
            tri += ((-1) ** i) * np.sin(2 * np.pi * freq * k * t) / (k * k)
        tri *= 8.0 / (np.pi ** 2)
        wave = tri * env * 0.30
        return self._to_sound(wave, wave)

    def _prebuild(self):
        for mel, bass, dur in SUMMIT_SCORE:
            if mel not in self._lead:
                self._lead[mel] = self._lead_voice(NOTE_FREQS[mel], dur)
            if bass and bass not in self._bass:
                self._bass[bass] = self._bass_voice(NOTE_FREQS[bass], dur)

    # ---------------------------------------------------------------- control
    def toggle_mute(self):
        self.muted = not self.muted
        return self.muted

    def update(self, dt: float) -> dict:
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            mel, bass, dur = SUMMIT_SCORE[self.step_index % len(SUMMIT_SCORE)]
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
                    self._bass[bass].set_volume(self.volume * 0.9)
                    self._bass[bass].play()
            self.step_index = (self.step_index + 1) % len(SUMMIT_SCORE)
            self.step_timer += dur
            if self.step_timer < 0:
                self.step_timer = dur

        self.note_pulse = max(0.0, self.note_pulse - dt * 2.0)
        self.warmth = max(0.25, self.warmth - dt * 0.8)
        return {
            "note": self.current_note,
            "pulse": self.note_pulse,
            "warmth": self.warmth,
            "step": self.step_index,
            "muted": self.muted,
        }
