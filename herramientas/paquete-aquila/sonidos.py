"""Sintetiza los sonidos navideños del paquete «aquila» (campanas, cascabeles, el «pop» del petardo…).

Uso:  python herramientas/paquete-aquila/sonidos.py
Escribe paquetes/aquila/sonidos/*.wav (mono, 22 050 Hz, 16 bits). Todo es síntesis propia: no usa grabaciones ni
melodías de nadie (la de victoria es original). Necesita numpy.
"""
import os
import wave

import numpy as np

RAIZ = os.path.normpath(os.path.join(os.path.dirname(__file__), '..', '..'))
SALIDA = os.path.join(RAIZ, 'paquetes', 'aquila', 'sonidos')
SR = 22050
rnd = np.random.default_rng(12)


def t(dur):
    return np.arange(int(SR * dur)) / SR


def env(dur, ataque=0.003, caida=8.0):
    x = t(dur)
    return np.minimum(1, x / ataque) * np.exp(-x * caida)


def campana(f, dur=1.2, caida=4.0, brillo=1.0):
    """Campana: parciales inarmónicos que se apagan a distinto ritmo."""
    x = t(dur)
    s = np.zeros_like(x)
    for ratio, amp, k in ((0.5, 0.35, 0.7), (1, 1, 1), (1.19, 0.45, 1.3), (1.56, 0.35, 1.6), (2.0, 0.5 * brillo, 1.9),
                          (2.51, 0.25 * brillo, 2.4), (2.66, 0.2 * brillo, 2.6), (3.01, 0.15 * brillo, 3.0)):
        s += amp * np.sin(2 * np.pi * f * ratio * x) * np.exp(-x * caida * k)
    return s * np.minimum(1, x / 0.002)


def cascabel(dur=0.12):
    """Un golpe de cascabel: ruido agudo con unos pocos tonos metálicos."""
    x = t(dur)
    ruido = rnd.standard_normal(len(x))
    ruido = np.diff(ruido, prepend=0)                     # paso alto sencillo
    tonos = sum(np.sin(2 * np.pi * f * x) for f in (5200, 6900, 8300))
    return (0.5 * ruido + 0.4 * tonos) * np.exp(-x * 45)


def ruido(dur, caida=6.0, grave=0.0):
    x = t(dur)
    n = rnd.standard_normal(len(x))
    if grave:
        k = int(grave)
        n = np.convolve(n, np.ones(k) / k, mode='same') * np.sqrt(k)
    return n * np.exp(-x * caida)


def tono(f0, f1, dur, forma='sin', caida=5.0):
    x = t(dur)
    f = f0 * (f1 / f0) ** (x / dur)
    fase = 2 * np.pi * np.cumsum(f) / SR
    onda = np.sin(fase) if forma == 'sin' else np.sign(np.sin(fase)) * 0.6 if forma == 'cuadrada' else 2 * (fase / (2 * np.pi) % 1) - 1
    return onda * env(dur, 0.004, caida)


def mezcla(total, *partes):
    """partes: (inicio en s, señal, volumen)"""
    out = np.zeros(int(SR * total))
    for ini, s, vol in partes:
        a = int(ini * SR)
        b = min(len(out), a + len(s))
        out[a:b] += s[:b - a] * vol
    return out


def guardar(nombre, s, vol=0.8):
    s = s / (np.max(np.abs(s)) or 1) * vol
    fade = int(SR * 0.01)
    s[-fade:] *= np.linspace(1, 0, fade)
    os.makedirs(SALIDA, exist_ok=True)
    with wave.open(os.path.join(SALIDA, nombre + '.wav'), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((s * 32767).astype('<i2').tobytes())
    print('sonidos/' + nombre + '.wav')


def nota(n):
    """Frecuencia de una nota MIDI."""
    return 440 * 2 ** ((n - 69) / 12)


if __name__ == '__main__':
    # Poner un petardo: «tin» corto de campanita
    guardar('bomba', mezcla(0.35, (0, campana(1760, 0.35, 12, 0.6), 1), (0, cascabel(0.08), 0.25)), 0.55)
    # Explosión: estallido del petardo + lluvia de purpurina (cascabeles y campanitas agudas)
    boom = mezcla(0.5, (0, ruido(0.5, 9, grave=12), 0.9), (0, tono(140, 45, 0.45, caida=7), 0.9))
    brillos = [(0.05 + 0.035 * i, campana(nota(84 + (i * 5) % 12), 0.4, 9), 0.18) for i in range(9)]
    guardar('explosion', mezcla(0.9, (0, boom, 1), *brillos, *[(0.04 + 0.05 * i, cascabel(), 0.3) for i in range(6)]), 0.9)
    # Muerte: campanas que bajan, tristes
    guardar('muerte', mezcla(1.4, *[(0.18 * i, campana(nota(n), 0.9, 3.5, 0.5), 0.6) for i, n in enumerate((76, 72, 69, 64))]), 0.7)
    # Turrón (moneda): dos campanitas
    guardar('moneda', mezcla(0.5, (0, campana(nota(88), 0.4, 8), 1), (0.07, campana(nota(93), 0.43, 7), 1)), 0.55)
    # Mejora: arpegio de campanas con cascabeles
    guardar('mejora', mezcla(0.8, *[(0.06 * i, campana(nota(n), 0.5, 6), 0.7) for i, n in enumerate((72, 76, 79, 84))],
                             *[(0.03 * i, cascabel(), 0.25) for i in range(8)]), 0.6)
    # Aparece algo bajo un regalo: glissando mágico
    guardar('aparece', mezcla(0.9, *[(0.035 * i, campana(nota(79 + i * 2), 0.45, 7, 0.4), 0.4) for i in range(8)]), 0.55)
    # Patada: golpe de cartón
    guardar('patada', mezcla(0.25, (0, tono(220, 90, 0.2, caida=18), 1), (0, ruido(0.08, 40, grave=6), 0.5)), 0.7)
    # Golpe al jefe: campanón grave
    guardar('golpe', mezcla(1.0, (0, campana(nota(45), 1.0, 3), 1), (0, ruido(0.1, 30, grave=8), 0.4)), 0.8)
    # Muere un elfo: «pop» y sacudida de cascabeles
    guardar('enemigoMuere', mezcla(0.7, (0, tono(900, 180, 0.18, caida=10), 0.7), *[(0.05 + 0.045 * i, cascabel(), 0.5) for i in range(10)]), 0.7)
    # Victoria: melodía original de campanas sobre cascabeles a ritmo
    mel = [(0, 72), (0.15, 76), (0.3, 79), (0.45, 84), (0.75, 81), (0.9, 84), (1.05, 88), (1.35, 91)]
    guardar('victoria', mezcla(2.4, *[(a, campana(nota(n), 1.0, 3.5), 0.6) for a, n in mel],
                               *[(0.15 * i, cascabel(0.1), 0.22) for i in range(14)]), 0.75)
    # Cuenta atrás: «din» claro
    guardar('cuentaAtras', mezcla(0.6, (0, campana(nota(81), 0.6, 5), 1)), 0.55)
    # Oleada de Papá Noel: campana de mano agitada
    guardar('oleada', mezcla(1.3, *[(0.11 * i, campana(nota(76 if i % 2 else 79), 0.6, 4.5), 0.7) for i in range(6)],
                             *[(0.11 * i + 0.01, cascabel(0.06), 0.25) for i in range(6)]), 0.75)
