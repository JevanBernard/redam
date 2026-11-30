"""
Membuat subset data untuk web app Redam.

Cara pakai di Kaggle Notebook:
1. Tambahkan dataset `speech-noise-dataset` (abdullahhaydarkadolu) lewat Add Input.
2. Salin seluruh isi file ini ke satu sel, lalu jalankan.
3. Unduh /kaggle/working/redam_data.zip dari panel Output.

Hasil: folder redam_data/ berisi clean/, noise/, noisy/ (WAV 16 kHz mono 16-bit, 5 detik — sama dengan DURASI notebook)
dan metadata.json. Preprocessing sama dengan notebook laporan.
"""
import os, glob, json, zipfile
import numpy as np
import soundfile as sf
from scipy import signal

FS = 16000
DURASI = 5.0           # sama dengan notebook laporan, agar angka SNR/STOI identik
SEED = 2026
JUMLAH = {'clean': 100, 'rendah': 50, 'pita_suara': 50, 'tinggi': 27, 'campuran': 23, 'noisy': 50}
WAJIB = {'clean': ['1.wav'], 'noise': ['100.wav', '126.wav', '102.wav'], 'noisy': ['102.wav']}
LAPORAN = {'noise/100.wav': 'S1', 'noise/126.wav': 'S2', 'noise/102.wav': 'S3', 'clean/1.wav': 'sampel laporan',
           'noisy/102.wav': 'demo laporan'}
OUT = '/kaggle/working/redam_data' if os.path.isdir('/kaggle/working') else os.path.abspath('redam_data')


def cari_folder(nama):
    hasil = [h for h in glob.glob(f'/kaggle/input/**/{nama}', recursive=True) if os.path.isdir(h)]
    if not hasil:
        hasil = [h for h in glob.glob(f'**/{nama}', recursive=True) if os.path.isdir(h)]
    assert hasil, f'Folder {nama} tidak ditemukan. Tambahkan dataset lewat Add Input.'
    return hasil[0]


def siapkan(path, durasi=DURASI):
    fs0 = sf.info(path).samplerate
    x, _ = sf.read(path, dtype='float64', frames=int(durasi * fs0) + 1)
    if x.ndim > 1:
        x = x.mean(axis=1)
    if fs0 != FS:
        g = np.gcd(int(fs0), FS)
        x = signal.resample_poly(x, FS // g, int(fs0) // g)
    n = int(durasi * FS)
    x = np.resize(x, n) if len(x) < n else x[:n]
    x = x - x.mean()
    return 0.9 * x / (np.max(np.abs(x)) + 1e-12)


def energi_pita(x):
    P = np.abs(np.fft.rfft(x)) ** 2
    f = np.fft.rfftfreq(len(x), 1 / FS)
    t = P.sum() + 1e-20
    return [round(100 * P[f < 300].sum() / t, 1), round(100 * P[(f >= 300) & (f < 3400)].sum() / t, 1),
            round(100 * P[f >= 3400].sum() / t, 1)]


def kategori(e):
    if e[0] >= 70: return 'rendah'
    if e[1] >= 70: return 'pita_suara'
    if e[2] == max(e): return 'tinggi'
    return 'campuran'


def nomor(p):
    b = os.path.basename(p).split('.')[0]
    return int(b) if b.isdigit() else 0


rng = np.random.default_rng(SEED)
d_clean, d_noise, d_noisy = cari_folder('clean_speech'), cari_folder('noise_only'), cari_folder('noisy_speech')
for sub in ['clean', 'noise', 'noisy']:
    os.makedirs(os.path.join(OUT, sub), exist_ok=True)

meta = []


def simpan(kelompok, path, x, extra=None):
    fn = os.path.basename(path)
    sf.write(os.path.join(OUT, kelompok, fn), x, FS, subtype='PCM_16')
    item = {'id': f'{kelompok}-{fn.split(".")[0]}', 'kelompok': kelompok, 'file': f'{kelompok}/{fn}',
            'file_asli': os.path.relpath(path, os.path.dirname(os.path.dirname(path))), 'durasi_s': DURASI,
            'laporan': LAPORAN.get(f'{kelompok}/{fn}')}
    item.update(extra or {})
    meta.append(item)


def pilih(daftar, n, wajib):
    daftar = sorted(daftar, key=nomor)
    utama = [p for p in daftar if os.path.basename(p) in wajib]
    sisa = [p for p in daftar if os.path.basename(p) not in wajib]
    idx = rng.permutation(len(sisa))
    return utama + [sisa[i] for i in idx[:max(n - len(utama), 0)]]


# 1. Suara bersih (lewati file hening)
kandidat = pilih(glob.glob(os.path.join(d_clean, '*.wav')), JUMLAH['clean'] * 2, WAJIB['clean'])
n = 0
for p in kandidat:
    if n >= JUMLAH['clean']: break
    x = siapkan(p)
    if np.mean(x ** 2) < 1e-4: continue
    simpan('clean', p, x); n += 1
print('suara bersih:', n)

# 2. Noise: profil semua file, lalu pilih per kategori
profil = []
for p in sorted(glob.glob(os.path.join(d_noise, '*.wav')), key=nomor):
    try:
        x = siapkan(p, 5.0)
    except Exception:
        continue
    if np.mean(x ** 2) < 1e-8: continue
    e = energi_pita(x)
    profil.append((p, e, kategori(e)))
print('noise diprofilkan:', len(profil))
for kat in ['rendah', 'pita_suara', 'tinggi', 'campuran']:
    daftar = [p for p, e, k in profil if k == kat]
    terpilih = pilih(daftar, JUMLAH[kat], WAJIB['noise'])
    for p in terpilih:
        x = siapkan(p)
        simpan('noise', p, x, {'kategori': kat, 'energi_pita': energi_pita(x)})
    print(f'noise {kat}: {len(terpilih)} dari {len(daftar)}')

# 3. Rekaman berisik
for p in pilih(glob.glob(os.path.join(d_noisy, '*.wav')), JUMLAH['noisy'], WAJIB['noisy']):
    simpan('noisy', p, siapkan(p))
print('rekaman berisik:', sum(m['kelompok'] == 'noisy' for m in meta))

with open(os.path.join(OUT, 'metadata.json'), 'w') as f:
    json.dump({'fs': FS, 'durasi_s': DURASI, 'sumber': 'Speech Noise Dataset (Kaggle: abdullahhaydarkadolu), CC0-1.0',
               'items': meta}, f, ensure_ascii=False, indent=1)
with zipfile.ZipFile(OUT + '.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk(OUT):
        for fn in files:
            full = os.path.join(root, fn)
            z.write(full, os.path.relpath(full, os.path.dirname(OUT)))
print('Selesai:', OUT + '.zip', f'({os.path.getsize(OUT + ".zip") / 1e6:.1f} MB),', len(meta), 'file')
