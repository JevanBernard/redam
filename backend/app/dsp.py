"""Fungsi DSP Redam. Diambil dari notebook PSD_Peredaman_Noise_Final.ipynb tanpa mengubah rumus."""
import warnings
import numpy as np
from scipy import signal

FS = 16000
EPS = 1e-20


# ---------- dasar ----------
def daya(x):
    return float(np.mean(x ** 2))


def snr_db(acuan, y):
    return float(10 * np.log10(daya(acuan) / (daya(y - acuan) + EPS)))


def campur(bersih, n, snr):
    k = np.sqrt(daya(bersih) / (daya(n) * 10 ** (snr / 10) + EPS))
    return bersih + k * n, k * n


def segsnr(acuan, y, L=512):
    M = len(acuan) // L
    a = acuan[:M * L].reshape(M, L)
    e = (y[:M * L] - acuan[:M * L]).reshape(M, L)
    v = 10 * np.log10((a ** 2).sum(1) / ((e ** 2).sum(1) + EPS) + EPS)
    aktif = (a ** 2).sum(1) > 1e-4 * (a ** 2).sum(1).max()
    return float(np.mean(np.clip(v[aktif], -10, 35)))


def psd(x):
    return signal.welch(x, FS, window='hann', nperseg=1024)


def daya_spektral(x):
    return np.abs(np.fft.rfft(x)) ** 2


