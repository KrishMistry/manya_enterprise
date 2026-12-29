import fs from 'fs';
import path from 'path';
import { createHash } from 'crypto';
import { execSync } from 'child_process';

const rootDir = process.cwd();
const templatePath = path.join(rootDir, 'index.template.html');
const distDir = path.join(rootDir, 'dist');
const distAssetsDir = path.join(distDir, 'assets');

// 1. Run Vite production build -> emits dist/assets/index-*.js & index-*.css
execSync('npm exec vite -- build', { stdio: 'inherit', cwd: rootDir });

// 2. Locate compiled JS and CSS bundles inside dist/assets
const assetFiles = fs.readdirSync(distAssetsDir);
const jsFile = assetFiles.find((f) => f.endsWith('.js') && f.startsWith('index-'));
const cssFile = assetFiles.find((f) => f.endsWith('.css') && f.startsWith('index-'));

if (!jsFile || !cssFile) {
  throw new Error(`Expected compiled JS and CSS bundles in dist/assets, found: ${assetFiles.join(', ')}`);
}

const cssCode = fs.readFileSync(path.join(distAssetsDir, cssFile), 'utf8');
const jsCode = fs.readFileSync(path.join(distAssetsDir, jsFile), 'utf8');

// Safely escape closing script tags inside inlined JS
const safeJsCode = jsCode.replace(/<\/script/gi, '<\\/script');
const inlineScript = `\n${safeJsCode}\n    `;
const inlineScriptHash = createHash('sha256').update(inlineScript).digest('base64');

// 3. Read the template and inline compiled CSS + JS into a standalone index.html
let html = fs.readFileSync(templatePath, 'utf8');

// Inline CSS just before </head> (callback prevents $ replacement token expansion)
html = html.replace(
  '</head>',
  () => `    <style>\n${cssCode}\n    </style>\n  </head>`
);

// Replace the dev module script with the inline compiled bundle
const scriptTagRegex = /<script\s+type="module"\s+src="\/src\/main\.tsx"><\/script>/;
if (!scriptTagRegex.test(html)) {
  throw new Error('Could not find /src/main.tsx script tag in index.template.html');
}
html = html.replace(
  scriptTagRegex,
  () => `<script type="module">${inlineScript}</script>`
);

html = html.replace(
  /script-src 'self'/,
  `script-src 'self' 'sha256-${inlineScriptHash}'`
);

if (html.includes('/src/main.tsx')) {
  throw new Error('Merged index.html unexpectedly still references /src/main.tsx');
}

// Write the standalone page to dist without modifying the source HTML.
fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf8');

const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Merged standalone index.html created (${sizeKb} KB) from ${jsFile} + ${cssFile}`);
