# Redam

Web app untuk mencoba peredaman noise suara dengan filter digital FIR dan IIR, memakai rekaman nyata dari
Speech Noise Dataset (Kaggle, CC0-1.0). Dikembangkan dari tugas kelompok Pemrosesan Sinyal Digital,
Informatika Universitas Udayana.

```
redam/
├── data-prep/buat_subset.py   skrip Kaggle: membuat subset ±300 rekaman (redam_data.zip)
├── data-prep/buat_data_contoh.py  data contoh SINTETIS untuk mencoba app di lokal tanpa dataset
├── data-prep/siapkan_statis.py  menyiapkan data + kode Python untuk versi statis
├── backend/                   core.py + dsp.py (logika DSP) dan FastAPI (main.py) untuk mode server
├── hf-space/README.md         pengaturan Hugging Face Static Space
└── frontend/                  Next.js 14 + Tailwind + Recharts; mode statis memakai Pyodide di browser
```

## 1. Membuat subset data (sekali saja)

1. Buka Kaggle, buat Notebook baru, tambahkan dataset `speech-noise-dataset` (abdullahhaydarkadolu) lewat **Add Input**.
2. Salin isi `data-prep/buat_subset.py` ke satu sel, jalankan (±2–5 menit).
3. Unduh `redam_data.zip` dari panel **Output**, lalu ekstrak. Hasilnya folder `redam_data/` berisi
   `clean/`, `noise/`, `noisy/`, dan `metadata.json` (WAV 16 kHz mono, 5 detik).

## 2. Hosting gratis di Hugging Face (Static Space, Python berjalan di browser)

