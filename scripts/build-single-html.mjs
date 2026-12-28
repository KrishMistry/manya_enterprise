import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const rootDir = process.cwd();
const templatePath = path.join(rootDir, 'index.template.html');
const indexPath = path.join(rootDir, 'index.html');
const distDir = path.join(rootDir, 'dist');
const distAssetsDir = path.join(distDir, 'assets');

// 1. Copy template to index.html so Vite compiles from /src/main.tsx
fs.copyFileSync(templatePath, indexPath);

// 2. Run Vite production build -> emits dist/assets/index-*.js & index-*.css
execSync('npm exec vite -- build', { stdio: 'inherit', cwd: rootDir });

// 3. Locate compiled JS and CSS bundles inside dist/assets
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

// 4. Read template and inline compiled CSS + JS directly into standalone index.html
let html = fs.readFileSync(templatePath, 'utf8');

// Inline CSS just before </head> (callback prevents $ replacement token expansion)
html = html.replace(
  '</head>',
  () => `    <style>\n${cssCode}\n    </style>\n  </head>`
);

// Replace dev /src/main.tsx module script with inline compiled bundle
const scriptTagRegex = /<script\s+type="module"\s+src="\/src\/main\.tsx"><\/script>/;
if (!scriptTagRegex.test(html)) {
  throw new Error('Could not find /src/main.tsx script tag in index.template.html');
}
html = html.replace(
  scriptTagRegex,
  () => `<script type="module">\n${safeJsCode}\n    </script>`
);

if (html.includes('/src/main.tsx')) {
  throw new Error('Merged index.html unexpectedly still references /src/main.tsx');
}

// Write merged self-contained index.html to BOTH repo root (for GitHub Pages static.yml) and dist/
fs.writeFileSync(indexPath, html, 'utf8');
fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf8');

// Also copy public/assets/aistudio and src/assets/images into dist/ under matching relative paths
// so dist/ works identically when served standalone
const copyDir = (src, dest) => {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
};

copyDir(path.join(rootDir, 'public/assets'), path.join(distDir, 'public/assets'));
copyDir(path.join(rootDir, 'src/assets/images'), path.join(distDir, 'src/assets/images'));

const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Merged standalone index.html created (${sizeKb} KB) from ${jsFile} + ${cssFile}`);
