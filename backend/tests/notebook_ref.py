"""Salinan apa adanya fungsi dari PSD_Peredaman_Noise_Final.ipynb, dipakai sebagai acuan unit test.

Jangan diubah. Jika notebook berubah, salin ulang fungsi yang bersangkutan dari sel aslinya.
Sumber sel: 2 (_stoi_lokal), 8 (daya, snr_db, campur), 14 (daya_spektral), 16 (cari_filter),
20 (batas, panjang_fir, fir_window, psd, delay_iir, iir, terapkan, stabil), 28 (fir_optimal), 38 (segsnr).
"""
import warnings

import numpy as np
from scipy import signal

FS = 16000
ORDE_IIR = 4


def _stoi_lokal(x, y, fs_sig):
    FS_S, NF, NFFT, NB, FMIN, NSEG, BETA, DYN = 10000, 256, 512, 15, 150, 30, -15.0, 40
    EPS = np.finfo(float).eps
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
    e = 20 * np.log10(np.linalg.norm(xf, axis=1) + EPS)
    m = (np.max(e) - DYN - e) < 0
    def ola(fr):
        out = np.zeros((len(fr) - 1) * hop + NF)
        for k, f_ in enumerate(fr): out[k * hop:k * hop + NF] += f_
        return out
    x, y = ola(xf[m]), ola(yf[m])
    X = np.array([np.fft.rfft(w * x[i:i + NF], n=NFFT) for i in range(0, len(x) - NF, hop)]).T
    Y = np.array([np.fft.rfft(w * y[i:i + NF], n=NFFT) for i in range(0, len(x) - NF, hop)]).T
    if X.shape[1] < NSEG:
        return np.nan
    f_ = np.linspace(0, FS_S, NFFT + 1)[:NFFT // 2 + 1]; k = np.arange(NB, dtype=float)
    obm = np.zeros((NB, len(f_)))
    for i in range(NB):
        lo_ = np.argmin((f_ - FMIN * 2 ** ((2 * k[i] - 1) / 6)) ** 2)
        hi_ = np.argmin((f_ - FMIN * 2 ** ((2 * k[i] + 1) / 6)) ** 2)
        obm[i, lo_:hi_] = 1
    xt = np.sqrt(obm @ np.abs(X) ** 2); yt = np.sqrt(obm @ np.abs(Y) ** 2)
    xs = np.array([xt[:, j - NSEG:j] for j in range(NSEG, xt.shape[1] + 1)])
    ys = np.array([yt[:, j - NSEG:j] for j in range(NSEG, xt.shape[1] + 1)])
    ys = ys * np.linalg.norm(xs, axis=2, keepdims=True) / (np.linalg.norm(ys, axis=2, keepdims=True) + EPS)
    ys = np.minimum(ys, xs * (1 + 10 ** (-BETA / 20)))
    ys = ys - ys.mean(axis=2, keepdims=True); xs = xs - xs.mean(axis=2, keepdims=True)
    ys /= np.linalg.norm(ys, axis=2, keepdims=True) + EPS; xs /= np.linalg.norm(xs, axis=2, keepdims=True) + EPS
    return float(np.sum(ys * xs) / (xs.shape[0] * xs.shape[1]))


def daya(x):
    return np.mean(x ** 2)

def snr_db(acuan, y):
    return 10 * np.log10(daya(acuan) / daya(y - acuan))

def campur(bersih, n, snr):
    k = np.sqrt(daya(bersih) / (daya(n) * 10 ** (snr / 10)))
    return bersih + k * n, k * n

def daya_spektral(x):
    return np.abs(np.fft.rfft(x)) ** 2


def cari_filter(P_s, P_n, frek):
    cs = np.concatenate([[0], np.cumsum(P_s)]); cn = np.concatenate([[0], np.cumsum(P_n)])
    Ts, Tn = cs[-1], cn[-1]
    idx = lambda fq: np.searchsorted(frek, fq)
    def snr_pita(lo, hi):
        i, j = idx(lo), idx(hi)
        s_lolos, n_lolos = cs[j] - cs[i], cn[j] - cn[i]
        return 10 * np.log10(Ts / ((Ts - s_lolos) + n_lolos))
    kandidat = {
        'lowpass':  [(0, hi) for hi in np.arange(500, 7901, 50)],
        'highpass': [(lo, FS/2 + 1) for lo in np.arange(20, 1501, 10)],
        'bandpass': [(lo, hi) for lo in np.arange(20, 1001, 20) for hi in np.arange(1000, 7901, 100)],
    }
    hasil = {}
    for jenis, daftar in kandidat.items():
        nilai = [snr_pita(lo, hi) for lo, hi in daftar]
        k = int(np.argmax(nilai))
        hasil[jenis] = {'lo': daftar[k][0], 'hi': daftar[k][1], 'snr_ideal': nilai[k], 'kurva': (daftar, nilai)}
    terbaik = max(hasil, key=lambda j: hasil[j]['snr_ideal'])
    return terbaik, hasil, 10 * np.log10(Ts / Tn)


def batas(jenis, lo, hi):
    lo, hi = float(lo), float(min(hi, FS / 2 - 50))
    return hi if jenis == 'lowpass' else lo if jenis == 'highpass' else [lo, hi]

def panjang_fir(jenis, lo, hi):
    acuan = hi if jenis == 'lowpass' else lo
    df = float(np.clip(0.25 * acuan, 20, 300))
    return min(int(np.ceil(3.3 * FS / df)) | 1, 4001), df

def fir_window(jenis, lo, hi, window='hamming', N=None):
    N = N or panjang_fir(jenis, lo, hi)[0]
    h = signal.firwin(N, batas(jenis, lo, hi), pass_zero=(jenis == 'lowpass'), window=window, fs=FS)
    return {'tipe': 'fir', 'h': h, 'info': f'{window if isinstance(window, str) else window[0]}, N={N}'}

def psd(x):
    return signal.welch(x, FS, window='hann', nperseg=1024)


def buat_delay_iir(x_bersih):
    """Di notebook, delay_iir memakai variabel global f_w, Ps_w = psd(x_bersih)."""
    f_w, Ps_w = psd(x_bersih)
    def delay_iir(sos):
        b, a = signal.sos2tf(sos)
        with warnings.catch_warnings():
            warnings.simplefilter('ignore')
            w, gd = signal.group_delay((b, a), w=f_w[1:], fs=FS)
        _, H = signal.sosfreqz(sos, worN=f_w[1:], fs=FS)
        bobot = Ps_w[1:] * np.abs(H) ** 2
        return int(round(np.sum(gd * bobot) / np.sum(bobot)))
    return delay_iir


def iir(jenis, lo, hi, desain='butter', orde=ORDE_IIR, zp=False, kompensasi=False, delay_iir=None):
    wn = batas(jenis, lo, hi)
    if desain == 'butter':  sos = signal.butter(orde, wn, btype=jenis, fs=FS, output='sos')
    elif desain == 'cheby1': sos = signal.cheby1(orde, 1, wn, btype=jenis, fs=FS, output='sos')
    elif desain == 'cheby2': sos = signal.cheby2(orde, 40, wn, btype=jenis, fs=FS, output='sos')
    else:                    sos = signal.ellip(orde, 1, 40, wn, btype=jenis, fs=FS, output='sos')
    D = delay_iir(sos) if (kompensasi and not zp) else 0
    return {'tipe': 'iir', 'sos': sos, 'zp': zp, 'D': max(D, 0), 'info': f'{desain} orde {orde}' + (f', delay {D} sampel' if D else '')}

def terapkan(fl, x):
    if fl['tipe'] == 'fir':
        h = fl['h']; D = (len(h) - 1) // 2
        return signal.fftconvolve(x, h)[D:D + len(x)]
    if fl['zp']:
        return signal.sosfiltfilt(fl['sos'], x)
    D = fl.get('D', 0)
    return signal.sosfilt(fl['sos'], np.concatenate([x, np.zeros(D)]))[D:]

def stabil(fl):
    return fl['tipe'] == 'fir' or bool(np.all(np.abs(signal.sos2zpk(fl['sos'])[1]) < 1))


def fir_optimal(P_s, P_n, frek, N):
    G = P_s / (P_s + P_n + 1e-20)
    h = signal.firwin2(N, frek, G, window='hamming', fs=FS)
    return {'tipe': 'fir', 'h': h, 'G': G, 'frek': frek, 'info': f'frequency sampling, N={N}'}


def segsnr(acuan, y, L=512):
    M = len(acuan) // L
    a = acuan[:M * L].reshape(M, L); e = (y[:M * L] - acuan[:M * L]).reshape(M, L)
    v = 10 * np.log10((a ** 2).sum(1) / ((e ** 2).sum(1) + 1e-20) + 1e-20)
    aktif = (a ** 2).sum(1) > 1e-4 * (a ** 2).sum(1).max()
    return float(np.mean(np.clip(v[aktif], -10, 35)))
