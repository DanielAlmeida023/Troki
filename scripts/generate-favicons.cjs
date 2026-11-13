const fs = require('fs');
const path = require('path');
const sharp = require('../backend/node_modules/sharp');

const svgPath = path.join(__dirname, '../frontend/public/favicon.svg');
const logoPath = path.join(__dirname, '../frontend/public/logo.png');
const publicDir = path.join(__dirname, '../frontend/public');
const backendPublicDir = path.join(__dirname, '../backend/public');

const svgBuffer = fs.readFileSync(svgPath);

async function generate() {
  // 1. Browser tab favicons from high-contrast SVG
  const tabFavicons = [
    { file: 'favicon.png', size: 48 },
    { file: 'favicon-32.png', size: 32 },
  ];
  for (const t of tabFavicons) {
    const buf = await sharp(svgBuffer)
      .resize(t.size, t.size)
      .png()
      .toBuffer();
    fs.writeFileSync(path.join(publicDir, t.file), buf);
    fs.writeFileSync(path.join(backendPublicDir, t.file), buf);
    console.log(`Generated tab favicon ${t.file} (${t.size}x${t.size})`);
  }

  // 2. Mobile shortcut & PWA icons using official Troki logo (with "troki" lettering)
  const trimmedLogo = await sharp(logoPath).trim().toBuffer();
  const mobileIcons = [
    { file: 'apple-touch-icon.png', size: 180, inner: 135 },
    { file: 'logo192.png', size: 192, inner: 140 },
    { file: 'logo512.png', size: 512, inner: 375 },
  ];
  for (const m of mobileIcons) {
    const resizedLogo = await sharp(trimmedLogo)
      .resize(m.inner, m.inner, { fit: 'inside' })
      .toBuffer();

    const canvas = await sharp({
      create: {
        width: m.size,
        height: m.size,
        channels: 4,
        background: { r: 255, g: 255, b: 255, alpha: 1 },
      },
    })
      .composite([{ input: resizedLogo, gravity: 'centre' }])
      .png()
      .toBuffer();

    fs.writeFileSync(path.join(publicDir, m.file), canvas);
    fs.writeFileSync(path.join(backendPublicDir, m.file), canvas);
    console.log(`Generated mobile shortcut icon ${m.file} (${m.size}x${m.size}) with official Troki lettering`);
  }

  // Also copy svg to backendPublicDir
  fs.copyFileSync(svgPath, path.join(backendPublicDir, 'favicon.svg'));
  console.log('Copied favicon.svg to backend public.');
}

generate().catch((err) => {
  console.error(err);
  process.exit(1);
});
