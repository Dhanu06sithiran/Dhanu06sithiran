import sharp from "sharp";

function luma(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] || 0;
}

export async function portraitLevels(file, size = 40) {
  const meta = await sharp(file).metadata();
  const width = meta.width;
  const height = meta.height;
  const sampleW = 140;
  const sampleH = Math.max(1, Math.round(height * (sampleW / width)));
  const sample = await sharp(file)
    .resize(sampleW, sampleH, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer();

  const foreground = (x, y) => {
    const i = (y * sampleW + x) * 3;
    return luma(sample[i], sample[i + 1], sample[i + 2]) < 236;
  };

  let top = 0;
  let bottom = sampleH - 1;
  const rowInk = (y) => {
    let count = 0;
    let left = sampleW;
    let right = 0;
    for (let x = 0; x < sampleW; x += 1) {
      if (foreground(x, y)) {
        count += 1;
        left = Math.min(left, x);
        right = Math.max(right, x);
      }
    }
    return { count, left, right, width: count ? right - left : 0 };
  };

  while (top < bottom && rowInk(top).count < sampleW * 0.08) top += 1;
  while (bottom > top && rowInk(bottom).count < sampleW * 0.08) bottom -= 1;

  const rows = [];
  for (let y = top; y <= bottom; y += 1) rows.push({ y, ...rowInk(y) });
  const upper = rows.slice(0, Math.max(1, Math.floor(rows.length * 0.28)));
  const headWidth = median(upper.map((row) => row.width).filter(Boolean));
  let chin = rows[Math.min(rows.length - 1, Math.floor(rows.length * 0.42))].y;
  for (const row of rows) {
    if (row.y > top + headWidth * 0.55 && row.width > headWidth * 1.38) {
      chin = row.y;
      break;
    }
  }

  const head = rows.filter((row) => row.y >= top && row.y <= chin && row.width > 0);
  const left = Math.min(...head.map((row) => row.left));
  const right = Math.max(...head.map((row) => row.right));
  const center = (left + right) / 2;
  const side = Math.max(right - left, chin - top) * 1.16;
  const scaleX = width / sampleW;
  const scaleY = height / sampleH;
  let crop = Math.round(side * Math.max(scaleX, scaleY));
  let cropLeft = Math.round(center * scaleX - crop / 2);
  let cropTop = Math.round(top * scaleY - crop * 0.06);
  cropLeft = Math.max(0, Math.min(width - 8, cropLeft));
  cropTop = Math.max(0, Math.min(height - 8, cropTop));
  crop = Math.max(8, Math.min(crop, width - cropLeft, height - cropTop));

  const raw = await sharp(file)
    .extract({ left: cropLeft, top: cropTop, width: crop, height: crop })
    .resize(size, size, { fit: "fill", kernel: "lanczos3" })
    .removeAlpha()
    .raw()
    .toBuffer();

  const pixels = [];
  for (let i = 0; i < size * size; i += 1) {
    const r = raw[i * 3];
    const g = raw[i * 3 + 1];
    const b = raw[i * 3 + 2];
    const value = luma(r, g, b);
    const background = r > 232 && g > 232 && b > 232;
    pixels.push({ value, background });
  }

  const ink = pixels.filter((pixel) => !pixel.background).map((pixel) => pixel.value).sort((a, b) => a - b);
  const low = ink[Math.floor(ink.length * 0.06)] ?? 0;
  const high = ink[Math.floor(ink.length * 0.94)] ?? 255;
  const span = Math.max(24, high - low);

  return {
    crop: { left: cropLeft, top: cropTop, size: crop },
    levels: pixels.map((pixel) => {
      if (pixel.background) return 0;
      const stretched = Math.min(1, Math.max(0, (pixel.value - low) / span));
      const darkness = 1 - stretched;
      return Math.max(1, Math.min(6, Math.round(darkness * 6)));
    }),
  };
}
