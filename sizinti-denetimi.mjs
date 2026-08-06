// Yayın öncesi sızıntı denetimi.
// Yasak kelime listesi base64 saklanır — düz metin yazılırsa listenin kendisi sızıntı olur.
// Metin önce ASCII'ye indirilir: JS'in /i bayrağı "İ" ile "i"yi eşleştirmez.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BANNED_B64 = [
  'aWhzYW4=',                             // (ad)
  'dGFzYXJpbW1hbmlh',                     // (marka)
  'dGFzYXJpbW1hbmlheWFwYXl6ZWth',         // (kullanıcı adı)
  'ZXN0ZXRvdWNo',                         // (başka proje)
  'YXloYW4=',                             // (müşteri adı)
  'Z2l0aHViLmNvbS90YXNhcmltbWFuaWE=',     // (repo yolu)
];
const banned = BANNED_B64.map((b) => Buffer.from(b, 'base64').toString('utf8'));

const foldMap = { 'ı': 'i', 'İ': 'i', 'ş': 's', 'Ş': 's', 'ğ': 'g', 'Ğ': 'g', 'ü': 'u', 'Ü': 'u', 'ö': 'o', 'Ö': 'o', 'ç': 'c', 'Ç': 'c' };
const fold = (s) => s.replace(/[ıİşŞğĞüÜöÖçÇ]/g, (c) => foldMap[c]).toLowerCase();

const SELF = fileURLToPath(import.meta.url);
const ROOT = path.dirname(SELF);
const TEXT_EXT = new Set(['.html', '.htm', '.css', '.js', '.mjs', '.json', '.md', '.txt', '.svg', '.xml', '.yml', '.yaml']);

const hits = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === '.claude' || e.name === 'node_modules') continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) { walk(full); continue; }

    const rel = path.relative(ROOT, full);
    const nameFolded = fold(rel);
    for (const w of banned) {
      if (nameFolded.includes(fold(w))) hits.push({ file: rel, where: 'dosya adı', word: w });
    }
    if (!TEXT_EXT.has(path.extname(e.name).toLowerCase())) continue;
    if (full === SELF) continue;

    const body = fold(fs.readFileSync(full, 'utf8'));
    for (const w of banned) {
      if (body.includes(fold(w))) hits.push({ file: rel, where: 'içerik', word: w });
    }
  }
}
walk(ROOT);

if (hits.length) {
  console.error('SIZINTI BULUNDU:');
  for (const h of hits) console.error(`  ${h.file} (${h.where})`);
  process.exit(1);
}
console.log('TEMIZ — yasakli ifade bulunmadi.');
