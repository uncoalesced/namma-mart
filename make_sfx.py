import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 44100
OUT = "/home/ubuntu/namma/assets_hud_audio"


def t(d):
    return np.arange(int(SR * d)) / SR


def env_adsr(n, a=0.005, r=0.02):
    e = np.ones(n)
    na, nr = int(SR * a), int(SR * r)
    if na: e[:na] = np.linspace(0, 1, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e


def place(buf, sig, at):
    i = int(SR * at)
    buf[i:i + len(sig)] += sig[: max(0, len(buf) - i)]


def bp(x, lo, hi, order=4):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)


def lp(x, f, order=4):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype="high", fs=SR, output="sos"), x)


def square(f, tt, duty=0.5):
    return np.where((tt * f) % 1 < duty, 1.0, -1.0)


def saw(f_inst):
    ph = np.cumsum(f_inst) / SR
    return 2 * (ph % 1) - 1


def save(name, x, peak_db=-1.0):
    x = x - np.mean(x)
    x = x / (np.max(np.abs(x)) + 1e-9) * 10 ** (peak_db / 20)
    fade = int(SR * 0.004)
    x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
    wavfile.write(f"{OUT}/{name}.wav", SR, (x * 32767).astype(np.int16))
    print(name, f"{len(x)/SR:.2f}s")


# 1. Barcode scanner beep: bright ~2.9 kHz tone, near-square, short.
def sfx_scan():
    tt = t(0.16)
    x = 0.75 * np.sin(2 * np.pi * 2900 * tt) + 0.25 * lp(square(2900, tt), 7000)
    x *= env_adsr(len(tt), 0.003, 0.025)
    out = np.zeros(int(SR * 0.22)); place(out, x, 0.0)
    save("sfx_scan", out)


# 2. UPI success: pleasant ascending two-tone chime (marimba/bell-ish), C6 -> G6 with octave sparkle.
def bell(f, d, decay=5.0, partials=((1, 1.0), (2, .35), (3, .12), (4.2, .05))):
    tt = t(d)
    x = sum(a * np.sin(2 * np.pi * f * m * tt) * np.exp(-decay * m ** 0.6 * tt) for m, a in partials)
    return x * env_adsr(len(tt), 0.004, 0.05)


def sfx_upi():
    out = np.zeros(int(SR * 1.0))
    place(out, 0.8 * bell(1046.5, 0.5, 6), 0.0)      # C6
    place(out, 1.0 * bell(1568.0, 0.8, 4.5), 0.16)   # G6
    place(out, 0.25 * bell(2093.0, 0.6, 6), 0.17)    # C7 shimmer
    save("sfx_upi", out)


# 3. Scooter / auto-rickshaw horn: nasal two-note buzzy honk, played twice ("pom-pom").
def honk(d):
    tt = t(d)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 28 * tt)
    a = saw(np.full(len(tt), 415.0) * vib)
    b = saw(np.full(len(tt), 523.0) * vib)
    x = 0.6 * a + 0.5 * b
    x = np.tanh(2.5 * x)                    # gritty cheap-horn distortion
    x = bp(x, 300, 3200, 2)
    x = x + 0.6 * bp(x, 1800, 2600, 2)      # nasal formant
    return x * env_adsr(len(tt), 0.008, 0.03)


def sfx_horn():
    out = np.zeros(int(SR * 0.62))
    place(out, honk(0.17), 0.0)
    place(out, honk(0.26), 0.25)
    save("sfx_horn", out)


# 4. Cash register "cha-ching": mechanical drawer clack + bright bell ding + coin jingles.
def sfx_cash():
    rng = np.random.default_rng(5)
    out = np.zeros(int(SR * 1.3))
    # "cha": filtered noise burst with ratchet clicks
    n = rng.standard_normal(int(SR * 0.09))
    cha = bp(n, 1500, 7000) * np.exp(-np.arange(len(n)) / SR * 45)
    place(out, 0.9 * cha, 0.0)
    for k in range(5):
        c = rng.standard_normal(int(SR * 0.006)) * np.exp(-np.arange(int(SR * 0.006)) / SR * 900)
        place(out, 0.6 * hp(c, 2500), 0.01 + k * 0.014)
    # "ching": inharmonic bell
    ding = bell(2637, 1.1, 3.2, ((1, 1.0), (2.76, .45), (5.40, .25), (8.93, .12)))
    place(out, 0.85 * ding, 0.11)
    place(out, 0.35 * bell(3520, 0.8, 4.5, ((1, 1.0), (2.4, .3))), 0.115)
    # coin jingles
    for k in range(7):
        f = rng.uniform(4200, 7800)
        place(out, 0.18 * bell(f, 0.12, 30, ((1, 1.0), (1.5, .4))), 0.16 + k * rng.uniform(0.025, 0.06))
    save("sfx_cash", out)


# 5. Urgent 1-second alert: alternating hi/lo square-ish klaxon pulses.
def sfx_alarm():
    out = np.zeros(int(SR * 1.0))
    pulse = 0.125
    for k in range(8):
        f = 988 if k % 2 == 0 else 740
        tt = t(pulse * 0.9)
        x = lp(square(f, tt), 5000) * 0.7 + 0.5 * np.sin(2 * np.pi * f * 2 * tt)
        x *= env_adsr(len(tt), 0.004, 0.012)
        place(out, x, k * pulse)
    save("sfx_alarm", out)


# 6. Comedic wrong-answer buzzer: low, buzzy, descending "bwaa-bwaaa".
def sfx_error():
    out = np.zeros(int(SR * 0.85))
    for start, d, f0, f1 in ((0.0, 0.22, 196, 185), (0.27, 0.55, 165, 110)):
        n = int(SR * d)
        f = np.linspace(f0, f1, n) * (1 + 0.02 * np.sin(2 * np.pi * 9 * np.arange(n) / SR))
        x = 0.7 * saw(f) + 0.5 * np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR))
        x = lp(np.tanh(1.8 * x), 2200)
        place(out, x * env_adsr(n, 0.01, 0.06), start)
    save("sfx_error", out)


for fn in (sfx_scan, sfx_upi, sfx_horn, sfx_cash, sfx_alarm, sfx_error):
    fn()
