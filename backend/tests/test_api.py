import numpy as np
from fastapi.testclient import TestClient
from app import dsp
from app.main import app, ITEMS

c = TestClient(app)


def ids(k):
    return [i for i, m in ITEMS.items() if m['kelompok'] == k]


def test_campur_tepat_snr():
    rng = np.random.default_rng(0)
    x, n = rng.standard_normal(16000), rng.standard_normal(16000)
    y, _ = dsp.campur(x, n, 5)
    assert abs(dsp.snr_db(x, y) - 5) < 1e-9


def test_fir_simetris_iir_stabil():
    h = dsp.fir_window('highpass', [80], 'blackman', 1321)['h']
    assert np.allclose(h, h[::-1])
    assert dsp.stabil(dsp.iir('lowpass', [1680], 'butter', 2))


def test_data_dan_audio():
    r = c.get('/api/data?kelompok=noise')
    assert r.status_code == 200 and len(r.json()['items']) > 0
    i = r.json()['items'][0]['id']
    assert c.get(f'/api/data/{i}/audio').headers['content-type'] == 'audio/wav'


def test_auto_dan_proses_semua_keluarga():
    body = {'mode': 'dataset', 'clean_id': ids('clean')[0], 'noise_id': 'noise-100', 'snr_db': 5}
    a = c.post('/api/auto', json=body).json()
    assert a['jenis'] in ('lowpass', 'highpass', 'bandpass')
    for spec in [a['rekomendasi']['fir'], a['rekomendasi']['iir'], a['rekomendasi']['fir_optimal'],
                 {**a['rekomendasi']['iir'], 'penerapan': 'zero_phase', 'tipe': 'ellip', 'orde': 6}]:
        r = c.post('/api/process', json={**body, 'filter': spec})
        assert r.status_code == 200, r.text
        d = r.json()
        assert abs(d['metrik']['snr_masukan'] - 5) < 0.01
        tok = d['audio']['token']
        assert c.get(f'/api/result/{tok}/hasil').status_code == 200


def test_mode_noisy():
    nid = ids('noisy')[0]
    a = c.post('/api/auto', json={'mode': 'noisy', 'noisy_id': nid}).json()
    r = c.post('/api/process', json={'mode': 'noisy', 'noisy_id': nid, 'filter': a['rekomendasi']['fir_optimal']})
    assert r.status_code == 200 and 'snr_perkiraan_keluaran' in r.json()['metrik']


def test_validasi_pesan():
    body = {'mode': 'dataset', 'clean_id': ids('clean')[0], 'noise_id': 'noise-100', 'snr_db': 5,
            'filter': {'keluarga': 'fir', 'jenis': 'bandpass', 'cutoff_hz': [3000, 1000]}}
    r = c.post('/api/process', json=body)
    assert r.status_code == 422 and 'Batas bawah' in r.json()['pesan']
