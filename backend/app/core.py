"""Logika inti Redam, tanpa FastAPI, pydantic, maupun soundfile.

Modul ini dipakai di dua tempat dengan kode yang sama persis:
  - backend FastAPI (app/main.py), dan
  - browser lewat Pyodide (app/entry_browser.py), sehingga angka di keduanya identik.

Semua masukan berupa dict biasa; kesalahan pengguna dilempar sebagai RedamError dengan pesan Bahasa Indonesia.
"""
import io
import time
from collections import OrderedDict

import numpy as np
from scipy.io import wavfile

from . import dsp

N_FIR_OPTIMAL = (257, 513, 1025, 2049)   # kandidat panjang FIR respons optimal (notebook bagian 7.3)
WINDOW = ('boxcar', 'hann', 'hamming', 'blackman')
TIPE_IIR = ('butter', 'cheby1', 'cheby2', 'ellip')
PENERAPAN = ('kausal', 'kausal_kompensasi', 'zero_phase')
JENIS = ('lowpass', 'highpass', 'bandpass')
NAMA_TIPE = {'butter': 'Butterworth', 'cheby1': 'Chebyshev I', 'cheby2': 'Chebyshev II', 'ellip': 'Elliptic'}


class RedamError(Exception):
    """Kesalahan yang disebabkan masukan pengguna; pesannya aman ditampilkan apa adanya."""

    def __init__(self, pesan: str, status: int = 422):
        super().__init__(pesan)
        self.pesan = pesan
        self.status = status


# ---------------- WAV ----------------
def baca_wav_bytes(data: bytes) -> np.ndarray:
    """WAV (PCM 16-bit atau float) -> float64 mono. Pembagian 32768 sama dengan soundfile."""
    _, x = wavfile.read(io.BytesIO(data))
    if x.dtype == np.int16:
        x = x.astype(np.float64) / 32768.0
    elif x.dtype == np.int32:
        x = x.astype(np.float64) / 2147483648.0
    else:
        x = x.astype(np.float64)
    return x.mean(axis=1) if x.ndim > 1 else x


def wav_bytes(x: np.ndarray, skala: float) -> bytes:
    buf = io.BytesIO()
    wavfile.write(buf, dsp.FS, np.round(np.clip(x * skala, -1, 1) * 32767).astype(np.int16))
    return buf.getvalue()


# ---------------- sumber data ----------------
class Sumber:
    """Akses ke data subset. Turunan cukup mengisi `muat(item_id)` yang mengembalikan sinyal float64 mono."""

    def __init__(self, items, bentuk=None, maks_cache=48):
        self.items = {m['id']: m for m in items}
        self._bentuk = None if bentuk is None else np.asarray(bentuk, dtype=float)
        self._cache: "OrderedDict[str, np.ndarray]" = OrderedDict()
        self._maks = maks_cache
        self._auto: "OrderedDict[tuple, dict]" = OrderedDict()

    def muat(self, item_id: str) -> np.ndarray:  # pragma: no cover
        raise NotImplementedError

    def sinyal(self, item_id: str) -> np.ndarray:
        if item_id not in self.items:
            raise RedamError(f'Data "{item_id}" tidak ditemukan.', 404)
        if item_id in self._cache:
            self._cache.move_to_end(item_id)
            return self._cache[item_id]
        x = self.muat(item_id)
        self._cache[item_id] = x
        while len(self._cache) > self._maks:
            self._cache.popitem(last=False)
        return x

    def bentuk_suara_rata(self):
        """Bentuk spektrum suara rata-rata (dinormalisasi daya) dari seluruh suara bersih subset."""
        if self._bentuk is None:
            self._bentuk = hitung_bentuk(self)
        return self._bentuk


def hitung_bentuk(sumber: Sumber):
    ids = [i for i, m in sumber.items.items() if m['kelompok'] == 'clean']
    if not ids:
        return None
    acc = None
    for i in ids:
        x = sumber.muat(i)                       # langsung dari sumber, tidak memenuhi cache
        p = dsp.psd(x)[1] / (dsp.daya(x) + dsp.EPS)
        acc = p if acc is None else acc + p
    return acc / len(ids)


# ---------------- validasi masukan ----------------
def _pilih(nilai, boleh, nama):
    if nilai not in boleh:
        raise RedamError(f'{nama} tidak dikenal: "{nilai}".')
    return nilai


def normalisasi_masukan(m: dict) -> dict:
    mode = _pilih(m.get('mode', 'dataset'), ('dataset', 'noisy'), 'Mode')
    try:
        snr = float(m.get('snr_db', 5))
    except (TypeError, ValueError):
        raise RedamError('SNR campuran harus berupa angka.')
    if not 0 <= snr <= 20:
        raise RedamError('SNR campuran harus di antara 0 dan 20 dB.')
    return {'mode': mode, 'clean_id': m.get('clean_id'), 'noise_id': m.get('noise_id'),
            'noisy_id': m.get('noisy_id'), 'snr_db': snr}


