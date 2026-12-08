const MAX_LOGO_DIMENSION = 2400;
const FILL_TOLERANCE = 38;
const HALO_SOFT_LIMIT = 56;

function clampByte(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function colorDistance(data, idx, bg) {
  const dr = data[idx] - bg[0];
  const dg = data[idx + 1] - bg[1];
  const db = data[idx + 2] - bg[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal membaca file gambar.'));
    };
    img.src = objectUrl;
  });
}

function detectBorderBackground(data, width, height) {
  const buckets = new Map();
  let totalOpaqueBorder = 0;
  let totalTransparentBorder = 0;
  let totalBorder = 0;

  const samplePixel = (x, y) => {
    totalBorder += 1;
    const offset = (y * width + x) * 4;
    if (data[offset + 3] < 25) {
      totalTransparentBorder += 1;
      return;
    }
    totalOpaqueBorder += 1;
    // Quantize to step 8 to resist minor JPEG artifacts
    const qr = Math.round(data[offset] / 8) * 8;
    const qg = Math.round(data[offset + 1] / 8) * 8;
    const qb = Math.round(data[offset + 2] / 8) * 8;
    const key = `${qr},${qg},${qb}`;
    const entry = buckets.get(key) || { count: 0, r: 0, g: 0, b: 0 };
    entry.count += 1;
    entry.r += data[offset];
    entry.g += data[offset + 1];
    entry.b += data[offset + 2];
    buckets.set(key, entry);
  };

  for (let x = 0; x < width; x += 1) {
    samplePixel(x, 0);
    if (height > 1) samplePixel(x, height - 1);
  }
  for (let y = 1; y < height - 1; y += 1) {
    samplePixel(0, y);
    if (width > 1) samplePixel(width - 1, y);
  }

  // Already has meaningful transparency along the perimeter
  if (totalBorder > 0 && totalTransparentBorder / totalBorder > 0.25) {
    return { alreadyTransparent: true, bg: null };
  }

  let best = null;
  for (const entry of buckets.values()) {
    if (!best || entry.count > best.count) {
      best = entry;
    }
  }

  if (!best || totalOpaqueBorder === 0) {
    return { alreadyTransparent: false, bg: null };
  }

  const bg = [
    Math.round(best.r / best.count),
    Math.round(best.g / best.count),
    Math.round(best.b / best.count),
  ];

  // Ensure border actually has a dominant uniform background color
  let matchedCount = 0;
  let checkedBorder = 0;
  for (let x = 0; x < width; x += 1) {
    checkedBorder += 1;
    if (colorDistance(data, x * 4, bg) <= FILL_TOLERANCE) matchedCount += 1;
    if (height > 1) {
      checkedBorder += 1;
      if (colorDistance(data, ((height - 1) * width + x) * 4, bg) <= FILL_TOLERANCE) {
        matchedCount += 1;
      }
    }
  }
  for (let y = 1; y < height - 1; y += 1) {
    checkedBorder += 1;
    if (colorDistance(data, y * width * 4, bg) <= FILL_TOLERANCE) matchedCount += 1;
    if (width > 1) {
      checkedBorder += 1;
      if (colorDistance(data, (y * width + (width - 1)) * 4, bg) <= FILL_TOLERANCE) {
        matchedCount += 1;
      }
    }
  }
  if (checkedBorder === 0 || matchedCount / checkedBorder < 0.35) {
    return { alreadyTransparent: false, bg: null };
  }

  return { alreadyTransparent: false, bg };
}

function trimTransparentCanvas(sourceCanvas, data, width, height) {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (data[(y * width + x) * 4 + 3] > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return sourceCanvas;
  }

  const pad = 2;
  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = cropW + pad * 2;
  out.height = cropH + pad * 2;
  const outCtx = out.getContext('2d');
  outCtx.drawImage(sourceCanvas, minX, minY, cropW, cropH, pad, pad, cropW, cropH);
  return out;
}

/**
 * Menghapus background solid/putih dari tepi gambar secara otomatis
 * menggunakan Edge-Seeded Flood Fill + Anti-Halo Color Decontamination,
 * lalu memangkas margin transparan agar logo tampil bersih di footer gelap.
 */
