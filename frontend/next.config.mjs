/** @type {import('next').NextConfig} */
// REDAM_STATIC=1 (diatur oleh scripts/build-static.mjs) menghasilkan situs statis di folder out/ untuk
// Hugging Face Static Space. Memakai folder build sendiri agar tidak bentrok dengan `next dev` / `next start`.
const statis = process.env.REDAM_STATIC === '1';
const nextConfig = {
  reactStrictMode: true,
  ...(statis ? { output: 'export', trailingSlash: true, distDir: '.next-static', images: { unoptimized: true } } : {}),
};
export default nextConfig;