def normalisasi_spec(s: dict) -> dict:
    keluarga = _pilih(s.get('keluarga'), ('fir', 'iir', 'fir_optimal'), 'Keluarga filter')
    jenis = s.get('jenis')
    if jenis is not None:
        _pilih(jenis, JENIS, 'Jenis filter')
    cutoff = s.get('cutoff_hz')
    if cutoff is not None:
        try:
            cutoff = [float(c) for c in cutoff]
        except (TypeError, ValueError):
            raise RedamError('Cutoff harus berupa angka.')
    N = s.get('N')
    if N is not None:
        N = int(N)
        if not 31 <= N <= 8001:
            raise RedamError('Panjang N filter harus di antara 31 dan 8.001.')
    orde = int(s.get('orde') or 4)
    if not 2 <= orde <= 8:
        raise RedamError('Orde IIR harus di antara 2 dan 8.')
    return {'keluarga': keluarga, 'jenis': jenis, 'cutoff_hz': cutoff, 'N': N, 'orde': orde,
            'window': _pilih(s.get('window') or 'hamming', WINDOW, 'Window'),
            'tipe': _pilih(s.get('tipe') or 'butter', TIPE_IIR, 'Tipe IIR'),
            'penerapan': _pilih(s.get('penerapan') or 'kausal_kompensasi', PENERAPAN, 'Cara penerapan')}


def validasi_cutoff(jenis, cutoff):
    if not jenis or not cutoff:
        raise RedamError('Jenis filter dan frekuensi cutoff wajib diisi.')
    butuh = 2 if jenis == 'bandpass' else 1
    if len(cutoff) != butuh:
        raise RedamError(f'Filter {jenis} membutuhkan {butuh} nilai cutoff.')
    if any(c <= 10 or c >= dsp.FS / 2 - 50 for c in cutoff):
        raise RedamError('Cutoff harus di antara 10 Hz dan 7.950 Hz.')
    if butuh == 2 and cutoff[0] >= cutoff[1] - 50:
        raise RedamError('Batas bawah band-pass harus lebih kecil dari batas atas (selisih minimal 50 Hz).')


# ---------------- penyiapan sinyal ----------------
def siapkan_masukan(m: dict, sumber: Sumber):
    if m['mode'] == 'dataset':
        if not m['clean_id'] or not m['noise_id']:
            raise RedamError('Pilih satu suara bersih dan satu noise terlebih dahulu.')
        for i, k in [(m['clean_id'], 'clean'), (m['noise_id'], 'noise')]:
            if i not in sumber.items or sumber.items[i]['kelompok'] != k:
                raise RedamError(f'Data "{i}" bukan bagian dari kelompok {k}.')
        x, n = sumber.sinyal(m['clean_id']), sumber.sinyal(m['noise_id'])
        L = min(len(x), len(n))
        x, n = x[:L], n[:L]
        y, n_s = dsp.campur(x, n, m['snr_db'])
        return {'bersih': x, 'noise': n_s, 'bernoise': y}
    i = m['noisy_id']
    if not i or i not in sumber.items or sumber.items[i]['kelompok'] != 'noisy':
        raise RedamError('Pilih satu rekaman berisik terlebih dahulu.')
    return {'bersih': None, 'noise': None, 'bernoise': sumber.sinyal(i)}


def spektrum_daya(sig, sumber: Sumber):
    """Spektrum suara dan noise untuk perancangan (grid Welch 513 titik).

    Ps  : spektrum suara untuk FIR respons optimal (bentuk rata-rata subset x daya rekaman ini, notebook 7.3)
    Pref: spektrum suara rekaman ini, untuk bobot delay IIR (notebook bagian 6 memakai PSD x_bersih)
    """
    if sig['bersih'] is not None:
        f, Pn = dsp.psd(sig['noise'])
        Pref = dsp.psd(sig['bersih'])[1]
        bentuk = sumber.bentuk_suara_rata()
        Ps = bentuk * dsp.daya(sig['bersih']) if bentuk is not None else Pref
        return f, Ps, Pn, Pref
    f, Ps, Pn = dsp.estimasi_noisy(sig['bernoise'])
    return f, Ps, Pn, Ps


def _cut_txt(c):
    return '–'.join(str(int(v)) for v in c)


