# تصميم صوتي محلي لفيلم "حريق محوّل" (20 ثانية) — بدون أي خدمة خارجية.
# الاستخدام: tools\kokoro\.venv\Scripts\python.exe scripts/sfx_transformer_fire.py
# المخرج: public/sfx/transformer-fire/mix.wav
import os
import numpy as np
import soundfile as sf

SR = 48000
DUR = 20.0
N = int(SR * DUR)
t = np.arange(N) / SR
rng = np.random.default_rng(7)


def band(x, lo, hi):
    """مرشّح تمرير نطاق عبر FFT."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))


def env(a, b, fade=0.3):
    """غلاف من الثانية a إلى b بتلاشي ناعم."""
    e = np.clip((t - a) / fade, 0, 1) * np.clip((b - t) / fade, 0, 1)
    return e


def norm(x):
    return x / (np.max(np.abs(x)) + 1e-9)


mix = np.zeros(N)

# 1) طنين المحوّل: 60 هرتز وتوافقياته، مستمر طول الفيلم
hum = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(60, 1), (120, 0.7), (180, 0.35), (240, 0.2), (360, 0.1)])
hum *= 1 + 0.05 * np.sin(2 * np.pi * 0.3 * t)
# أعلى في اللقطة القريبة (4-7 ث)
hum_gain = 0.10 + 0.08 * env(4, 7, 0.05)
mix += hum * hum_gain

# 2) آلات صناعية بعيدة: ضجيج منخفض
machinery = norm(band(rng.standard_normal(N), 40, 400)) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.17 * t))
mix += machinery * 0.10

# 3) فرقعة كهربائية حادة عند 5.0 ث
crack = np.zeros(N)
i0 = int(5.0 * SR)
L = int(0.35 * SR)
burst = rng.standard_normal(L) * np.exp(-np.arange(L) / (0.035 * SR))
burst += 0.6 * np.sign(np.sin(2 * np.pi * 2400 * np.arange(L) / SR)) * np.exp(-np.arange(L) / (0.01 * SR))
crack[i0 : i0 + L] = burst
mix += norm(band(crack, 300, 12000)) * 0.9

# 4) طقطقة النار: تبدأ 7 ث وتكبر
crackle = np.zeros(N)
fire_level = np.clip((t - 7) / 5, 0, 1) ** 0.8
n_pops = 900
for _ in range(n_pops):
    s = rng.uniform(7, 20)
    if rng.random() > np.clip((s - 7) / 5, 0.15, 1):
        continue
    k = int(s * SR)
    ln = int(rng.uniform(0.003, 0.02) * SR)
    if k + ln >= N:
        continue
    crackle[k : k + ln] += rng.standard_normal(ln) * np.exp(-np.arange(ln) / (ln / 4)) * rng.uniform(0.3, 1)
roar = band(rng.standard_normal(N), 60, 900)
fire = norm(band(crackle, 800, 9000)) * 0.45 + norm(roar) * 0.35
mix += fire * fire_level

# 5) إنذار الموقع: يبدأ 8 ث، نغمتان متناوبتان
alarm_f = np.where((np.floor((t - 8) / 0.5) % 2) == 0, 880, 660)
alarm_phase = 2 * np.pi * np.cumsum(alarm_f) / SR
alarm = np.sign(np.sin(alarm_phase)) * 0.5 + np.sin(alarm_phase) * 0.5
alarm = band(alarm, 300, 5000)
alarm_env = np.clip((t - 8) / 0.15, 0, 1)
# أبعد قليلاً في اللقطة 5 (خارج الساحة)
alarm_env *= np.where(t >= 16, 0.7, 1)
mix += norm(alarm) * alarm_env * 0.16

# 6) محرك الإطفائية يقترب (12-16 ث) ثم يدور خاملاً
rpm = np.interp(t, [12, 15, 16, 20], [55, 70, 40, 38])
eng_phase = 2 * np.pi * np.cumsum(rpm) / SR
engine = np.sin(eng_phase) + 0.5 * np.sin(2 * eng_phase) + 0.3 * np.sign(np.sin(3 * eng_phase))
engine = band(engine + 0.4 * rng.standard_normal(N), 30, 700)
eng_env = np.interp(t, [12, 15.5, 16, 20], [0.05, 1, 0.55, 0.5]) * (t >= 12)
mix += norm(engine) * eng_env * 0.28

# 7) صفارة قصيرة (12.4-14.6 ث): عويل صاعد هابط
siren_f = 650 + 450 * (0.5 - 0.5 * np.cos(2 * np.pi * (t - 12.4) / 1.1))
siren_phase = 2 * np.pi * np.cumsum(siren_f) / SR
siren = np.sin(siren_phase) + 0.3 * np.sin(2 * siren_phase)
siren_env = env(12.4, 14.6, 0.2) * np.interp(t, [12.4, 14.6], [0.5, 1])
mix += siren * siren_env * 0.22

# 8) نقرة جهاز اللاسلكي (17.6 ث)
k = int(17.6 * SR)
ln = int(0.25 * SR)
sq = band(rng.standard_normal(N), 1500, 5000)
radio = np.zeros(N)
radio[k : k + ln] = sq[k : k + ln] * np.exp(-np.arange(ln) / (0.08 * SR))
mix += norm(radio) * 0.12

# تلاشي البداية وتطبيع إلى -1 dBFS (بدون تلاشي نهاية: الحادث مستمر)
mix *= np.clip(t / 0.4, 0, 1)
mix = mix / np.max(np.abs(mix)) * 10 ** (-1 / 20)

out = os.path.join(os.path.dirname(__file__), "..", "public", "sfx", "transformer-fire")
os.makedirs(out, exist_ok=True)
sf.write(os.path.join(out, "mix.wav"), np.stack([mix, mix], axis=1).astype(np.float32), SR, subtype="PCM_16")
print("ok", os.path.abspath(os.path.join(out, "mix.wav")))
