"""API Redam: peredaman noise suara dengan filter FIR dan IIR.

Lapisan tipis di atas app/core.py: validasi HTTP, pembatas laju, cache audio, dan batas waktu.
Seluruh perhitungan ada di core.py, yang juga dipakai di browser (Pyodide) pada versi statis.
"""
import asyncio
import json
import os
import time
import uuid
from collections import OrderedDict, defaultdict, deque
from typing import List, Literal, Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse, Response
from pydantic import BaseModel, Field

from . import core

DATA_DIR = os.environ.get('REDAM_DATA', os.path.join(os.path.dirname(__file__), '..', 'data', 'redam_data'))
ORIGINS = [o.strip() for o in os.environ.get('REDAM_ORIGINS', '*').split(',')]
RATE_PER_MIN = int(os.environ.get('REDAM_RATE', '30'))
CACHE_TTL = 600
CACHE_MAX = 200
BATAS_WAKTU_S = float(os.environ.get('REDAM_TIMEOUT', '15'))

app = FastAPI(title='Redam API', version='1.1.0')
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=['*'], allow_headers=['*'])


# ---------------- data ----------------
def _load_meta():
    path = os.path.join(DATA_DIR, 'metadata.json')
    if not os.path.exists(path):
        return {'items': [], 'sumber': ''}
    with open(path, encoding='utf-8') as f:
        return json.load(f)


META = _load_meta()


class SumberDisk(core.Sumber):
    def muat(self, item_id):
        with open(os.path.join(DATA_DIR, self.items[item_id]['file']), 'rb') as f:
            return core.baca_wav_bytes(f.read())


SUMBER = SumberDisk(META['items'])
ITEMS = SUMBER.items


def sinyal(item_id: str):
    try:
        return SUMBER.sinyal(item_id)
    except core.RedamError as e:
        raise HTTPException(e.status, e.pesan)


# ---------------- pembatas laju & cache audio ----------------
_hits = defaultdict(deque)
_cache: "OrderedDict[str, dict]" = OrderedDict()


def batasi(request: Request):
    ip = request.headers.get('x-forwarded-for', request.client.host if request.client else 'x').split(',')[0]
    q = _hits[ip]; now = time.time()
    while q and now - q[0] > 60:
        q.popleft()
    if len(q) >= RATE_PER_MIN:
        raise HTTPException(429, 'Terlalu banyak permintaan. Coba lagi dalam satu menit.')
    q.append(now)


def simpan_cache(audio: dict) -> str:
    now = time.time()
    for k in [k for k, v in _cache.items() if now - v['t'] > CACHE_TTL]:
        _cache.pop(k, None)
    while len(_cache) >= CACHE_MAX:
        _cache.popitem(last=False)
    token = uuid.uuid4().hex
    _cache[token] = {'t': now, 'audio': audio}
    return token


# ---------------- skema ----------------
class FilterSpec(BaseModel):
    keluarga: Literal['fir', 'iir', 'fir_optimal']
    jenis: Optional[Literal['lowpass', 'highpass', 'bandpass']] = None
    cutoff_hz: Optional[List[float]] = None
    window: Literal['boxcar', 'hann', 'hamming', 'blackman'] = 'hamming'
    N: Optional[int] = Field(None, ge=31, le=8001)
    tipe: Literal['butter', 'cheby1', 'cheby2', 'ellip'] = 'butter'
    orde: int = Field(4, ge=2, le=8)
    penerapan: Literal['kausal', 'kausal_kompensasi', 'zero_phase'] = 'kausal_kompensasi'


class Masukan(BaseModel):
    mode: Literal['dataset', 'noisy'] = 'dataset'
    clean_id: Optional[str] = None
    noise_id: Optional[str] = None
    noisy_id: Optional[str] = None
    snr_db: float = Field(5, ge=0, le=20)


class ProsesReq(Masukan):
    filter: FilterSpec
    hitung_stoi: bool = True


# ---------------- endpoint ----------------
@app.get('/api/health')
def health():
    return {'status': 'ok', 'jumlah_data': len(ITEMS), 'sintetis': bool(META.get('sintetis'))}


@app.get('/api/data')
def daftar(kelompok: Optional[str] = None, kategori: Optional[str] = None):
    items = [m for m in META['items'] if (not kelompok or m['kelompok'] == kelompok)
             and (not kategori or m.get('kategori') == kategori)]
    return {'sumber': META.get('sumber', ''), 'sintetis': bool(META.get('sintetis')), 'items': items}


@app.get('/api/data/{item_id}/audio')
def audio_data(item_id: str):
    m = ITEMS.get(item_id)
    if not m:
        raise HTTPException(404, 'Data tidak ditemukan.')
    return FileResponse(os.path.join(DATA_DIR, m['file']), media_type='audio/wav',
                        headers={'Cache-Control': 'public, max-age=86400'})


@app.post('/api/auto')
def auto(m: Masukan, request: Request):
    batasi(request)
    return core.auto(m.model_dump(), SUMBER)


@app.post('/api/process')
async def proses(req: ProsesReq, request: Request):
    batasi(request)
    try:
        hasil, audio = await asyncio.wait_for(run_in_threadpool(core.proses, req.model_dump(), SUMBER), timeout=BATAS_WAKTU_S)
    except asyncio.TimeoutError:
        raise HTTPException(504, f'Proses lebih dari {BATAS_WAKTU_S:.0f} detik dan dihentikan. Coba panjang FIR yang lebih kecil.')
    hasil['audio'] = {'token': simpan_cache(audio), 'tersedia': list(audio.keys())}
    return hasil


@app.get('/api/result/{token}/{jenis}')
def hasil_audio(token: str, jenis: str, unduh: bool = False):
    item = _cache.get(token)
    if not item or jenis not in item['audio']:
        raise HTTPException(404, 'Audio sudah kedaluwarsa. Jalankan proses lagi.')
    cara = 'attachment' if unduh else 'inline'
    return Response(item['audio'][jenis], media_type='audio/wav',
                    headers={'Content-Disposition': f'{cara}; filename="redam_{jenis}.wav"'})


@app.exception_handler(core.RedamError)
def redam_error(_, exc: core.RedamError):
    return JSONResponse(status_code=exc.status, content={'pesan': exc.pesan})


@app.exception_handler(HTTPException)
def http_error(_, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={'pesan': exc.detail})
