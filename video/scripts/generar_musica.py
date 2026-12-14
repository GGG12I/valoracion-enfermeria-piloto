"""Genera la música de fondo (pad ambiental suave) sin muestras externas.
Uso: python3 scripts/generar_musica.py public/musica.wav
"""
import sys, wave
import numpy as np

SR = 44100
DUR = 49.5            # el video dura 48.5 s
BPM = 80
BEAT = 60 / BPM       # 0.75 s
CHORD = 8 * BEAT      # 6 s por acorde
rng = np.random.default_rng(7)

def hz(m): return 440 * 2 ** ((m - 69) / 12)

# Do mayor tranquilo: Cmaj9 – Am7 – Fmaj7 – Gsus  (notas MIDI)
ACORDES = [
    [48, 55, 64, 67, 71, 74],
    [45, 52, 60, 64, 67, 71],
    [41, 48, 57, 60, 64, 69],
    [43, 50, 60, 62, 67, 69],
]
n = int(SR * DUR)
t = np.arange(n) / SR
L = np.zeros(n); R = np.zeros(n)

def env(start, length, a=1.8, r=2.5):
    e = np.zeros(n)
    i0 = int(start * SR); i1 = min(n, int((start + length + r) * SR))
    tt = np.arange(i1 - i0) / SR
    seg = np.minimum(1, tt / a)
    rel = np.clip((start + length + r - (start + tt)) / r, 0, 1)
    seg = seg * np.where(tt > length, rel, 1)
    e[i0:i1] = seg
    return e

# Pad: senos ligeramente desafinados con un toque de 2º armónico
k = 0
start = 0.0
while start < DUR:
    notas = ACORDES[k % 4]
    e = env(start, CHORD - 0.5)
    for j, m in enumerate(notas):
        f = hz(m)
        amp = 0.55 if j == 0 else 0.32
        for d, pan in ((-0.12, 0.25), (0.12, 0.75)):
            ff = f * 2 ** (d / 12 / 4)
            ph = rng.uniform(0, 2 * np.pi)
            s = np.sin(2 * np.pi * ff * t + ph) + 0.12 * np.sin(4 * np.pi * ff * t + ph)
            s *= amp * e * (1 + 0.15 * np.sin(2 * np.pi * 0.11 * t + j))
            L += s * (1 - pan); R += s * pan
    # Arpegio de campanita muy suave (corcheas alternas)
    arp = [notas[2] + 12, notas[3] + 12, notas[4] + 12, notas[3] + 12]
    for b in range(8):
        if b % 2: continue
        st = start + b * BEAT
        i0 = int(st * SR)
        if i0 >= n: break
        m = arp[(b // 2) % 4]
        ln = min(n - i0, int(2.2 * SR))
        tt = np.arange(ln) / SR
        s = np.sin(2 * np.pi * hz(m) * tt) * np.exp(-tt * 2.6) * np.minimum(1, tt / 0.01) * 0.22
        pan = 0.35 if (b // 2) % 2 else 0.65
        L[i0:i0 + ln] += s * (1 - pan); R[i0:i0 + ln] += s * pan
    start += CHORD; k += 1

# Reverb: convolución con ruido de caída exponencial (2.8 s)
def reverb(x, seed):
    r = np.random.default_rng(seed)
    ir_t = np.arange(int(2.8 * SR)) / SR
    ir = r.standard_normal(len(ir_t)) * np.exp(-ir_t * 2.2)
    ir[:int(0.02 * SR)] = 0
    ir /= np.sqrt(np.sum(ir ** 2))
    N = 1 << int(np.ceil(np.log2(len(x) + len(ir))))
    y = np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:len(x)]
    return 0.55 * x + 0.6 * y

L, R = reverb(L, 1), reverb(R, 2)

# Paso bajo suave (promedio móvil) para quitar brillo
def suavizar(x, w=6):
    return np.convolve(x, np.ones(w) / w, mode='same')
L, R = suavizar(L), suavizar(R)

# Fundido de entrada y salida
fade = np.ones(n)
fi, fo = int(2 * SR), int(4 * SR)
fade[:fi] = np.linspace(0, 1, fi)
fade[-fo:] = np.linspace(1, 0, fo)
L *= fade; R *= fade

peak = max(np.abs(L).max(), np.abs(R).max())
L, R = L / peak * 0.7, R / peak * 0.7
data = (np.stack([L, R], 1) * 32767).astype('<i2')
with wave.open(sys.argv[1], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes(data.tobytes())
print('ok', sys.argv[1], f'{DUR}s')
