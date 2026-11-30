// Seluruh teks antarmuka Redam (Bahasa Indonesia) dikumpulkan di sini agar mudah disunting dan diterjemahkan.

export const APP = {
  nama: 'Redam',
  judul: 'Redam — Peredaman noise suara dengan filter FIR dan IIR',
  deskripsi: 'Pilih rekaman suara dan noise dari dataset, atur filter digital FIR atau IIR, lalu dengar dan lihat hasilnya.',
  repo: 'https://github.com/JevanBernard/redam',
  dataset: 'https://www.kaggle.com/datasets/abdullahhaydarkadolu/speech-noise-dataset',
};

export const NAV = [
  { href: '/coba', label: 'Coba filter', pendek: 'Coba' },
  { href: '/teori', label: 'Teori singkat', pendek: 'Teori' },
  { href: '/tentang', label: 'Tentang', pendek: 'Tentang' },
] as const;

export const BERANDA = {
  eyebrow: 'Pemrosesan Sinyal Digital · FIR & IIR',
  judul: ['Geser garisnya.', 'Dengar noise-nya hilang.'],
  sub: 'Redam adalah laboratorium kecil untuk filter digital. Campur rekaman suara dan noise nyata, atur filter FIR atau IIR, lalu bandingkan suara, spektrum, dan angkanya.',
  ctaUtama: 'Coba sekarang',
  ctaKedua: 'Tentang proyek',
  instrumen: {
    judul: 'Spektrogram ilustrasi',
    petunjuk: 'Geser garis cutoff',
    catatan: 'Ilustrasi 64 × 16 piksel. Angka dihitung dari piksel ini dengan rumus SNR ideal laporan (bagian 5): suara yang ikut terbuang ditambah noise yang lolos.',
    skenario: { tinggi: 'Tinggi', rendah: 'Rendah', pita: 'Pita suara' },
    pelajaran: {
      tinggi: 'Noise di atas 3,4 kHz: low-pass memotongnya hampir tanpa menyentuh suara.',
      rendah: 'Noise di bawah 300 Hz: high-pass membuangnya, tapi jangan terlalu tinggi, nada dasar suara ada di sana.',
      pita: 'Noise bertumpuk dengan suara: di mana pun garisnya, suara ikut terbuang. Di sinilah filter tetap mencapai batasnya.',
    },
    terbaik: 'titik terbaik',
  },
  laporanJudul: 'Dari laporan, bukan ilustrasi',
  laporanSub: 'Rata-rata 20 rekaman yang tidak dipakai saat merancang filter, SNR masukan 5 dB. Ganti jenis filter dan noise untuk membandingkan.',
  langkahJudul: 'Satu percobaan, tiga langkah',
  langkah: [
    { judul: 'Pilih rekaman', isi: 'Ambil satu suara bersih dan satu noise dari Speech Noise Dataset, atau satu rekaman yang sudah berisik. Setiap file bisa didengar dulu.' },
    { judul: 'Atur filter', isi: 'Biarkan Redam memilih jenis dan cutoff dari spektrum data, atau atur sendiri FIR dan IIR: window, panjang, tipe, orde, fase.' },
    { judul: 'Dengar dan bandingkan', isi: 'Pindah antara bernoise dan hasil tanpa jeda, lalu baca spektrum, spektrogram, respons filter, pole-zero, SNR, dan STOI.' },
  ],
  pelajaranJudul: 'Tiga hal yang ditemukan',
  pelajaranSub: 'Hasil tugas kelompok yang bisa kamu ulangi sendiri di halaman Coba filter.',
  pelajaran: [
    { angka: '+9,09 dB', judul: 'Letak noise menentukan hasil', isi: 'Noise di atas 3.400 Hz teredam besar. Noise yang bertumpuk dengan suara hanya turun sekitar 4 dB dengan filter tetap.' },
    { angka: '−8,70 dB', judul: 'Fase IIR bisa merusak', isi: 'IIR kausal tanpa kompensasi delay membuat hasil lebih buruk dari aslinya, walaupun noise-nya teredam.' },
    { angka: '0,72', judul: 'SNR tinggi belum tentu jelas', isi: 'Low-pass 700 Hz menaikkan SNR, tetapi STOI turun dari 0,92 ke 0,72 karena konsonan ikut terbuang.' },
  ],
  penutup: { judul: 'Siap mencoba dengan rekaman nyata?', isi: 'Data contoh dari laporan sudah terpilih. Satu tekan tombol Proses, dan hasilnya langsung bisa didengar.' },
};

