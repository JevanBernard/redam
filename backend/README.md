---
title: Redam API
emoji: 🎧
colorFrom: green
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
license: mit
---

# Redam API

Backend FastAPI untuk web app **Redam** (peredaman noise suara dengan filter FIR dan IIR).
Fungsi DSP diambil dari notebook tugas Pemrosesan Sinyal Digital.

- `GET /api/health`
- `GET /api/data?kelompok=clean|noise|noisy&kategori=rendah|pita_suara|tinggi|campuran`
- `GET /api/data/{id}/audio`
- `POST /api/auto`
- `POST /api/process`
- `GET /api/result/{token}/{bernoise|hasil|bersih}`

Data: folder `data/redam_data/` hasil skrip `data-prep/buat_subset.py`
(Speech Noise Dataset, Kaggle: abdullahhaydarkadolu, CC0-1.0).

Variabel lingkungan: `REDAM_ORIGINS` (domain frontend, dipisah koma), `REDAM_RATE` (permintaan per menit per IP, bawaan 30).