def bangun_filter(spec: dict, sig, sumber: Sumber):
    f_w, Ps, Pn, Pref = spektrum_daya(sig, sumber)
    if spec['keluarga'] == 'fir_optimal':
        if spec['N']:
            fl = dsp.fir_optimal(Ps, Pn, f_w, spec['N'])
            return fl, f'FIR respons optimal (frequency sampling), N={len(fl["h"])}'
        if sig['bersih'] is None:                 # tanpa acuan bersih: N tetap seperti demo notebook bagian 15
            return dsp.fir_optimal(Ps, Pn, f_w, 1025), 'FIR respons optimal (frequency sampling), N=1025'
        calon = [dsp.fir_optimal(Ps, Pn, f_w, n) for n in N_FIR_OPTIMAL]
        skor = [dsp.snr_db(sig['bersih'], dsp.terapkan(c, sig['bernoise'])) for c in calon]
        fl = calon[int(np.argmax(skor))]
        return fl, f'FIR respons optimal (frequency sampling), N={len(fl["h"])} terbaik dari {"/".join(map(str, N_FIR_OPTIMAL))}'
    validasi_cutoff(spec['jenis'], spec['cutoff_hz'])
    if spec['keluarga'] == 'fir':
        fl = dsp.fir_window(spec['jenis'], spec['cutoff_hz'], spec['window'], spec['N'])
        return fl, f'FIR {spec["jenis"]} {_cut_txt(spec["cutoff_hz"])} Hz, window {spec["window"]}, N={len(fl["h"])}'
    try:
        fl = dsp.iir(spec['jenis'], spec['cutoff_hz'], spec['tipe'], spec['orde'], spec['penerapan'], Ps_ref=Pref)
    except ValueError as e:
        raise RedamError(f'Filter IIR tidak dapat dirancang: {e}')
    if not dsp.stabil(fl):
        raise RedamError('Filter IIR tidak stabil (ada pole di luar lingkaran satuan). Turunkan orde atau ubah cutoff.')
    cara = {'kausal': 'kausal', 'kausal_kompensasi': f'kausal + kompensasi delay {fl["D"]} sampel', 'zero_phase': 'zero-phase'}[spec['penerapan']]
    return fl, f'IIR {NAMA_TIPE[spec["tipe"]]} orde {spec["orde"]} {spec["jenis"]} {_cut_txt(spec["cutoff_hz"])} Hz, {cara}'


def _r(a, nd=2):
    return [round(float(v), nd) for v in np.asarray(a)]


# ---------------- /api/auto ----------------
def auto(m: dict, sumber: Sumber) -> dict:
    m = normalisasi_masukan(m)
    sig = siapkan_masukan(m, sumber)                      # validasi id lebih dulu, pesan jelas bila salah
    kunci = (m['mode'], m['clean_id'], m['noise_id'], round(m['snr_db'], 2)) if m['mode'] == 'dataset' else (m['mode'], m['noisy_id'])
    if kunci in sumber._auto:
        return sumber._auto[kunci]
    if sig['bersih'] is not None:
        fr = np.fft.rfftfreq(len(sig['bersih']), 1 / dsp.FS)
        jenis, hasil, snr_in = dsp.cari_filter(dsp.daya_spektral(sig['bersih']), dsp.daya_spektral(sig['noise']), fr)
    else:
        fd, Psu, Pno = dsp.estimasi_noisy(sig['bernoise'])
        jenis, hasil, snr_in = dsp.cari_filter(Psu, Pno, fd)
    kurva = {}
    for j, key in [('lowpass', 1), ('highpass', 0)]:
        daftar_, nilai = hasil[j]['kurva']
        kurva[j] = [{'f': float(d[key]), 'snr': round(v, 2)} for d, v in zip(daftar_, nilai)]
    kandidat = {j: {'cutoff_hz': dsp.cutoff_dari(j, h['lo'], h['hi']), 'snr_ideal': round(h['snr_ideal'], 2)}
                for j, h in hasil.items()}
    cut = kandidat[jenis]['cutoff_hz']
    out = {
        'snr_masukan': round(snr_in, 2), 'jenis': jenis, 'cutoff_hz': cut,
        'snr_ideal': round(hasil[jenis]['snr_ideal'], 2), 'filter_membantu': bool(hasil[jenis]['snr_ideal'] > snr_in + 0.1),
        'kandidat': kandidat, 'kurva': kurva,
        'rekomendasi': {
            'fir': {'keluarga': 'fir', 'jenis': jenis, 'cutoff_hz': cut, 'window': 'blackman'},
            'iir': {'keluarga': 'iir', 'jenis': jenis, 'cutoff_hz': cut, 'tipe': 'butter', 'orde': 4, 'penerapan': 'kausal_kompensasi'},
            'fir_optimal': {'keluarga': 'fir_optimal', 'N': None},
        },
    }
    sumber._auto[kunci] = out
    while len(sumber._auto) > 256:
        sumber._auto.popitem(last=False)
    return out


