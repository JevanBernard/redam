import os

# Test memanggil API puluhan kali dalam satu menit; rate limit produksi (30/menit) tidak berlaku di sini.
os.environ.setdefault('REDAM_RATE', '10000')
