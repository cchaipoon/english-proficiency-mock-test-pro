import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function makePngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const payload = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(payload) >>> 0, 0);
  return Buffer.concat([len, payload, crc]);
}

// Clean 5x7 pixel bitmap font for "ENG MOCK" and "1000 SETS • PRO"
const FONT_5X7 = {
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '•': ['00000', '00000', '00100', '01110', '00100', '00000', '00000'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
};

function drawBitmapText(rawData, width, height, text, centerX, centerY, pixelScale, r, g, b) {
  const rowSize = width * 4 + 1;
  const chars = text.split('');
  const charWidths = chars.map((ch) => (FONT_5X7[ch] ? FONT_5X7[ch][0].length : 3));
  const spacing = 1;
  const totalCols = charWidths.reduce((sum, w) => sum + w, 0) + Math.max(0, chars.length - 1) * spacing;
  const totalPxW = totalCols * pixelScale;
  const totalPxH = 7 * pixelScale;
  const startX = Math.round(centerX - totalPxW / 2);
  const startY = Math.round(centerY - totalPxH / 2);

  let cursorCol = 0;
  for (let i = 0; i < chars.length; i++) {
    const glyph = FONT_5X7[chars[i]] || FONT_5X7[' '];
    const cols = glyph[0].length;
    for (let gy = 0; gy < 7; gy++) {
      for (let gx = 0; gx < cols; gx++) {
        if (glyph[gy][gx] !== '1') continue;
        for (let sy = 0; sy < pixelScale; sy++) {
          for (let sx = 0; sx < pixelScale; sx++) {
            const px = startX + (cursorCol + gx) * pixelScale + sx;
            const py = startY + gy * pixelScale + sy;
            if (px >= 0 && px < width && py >= 0 && py < height) {
              const pIdx = py * rowSize + 1 + px * 4;
              if (rawData[pIdx + 3] > 0) {
                rawData[pIdx] = r;
                rawData[pIdx + 1] = g;
                rawData[pIdx + 2] = b;
                rawData[pIdx + 3] = 255;
              }
            }
          }
        }
      }
    }
    cursorCol += cols + spacing;
  }
}

function renderEngMockIcon(width, height, isMaskable = false) {
  const rowSize = width * 4 + 1;
  const rawData = Buffer.alloc(rowSize * height);

  const cx = width / 2;
  const cy = height / 2;
  const rCorner = isMaskable ? 0 : width * 0.22; // Squircle corner radius

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0; // Filter type 0: None

    for (let x = 0; x < width; x++) {
      const pIdx = rowOffset + 1 + x * 4;

      // Distance for corner rounding
      let insideShape = true;
      if (!isMaskable) {
        const dx = Math.abs(x - cx);
        const dy = Math.abs(y - cy);
        const halfW = width * 0.44;
        const halfH = height * 0.44;

        if (dx > halfW || dy > halfH) {
          const cornerX = Math.max(0, dx - (halfW - rCorner));
          const cornerY = Math.max(0, dy - (halfH - rCorner));
          if (cornerX * cornerX + cornerY * cornerY > rCorner * rCorner) {
            insideShape = false;
          }
        }
      }

      if (!insideShape) {
        rawData[pIdx] = 0;
        rawData[pIdx + 1] = 0;
        rawData[pIdx + 2] = 0;
        rawData[pIdx + 3] = 0;
        continue;
      }

      // Base gradient: Royal Indigo (#2563eb to #1e3a8a)
      const gradProgress = (x + y) / (width + height);
      let r = Math.round(37 - gradProgress * (37 - 30));
      let g = Math.round(99 - gradProgress * (99 - 58));
      let b = Math.round(235 - gradProgress * (235 - 138));

      // Draw stylized academic cap emblem in upper center
      const capScale = isMaskable ? 0.58 : 0.72;
      const capYOffset = cy - height * 0.14;
      const relX = (x - cx) / (width * capScale);
      const relY = (y - capYOffset) / (height * capScale);

      const diamondDist = Math.abs(relX) * 0.6 + Math.abs(relY) * 1.4;
      if (diamondDist < 0.24 && relY < 0.08) {
        // White Cap Top
        r = 255;
        g = 255;
        b = 255;
      } else if (Math.abs(relX) < 0.17 && relY >= 0.08 && relY < 0.16) {
        // Cap Lower Skull Band
        r = 241;
        g = 245;
        b = 249;
      } else if (relX > 0.16 && relX < 0.21 && relY > -0.02 && relY < 0.21) {
        // Gold Tassel
        r = 234;
        g = 179;
        b = 8;
      }

      // Dark Pill Badge Background for "1000 SETS • PRO"
      const pillY = cy + height * (isMaskable ? 0.24 : 0.28);
      const pillHalfW = width * (isMaskable ? 0.29 : 0.33);
      const pillHalfH = height * (isMaskable ? 0.05 : 0.058);
      const pdx = Math.max(0, Math.abs(x - cx) - (pillHalfW - pillHalfH));
      const pdy = Math.abs(y - pillY);
      const pillDist = Math.sqrt(pdx * pdx + pdy * pdy);
      if (pillDist <= pillHalfH) {
        if (pillDist >= pillHalfH - Math.max(1, width * 0.006)) {
          // Gold border
          r = 234;
          g = 179;
          b = 8;
        } else {
          // Stone-900 badge interior
          r = 28;
          g = 25;
          b = 23;
        }
      }

      rawData[pIdx] = r;
      rawData[pIdx + 1] = g;
      rawData[pIdx + 2] = b;
      rawData[pIdx + 3] = 255;
    }
  }

  // Render "ENG MOCK" white headline
  const mainScale = Math.max(1, Math.round((width * (isMaskable ? 0.6 : 0.72)) / 46));
  drawBitmapText(
    rawData,
    width,
    height,
    'ENG MOCK',
    cx,
    cy + height * (isMaskable ? 0.1 : 0.12),
    mainScale,
    255,
    255,
    255
  );

  // Render "1000 SETS • PRO" gold pill text on icons large enough to read cleanly
  if (width >= 180) {
    const subScale = Math.max(1, Math.floor((width * (isMaskable ? 0.48 : 0.56)) / 82));
    drawBitmapText(
      rawData,
      width,
      height,
      '1000 SETS • PRO',
      cx,
      cy + height * (isMaskable ? 0.24 : 0.28),
      subScale,
      250,
      204,
      21
    );
  }

  const deflated = zlib.deflateSync(rawData, { level: 9 });

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8;
  ihdrData[9] = 6; // RGBA
  ihdrData[10] = 0;
  ihdrData[11] = 0;
  ihdrData[12] = 0;

  const ihdrChunk = makePngChunk('IHDR', ihdrData);
  const idatChunk = makePngChunk('IDAT', deflated);
  const iendChunk = makePngChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

const publicDir = path.resolve(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// 1. 192x192 PNG
const png192 = renderEngMockIcon(192, 192, false);
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), png192);

// 2. 512x512 PNG
const png512 = renderEngMockIcon(512, 512, false);
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), png512);

// 3. 512x512 Maskable PNG
const pngMaskable = renderEngMockIcon(512, 512, true);
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), pngMaskable);

// 4. Apple Touch Icon 180x180
const pngApple = renderEngMockIcon(180, 180, false);
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), pngApple);

// 5. Favicon (64x64 PNG)
const png64 = renderEngMockIcon(64, 64, false);
fs.writeFileSync(path.join(publicDir, 'favicon.ico'), png64);

console.log('✅ Generated all EngMock Pro ("ENG MOCK" / "1000 SETS • PRO") Royal Indigo PWA icons in /public:');
console.log(' - pwa-192x192.png');
console.log(' - pwa-512x512.png');
console.log(' - pwa-maskable-512x512.png');
console.log(' - apple-touch-icon.png');
console.log(' - favicon.ico');
