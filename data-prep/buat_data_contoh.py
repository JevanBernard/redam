"""
Data contoh SINTETIS untuk menjalankan Redam di komputer sendiri sebelum subset asli tersedia.

    python data-prep/buat_data_contoh.py            # menulis ke backend/data/redam_data/

Isinya meniru struktur keluaran buat_subset.py (clean/, noise/, noisy/, metadata.json) dan memakai ID
yang sama dengan skenario laporan (clean-1, noise-100, noise-126, noise-102, noisy-102), tetapi suaranya
dibangkitkan dari rumus, bukan rekaman. metadata.json diberi tanda "sintetis": true sehingga web app
menampilkan pemberitahuan. Untuk presentasi, ganti dengan hasil buat_subset.py dari dataset asli.
"""
import json
import os
import sys

import numpy as np
import soundfile as sf
from scipy import signal

FS = 16000
DURASI = 5.0
N = int(FS * DURASI)
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'backend', 'data', 'redam_data')
rng = np.random.default_rng(7)


def normal(x):
    x = x - x.mean()
    return 0.9 * x / (np.max(np.abs(x)) + 1e-12)


def ucapan(f0, seed):
    """Suara mirip ucapan: suku kata bersuara (harmonik + formant) diselingi konsonan desis dan jeda."""
    r = np.random.default_rng(seed)
    t = np.arange(N) / FS
    x = np.zeros(N)
    pos = int(0.25 * FS)
    while pos < N - int(0.3 * FS):
        L = int(r.uniform(0.12, 0.3) * FS)
        seg_t = t[:L]
        f = f0 * (1 + 0.08 * np.sin(2 * np.pi * r.uniform(1, 3) * seg_t))       # intonasi
        fase = 2 * np.pi * np.cumsum(f) / FS
        v = sum((0.75 ** k) * np.sin(k * fase) for k in range(1, 30) if k * f0 < 7500)
        for fc, bw in [(r.uniform(400, 800), 120), (r.uniform(1000, 2200), 200), (r.uniform(2400, 3200), 300)]:
            b, a = signal.iirpeak(fc, fc / bw, FS)
            v = v + 0.6 * signal.lfilter(b, a, v)
        env = np.sin(np.pi * np.arange(L) / L) ** 1.5
        x[pos:pos + L] += env * v / (np.max(np.abs(v)) + 1e-9)
        pos += L
        if r.random() < 0.45:                                                    # konsonan desis
            Lc = int(0.06 * FS)
            c = signal.lfilter(*signal.butter(4, [3500, 7000], 'bandpass', fs=FS), r.standard_normal(Lc))
            x[pos:pos + Lc] += 0.25 * np.hanning(Lc) * c / (np.max(np.abs(c)) + 1e-9)
            pos += Lc
        pos += int(r.uniform(0.03, 0.25) * FS)                                   # jeda
    return normal(x)


def noise(jenis, seed):
    r = np.random.default_rng(seed)
    w = r.standard_normal(N)
    t = np.arange(N) / FS
    if jenis == 'rendah':          # dengung dan gemuruh < 300 Hz
        hum = sum(np.sin(2 * np.pi * h * r.uniform(48, 62) * t + r.uniform(0, 6)) / h for h in (1, 2, 3))
        rum = signal.sosfilt(signal.butter(4, 150, fs=FS, output='sos'), w) * 8
        x = hum + rum
    elif jenis == 'tinggi':        # desis > 3.400 Hz
        x = signal.sosfilt(signal.butter(6, r.uniform(3800, 4600), 'highpass', fs=FS, output='sos'), w)
    elif jenis == 'pita_suara':    # dengung pita suara 300–3.400 Hz, termodulasi
        x = signal.sosfilt(signal.butter(4, [r.uniform(500, 900), r.uniform(1800, 3000)], 'bandpass', fs=FS, output='sos'), w)
        x *= 1 + 0.5 * np.sin(2 * np.pi * r.uniform(0.5, 3) * t)
    else:                          # campuran: tidak dominan di satu pita
        x = (signal.sosfilt(signal.butter(2, 250, fs=FS, output='sos'), w) * 6
             + signal.sosfilt(signal.butter(2, [600, 2500], 'bandpass', fs=FS, output='sos'), w)
             + signal.sosfilt(signal.butter(2, 4500, 'highpass', fs=FS, output='sos'), w))
    return normal(x)


def energi_pita(x):
    P = np.abs(np.fft.rfft(x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / FS)
    t = P.sum() + 1e-20
    return [round(100 * P[f < 300].sum() / t, 1), round(100 * P[(f >= 300) & (f < 3400)].sum() / t, 1),
            round(100 * P[f >= 3400].sum() / t, 1)]


for sub in ('clean', 'noise', 'noisy'):
    os.makedirs(os.path.join(OUT, sub), exist_ok=True)
meta = []


def simpan(kelompok, nomor, x, extra=None, laporan=None):
    fn = f'{nomor}.wav'
    sf.write(os.path.join(OUT, kelompok, fn), x, FS, subtype='PCM_16')
    asli = {'clean': 'clean_speech', 'noise': 'noise_only', 'noisy': 'noisy_speech'}[kelompok]
    item = {'id': f'{kelompok}-{nomor}', 'kelompok': kelompok, 'file': f'{kelompok}/{fn}',
            'file_asli': f'{asli}/{fn} (sintetis)', 'durasi_s': DURASI, 'laporan': laporan}
    item.update(extra or {})
    meta.append(item)


F0 = [118, 205, 132, 96, 220, 150, 110, 185, 140, 125]
for i, f0 in enumerate(F0):
    simpan('clean', [1, 3, 7, 12, 18, 25, 33, 41, 56, 64][i], ucapan(f0, 100 + i), laporan='sampel laporan' if i == 0 else None)

NOISE = [(100, 'rendah', 'S1'), (126, 'tinggi', 'S2'), (102, 'pita_suara', 'S3'),
         (104, 'rendah', None), (211, 'rendah', None), (318, 'rendah', None),
         (131, 'tinggi', None), (402, 'tinggi', None),
         (115, 'pita_suara', None), (276, 'pita_suara', None), (390, 'pita_suara', None),
         (207, 'campuran', None), (533, 'campuran', None)]
for nomor, kat, lap in NOISE:
    x = noise(kat, nomor)
    simpan('noise', nomor, x, {'kategori': kat, 'energi_pita': energi_pita(x)}, lap)

for k, nomor in enumerate([102, 17, 48, 89, 140, 230]):
    bersih = ucapan(F0[k % len(F0)] * 1.05, 500 + k)
    kat = ['pita_suara', 'rendah', 'tinggi', 'campuran'][k % 4]
    n = noise(kat, 900 + k)
    k_ = np.sqrt(np.mean(bersih ** 2) / (np.mean(n ** 2) * 10 ** (rng.uniform(3, 10) / 10)))
    simpan('noisy', nomor, normal(bersih + k_ * n), laporan='demo laporan' if nomor == 102 else None)

with open(os.path.join(OUT, 'metadata.json'), 'w', encoding='utf-8') as f:
    json.dump({'fs': FS, 'durasi_s': DURASI, 'sintetis': True,
               'sumber': 'Data contoh sintetis untuk pengembangan lokal (bukan rekaman dataset)',
               'items': meta}, f, ensure_ascii=False, indent=1)
print(f'{len(meta)} file sintetis ditulis ke {os.path.abspath(OUT)}')
