import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
const htmlPath = path.join(dist, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const script = html.match(/<script[^>]+type="module"[^>]+src="([^"]+)"/);
const stylesheet = html.match(/<link[^>]+href="([^"]+\.css)"[^>]*>/);
const cname = fs.readFileSync(path.join(dist, 'CNAME'), 'utf8').trim();

if (cname !== 'www.manyaenterprise.in') {
  throw new Error(`Unexpected Pages CNAME value: ${cname || '(empty)'}`);
}
if (!script || !stylesheet) {
  throw new Error('Production index.html must reference built JavaScript and CSS assets.');
}
if (html.includes('/src/main.tsx') || html.includes('/@vite/client')) {
  throw new Error('Production index.html contains a development entry point.');
}

for (const assetUrl of [script[1], stylesheet[1]]) {
  const assetPathFromDist = assetUrl.replace(/^\.\//, '').replace(/^\//, '');
  const assetPath = path.resolve(dist, assetPathFromDist);
  if (!assetUrl.startsWith('./assets/') || !assetPath.startsWith(`${dist}${path.sep}`) || !fs.existsSync(assetPath)) {
    throw new Error(`Missing or invalid production asset: ${assetUrl}`);
  }
}

for (const asset of [
  'assets/aistudio/MANYA_ENTERPRISE_LOGO_daf25935.png',
  'src/assets/images/hero_etp_facility_1798306021789.jpg',
]) {
  if (!fs.existsSync(path.join(dist, asset))) {
    throw new Error(`Missing static media required by the site: ${asset}`);
  }
}

console.log(JSON.stringify({
  event: 'pages_artifact_verified',
  cname,
  script: script[1],
  stylesheet: stylesheet[1],
  base: 'relative',
}));
