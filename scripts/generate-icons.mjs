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
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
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

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  const cx = ax + t * dx;
  const cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function renderIcon(size, maskable) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.72 : 0.88;
  const cx = size / 2;
  const cy = size / 2;
  const hexR = size * 0.32 * scale;
  const innerR = size * 0.14 * scale;

  // 6 vertices of cognitive hexagon representing the 6 brain categories
  const nodeColors = [
    [99, 102, 241],  // Memory
    [245, 158, 11],  // Math
    [16, 185, 129],  // Focus
    [14, 165, 233],  // Logic
    [244, 63, 94],   // Speed
    [168, 85, 247],  // Language
  ];

  const verts = nodeColors.map((_, idx) => {
    const a = -Math.PI / 2 + (idx * Math.PI * 2) / 6;
    return { x: cx + Math.cos(a) * hexR, y: cy + Math.sin(a) * hexR };
  });

  const radius = maskable ? 0 : size * 0.22;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;

      // Rounded rect alpha
      let alpha = 255;
      if (radius > 0) {
        const rx = Math.max(radius - x, 0, x - (size - 1 - radius));
        const ry = Math.max(radius - y, 0, y - (size - 1 - radius));
        const d = Math.hypot(rx, ry);
        if (d > radius) alpha = 0;
        else if (d > radius - 1.2) alpha = Math.round(((radius - d) / 1.2) * 255);
      }
      if (alpha === 0) continue;

      // Gradient background: Indigo -> Violet -> Deep Sky
      const t = (x + y) / (size * 2);
      let r = Math.round(99 * (1 - t) + 14 * t);
      let g = Math.round(102 * (1 - t) + 165 * t);
      let b = Math.round(241 * (1 - t) + 233 * t);

      // Subtle inner dark neural medallion
      const distCenter = Math.hypot(x - cx, y - cy);
      if (distCenter < hexR * 1.18) {
        const mix = 0.28;
        r = Math.round(r * (1 - mix) + 11 * mix);
        g = Math.round(g * (1 - mix) + 17 * mix);
        b = Math.round(b * (1 - mix) + 32 * mix);
      }

      // Draw hexagon edges & spokes in crisp white
      const strokeW = Math.max(2, size * 0.022 * scale);
      let onStroke = false;
      for (let i = 0; i < 6; i += 1) {
        const a = verts[i];
        const next = verts[(i + 1) % 6];
        if (
          distToSegment(x, y, a.x, a.y, next.x, next.y) <= strokeW ||
          distToSegment(x, y, cx, cy, a.x, a.y) <= strokeW * 0.65
        ) {
          onStroke = true;
          break;
        }
      }
      if (onStroke) {
        r = 255;
        g = 255;
        b = 255;
      }

      // Center core glow
      if (distCenter <= innerR) {
        r = 255;
        g = 255;
        b = 255;
      } else if (distCenter <= innerR * 1.32) {
        r = 165;
        g = 180;
        b = 252;
      }

      // 6 colored cognitive nodes
      const nodeR = Math.max(4, size * 0.056 * scale);
      for (let i = 0; i < 6; i += 1) {
        const d = Math.hypot(x - verts[i].x, y - verts[i].y);
        if (d <= nodeR) {
          [r, g, b] = nodeColors[i];
        } else if (d <= nodeR + Math.max(1.5, size * 0.012)) {
          r = 255;
          g = 255;
          b = 255;
        }
      }

      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = alpha;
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
