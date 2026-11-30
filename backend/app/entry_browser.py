"""Titik masuk untuk Pyodide (browser). Dipanggil dari frontend/public/redam-worker.js.

Tidak ada FastAPI, pydantic, atau soundfile di sini: hanya core.py dan dsp.py, kode yang sama dengan backend.
Data lewat JSON dan base64 supaya tidak bergantung pada konversi tipe antara JavaScript dan Python.
"""
import base64
import json

from . import core

_sumber = None


class SumberBrowser(core.Sumber):
    def __init__(self, items, bentuk):
        super().__init__(items, bentuk, maks_cache=24)
        self.mentah = {}

    def muat(self, item_id):
        data = self.mentah.get(item_id)
        if data is None:
            raise core.RedamError(f'Data "{item_id}" belum dimuat ke mesin.', 500)
        return core.baca_wav_bytes(data)


def siapkan(meta_json: str, bentuk_json: str):
    """Dipanggil sekali setelah mesin siap: daftar data + bentuk spektrum suara rata-rata subset."""
    global _sumber
    meta = json.loads(meta_json)
    bentuk = json.loads(bentuk_json) if bentuk_json else None
    _sumber = SumberBrowser(meta['items'], bentuk)
    return len(_sumber.items)


def daftarkan(item_id: str, wav_b64: str):
    _sumber.mentah[item_id] = base64.b64decode(wav_b64)


def _jawab(fn):
    try:
        return json.dumps({'ok': True, **fn()})
    except core.RedamError as e:
        return json.dumps({'ok': False, 'status': e.status, 'pesan': e.pesan})
    except Exception as e:  # kesalahan tak terduga: tetap kembalikan JSON agar UI bisa menampilkan pesan
        return json.dumps({'ok': False, 'status': 500, 'pesan': f'Terjadi kesalahan di mesin: {e}'})


def jalankan_auto(masukan_json: str) -> str:
    return _jawab(lambda: {'hasil': core.auto(json.loads(masukan_json), _sumber)})


def jalankan_proses(req_json: str) -> str:
    def kerja():
        hasil, audio = core.proses(json.loads(req_json), _sumber)
        return {'hasil': hasil, 'audio_b64': {k: base64.b64encode(v).decode() for k, v in audio.items()}}
    return _jawab(kerja)
