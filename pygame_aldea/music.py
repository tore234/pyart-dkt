# -*- coding: utf-8 -*-
"""
music.py :: Sintetizador Procedural Caja Musical / Celesta Navideña (NumPy + pygame.mixer)
Genera acordes cálidos y notas cristalinas cuyas envolventes sincronizan las luces de los
pinos, el farol antiguo y el resplandor dorado de las ventanas en scene.py.
"""
import math
import numpy as np
import pygame

NOTE_FREQS = {
    "C3": 130.81, "F3": 174.61, "G3": 196.00, "A3": 220.00,
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "F#5": 739.99, "G5": 783.99, "A5": 880.00, "B5": 987.77,
    "C6": 1046.50, "D6": 1174.66, "E6": 1318.51,
}

# Campanas de Navidad (Jingle Bells) en celesta y campanillas cristalinas
CHRISTMAS_SCORE = [
    ("E5", "C4", 0.34), ("E5", None, 0.34), ("E5", "G4", 0.68),
    ("E5", "C4", 0.34), ("E5", None, 0.34), ("E5", "G4", 0.68),
    ("E5", "C4", 0.34), ("G5", None, 0.34), ("C5", "G4", 0.48), ("D5", None, 0.22), ("E5", "C4", 1.10),
    ("F5", "F4", 0.34), ("F5", None, 0.34), ("F5", "A4", 0.46), ("F5", None, 0.24),
    ("F5", "C4", 0.34), ("E5", None, 0.34), ("E5", "G4", 0.34), ("E5", None, 0.18), ("E5", None, 0.18),
    ("E5", "G3", 0.34), ("D5", None, 0.34), ("D5", "B4", 0.34), ("E5", None, 0.34),
    ("D5", "G3", 0.68), ("G5", "G4", 0.68),
    ("E5", "C4", 0.34), ("E5", None, 0.34), ("E5", "G4", 0.68),
    ("E5", "C4", 0.34), ("E5", None, 0.34), ("E5", "G4", 0.68),
    ("E5", "C4", 0.34), ("G5", None, 0.34), ("C5", "G4", 0.48), ("D5", None, 0.22), ("E5", "C4", 1.10),
    ("F5", "F4", 0.34), ("F5", None, 0.34), ("F5", "A4", 0.46), ("F5", None, 0.24),
    ("F5", "C4", 0.34), ("E5", None, 0.34), ("E5", "G4", 0.34), ("E5", None, 0.18), ("E5", None, 0.18),
    ("G5", "G3", 0.34), ("G5", None, 0.34), ("F5", "D4", 0.34), ("D5", None, 0.34),
    ("C5", "C4", 1.25),
]


class CelestaMusicEngine:
    """Sintetizador en tiempo real por eventos con síntesis aditiva FM/Celesta en NumPy."""

    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.55
        self._cache = {}

        self.step_index = 0
        self.step_timer = 0.0
        self.current_note = "E5"
        self.note_pulse = 1.0
        self.chord_warmth = 0.5

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self.sample_rate, size=-16, channels=2, buffer=1024)
            self.available = True
            self._prebuild_sounds()
        except pygame.error:
            self.available = False

    def _synthesize_celesta_tone(self, freq: float, duration: float, is_bass: bool = False) -> pygame.mixer.Sound:
        """Crea timbre de caja musical / celesta con armónicos cristalinos y caída exponencial."""
        render_len = max(duration + 0.65, 1.1)
        n_samples = int(self.sample_rate * render_len)
        t = np.linspace(0.0, render_len, n_samples, endpoint=False, dtype=np.float32)

        # Ataque suave de 12 ms para evitar clics
        attack = np.minimum(1.0, t / 0.012)

        if is_bass:
            # Pad cálido envolvente
            env = attack * np.exp(-1.9 * t)
            wave = (
                0.70 * np.sin(2.0 * np.pi * freq * t)
                + 0.22 * np.sin(2.0 * np.pi * (freq * 2.0) * t)
                + 0.08 * np.sin(2.0 * np.pi * (freq * 3.0) * t)
            ) * env * 0.28
        else:
            # Timbre metálico dulce de celesta + sobretono inarmónico de campanilla
            env_main = attack * np.exp(-3.1 * t)
            env_bell = attack * np.exp(-9.5 * t)
            vibrato = 1.0 + 0.0012 * np.sin(2.0 * np.pi * 5.2 * t)
            wave = (
                0.62 * np.sin(2.0 * np.pi * freq * vibrato * t) * env_main
                + 0.24 * np.sin(2.0 * np.pi * (freq * 2.0) * t) * env_main * 0.8
                + 0.11 * np.sin(2.0 * np.pi * (freq * 4.0) * t) * env_bell
                + 0.07 * np.sin(2.0 * np.pi * (freq * 5.41) * t) * env_bell
            ) * 0.42

        # Ligera apertura estéreo (chorus espacial sutil)
        delay_samples = int(0.008 * self.sample_rate)
        left = wave
        right = np.roll(wave, delay_samples)
        right[:delay_samples] = wave[:delay_samples] * 0.5

        stereo = np.column_stack((left, right))
        pcm = np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16)
        return pygame.sndarray.make_sound(pcm)

    def _prebuild_sounds(self):
        for mel_note, bass_note, dur in CHRISTMAS_SCORE:
            if mel_note and (mel_note, False) not in self._cache:
                snd = self._synthesize_celesta_tone(NOTE_FREQS[mel_note], dur, is_bass=False)
                self._cache[(mel_note, False)] = snd
            if bass_note and (bass_note, True) not in self._cache:
                snd = self._synthesize_celesta_tone(NOTE_FREQS[bass_note], dur * 1.6, is_bass=True)
                self._cache[(bass_note, True)] = snd

    def toggle_mute(self):
        self.muted = not self.muted
        return self.muted

    def trigger_step(self, idx: int):
        mel_note, bass_note, dur = CHRISTMAS_SCORE[idx % len(CHRISTMAS_SCORE)]
        self.current_note = mel_note
        self.note_pulse = 1.0
        if bass_note:
            self.chord_warmth = 1.0

        if self.available and not self.muted:
            mel_snd = self._cache.get((mel_note, False))
            if mel_snd:
                mel_snd.set_volume(self.volume)
                mel_snd.play()
            if bass_note:
                bass_snd = self._cache.get((bass_note, True))
                if bass_snd:
                    bass_snd.set_volume(self.volume * 0.85)
                    bass_snd.play()
        return dur

    def update(self, dt: float) -> dict:
        """Avanza el secuenciador musical y devuelve parámetros reactivos para scene.py."""
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            dur = self.trigger_step(self.step_index)
            self.step_index = (self.step_index + 1) % len(CHRISTMAS_SCORE)
            self.step_timer = dur

        # Decaimiento orgánico de los pulsos visuales
        self.note_pulse = max(0.0, self.note_pulse - dt * 2.15)
        self.chord_warmth = max(0.25, self.chord_warmth - dt * 0.9)

        return {
            "note": self.current_note,
            "pulse": self.note_pulse,
            "warmth": self.chord_warmth,
            "step": self.step_index,
            "muted": self.muted,
        }
