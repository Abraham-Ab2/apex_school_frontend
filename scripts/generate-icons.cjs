// Generates PWA icons from public/logo.png so sizes match the manifest exactly.
// Run before build so Vite serves them from /public and copies to dist.
const fs = require('fs');
const path = require('path');

let sharp;
try {
  sharp = require('sharp');
} catch (e) {
  console.error('\n[generate-icons] Missing dependency: sharp.');
  console.error('Install it with: npm i -D sharp\n');
  process.exit(1);
}

const root = path.resolve(__dirname, '..');
const publicDir = path.join(root, 'public');

const SRC = path.join(publicDir, 'logo.png');
const targets = [
  { out: 'logo-192.png', size: 192 },
  { out: 'logo-512.png', size: 512 },
  { out: 'apple-touch-icon.png', size: 180 },
];

async function ensureDir(dir) {
  await fs.promises.mkdir(dir, { recursive: true });
}

async function generate() {
  if (!fs.existsSync(SRC)) {
    console.error(`[generate-icons] Source image not found: ${SRC}`);
    process.exit(1);
  }
  await ensureDir(publicDir);

  const buf = await fs.promises.readFile(SRC);

  for (const t of targets) {
    const outPath = path.join(publicDir, t.out);
    try {
      const img = sharp(buf)
        .resize(t.size, t.size, { fit: 'cover', withoutEnlargement: false })
        .png({ compressionLevel: 9, quality: 90 });

      await img.toFile(outPath);
      console.log(`[generate-icons] Wrote ${t.out}`);
    } catch (err) {
      console.error(`[generate-icons] Failed to write ${t.out}:`, err);
      process.exitCode = 1;
    }
  }
}

generate().catch((err) => {
  console.error('[generate-icons] Unexpected error:', err);
  process.exit(1);
});
