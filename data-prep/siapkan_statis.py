"""
Menyiapkan berkas untuk versi statis Redam (Python berjalan di browser lewat Pyodide).

    python data-prep/siapkan_statis.py [folder_redam_data]

Hasil (semua di frontend/public/, diabaikan git karena dibuat ulang setiap kali):
  data/           salinan clean/, noise/, noisy/ dan metadata.json dari backend/data/redam_data
  data/bentuk_suara.json   bentuk spektrum suara rata-rata subset (dipakai FIR respons optimal)
  py/app/         kode Python yang sama dengan backend: dsp.py, core.py, entry_browser.py
"""
import json
import os
import shutil
import sys

import numpy as np
from scipy.io import wavfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SRC = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(ROOT, 'backend', 'data', 'redam_data')
PUB = os.path.join(ROOT, 'frontend', 'public')
sys.path.insert(0, os.path.join(ROOT, 'backend'))
from app import core  # noqa: E402

if not os.path.exists(os.path.join(SRC, 'metadata.json')):
    sys.exit(f'metadata.json tidak ditemukan di {SRC}. Jalankan data-prep/buat_subset.py dulu (lihat README).')

with open(os.path.join(SRC, 'metadata.json'), encoding='utf-8') as f:
    meta = json.load(f)
if meta.get('sintetis'):
    print('PERINGATAN: data ini SINTETIS (hasil buat_data_contoh.py). Untuk presentasi pakai data asli dari Kaggle.')

# 1. data
dst_data = os.path.join(PUB, 'data')
shutil.rmtree(dst_data, ignore_errors=True)
for it in meta['items']:                       # hanya file yang terdaftar di metadata
    tujuan = os.path.join(dst_data, it['file'])
    os.makedirs(os.path.dirname(tujuan), exist_ok=True)
    shutil.copy(os.path.join(SRC, it['file']), tujuan)
shutil.copy(os.path.join(SRC, 'metadata.json'), os.path.join(dst_data, 'metadata.json'))


# 2. bentuk spektrum suara rata-rata
class SumberLokal(core.Sumber):
    def muat(self, item_id):
        with open(os.path.join(SRC, self.items[item_id]['file']), 'rb') as f:
            return core.baca_wav_bytes(f.read())


bentuk = core.hitung_bentuk(SumberLokal(meta['items']))
with open(os.path.join(dst_data, 'bentuk_suara.json'), 'w') as f:
    json.dump([float(v) for v in bentuk], f)

# 3. kode Python
dst_py = os.path.join(PUB, 'py', 'app')
shutil.rmtree(os.path.join(PUB, 'py'), ignore_errors=True)
os.makedirs(dst_py)
for fn in ('__init__.py', 'dsp.py', 'core.py', 'entry_browser.py'):
    shutil.copy(os.path.join(ROOT, 'backend', 'app', fn), os.path.join(dst_py, fn))

n_wav = len(meta['items'])
mb = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(dst_data) for f in fs) / 1e6
print(f'Siap: {n_wav} WAV + metadata + bentuk_suara.json ({mb:.1f} MB) dan kode Python di frontend/public/')
