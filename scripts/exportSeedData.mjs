/**
 * Exports `src/data/seedCatalog.ts` into `scripts/seedData.json` using Node's
 * built-in TypeScript stripping (or esbuild fallback) so Firestore seed data
 * stays 100% synced with the frontend reference catalog.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import esbuild from 'esbuild';

const srcFile = path.resolve(process.cwd(), 'src/data/seedCatalog.ts');
const tmpOut = path.resolve(process.cwd(), 'scripts/.seedCatalog.tmp.mjs');
const jsonOut = path.resolve(process.cwd(), 'scripts/seedData.json');

await esbuild.build({
  entryPoints: [srcFile],
  outfile: tmpOut,
  bundle: true,
  format: 'esm',
  platform: 'node',
});

try {
  const mod = await import(pathToFileURL(tmpOut).href);
  const payload = {
    categories: mod.SEED_CATEGORIES,
    products: mod.SEED_PRODUCTS,
  };
  fs.writeFileSync(jsonOut, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  console.log(
    `Exported ${payload.categories.length} categories and ${payload.products.length} products to scripts/seedData.json`
  );
} finally {
  if (fs.existsSync(tmpOut)) fs.unlinkSync(tmpOut);
}
