/**
 * Build script — copies src files to public directory.
 * Generates PWA icons as simple SVG-based PNGs.
 */
const fs = require('fs');
const path = require('path');

const SRC_DIR = path.join(__dirname, 'src');
const PUBLIC_DIR = path.join(__dirname, 'public');

// Ensure directories exist
function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// Copy JS files
function copyJS() {
  const srcJS = path.join(SRC_DIR, 'js');
  const destJS = path.join(PUBLIC_DIR, 'js');
  ensureDir(destJS);

  const files = fs.readdirSync(srcJS);
  files.forEach(file => {
    fs.copyFileSync(path.join(srcJS, file), path.join(destJS, file));
  });
  console.log(`Copied ${files.length} JS files`);
}

// Copy service worker
function copySW() {
  fs.copyFileSync(
    path.join(SRC_DIR, 'sw.js'),
    path.join(PUBLIC_DIR, 'sw.js')
  );
  console.log('Copied service worker');
}

// Generate SVG icon
function generateIconSVG(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${size * 0.2}" fill="#1a73e8"/>
  <text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" 
        font-family="Arial, sans-serif" font-size="${size * 0.45}" font-weight="bold" fill="white">₦</text>
</svg>`;
}

// Generate icons as SVG files (browsers handle SVG well)
function generateIcons() {
  const iconsDir = path.join(PUBLIC_DIR, 'icons');
  ensureDir(iconsDir);

  const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
  sizes.forEach(size => {
    const svg = generateIconSVG(size);
    // Save as SVG (rename to .png for manifest compatibility — browsers accept SVG content)
    fs.writeFileSync(path.join(iconsDir, `icon-${size}.png`), svg);
  });
  console.log(`Generated ${sizes.length} icons`);
}

// Main build
console.log('Building Budget Tracker...');
ensureDir(PUBLIC_DIR);
copyJS();
copySW();
generateIcons();
console.log('Build complete!');
