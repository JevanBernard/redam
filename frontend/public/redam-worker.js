/* Mesin Python Redam di browser (Pyodide). Berjalan di Web Worker agar halaman tidak membeku.
 * Memuat NumPy + SciPy, lalu menjalankan kode yang sama dengan backend (public/py/app/*.py).
 * Pesan masuk : { id, type: 'init' | 'auto' | 'proses', payload }
 * Pesan keluar: { id, ok, hasil | pesan }  dan { type: 'status', tahap }
 */
const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
importScripts(PYODIDE_URL + 'pyodide.js');

let py = null, entry = null, base = '/', siap = null;
const dimuat = new Set();

const kabar = (tahap, rinci) => postMessage({ type: 'status', tahap, rinci });

function keB64(buf) {
  const u8 = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
function dariB64(b64) {
  const s = atob(b64), u8 = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i);
  return u8;
}
async function ambil(url, jenis) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Berkas ${url} gagal dimuat (HTTP ${r.status}).`);
  return jenis === 'teks' ? r.text() : r.arrayBuffer();
}

async function mulai(b) {
  base = b;
  kabar('python', 'Mengunduh Python (WebAssembly)…');
  py = await loadPyodide({ indexURL: PYODIDE_URL });
  kabar('paket', 'Mengunduh NumPy dan SciPy…');
  await py.loadPackage(['numpy', 'scipy']);
  kabar('kode', 'Memuat kode filter dan data…');
  py.FS.mkdirTree('/home/pyodide/app');
  for (const f of ['__init__.py', 'dsp.py', 'core.py', 'entry_browser.py']) {
    py.FS.writeFile('/home/pyodide/app/' + f, await ambil(base + 'py/app/' + f, 'teks'));
  }
  py.runPython('import sys\nif "/home/pyodide" not in sys.path: sys.path.insert(0, "/home/pyodide")');
  entry = py.pyimport('app.entry_browser');
  const [meta, bentuk] = await Promise.all([ambil(base + 'data/metadata.json', 'teks'), ambil(base + 'data/bentuk_suara.json', 'teks')]);
  entry.siapkan(meta, bentuk);
  kabar('siap');
}

async function pastikanData(ids) {
  for (const id of ids) {
    if (!id || dimuat.has(id)) continue;
    const [kelompok, nomor] = id.split('-');
    entry.daftarkan(id, keB64(await ambil(`${base}data/${kelompok}/${nomor}.wav`)));
    dimuat.add(id);
  }
}

onmessage = async (e) => {
  const { id, type, payload } = e.data;
  try {
    if (type === 'init') {
      siap = siap || mulai(payload.base).catch((err) => { siap = null; throw err; });
      await siap;
      postMessage({ id, ok: true });
      return;
    }
    if (!siap) throw new Error('Mesin belum dimulai.');
    await siap;
    await pastikanData([payload.clean_id, payload.noise_id, payload.noisy_id]);
    const jalan = type === 'auto' ? entry.jalankan_auto : entry.jalankan_proses;
    const t0 = performance.now();
    const r = JSON.parse(jalan(JSON.stringify(payload)));
    if (!r.ok) { postMessage({ id, ok: false, status: r.status, pesan: r.pesan }); return; }
    const audio = {};
    const transfer = [];
    for (const [k, b64] of Object.entries(r.audio_b64 || {})) { const u8 = dariB64(b64); audio[k] = u8.buffer; transfer.push(u8.buffer); }
    postMessage({ id, ok: true, hasil: r.hasil, audio, total_ms: performance.now() - t0 }, transfer);
  } catch (err) {
    postMessage({ id, ok: false, status: 500, pesan: String(err && err.message ? err.message : err) });
  }
};
