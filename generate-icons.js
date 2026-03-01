// Generate icons using sharp
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const iconsDir = path.join(__dirname, 'src-tauri', 'icons');

// Create icons directory if needed
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Create a simple SVG icon
const svgIcon = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="64" fill="#363650"/>
  <text x="256" y="320" font-family="Arial, sans-serif" font-size="280" font-weight="bold" fill="#89b4fa" text-anchor="middle">C</text>
</svg>
`;

const generateIcons = async () => {
  const baseImage = sharp(Buffer.from(svgIcon));

  // Generate PNG icons
  const sizes = [
    { size: 32, name: '32x32.png' },
    { size: 128, name: '128x128.png' },
    { size: 256, name: '128x128@2x.png' },
  ];

  for (const { size, name } of sizes) {
    await baseImage
      .clone()
      .resize(size, size)
      .png()
      .toFile(path.join(iconsDir, name));
    console.log(`Created ${name}`);
  }

  // Create icon.png (512x512)
  await baseImage
    .clone()
    .resize(512, 512)
    .png()
    .toFile(path.join(iconsDir, 'icon.png'));
  console.log('Created icon.png');

  // Create icon.ico (Windows) - PNG embedded in ICO container
  // ICO format is complex, so we'll use multiple PNG sizes
  const icoSizes = [16, 32, 48, 64, 128, 256];
  const pngBuffers = await Promise.all(
    icoSizes.map(size =>
      baseImage.clone().resize(size, size).png().toBuffer()
    )
  );

  // Build ICO file manually
  const iconDir = Buffer.alloc(6);
  iconDir.writeUInt16LE(0, 0); // Reserved
  iconDir.writeUInt16LE(1, 2); // Type (1 = ICO)
  iconDir.writeUInt16LE(pngBuffers.length, 4); // Number of images

  const iconDirEntries = [];
  let dataOffset = 6 + pngBuffers.length * 16;

  const icoData = [];

  for (let i = 0; i < pngBuffers.length; i++) {
    const size = icoSizes[i];
    const buf = pngBuffers[i];

    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // Width (0 = 256)
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // Height (0 = 256)
    entry.writeUInt8(0, 2); // Color palette
    entry.writeUInt8(0, 3); // Reserved
    entry.writeUInt16LE(1, 4); // Color planes
    entry.writeUInt16LE(32, 6); // Bits per pixel
    entry.writeUInt32LE(buf.length, 8); // Size of image data
    entry.writeUInt32LE(dataOffset, 12); // Offset to image data

    iconDirEntries.push(entry);
    icoData.push(buf);
    dataOffset += buf.length;
  }

  const icoFile = Buffer.concat([
    iconDir,
    ...iconDirEntries,
    ...icoData,
  ]);

  fs.writeFileSync(path.join(iconsDir, 'icon.ico'), icoFile);
  console.log('Created icon.ico');

  // Create icon.icns placeholder (macOS) - just use PNG for dev
  fs.copyFileSync(
    path.join(iconsDir, 'icon.png'),
    path.join(iconsDir, 'icon.icns')
  );
  console.log('Created icon.icns placeholder');

  console.log('All icons generated successfully!');
};

generateIcons().catch(console.error);