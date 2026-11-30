---
title: Redam
emoji: 🎧
colorFrom: green
colorTo: yellow
sdk: static
pinned: false
license: mit
short_description: Filter FIR dan IIR untuk meredam noise suara
---

# Redam

Web app untuk mencoba peredaman noise suara dengan filter digital FIR dan IIR, memakai rekaman nyata dari
Speech Noise Dataset (Kaggle, CC0-1.0). Dikembangkan dari tugas kelompok Pemrosesan Sinyal Digital,
Informatika Universitas Udayana.

Seluruh perhitungan (SNR, SegSNR, STOI, respons filter) dijalankan oleh kode Python yang sama dengan notebook laporan,
langsung di browser lewat [Pyodide](https://pyodide.org) (NumPy + SciPy). Tidak ada data pengguna yang dikirim ke server.

Data: Speech Noise Dataset oleh abdullahhaydarkadolu (Kaggle), lisensi CC0-1.0.