# ---------- STOI (Taal dkk., 2011; disederhanakan dari pystoi, MIT License) ----------
def stoi(x, y, fs_sig=FS):
    FS_S, NF, NFFT, NB, FMIN, NSEG, BETA, DYN = 10000, 256, 512, 15, 150, 30, -15.0, 40
    E = np.finfo(float).eps

    def resample(v):
        g = np.gcd(FS_S, fs_sig); p, q = FS_S // g, fs_sig // g
        fc = 1.0 / (2 * max(p, q)); L = np.ceil((60 - 8) / (28.714 * fc / 10))
        t_ = np.arange(-L, L + 1)
        h = np.kaiser(2 * L + 1, 0.1102 * (60 - 8.7)) * 2 * p * fc * np.sinc(2 * fc * t_)
        return signal.resample_poly(v, p, q, window=h / np.sum(h))

    if fs_sig != FS_S:
        x, y = resample(x), resample(y)
    w = np.hanning(NF + 2)[1:-1]; hop = NF // 2
    idx = range(0, len(x) - NF, hop)
    xf = np.array([w * x[i:i + NF] for i in idx]); yf = np.array([w * y[i:i + NF] for i in idx])
    e = 20 * np.log10(np.linalg.norm(xf, axis=1) + E)
    m = (np.max(e) - DYN - e) < 0

    def ola(fr):
        out = np.zeros((len(fr) - 1) * hop + NF)
        for k, f_ in enumerate(fr):
            out[k * hop:k * hop + NF] += f_
        return out

    x, y = ola(xf[m]), ola(yf[m])
    X = np.array([np.fft.rfft(w * x[i:i + NF], n=NFFT) for i in range(0, len(x) - NF, hop)]).T
    Y = np.array([np.fft.rfft(w * y[i:i + NF], n=NFFT) for i in range(0, len(x) - NF, hop)]).T
    if X.ndim < 2 or X.shape[1] < NSEG:
        return None
    f_ = np.linspace(0, FS_S, NFFT + 1)[:NFFT // 2 + 1]; k = np.arange(NB, dtype=float)
    obm = np.zeros((NB, len(f_)))
    for i in range(NB):
        lo_ = np.argmin((f_ - FMIN * 2 ** ((2 * k[i] - 1) / 6)) ** 2)
        hi_ = np.argmin((f_ - FMIN * 2 ** ((2 * k[i] + 1) / 6)) ** 2)
        obm[i, lo_:hi_] = 1
    xt = np.sqrt(obm @ np.abs(X) ** 2); yt = np.sqrt(obm @ np.abs(Y) ** 2)
    xs = np.array([xt[:, j - NSEG:j] for j in range(NSEG, xt.shape[1] + 1)])
    ys = np.array([yt[:, j - NSEG:j] for j in range(NSEG, xt.shape[1] + 1)])
    ys = ys * np.linalg.norm(xs, axis=2, keepdims=True) / (np.linalg.norm(ys, axis=2, keepdims=True) + E)
    ys = np.minimum(ys, xs * (1 + 10 ** (-BETA / 20)))
    ys = ys - ys.mean(axis=2, keepdims=True); xs = xs - xs.mean(axis=2, keepdims=True)
    ys /= np.linalg.norm(ys, axis=2, keepdims=True) + E
    xs /= np.linalg.norm(xs, axis=2, keepdims=True) + E
    return float(np.sum(ys * xs) / (xs.shape[0] * xs.shape[1]))


# ---------- penentuan jenis dan cutoff (SNR ideal) ----------
def cari_filter(P_s, P_n, frek):
    cs = np.concatenate([[0], np.cumsum(P_s)]); cn = np.concatenate([[0], np.cumsum(P_n)])
    Ts, Tn = cs[-1], cn[-1]
    idx = lambda fq: np.searchsorted(frek, fq)

    def snr_pita(lo, hi):
        i, j = idx(lo), idx(hi)
        return float(10 * np.log10(Ts / ((Ts - (cs[j] - cs[i])) + (cn[j] - cn[i]) + EPS)))

    kandidat = {
        'lowpass': [(0, hi) for hi in np.arange(500, 7901, 50)],
        'highpass': [(lo, FS / 2 + 1) for lo in np.arange(20, 1501, 10)],
        'bandpass': [(lo, hi) for lo in np.arange(20, 1001, 20) for hi in np.arange(1000, 7901, 100)],
    }
    hasil = {}
    for jenis, daftar in kandidat.items():
        nilai = [snr_pita(lo, hi) for lo, hi in daftar]
        k = int(np.argmax(nilai))
        hasil[jenis] = {'lo': float(daftar[k][0]), 'hi': float(daftar[k][1]), 'snr_ideal': nilai[k],
                        'kurva': (daftar, nilai)}
    terbaik = max(hasil, key=lambda j: hasil[j]['snr_ideal'])
    return terbaik, hasil, float(10 * np.log10(Ts / (Tn + EPS)))


def cutoff_dari(jenis, lo, hi):
    if jenis == 'lowpass':
        return [float(hi)]
    if jenis == 'highpass':
        return [float(lo)]
    return [float(lo), float(min(hi, FS / 2 - 50))]


# ---------- perancangan ----------
def panjang_fir(jenis, cutoff):
    acuan = min(cutoff)
    df = float(np.clip(0.25 * acuan, 20, 300))
    return min(int(np.ceil(3.3 * FS / df)) | 1, 4001)


def _wn(jenis, cutoff):
    return cutoff[0] if jenis in ('lowpass', 'highpass') else list(cutoff)


def fir_window(jenis, cutoff, window='hamming', N=None):
    N = int(N or panjang_fir(jenis, cutoff)) | 1
    h = signal.firwin(N, _wn(jenis, cutoff), pass_zero=(jenis == 'lowpass'), window=window, fs=FS)
    return {'keluarga': 'fir', 'h': h}


def iir(jenis, cutoff, tipe='butter', orde=4, penerapan='kausal_kompensasi', Ps_ref=None):
    wn = _wn(jenis, cutoff)
    if tipe == 'butter':
        sos = signal.butter(orde, wn, btype=jenis, fs=FS, output='sos')
    elif tipe == 'cheby1':
        sos = signal.cheby1(orde, 1, wn, btype=jenis, fs=FS, output='sos')
    elif tipe == 'cheby2':
        sos = signal.cheby2(orde, 40, wn, btype=jenis, fs=FS, output='sos')
    else:
        sos = signal.ellip(orde, 1, 40, wn, btype=jenis, fs=FS, output='sos')
    D = delay_iir(sos, Ps_ref) if penerapan == 'kausal_kompensasi' else 0
    return {'keluarga': 'iir', 'sos': sos, 'zp': penerapan == 'zero_phase', 'D': max(D, 0)}


def delay_iir(sos, Ps_ref=None):
    f_w = np.linspace(0, FS / 2, 513)
    w_ = f_w[1:]
    b, a = signal.sos2tf(sos)
    with warnings.catch_warnings():
        warnings.simplefilter('ignore')
        _, gd = signal.group_delay((b, a), w=w_, fs=FS)
    _, H = signal.sosfreqz(sos, worN=w_, fs=FS)
    bobot = (Ps_ref[1:] if Ps_ref is not None else np.ones_like(w_)) * np.abs(H) ** 2
    gd = np.nan_to_num(gd)
    return int(round(np.sum(gd * bobot) / (np.sum(bobot) + EPS)))


def fir_optimal(P_s, P_n, frek, N=2049):
    G = P_s / (P_s + P_n + EPS)
    h = signal.firwin2(int(N) | 1, frek, G, window='hamming', fs=FS)
    return {'keluarga': 'fir_optimal', 'h': h, 'G': G, 'frek': frek}


def stabil(fl):
    if fl['keluarga'] != 'iir':
        return True
    return bool(np.all(np.abs(signal.sos2zpk(fl['sos'])[1]) < 1))


def terapkan(fl, x):
    if fl['keluarga'] != 'iir':
        h = fl['h']; D = (len(h) - 1) // 2
        return signal.fftconvolve(x, h)[D:D + len(x)]
    if fl['zp']:
        return signal.sosfiltfilt(fl['sos'], x)
    D = fl.get('D', 0)
    return signal.sosfilt(fl['sos'], np.concatenate([x, np.zeros(D)]))[D:]


# ---------- informasi filter ----------
def respons(fl, n=400):
    f = np.geomspace(20, FS / 2 - 1, n)
    if fl['keluarga'] != 'iir':
        _, H = signal.freqz(fl['h'], worN=f, fs=FS)
        mag = np.abs(H)
        gd = np.full(n, (len(fl['h']) - 1) / 2 / FS * 1000)
    else:
        _, H = signal.sosfreqz(fl['sos'], worN=f, fs=FS)
        mag = np.abs(H) ** (2 if fl['zp'] else 1)
        b, a = signal.sos2tf(fl['sos'])
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            _, g = signal.group_delay((b, a), w=f, fs=FS)
        gd = np.zeros(n) if fl['zp'] else np.nan_to_num(g) / FS * 1000
    return f, 20 * np.log10(mag + 1e-12), gd


def pole_zero(fl):
    if fl['keluarga'] != 'iir':
        return None
    z, p, _ = signal.sos2zpk(fl['sos'])
    return {'zeros': [[float(c.real), float(c.imag)] for c in z], 'poles': [[float(c.real), float(c.imag)] for c in p],
            'pole_maks': float(np.max(np.abs(p))) if len(p) else 0.0}


def beban(fl):
    if fl['keluarga'] != 'iir':
        N = len(fl['h'])
        return {'struktur': 'FIR', 'koefisien': N, 'perkalian_per_sampel': N,
                'latensi_ms': round((N - 1) / 2 / FS * 1000, 2), 'real_time': True}
    K = fl['sos'].shape[0]
    if fl['zp']:
        return {'struktur': 'IIR zero-phase', 'koefisien': 5 * K, 'perkalian_per_sampel': 10 * K,
                'latensi_ms': None, 'real_time': False}
    return {'struktur': 'IIR kausal', 'koefisien': 5 * K, 'perkalian_per_sampel': 5 * K,
            'latensi_ms': round(fl.get('D', 0) / FS * 1000, 2), 'real_time': True}


# ---------- estimasi untuk rekaman berisik ----------
def estimasi_noisy(x):
    fd, _, Z = signal.stft(x, FS, window='hann', nperseg=1024, noverlap=768)
    P = np.abs(Z) ** 2
    energi = P.sum(axis=0)
    sunyi = energi <= np.percentile(energi, 10)
    P_noise = P[:, sunyi].mean(axis=1)
    P_suara = np.maximum(P.mean(axis=1) - P_noise, EPS)
    return fd, P_suara, P_noise


def perkiraan_snr(G, P_suara, P_noise):
    return float(10 * np.log10(P_suara.sum() / (((1 - G) ** 2 * P_suara).sum() + (G ** 2 * P_noise).sum() + EPS)))


# ---------- data visual ----------
def spektrum_db(x):
    f, P = psd(x)
    return f, 10 * np.log10(P + 1e-14)


def spektrogram_u8(x, n_t=220, n_f=128, vmin=-110.0, vmax=-30.0):
    f, t, S = signal.spectrogram(x, FS, window='hann', nperseg=512, noverlap=384)
    S = 10 * np.log10(S + 1e-14)
    # ringkas sumbu waktu dan frekuensi
    ti = np.linspace(0, S.shape[1] - 1, n_t).astype(int)
    fi = np.linspace(0, S.shape[0] - 1, n_f).astype(int)
    S = S[np.ix_(fi, ti)]
    q = np.clip((S - vmin) / (vmax - vmin), 0, 1) * 255
    return q.astype(np.uint8), float(t[-1])


def amplop(x, n=600):
    L = len(x) // n
    seg = x[:L * n].reshape(n, L)
    return seg.min(axis=1), seg.max(axis=1)
