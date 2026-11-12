const fs = require('fs');
const path = require('path');
const sharp = require('../backend/node_modules/sharp');

const svgPath = path.join(__dirname, '../frontend/public/favicon.svg');
const publicDir = path.join(__dirname, '../frontend/public');
const backendPublicDir = path.join(__dirname, '../backend/public');

const svgBuffer = fs.readFileSync(svgPath);

async function generate() {
  const targets = [
    { file: 'favicon.png', size: 48 },
    { file: 'favicon-32.png', size: 32 },
    { file: 'apple-touch-icon.png', size: 180 },
    { file: 'logo192.png', size: 192 },
    { file: 'logo512.png', size: 512 },
  ];

  for (const t of targets) {
    const buf = await sharp(svgBuffer)
      .resize(t.size, t.size)
      .png()
      .toBuffer();
    
    fs.writeFileSync(path.join(publicDir, t.file), buf);
    fs.writeFileSync(path.join(backendPublicDir, t.file), buf);
    console.log(`Generated ${t.file} (${t.size}x${t.size})`);
  }
  // Also copy svg to backendPublicDir
  fs.copyFileSync(svgPath, path.join(backendPublicDir, 'favicon.svg'));
  console.log('Copied favicon.svg to backend public.');
}

generate().catch(err => {
  console.error(err);
  process.exit(1);
});
