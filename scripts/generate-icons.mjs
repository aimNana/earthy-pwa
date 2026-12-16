import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const iconsDir = resolve(__dirname, '../icons');
mkdirSync(iconsDir, { recursive: true });

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.concat([typeBytes, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcBuf), 0);
  return Buffer.concat([len, typeBytes, data, crc]);
}

function encodePNG(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const COLORS = {
  cream: hexToRgb('#F7ECCD'),
  berry: hexToRgb('#922935'),
  sage: hexToRgb('#BCC76A'),
  blush: hexToRgb('#E2A6A2'),
  forest: hexToRgb('#132605')
};

function renderIcon(size, { fullBleed = false } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size * 0.34;
  const rInner = size * 0.25;
  const ringMid = (rOuter + rInner) / 2;
  const halfStroke = (rOuter - rInner) / 2;
  const cornerRadius = size * 0.22;

  const segments = [
    { start: 6, end: 64, color: COLORS.berry },
    { start: 74, end: 150, color: COLORS.sage },
    { start: 160, end: 194, color: COLORS.blush },
    { start: 204, end: 356, color: COLORS.forest }
  ];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      let cornerDist = -1;
      if (!fullBleed) {
        // Rounded square mask for transparent desktop/browser icons
        const qx = Math.max(Math.abs(x + 0.5 - cx) - (size / 2 - cornerRadius), 0);
        const qy = Math.max(Math.abs(y + 0.5 - cy) - (size / 2 - cornerRadius), 0);
        cornerDist = Math.hypot(qx, qy) - cornerRadius;
        if (cornerDist > 0.7) {
          buf[idx] = 0;
          buf[idx + 1] = 0;
          buf[idx + 2] = 0;
          buf[idx + 3] = 0;
          continue;
        }
      }

      let rgb = COLORS.cream;
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const dist = Math.hypot(dx, dy);

      // Ring arc check
      if (Math.abs(dist - ringMid) <= halfStroke + 1) {
        let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        if (deg < 0) deg += 360;
        for (const seg of segments) {
          if (deg >= seg.start && deg <= seg.end) {
            rgb = seg.color;
            break;
          }
        }
      }

      // Inner botanical droplet / leaf
      const nx = dx / (size * 0.14);
      const ny = (dy - size * 0.01) / (size * 0.17);
      if (ny >= -0.9 && ny <= 0.9) {
        const widthAtY = Math.sin(((ny + 0.9) / 1.8) * Math.PI) * (0.95 - 0.35 * (1 - (ny + 0.9) / 1.8));
        if (Math.abs(nx) <= widthAtY) {
          if (Math.abs(dx) <= size * 0.008 && ny >= -0.55 && ny <= 0.65) {
            rgb = COLORS.cream;
          } else {
            rgb = COLORS.forest;
          }
        }
      }

      const alpha =
        !fullBleed && cornerDist > -0.7
          ? Math.round(Math.max(0, Math.min(1, 0.5 - cornerDist)) * 255)
          : 255;
      buf[idx] = rgb[0];
      buf[idx + 1] = rgb[1];
      buf[idx + 2] = rgb[2];
      buf[idx + 3] = alpha;
    }
  }

  return encodePNG(size, size, buf);
}

writeFileSync(resolve(iconsDir, 'icon-192.png'), renderIcon(192, { fullBleed: false }));
writeFileSync(resolve(iconsDir, 'icon-512.png'), renderIcon(512, { fullBleed: false }));
writeFileSync(resolve(iconsDir, 'icon-maskable-192.png'), renderIcon(192, { fullBleed: true }));
writeFileSync(resolve(iconsDir, 'icon-maskable-512.png'), renderIcon(512, { fullBleed: true }));
writeFileSync(resolve(iconsDir, 'apple-touch-icon.png'), renderIcon(180, { fullBleed: true }));
console.log(
  'Generated icon-192.png, icon-512.png, icon-maskable-192.png, icon-maskable-512.png, apple-touch-icon.png'
);
