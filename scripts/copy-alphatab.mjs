// Copies alphaTab's browser files into /public so the site hosts them itself.
// Run after upgrading the package: node scripts/copy-alphatab.mjs
// then update ALPHATAB_VERSION in src/slices/MediaStudyCard/alphatab-loader.ts
import { cpSync, mkdirSync, readFileSync } from 'node:fs';

const pkg = 'node_modules/@coderline/alphatab';
const { version } = JSON.parse(readFileSync(`${pkg}/package.json`, 'utf8'));
const out = `public/alphatab/${version}`;
mkdirSync(`${out}/font`, { recursive: true });
mkdirSync(`${out}/soundfont`, { recursive: true });

for (const [from, to] of [
  ['dist/alphaTab.min.js', 'alphaTab.min.js'],
  ['dist/font/Bravura.woff2', 'font/Bravura.woff2'],
  ['dist/font/Bravura.woff', 'font/Bravura.woff'],
  ['dist/font/Bravura-OFL.txt', 'font/Bravura-OFL.txt'],
  ['dist/soundfont/sonivox.sf3', 'soundfont/sonivox.sf3'],
  ['dist/soundfont/LICENSE', 'soundfont/LICENSE'],
  ['LICENSE', 'LICENSE'],
  ['LICENSE.header', 'LICENSE.header'],
])
  cpSync(`${pkg}/${from}`, `${out}/${to}`);

console.log(`alphaTab ${version} copied to ${out}`);
