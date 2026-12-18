# -*- coding: utf-8 -*-
"""
music.py :: Laúd sintético + caja musical + crepitar de fogata (NumPy + pygame.mixer)

- Laúd: síntesis Karplus-Strong vectorizada por bloques de periodo (sin bucles por muestra)
  con un armónico de caja musical y una pequeña sala (taps de reverberación).
- Melodía: "Greensleeves" (tradicional, dominio público) en La menor, compás 3/4.
- Fogata: buffer de 8 s en bucle con estallidos de ruido (pops) + rumor grave. Su
  envolvente se pre-calcula a 30 FPS para sincronizar las llamas con cada chasquido.
update(dt) devuelve: note, pulse (ataque de nota), crackle (energía del fuego), energy.
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "C2": 65.41, "D2": 73.42, "E2": 82.41, "F2": 87.31, "G2": 98.00, "A2": 110.00, "B2": 123.47,
    "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00, "B3": 246.94,
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "F#4": 369.99, "G4": 392.00, "G#4": 415.30,
    "A4": 440.00, "A#4": 466.16, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "F#5": 739.99, "G5": 783.99, "A5": 880.00,
}

BEAT = 0.48  # segundos por negra en compás ternario swing suave
# Ambiente Navideño de Jazz (Silent Night / Noche de Paz en arreglo cálido jazz Maj7/m7/9)
# Formato: (nota_melodía, nota_bajo_walking | None, tiempos)
JAZZ_CHRISTMAS_SCORE = [
    ("G4", "C2", 1.5), ("A4", "G2", 0.5), ("G4", "E2", 1.0),
    ("E4", "A2", 2.0), ("B4", "D2", 1.0),
    ("G4", "G2", 1.5), ("A4", "B2", 0.5), ("G4", "G2", 1.0),
    ("E4", "C3", 2.0), ("G4", "E2", 1.0),
    ("D5", "F2", 2.0), ("D5", "A2", 1.0),
    ("B4", "G2", 2.0), ("F4", "D2", 1.0),
    ("C5", "C2", 2.0), ("C5", "E2", 1.0),
    ("G4", "G2", 2.0), ("E4", "B2", 1.0),
    ("A4", "F2", 2.0), ("A4", "C3", 1.0),
    ("C5", "F2", 1.5), ("B4", "A2", 0.5), ("A4", "C3", 1.0),
    ("G4", "C2", 1.5), ("A4", "E2", 0.5), ("G4", "G2", 1.0),
    ("E4", "A2", 2.0), ("G4", "D2", 1.0),
    ("A4", "F2", 2.0), ("A4", "A2", 1.0),
    ("C5", "D2", 1.5), ("B4", "F2", 0.5), ("A4", "A2", 1.0),
    ("G4", "E2", 1.5), ("A4", "A2", 0.5), ("G4", "D2", 1.0),
    ("E4", "G2", 2.0), ("B4", "F2", 1.0),
    ("D5", "G2", 2.0), ("D5", "B2", 1.0),
    ("F5", "G2", 1.5), ("D5", "F2", 0.5), ("B4", "D2", 1.0),
    ("C5", "C2", 2.5), ("E5", "E2", 0.5),
    ("C5", "G2", 2.0), ("B4", "D2", 1.0),
    ("G4", "C2", 1.5), ("E4", "G2", 0.5), ("D4", "B2", 1.0),
    ("C4", "C2", 3.0),
]

CRACKLE_SECONDS = 8
CRACKLE_FPS = 30


class LuteFireMusicEngine:
    def __init__(self, sample_rate: int = 44100):
        self.sr = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.55
        self.fire_volume = 0.32
        self._lead, self._bass = {}, {}
        self.crackle_sound = None
        self.crackle_channel = None
        self.crackle_env = np.zeros(CRACKLE_SECONDS * CRACKLE_FPS, np.float32)

        self.step_index = 0
        self.step_timer = 0.0
        self.clock = 0.0
        self.current_note = "A4"
        self.note_pulse = 1.0
        self.started = False

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self.sr, size=-16, channels=2, buffer=1024)
            pygame.mixer.set_num_channels(24)
            self.available = True
            self._prebuild()
        except pygame.error:
            self.available = False
            self._build_crackle()  # la envolvente visual sigue funcionando sin audio

    # ---------------------------------------------------------------- síntesis
    def _karplus_strong(self, freq, length_s, t60=2.2, seed=0):
        n = int(self.sr * length_s)
        N = max(2, int(round(self.sr / freq)))
        rng = np.random.default_rng(seed)
        burst = rng.uniform(-1, 1, N).astype(np.float32)
        burst = np.convolve(burst, [0.25, 0.5, 0.25], mode="same").astype(np.float32)  # pulsación suave
        total = n + N + 1
        y = np.zeros(total, np.float32)
        y[1:N + 1] = burst
        decay = np.float32(np.exp(-6.9 / (t60 * freq)))
        pos = N + 1
        while pos < total:  # cada bloque de N muestras depende sólo del periodo anterior
            end = min(pos + N, total)
            y[pos:end] = decay * 0.5 * (y[pos - N:end - N] + y[pos - N - 1:end - N - 1])
            pos = end
        return y[1:n + 1]

    def _room(self, x):
        out = x.copy()
        for ms, g in ((31, 0.22), (47, 0.17), (73, 0.12), (109, 0.08)):
            d = int(self.sr * ms / 1000)
            out[d:] += x[:-d] * g
        return out

    def _stereo_sound(self, left, right):
        st = np.column_stack((left, right))
        peak = float(np.max(np.abs(st))) or 1.0
        st *= 0.9 / peak
        return pygame.sndarray.make_sound((st * 32767).astype(np.int16))

    def _lute_note(self, freq, dur):
        length = dur + 1.8
        ks = self._karplus_strong(freq, length, t60=2.4, seed=int(freq * 10))
        t = np.arange(len(ks), dtype=np.float32) / self.sr
        box = np.sin(2 * np.pi * 2 * freq * t) * np.exp(-4.5 * t) * np.minimum(1, t / 0.004)
        x = self._room(0.8 * ks + 0.22 * box)
        d = int(self.sr * 0.012)
        right = np.zeros_like(x); right[d:] = x[:-d]
        return self._stereo_sound(x, 0.9 * right + 0.1 * x)

    def _bass_note(self, freq, dur):
        ks = self._karplus_strong(freq, dur * BEAT * 3 + 1.5, t60=3.0, seed=int(freq))
        x = self._room(ks) * 0.55
        return self._stereo_sound(x, x)

    def _build_crackle(self):
        rng = np.random.default_rng(77)
        L = self.sr * CRACKLE_SECONDS
        sig = np.zeros(L, np.float32)
        # Rumor grave del fuego (ruido filtrado)
        bed = rng.normal(0, 1, L).astype(np.float32)
        bed = np.convolve(bed, np.ones(60, np.float32) / 60, mode="same") * 0.35
        sig += bed
        env = np.zeros(CRACKLE_SECONDS * CRACKLE_FPS, np.float32)

        times = list(rng.uniform(0, CRACKLE_SECONDS, 60))
        for c in rng.uniform(0, CRACKLE_SECONDS, 14):  # ráfagas de chasquidos
            times += list(c + np.cumsum(rng.uniform(0.01, 0.05, rng.integers(3, 6))))
        for t0 in times:
            t0 %= CRACKLE_SECONDS
            amp = float(rng.uniform(0.25, 1.0) ** 2)
            ln = int(self.sr * rng.uniform(0.003, 0.025))
            burst = rng.normal(0, 1, ln).astype(np.float32) * np.exp(-np.linspace(0, 7, ln, dtype=np.float32)) * amp
            burst = np.diff(burst, prepend=np.float32(0))  # pasa-altos: chasquido seco
            i0 = int(t0 * self.sr)
            end = min(L, i0 + ln)
            sig[i0:end] += burst[: end - i0] * 3.0
            f0 = int(t0 * CRACKLE_FPS)
            for k in range(7):
                env[(f0 + k) % len(env)] += amp * np.exp(-k * 0.6)
        self.crackle_env = np.clip(env / max(1e-6, env.max()) * 1.3, 0, 1).astype(np.float32)
        return sig

    def _prebuild(self):
        for mel, bass, beats in JAZZ_CHRISTMAS_SCORE:
            if mel not in self._lead:
                self._lead[mel] = self._lute_note(NOTE_FREQS[mel], beats * BEAT)
            if bass and bass not in self._bass:
                self._bass[bass] = self._bass_note(NOTE_FREQS[bass], beats)
        crack = self._build_crackle()
        right = np.roll(crack, 37) * 0.9
        self.crackle_sound = self._stereo_sound(crack, right)

    # ---------------------------------------------------------------- control
    def toggle_mute(self):
        self.muted = not self.muted
        if self.crackle_channel:
            self.crackle_channel.set_volume(0 if self.muted else self.fire_volume)
        return self.muted

    def update(self, dt):
        if self.available and not self.started and self.crackle_sound:
            self.crackle_channel = self.crackle_sound.play(loops=-1)
            if self.crackle_channel:
                self.crackle_channel.set_volume(0 if self.muted else self.fire_volume)
            self.started = True

        self.clock += dt
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            mel, bass, beats = JAZZ_CHRISTMAS_SCORE[self.step_index % len(JAZZ_CHRISTMAS_SCORE)]
            self.current_note = mel
            self.note_pulse = 1.0
            if self.available and not self.muted:
                s = self._lead.get(mel)
                if s:
                    s.set_volume(self.volume)
                    s.play()
                if bass and bass in self._bass:
                    self._bass[bass].set_volume(self.volume * 0.8)
                    self._bass[bass].play()
            self.step_index = (self.step_index + 1) % len(JAZZ_CHRISTMAS_SCORE)
            self.step_timer += beats * BEAT
            if self.step_timer < 0:
                self.step_timer = beats * BEAT

        self.note_pulse = max(0.0, self.note_pulse - dt * 2.2)
        idx = int((self.clock % CRACKLE_SECONDS) * CRACKLE_FPS) % len(self.crackle_env)
        crackle = float(self.crackle_env[idx])
        return {
            "note": self.current_note,
            "pulse": self.note_pulse,
            "crackle": crackle,
            "energy": min(1.0, 0.6 * self.note_pulse + 0.7 * crackle),
            "warmth": 0.5 + 0.5 * crackle,
            "step": self.step_index,
            "muted": self.muted,
        }