export const TOOLTIP = {
  snr: 'Signal-to-Noise Ratio: perbandingan daya suara dan noise dalam desibel. Makin tinggi makin bersih.',
  delta: 'Selisih SNR hasil filter terhadap SNR masukan. Positif berarti suara jadi lebih bersih, negatif berarti memburuk.',
  stoi: 'Short-Time Objective Intelligibility: perkiraan kejelasan ucapan, 0 sampai 1. Bandingkan sebelum dan sesudah.',
  segsnr: 'SNR rata-rata per potongan 32 ms. Lebih dekat dengan yang terdengar karena bagian lirih ikut dinilai.',
  distorsi: 'SNR antara suara bersih asli dan suara bersih yang ikut difilter. Makin tinggi, makin sedikit suara yang rusak.',
  snrb: 'SNR dengan acuan suara bersih yang juga difilter. Hanya mengukur noise yang masih lolos.',
  latensi: 'Waktu tunda antara suara masuk dan keluar. FIR fase linier tertunda (N−1)/2 sampel.',
  koefisien: 'Banyaknya koefisien filter dan perkalian yang dibutuhkan untuk menghasilkan satu sampel keluaran.',
  otomatis: 'Redam menghitung SNR ideal untuk ratusan kandidat low-pass, high-pass, dan band-pass dari spektrum data, lalu memilih yang tertinggi.',
  fir_optimal: 'Penguatan tiap frekuensi = Ps/(Ps+Pn): frekuensi yang didominasi suara diloloskan, yang didominasi noise diredam. Direalisasikan sebagai FIR berkoefisien tetap.',
  window: 'Window menentukan kompromi lebar transisi dan redaman pita henti. Blackman meredam paling kuat, rectangular paling lemah.',
  N: 'Jumlah koefisien FIR. Makin besar, transisi makin tegak tetapi latensi dan beban hitung naik.',
  orde: 'Orde IIR. Makin tinggi, transisi makin curam tetapi distorsi fase di sekitar cutoff juga naik.',
  penerapan: 'Kausal bisa real-time tetapi fasenya tidak linier. Kompensasi delay menggeser keluaran sebesar delay rata-rata. Zero-phase menghapus pergeseran fase, tetapi hanya untuk rekaman (offline).',
  kategori: 'Kategori dari sebaran energi noise: rendah (≥ 70% di bawah 300 Hz), pita suara (≥ 70% di 300–3.400 Hz), tinggi (dominan di atas 3.400 Hz), campuran (tidak dominan di satu pita).',
};

// Tautan dari tooltip ke bagian teori yang relevan
export const TEORI_TAUTAN: Partial<Record<keyof typeof TOOLTIP, string>> = {
  snr: 'metrik', delta: 'metrik', stoi: 'metrik', segsnr: 'metrik', distorsi: 'metrik', snrb: 'metrik',
  latensi: 'fase', otomatis: 'spektrum', fir_optimal: 'optimal', window: 'fir', N: 'fir', orde: 'iir', penerapan: 'fase',
  koefisien: 'fir', kategori: 'spektrum',
};

export const COBA = {
  judul: 'Coba filter',
  sub: 'Pilih rekaman, atur filter, lalu tekan Proses. Ubah parameternya dan proses lagi sesering yang kamu mau.',
  modeLabel: 'Mode masukan',
  mode: { dataset: 'Suara + noise', noisy: 'Rekaman berisik' },
  sintetis: 'Server sedang memakai data contoh sintetis untuk pengembangan. Angkanya tidak mewakili laporan.',
  kosongJudul: 'Hasil muncul di sini',
  kosongIsi: 'Data contoh dari laporan sudah terpilih: suara 1.wav dan noise frekuensi tinggi 126.wav. Tekan Proses untuk mendengar hasilnya, atau ganti rekamannya dulu.',
  acak: 'Acak',
  acakLabel: 'Pilih suara dan noise secara acak',
  proses: 'Proses',
  memproses: 'Memproses…',
};

export const KATEGORI = {
  rendah: 'Frekuensi rendah', pita_suara: 'Di pita suara', tinggi: 'Frekuensi tinggi', campuran: 'Campuran',
} as const;

export const TIM = [
  { nama: 'Jevan Bernard Kaloko', nim: '2308561078', peran: 'Ketua · frontend, backend, desain' },
  { nama: 'Komang Indra Pradnya', nim: '2308561114', peran: 'Analisis data dan laporan' },
  { nama: 'Dewa Putu Adrian Paramarta', nim: '2308561134', peran: 'Perancangan filter dan evaluasi' },
];