# ---------------- /api/process ----------------
def proses(req: dict, sumber: Sumber):
    """Mengembalikan (hasil_dict, audio_dict). audio_dict berisi bytes WAV; token dibuat oleh pemanggil."""
    t0 = time.perf_counter()
    m = normalisasi_masukan(req)
    spec = normalisasi_spec(req.get('filter') or {})
    hitung_stoi = req.get('hitung_stoi', True)
    sig = siapkan_masukan(m, sumber)
    fl, deskripsi = bangun_filter(spec, sig, sumber)
    y_in = sig['bernoise']
    y_out = dsp.terapkan(fl, y_in)

    if sig['bersih'] is not None:
        x = sig['bersih']
        xf = dsp.terapkan(fl, x)
        snr_in = dsp.snr_db(x, y_in)
        snr_a = dsp.snr_db(x, y_out)
        metrik = {
            'snr_masukan': round(snr_in, 2), 'snr_a': round(snr_a, 2), 'delta_snr': round(snr_a - snr_in, 2),
            'snr_b': round(dsp.snr_db(xf, y_out), 2), 'distorsi': round(dsp.snr_db(x, xf), 2),
            'segsnr_masukan': round(dsp.segsnr(x, y_in), 2), 'segsnr_keluaran': round(dsp.segsnr(x, y_out), 2),
        }
        if hitung_stoi:
            s_in, s_out = dsp.stoi(x, y_in), dsp.stoi(x, y_out)
            metrik.update({'stoi_masukan': None if s_in is None else round(s_in, 3),
                           'stoi_keluaran': None if s_out is None else round(s_out, 3)})
    else:
        fd, Psu, Pno = dsp.estimasi_noisy(y_in)
        f_r, db, _ = dsp.respons(fl, 400)
        G = np.interp(fd, f_r, 10 ** (db / 20), left=10 ** (db[0] / 20), right=10 ** (db[-1] / 20))
        est_in = 10 * np.log10(Psu.sum() / (Pno.sum() + dsp.EPS))
        est_out = dsp.perkiraan_snr(G, Psu, Pno)
        metrik = {'snr_perkiraan_masukan': round(float(est_in), 2), 'snr_perkiraan_keluaran': round(est_out, 2),
                  'delta_snr_perkiraan': round(est_out - float(est_in), 2)}

    f_s, S_in = dsp.spektrum_db(y_in)
    _, S_out = dsp.spektrum_db(y_out)
    spektrum = {'f': _r(f_s, 1), 'bernoise': _r(S_in, 1), 'hasil': _r(S_out, 1)}
    if sig['bersih'] is not None:
        spektrum['bersih'] = _r(dsp.spektrum_db(sig['bersih'])[1], 1)
        spektrum['noise'] = _r(dsp.spektrum_db(sig['noise'])[1], 1)
    f_r, db, gd = dsp.respons(fl, 400)
    sg_in, dur = dsp.spektrogram_u8(y_in)
    sg_out, _ = dsp.spektrogram_u8(y_out)
    import base64
    gel = {}
    for k, v in [('bernoise', y_in), ('hasil', y_out), ('bersih', sig['bersih'])]:
        if v is not None:
            lo, hi = dsp.amplop(v)
            gel[k] = {'min': _r(lo, 3), 'max': _r(hi, 3)}
    grafik = {
        'spektrum': spektrum,
        'respons': {'f': _r(f_r, 1), 'db': _r(np.maximum(db, -140), 2), 'delay_ms': _r(gd, 3)},
        'pole_zero': dsp.pole_zero(fl),
        'gain_optimal': ({'f': _r(fl['frek'], 1), 'g': _r(fl['G'], 3)} if fl['keluarga'] == 'fir_optimal' else None),
        'spektrogram': {'n_f': int(sg_in.shape[0]), 'n_t': int(sg_in.shape[1]), 'durasi_s': round(dur, 2),
                        'fmax': dsp.FS / 2, 'vmin_db': -110, 'vmax_db': -30,
                        'bernoise': base64.b64encode(sg_in.tobytes()).decode(),
                        'hasil': base64.b64encode(sg_out.tobytes()).decode()},
        'gelombang': gel,
    }

    skala = 0.9 / (np.max(np.abs(y_in)) + 1e-12)
    audio = {'bernoise': wav_bytes(y_in, skala), 'hasil': wav_bytes(y_out, skala)}
    if sig['bersih'] is not None:
        audio['bersih'] = wav_bytes(sig['bersih'], skala)
    hasil = {
        'mode': m['mode'], 'filter': {'deskripsi': deskripsi, 'stabil': dsp.stabil(fl), **dsp.beban(fl)},
        'metrik': metrik, 'grafik': grafik,
        'waktu_proses_ms': round((time.perf_counter() - t0) * 1000, 1),
    }
    return hasil, audio
