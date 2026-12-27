"""Crea los sonidos de la app desde cero, sin grabaciones ni licencias de terceros.

Uso: python3 scripts/sounds.py [carpeta para los WAV]   (necesita numpy y ffmpeg)

Cada sonido es un bucle: el ruido se construye periódico, así que el final continúa en el principio.
Safari deja un hueco mínimo al repetir un archivo; por eso el bucle empieza y termina en su momento más suave.
"""
import subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np

SR = 44100
N = 2068 * 1024  # bloques completos de AAC: sin silencio de relleno al final
SECONDS = N / SR
OUT = Path(__file__).parent.parent / 'public/audio'
WAV = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(tempfile.mkdtemp())
rng = np.random.default_rng(20261225)
t = np.arange(N) / SR
freq = np.fft.rfftfreq(N, 1 / SR)

def noise(shape):
    """Ruido periódico con el espectro que pide `shape(frecuencia)`. Desvío estándar 1."""
    spectrum = shape(np.maximum(freq, 1.0)) * np.exp(2j * np.pi * rng.random(freq.size))
    spectrum[0] = 0
    x = np.fft.irfft(spectrum, N)
    return x / x.std()

def band(lo, hi, tilt=0.0):
    """Entre dos frecuencias, con caídas suaves. `tilt` en potencias: -0.5 es ruido rosa."""
    return lambda f: (f / 1000) ** tilt / np.sqrt((1 + (lo / f) ** 4) * (1 + (f / hi) ** 4))

def drift(period, depth):
    """Variación lenta y periódica alrededor de 1."""
    return np.exp(depth * noise(lambda f: np.exp(-(f * period) ** 2)))

def lull(depth=0.45, width=1.6):
    """Baja la intensidad justo donde el bucle se une."""
    edge = np.minimum(t, SECONDS - t)
    return 1 - depth * np.exp(-(edge / width) ** 2)

def scatter(count, length, make):
    """Suma `count` sonidos cortos en momentos al azar; los del final siguen al principio."""
    out = np.zeros(N)
    n = int(length * SR)
    for at in rng.integers(0, N, count):
        s = make(np.arange(n) / SR)
        end = min(N, at + n)
        out[at:end] += s[: end - at]
        out[: n - (end - at)] += s[end - at:]
    return out

def stereo(make, width=0.45):
    """Un centro común y algo distinto en cada lado."""
    mid = make()
    return np.stack([mid + width * make(), mid + width * make()])

def rain():
    hiss = stereo(lambda: noise(band(500, 7000, -0.35)))
    body = noise(band(110, 480, -0.6))
    def drop(x):
        f, a = rng.uniform(1400, 5200), rng.lognormal(-1.2, 0.8)
        return a * np.sin(2 * np.pi * f * x + rng.uniform(0, 6.28)) * np.exp(-x * rng.uniform(260, 620))
    drops = np.stack([scatter(5200, 0.03, drop) for _ in range(2)])
    return (0.16 * hiss * drift(7, 0.10) + 0.07 * body * drift(9, 0.15) + 0.20 * drops) * lull()

def waves():
    # Las olas llegan cada 6 a 9 segundos; ninguna cae sobre la unión.
    crests = [5.0, 12.4, 19.0, 27.2, 34.1, 42.3]
    swell, foam = np.zeros(N), np.zeros(N)
    for c in crests:
        size = rng.uniform(0.75, 1.0)
        for k in (-SECONDS, 0, SECONDS):
            d = t - c + k
            swell += size * np.where(d < 0, np.exp(-(d / 1.9) ** 2), np.exp(-(d / 2.4) ** 2))
            foam += size * np.where(d < 0, np.exp(-(d / 0.9) ** 2), np.exp(-np.abs(d / 2.3) ** 1.4))
    deep = stereo(lambda: noise(band(140, 520, -0.5)), 0.25)
    crash = stereo(lambda: noise(band(350, 3600, -0.45)))
    hiss = stereo(lambda: noise(band(1800, 7500, -0.2)), 0.7)
    return deep * (0.04 + 0.11 * swell) + crash * (0.016 + 0.13 * foam) + hiss * (0.007 + 0.045 * np.roll(foam, int(0.7 * SR)))

def river():
    flow = stereo(lambda: noise(band(180, 1500, -0.5)) * drift(0.5, 0.18))
    air = stereo(lambda: noise(band(1500, 6000, -0.4)) * drift(0.3, 0.25), 0.6)
    def bubble(x):
        f, a = rng.uniform(320, 1250), rng.lognormal(-1.0, 0.6)
        rise = f * (1 + rng.uniform(1.0, 5.0) * x)
        return a * np.sin(2 * np.pi * np.cumsum(rise) / SR) * np.minimum(1, x / 0.004) * np.exp(-x * rng.uniform(28, 70))
    bubbles = np.stack([scatter(900, 0.16, bubble) for _ in range(2)])
    shared = scatter(700, 0.16, bubble)
    return (0.11 * flow + 0.045 * air + 0.075 * (bubbles + shared)) * drift(6, 0.10) * lull(0.35)

def bell():
    x = np.arange(int(2.6 * SR)) / SR
    tone = sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, a, d in
               [(523.25, 1.0, 1.9), (659.25, 0.55, 2.3), (1046.5, 0.28, 3.4), (1569.8, 0.10, 5.5)])
    tone *= np.minimum(1, x / 0.012) * np.minimum(1, (x[-1] - x) / 0.25)
    return np.stack([tone, tone]) * 0.2

def loudness(x):
    """Nivel de lo que un parlante de teléfono alcanza a reproducir: casi nada por debajo de 250 Hz."""
    spectrum = np.fft.rfft(x, axis=1) * (np.fft.rfftfreq(x.shape[1], 1 / SR) > 250)
    return np.sqrt((np.fft.irfft(spectrum, x.shape[1]) ** 2).mean())

def write(name, x, loud, rate):
    x = x - x.mean(axis=1, keepdims=True) if name != 'bell' else x
    x = x * (10 ** (loud / 20) / loudness(x))
    x = np.tanh(x * 1.15) / 1.15  # redondea los picos sueltos
    path = WAV / f'{name}.wav'
    with wave.open(str(path), 'wb') as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
        f.writeframes((np.clip(x.T, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', path, '-c:a', 'aac', '-b:a', rate, '-movflags', '+faststart', '-map_metadata', '-1',
                    OUT / f'{name}.m4a'], check=True)

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    write('rain', rain(), -25, '80k')
    write('waves', waves(), -25, '72k')
    write('river', river(), -25, '80k')
    write('bell', bell(), -23, '64k')
