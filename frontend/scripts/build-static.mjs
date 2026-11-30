// Membangun situs statis (Python berjalan di browser). Hasil: frontend/out/ , siap diunggah ke Hugging Face Static Space.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontend = join(dirname(fileURLToPath(import.meta.url)), '..');
const jalan = (cmd, args, env = {}) => {
  const r = spawnSync(cmd, args, { cwd: frontend, stdio: 'inherit', shell: true, env: { ...process.env, ...env } });
  if (r.status !== 0) { console.error(`\nGagal: ${cmd} ${args.join(' ')}`); process.exit(r.status || 1); }
};

jalan('python', ['../data-prep/siapkan_statis.py']);
rmSync(join(frontend, 'out'), { recursive: true, force: true });
rmSync(join(frontend, '.next-static'), { recursive: true, force: true });
jalan('npx', ['next', 'build'], {
  REDAM_STATIC: '1',
  NEXT_PUBLIC_REDAM_MODE: 'static',
  NEXT_PUBLIC_API_URL: '',                       // mencegah .env.local (alamat backend lokal) ikut terbawa
});

// Dengan distDir khusus, Next menulis hasil ekspor ke folder itu sendiri; pindahkan ke out/.
const hasil = join(frontend, '.next-static');
if (!existsSync(join(hasil, 'index.html'))) { console.error('Hasil ekspor tidak ditemukan di .next-static/'); process.exit(1); }
cpSync(hasil, join(frontend, 'out'), { recursive: true });
rmSync(hasil, { recursive: true, force: true });

const readme = join(frontend, '..', 'hf-space', 'README.md');
if (existsSync(readme)) cpSync(readme, join(frontend, 'out', 'README.md'));
console.log('\nSelesai. Situs statis ada di frontend/out/');
console.log('Coba lokal : python -m http.server 4173 --directory out   lalu buka http://localhost:4173');
console.log('Unggah ke HF: lihat bagian "Hosting gratis di Hugging Face" di README.md');
