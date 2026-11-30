"""Kecocokan angka web app dengan notebook laporan (PRD: selisih SNR <= 0,05 dB).

Untuk tiga skenario laporan (S1 noise-100, S2 noise-126, S3 noise-102, suara clean-1, SNR 5 dB),
hasil endpoint /api/auto dan /api/process dibandingkan dengan fungsi notebook asli (tests/notebook_ref.py)
yang dijalankan pada sinyal yang sama.
"""
import numpy as np
import pytest
from fastapi.testclient import TestClient

from app import dsp
from app.main import ITEMS, app, sinyal
from tests import notebook_ref as nb

c = TestClient(app)
TOL = 0.05
SKENARIO = {'S1': 'noise-100', 'S2': 'noise-126', 'S3': 'noise-102'}
CLEAN = 'clean-1'

pytestmark = pytest.mark.skipif(not all(i in ITEMS for i in [CLEAN, *SKENARIO.values()]),
                                reason='data skenario laporan belum tersedia di backend/data/redam_data')


def siapkan(noise_id, snr=5):
    x = sinyal(CLEAN)
    n = sinyal(noise_id)
    L = min(len(x), len(n))
    x, n = x[:L], n[:L]
    y, n_s = nb.campur(x, n, snr)
    return x, n_s, y


def proses(noise_id, spec, snr=5):
    r = c.post('/api/process', json={'mode': 'dataset', 'clean_id': CLEAN, 'noise_id': noise_id, 'snr_db': snr,
                                      'filter': spec})
    assert r.status_code == 200, r.text
    return r.json()


@pytest.mark.parametrize('s', SKENARIO)
def test_auto_sama_dengan_cari_filter(s):
    x, n_s, _ = siapkan(SKENARIO[s])
    fr = np.fft.rfftfreq(len(x), 1 / nb.FS)
    jenis, hasil, snr_in = nb.cari_filter(nb.daya_spektral(x), nb.daya_spektral(n_s), fr)
    a = c.post('/api/auto', json={'mode': 'dataset', 'clean_id': CLEAN, 'noise_id': SKENARIO[s], 'snr_db': 5}).json()
    assert a['jenis'] == jenis
    assert abs(a['snr_ideal'] - hasil[jenis]['snr_ideal']) <= TOL
    assert abs(a['snr_masukan'] - snr_in) <= TOL
    assert a['cutoff_hz'] == pytest.approx(np.atleast_1d(nb.batas(jenis, hasil[jenis]['lo'], hasil[jenis]['hi'])).tolist())


@pytest.mark.parametrize('s', SKENARIO)
def test_snr_filter_sama_dengan_notebook(s):
    """FIR awal (Hamming), IIR awal (Butterworth 4 tanpa kompensasi), IIR kompensasi, IIR zero-phase."""
    x, n_s, y = siapkan(SKENARIO[s])
    fr = np.fft.rfftfreq(len(x), 1 / nb.FS)
    jenis, hasil, _ = nb.cari_filter(nb.daya_spektral(x), nb.daya_spektral(n_s), fr)
    lo, hi = hasil[jenis]['lo'], hasil[jenis]['hi']
    cut = np.atleast_1d(nb.batas(jenis, lo, hi)).tolist()
    delay = nb.buat_delay_iir(x)

    kasus = [
        (nb.fir_window(jenis, lo, hi), {'keluarga': 'fir', 'window': 'hamming'}),
        (nb.fir_window(jenis, lo, hi, 'blackman', 1001), {'keluarga': 'fir', 'window': 'blackman', 'N': 1001}),
        (nb.iir(jenis, lo, hi), {'keluarga': 'iir', 'tipe': 'butter', 'orde': 4, 'penerapan': 'kausal'}),
        (nb.iir(jenis, lo, hi, 'butter', 2, kompensasi=True, delay_iir=delay),
         {'keluarga': 'iir', 'tipe': 'butter', 'orde': 2, 'penerapan': 'kausal_kompensasi'}),
        (nb.iir(jenis, lo, hi, 'ellip', 4, zp=True), {'keluarga': 'iir', 'tipe': 'ellip', 'orde': 4, 'penerapan': 'zero_phase'}),
    ]
    for fl_nb, spec in kasus:
        d = proses(SKENARIO[s], {'jenis': jenis, 'cutoff_hz': cut, **spec})
        yy = nb.terapkan(fl_nb, y)
        acuan = nb.snr_db(x, yy)
        assert abs(d['metrik']['snr_a'] - acuan) <= TOL, (spec, d['metrik']['snr_a'], acuan)
        assert abs(d['metrik']['snr_masukan'] - 5) <= TOL
        assert abs(d['metrik']['segsnr_keluaran'] - nb.segsnr(x, yy)) <= TOL
        stoi_nb = nb._stoi_lokal(x, yy, nb.FS)
        if not np.isnan(stoi_nb):
            assert abs(d['metrik']['stoi_keluaran'] - stoi_nb) <= 0.002
        xf = nb.terapkan(fl_nb, x)
        assert abs(d['metrik']['distorsi'] - nb.snr_db(x, xf)) <= TOL
        assert abs(d['metrik']['snr_b'] - nb.snr_db(xf, yy)) <= TOL


def test_fir_optimal_sama_dengan_notebook_untuk_spektrum_yang_sama():
    """Rumus FIR respons optimal identik bila spektrum suara acuannya sama."""
    x, n_s, y = siapkan(SKENARIO['S3'])
    f_w, Ps = nb.psd(x)
    _, Pn = nb.psd(n_s)
    for N in (257, 2049):
        h_nb = nb.fir_optimal(Ps, Pn, f_w, N)['h']
        h_app = dsp.fir_optimal(Ps, Pn, f_w, N)['h']
        assert np.allclose(h_nb, h_app, atol=1e-12)
        assert abs(nb.snr_db(x, nb.terapkan({'tipe': 'fir', 'h': h_nb}, y))
                   - dsp.snr_db(x, dsp.terapkan({'keluarga': 'fir_optimal', 'h': h_app}, y))) <= 1e-6


def test_fir_optimal_memilih_N_terbaik():
    d = proses(SKENARIO['S3'], {'keluarga': 'fir_optimal'})
    assert 'terbaik dari' in d['filter']['deskripsi']
    assert d['filter']['koefisien'] in (257, 513, 1025, 2049)


def test_waktu_proses_di_bawah_3_detik():
    """PRD: satu permintaan filter selesai <= 3 detik (diukur pada kasus terberat: FIR N = 8001)."""
    d = proses(SKENARIO['S1'], {'keluarga': 'fir', 'jenis': 'highpass', 'cutoff_hz': [120], 'window': 'blackman', 'N': 8001})
    assert d['waktu_proses_ms'] < 3000