Hugging Face mewajibkan paket berbayar (PRO) untuk Space bertipe Docker, jadi akun gratis memakai **Space Static**.
Space Static tidak bisa menjalankan server Python, maka perhitungannya dipindah ke browser: kode Python yang sama
(`backend/app/dsp.py` dan `core.py`) dijalankan oleh [Pyodide](https://pyodide.org) (NumPy + SciPy dalam WebAssembly).
Hasilnya identik dengan Python biasa (SNR-A, SegSNR, STOI, distorsi, SNR-B sama sampai pembulatan), dan tidak ada
data pengguna yang meninggalkan browser. Pyodide diunduh dari CDN jsDelivr, sehingga pengunjung perlu internet.

**a. Bangun situs statis** (butuh Python dengan NumPy/SciPy dan Node):

```bash
cd frontend
npm install
npm run build:static          # hasil: frontend/out/ (±50 MB, termasuk 300 WAV)
python -m http.server 4173 --directory out    # coba dulu di http://localhost:4173
```

`build:static` menyalin data dari `backend/data/redam_data/` (hanya file yang tercatat di `metadata.json`),
menghitung bentuk spektrum suara rata-rata, menyalin kode Python, lalu mengekspor Next.js ke `out/`.

**b. Buat Space dan unggah**

1. Di huggingface.co: **New Space** → nama `redam` → SDK **Static** → Public → Create Space. Tidak perlu mengisi hardware.
2. Buat token di *Settings → Access Tokens* dengan izin **write**.
3. **Space harus sudah ada dan bertipe Static sebelum mengunggah.** Jika belum ada, `hf upload` membuatnya otomatis
   sebagai Gradio dan akun gratis ditolak dengan galat `402 Payment Required`. Buat dulu dari web (langkah 1), atau dari terminal:

```bash
python -c "from huggingface_hub import HfApi; HfApi().create_repo('USERNAME/redam', repo_type='space', space_sdk='static', exist_ok=True)"
```

4. Unggah isi `out/` (jangan lewat tombol *Upload files* di web, 300 file terlalu banyak untuk itu):

```bash
pip install -U huggingface_hub
hf auth login                                   # tempel token; versi lama: huggingface-cli login
hf upload USERNAME/redam frontend/out . --repo-type=space   # jalankan dari folder proyek (induk frontend/)
```

   `out/README.md` (dari `hf-space/README.md`) berisi pengaturan Space (`sdk: static`) dan ikut terunggah.
5. Buka `https://USERNAME-redam.hf.space`. Tidak ada cold start server; yang lama hanya unduhan Pyodide saat halaman Coba dibuka.

Perbarui situs dengan mengulang `npm run build:static` dan `hf upload`.

> **Sudah diuji langsung di hf.space** (`https://jevanbernard-redam-api.static.hf.space`): mesin Python dimuat,
> proses berjalan sekitar 0,17 detik, pemutar dan navigasi berfungsi, dan halaman tetap benar setelah dimuat ulang.
>
> Hosting statis Hugging Face hanya melayani berkas persis, bukan folder: `/coba/` tidak terbuka, `/coba/index.html` terbuka.
> Karena itu `build:static` membuat semua tautan internal menunjuk ke `index.html` eksplisit
> (`frontend/lib/rute.ts` dan `components/Tautan.tsx`). Bagikan alamat dalam bentuk itu, atau cukup bagikan alamat utama.

### Alternatif: backend FastAPI sungguhan

`backend/` tetap bisa dijalankan sebagai server (lokal, atau hosting yang mendukung Docker/Python). Frontend memakai
mode server bila `NEXT_PUBLIC_REDAM_MODE` tidak diatur dan `NEXT_PUBLIC_API_URL` menunjuk ke backend.

## 3. Frontend di Vercel (opsional, mode server)

Hanya untuk versi dengan backend FastAPI: push repositori ke GitHub, di Vercel pilih **Root Directory: `frontend`**,
isi `NEXT_PUBLIC_API_URL` dengan alamat backend, lalu deploy. Versi statis cukup di Hugging Face (bagian 2).
Build statis belum diuji di Vercel karena skrip penyiapnya membutuhkan NumPy dan SciPy.

## Menjalankan di komputer sendiri

```bash
# backend
cd backend
pip install -r requirements.txt pytest httpx
# letakkan folder redam_data/ hasil buat_subset.py di backend/data/
# (atau, untuk sekadar mencoba: python ../data-prep/buat_data_contoh.py  → data sintetis, diberi tanda di app)
uvicorn app.main:app --port 7860 --reload
pytest -q                       # termasuk tests/test_notebook.py: kecocokan dengan notebook (selisih SNR ≤ 0,05 dB)

# frontend (terminal lain)
cd frontend
cp .env.example .env.local      # isi NEXT_PUBLIC_API_URL=http://localhost:7860
npm install
npm run dev                     # buka http://localhost:3000
```

## Catatan teknis

- Fungsi DSP di `backend/app/dsp.py` (dan alur di `core.py`, dipakai backend dan browser) diambil dari notebook laporan (`PSD_Peredaman_Noise_Final.ipynb`) tanpa mengubah rumus.
  `backend/tests/notebook_ref.py` berisi salinan apa adanya fungsi notebook; `test_notebook.py` membandingkan hasil API
  dengan salinan itu untuk skenario S1/S2/S3 (SNR-A, SegSNR, STOI, distorsi, SNR-B, pilihan cutoff otomatis).
- Rekaman dipotong 5 detik, sama dengan `DURASI` notebook, agar angka di web app identik dengan laporan.
- Delay kompensasi IIR dibobot spektrum rekaman suara itu sendiri, seperti notebook bagian 6.
- FIR respons optimal mode otomatis memilih N terbaik dari 257/513/1025/2049 (notebook bagian 7.3).
- FIR respons optimal di web app memakai bentuk spektrum suara rata-rata dari seluruh suara bersih di subset,
  sedangkan notebook memakai rata-rata 5 rekaman. Angkanya bisa sedikit berbeda dari laporan.
- STOI dihitung dengan implementasi lokal (Taal dkk., 2011; disederhanakan dari pystoi, MIT License).
- Audio hasil disimpan di memori server selama 10 menit, lalu dihapus. Tidak ada data pengguna yang disimpan.
- Batas waktu proses 15 detik (`REDAM_TIMEOUT`), rate limit 30 permintaan/menit/IP (`REDAM_RATE`).
- Seluruh teks antarmuka ada di `frontend/lib/teks.ts` (nama anggota tim juga diisi di sana).
- Vercel: isi juga `NEXT_PUBLIC_SITE_URL` (alamat frontend) agar gambar pratinjau tautan benar.
- Data: Speech Noise Dataset, pengguna Kaggle abdullahhaydarkadolu, lisensi CC0-1.0.