export async function removeLogoBackground(file) {
  if (!file) return file;

  const img = await loadImageFromFile(file);
  const rawW = img.naturalWidth || img.width || 400;
  const rawH = img.naturalHeight || img.height || 400;
  const scale = Math.min(1, MAX_LOGO_DIMENSION / Math.max(rawW, rawH));
  const width = Math.max(1, Math.round(rawW * scale));
  const height = Math.max(1, Math.round(rawH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (scale < 1) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }
  ctx.drawImage(img, 0, 0, width, height);

  // SVG dirender ke PNG transparan agar diterima endpoint upload backend
  if (file.type === 'image/svg+xml') {
    const svgBlob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!svgBlob) return file;
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'logo-mitra';
    return new File([svgBlob], `${baseName}.png`, { type: 'image/png' });
  }

  const imageData = ctx.getImageData(0, 0, width, height);
  const { data } = imageData;

  const { alreadyTransparent, bg } = detectBorderBackground(data, width, height);
  if (alreadyTransparent) {
    const trimmed = trimTransparentCanvas(canvas, data, width, height);
    // Hanya simpan ulang jika memangkas margin kosong yang signifikan (> 8px)
    if (trimmed.width < width - 8 || trimmed.height < height - 8) {
      const trimmedBlob = await new Promise((resolve) => trimmed.toBlob(resolve, 'image/png'));
      if (trimmedBlob) {
        const baseName = file.name.replace(/\.[^.]+$/, '') || 'logo-mitra';
        return new File([trimmedBlob], `${baseName}.png`, { type: 'image/png' });
      }
    }
    return file;
  }
  if (!bg) {
    return file;
  }

  const totalPixels = width * height;
  const visited = new Uint8Array(totalPixels);
  const bgMask = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (pixelIndex) => {
    if (visited[pixelIndex]) return;
    const offset = pixelIndex * 4;
    if (data[offset + 3] < 25 || colorDistance(data, offset, bg) <= FILL_TOLERANCE) {
      visited[pixelIndex] = 1;
      bgMask[pixelIndex] = 1;
      queue[tail] = pixelIndex;
      tail += 1;
    }
  };

  for (let x = 0; x < width; x += 1) {
    tryEnqueue(x);
    tryEnqueue((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y += 1) {
    tryEnqueue(y * width);
    tryEnqueue(y * width + (width - 1));
  }

  while (head < tail) {
    const p = queue[head];
    head += 1;
    const x = p % width;
    const y = (p - x) / width;

    if (x > 0) tryEnqueue(p - 1);
    if (x < width - 1) tryEnqueue(p + 1);
    if (y > 0) tryEnqueue(p - width);
    if (y < height - 1) tryEnqueue(p + width);
  }

  let opaqueRemaining = 0;

  // Terapkan alpha = 0 pada background + dekontaminasi warna di tepi batas logo
  for (let p = 0; p < totalPixels; p += 1) {
    const offset = p * 4;
    if (bgMask[p]) {
      data[offset + 3] = 0;
      continue;
    }

    const x = p % width;
    const y = (p - x) / width;
    const touchesBg =
      (x > 0 && bgMask[p - 1]) ||
      (x < width - 1 && bgMask[p + 1]) ||
      (y > 0 && bgMask[p - width]) ||
      (y < height - 1 && bgMask[p + width]);

    if (touchesBg) {
      const dist = colorDistance(data, offset, bg);
      if (dist < HALO_SOFT_LIMIT) {
        const alphaFactor = Math.max(0.32, Math.min(1, (dist - 14) / (HALO_SOFT_LIMIT - 14)));
        data[offset] = clampByte((data[offset] - (1 - alphaFactor) * bg[0]) / alphaFactor);
        data[offset + 1] = clampByte((data[offset + 1] - (1 - alphaFactor) * bg[1]) / alphaFactor);
        data[offset + 2] = clampByte((data[offset + 2] - (1 - alphaFactor) * bg[2]) / alphaFactor);
        data[offset + 3] = clampByte(data[offset + 3] * alphaFactor);
      }
    }

    if (data[offset + 3] > 10) {
      opaqueRemaining += 1;
    }
  }

  // Batalkan bila terlalu banyak bagian terhapus (mencegah logo kosong)
  if (opaqueRemaining < totalPixels * 0.01) {
    return file;
  }

  ctx.putImageData(imageData, 0, 0);
  const trimmedCanvas = trimTransparentCanvas(canvas, data, width, height);

  const blob = await new Promise((resolve) => trimmedCanvas.toBlob(resolve, 'image/png'));
  if (!blob) return file;

  const baseName = file.name.replace(/\.[^.]+$/, '') || 'logo-mitra';
  return new File([blob], `${baseName}.png`, { type: 'image/png' });
}
