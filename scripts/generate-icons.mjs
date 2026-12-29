import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const outDir = path.resolve(import.meta.dirname, '../public/icons');
fs.mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function insideRoundedRect(x, y, rx, ry, rw, rh, rad) {
  if (x < rx || x > rx + rw || y < ry || y > ry + rh) return false;
  const cx = Math.max(rx + rad, Math.min(x, rx + rw - rad));
  const cy = Math.max(ry + rad, Math.min(y, ry + rh - rad));
  return Math.hypot(x - cx, y - cy) <= rad;
}

function insideTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const v0x = cx - ax;
  const v0y = cy - ay;
  const v1x = bx - ax;
  const v1y = by - ay;
  const v2x = px - ax;
  const v2y = py - ay;
  const dot00 = v0x * v0x + v0y * v0y;
  const dot01 = v0x * v1x + v0y * v1y;
  const dot02 = v0x * v2x + v0y * v2y;
  const dot11 = v1x * v1x + v1y * v1y;
  const dot12 = v1x * v2x + v1y * v2y;
  const invDenom = 1 / (dot00 * dot11 - dot01 * dot01);
  const u = (dot11 * dot02 - dot01 * dot12) * invDenom;
  const v = (dot00 * dot12 - dot01 * dot02) * invDenom;
  return u >= 0 && v >= 0 && u + v <= 1;
}

function renderIcon(size, maskable) {
  const rgba = Buffer.alloc(size * size * 4);
  const pad = maskable ? size * 0.2 : size * 0.125;
  const gap = size * 0.0625 * (maskable ? 0.8 : 1);
  const cell = (size - pad * 2 - gap) / 2;
  const outerRad = maskable ? 0 : size * 0.22;
  const tileRad = cell * 0.25;

  const q1 = { x: pad, y: pad };
  const q2 = { x: pad + cell + gap, y: pad };
  const q3 = { x: pad, y: pad + cell + gap };
  const q4 = { x: pad + cell + gap, y: pad + cell + gap };

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      if (outerRad > 0 && !insideRoundedRect(x, y, 0, 0, size - 1, size - 1, outerRad)) {
        continue;
      }

      // Warm editorial paper background #F7F5F0
      let r = 247;
      let g = 245;
      let b = 240;

      // Top-left: Indigo tile with white circle
      if (insideRoundedRect(x, y, q1.x, q1.y, cell, cell, tileRad)) {
        r = 63; g = 81; b = 181;
        if (Math.hypot(x - (q1.x + cell / 2), y - (q1.y + cell / 2)) <= cell * 0.24) {
          r = 255; g = 255; b = 255;
        }
      }
      // Top-right: Marigold circle tile with white plus
      else if (insideRoundedRect(x, y, q2.x, q2.y, cell, cell, cell / 2)) {
        r = 217; g = 119; b = 6;
        const cx = q2.x + cell / 2;
        const cy = q2.y + cell / 2;
        const arm = cell * 0.25;
        const thick = cell * 0.075;
        if (
          (Math.abs(x - cx) <= thick && Math.abs(y - cy) <= arm) ||
          (Math.abs(y - cy) <= thick && Math.abs(x - cx) <= arm)
        ) {
          r = 255; g = 255; b = 255;
        }
      }
      // Bottom-left: Pine tile with white triangle
      else if (insideRoundedRect(x, y, q3.x, q3.y, cell, cell, tileRad)) {
        r = 21; g = 128; b = 61;
        const cx = q3.x + cell / 2;
        const cy = q3.y + cell / 2;
        if (
          insideTriangle(
            x,
            y,
            cx,
            cy - cell * 0.24,
            cx + cell * 0.26,
            cy + cell * 0.22,
            cx - cell * 0.26,
            cy + cell * 0.22,
          )
        ) {
          r = 255; g = 255; b = 255;
        }
      }
      // Bottom-right: Charcoal ink tile with paper diamond
      else if (insideRoundedRect(x, y, q4.x, q4.y, cell, cell, tileRad)) {
        r = 24; g = 23; b = 21;
        const cx = q4.x + cell / 2;
        const cy = q4.y + cell / 2;
        if (Math.abs(x - cx) + Math.abs(y - cy) <= cell * 0.26) {
          r = 247; g = 245; b = 240;
        }
      }

      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = 255;
    }
  }

  return encodePng(size, size, rgba);
}

const targets = [
  { file: 'icon-192.png', size: 192, maskable: false },
  { file: 'icon-512.png', size: 512, maskable: false },
  { file: 'icon-maskable-192.png', size: 192, maskable: true },
  { file: 'icon-maskable-512.png', size: 512, maskable: true },
  { file: 'apple-touch-icon.png', size: 180, maskable: false },
];

for (const t of targets) {
  const png = renderIcon(t.size, t.maskable);
  fs.writeFileSync(path.join(outDir, t.file), png);
}

console.log(`Generated ${targets.length} Memo-It PWA icons in ${outDir}`);
