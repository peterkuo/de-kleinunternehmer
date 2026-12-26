// Minimalist §19 invoice document icon for de-kleinunternehmer.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundedRect(x, y, left, top, right, bottom, r) {
  if (x < left || x > right || y < top || y > bottom) return false;
  const cx = x < left + r ? left + r : x > right - r ? right - r : x;
  const cy = y < top + r ? top + r : y > bottom - r ? bottom - r : y;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const pad = n * 0.22;
  const docLeft = pad + n * 0.04;
  const docRight = n - pad - n * 0.04;
  const docTop = n * 0.17;
  const docBottom = n * 0.83;
  const docR = n * 0.05;
  const fold = n * 0.14;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let color = 0x345747; // Pine accent background

      const inDoc = inRoundedRect(px, py, docLeft, docTop, docRight, docBottom, docR);
      const inFoldCut = (px > docRight - fold) && (py < docTop + fold) &&
        ((px - (docRight - fold)) + (docTop + fold - py) > fold);

      if (inDoc && !inFoldCut) {
        color = 0xf5f3ec; // Warm paper document

        // Folded corner shadow triangle
        if (px >= docRight - fold && py <= docTop + fold) {
          color = 0xd8d5c9;
        }
        // Top header bar (representing §19 header)
        if (px >= docLeft + n * 0.08 && px <= docRight - fold - n * 0.04 &&
            py >= docTop + n * 0.10 && py <= docTop + n * 0.16) {
          color = 0x345747;
        }
        // Invoice lines
        if (px >= docLeft + n * 0.08 && px <= docRight - n * 0.08) {
          if (py >= docTop + n * 0.26 && py <= docTop + n * 0.30) color = 0x62776b;
          if (py >= docTop + n * 0.36 && py <= docTop + n * 0.40) color = 0x62776b;
        }
        // Bottom-right mini QR square badge
        const qrLeft = docRight - n * 0.21;
        const qrRight = docRight - n * 0.08;
        const qrTop = docBottom - n * 0.21;
        const qrBottom = docBottom - n * 0.08;
        if (px >= qrLeft && px <= qrRight && py >= qrTop && py <= qrBottom) {
          const ux = (px - qrLeft) / (qrRight - qrLeft);
          const uy = (py - qrTop) / (qrBottom - qrTop);
          const ring = ux < 0.22 || ux > 0.78 || uy < 0.22 || uy > 0.78;
          const center = ux > 0.38 && ux < 0.62 && uy > 0.38 && uy < 0.62;
          if (ring || center) color = 0x345747;
        }
        // Bottom-left §19 total bar
        if (px >= docLeft + n * 0.08 && px <= docLeft + n * 0.26 &&
            py >= docBottom - n * 0.14 && py <= docBottom - n * 0.09) {
          color = 0x345747;
        }
      }

      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
