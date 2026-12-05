export const W = 800;
export const H = 450;

export function rgb(r, g, b, a = 255) {
  return ((r & 255) | ((g & 255) << 8) | ((b & 255) << 16) | ((a & 255) << 24)) >>> 0;
}

export function shade(color, f) {
  const r = Math.max(0, Math.min(255, Math.round((color & 255) * f)));
  const g = Math.max(0, Math.min(255, Math.round(((color >>> 8) & 255) * f)));
  const b = Math.max(0, Math.min(255, Math.round(((color >>> 16) & 255) * f)));
  return rgb(r, g, b, color >>> 24);
}

export function mix(a, b, t) {
  const u = 1 - t;
  return rgb(
    (a & 255) * u + (b & 255) * t,
    ((a >>> 8) & 255) * u + ((b >>> 8) & 255) * t,
    ((a >>> 16) & 255) * u + ((b >>> 16) & 255) * t,
  );
}

export function hash(x, y) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return (n ^ (n >>> 16)) >>> 0;
}

export function buffer(w, h) {
  const bytes = new Uint8ClampedArray(w * h * 4);
  const pix = new Uint32Array(bytes.buffer);
  const api = {
    w,
    h,
    bytes,
    pix,
    dot(x, y, c) {
      x = x | 0;
      y = y | 0;
      if (!c || x < 0 || y < 0 || x >= w || y >= h) return;
      pix[y * w + x] = c;
    },
    blend(x, y, c) {
      x = x | 0;
      y = y | 0;
      const a = c >>> 24;
      if (!a || x < 0 || y < 0 || x >= w || y >= h) return;
      if (a === 255) {
        pix[y * w + x] = c;
        return;
      }
      const i = y * w + x;
      const d = pix[i];
      const t = a / 255;
      const u = 1 - t;
      pix[i] = rgb(
        (d & 255) * u + (c & 255) * t,
        ((d >>> 8) & 255) * u + ((c >>> 8) & 255) * t,
        ((d >>> 16) & 255) * u + ((c >>> 16) & 255) * t,
      );
    },
    rect(x, y, rw, rh, c) {
      const x0 = Math.max(0, x | 0);
      const y0 = Math.max(0, y | 0);
      const x1 = Math.min(w, (x + rw) | 0);
      const y1 = Math.min(h, (y + rh) | 0);
      for (let yy = y0; yy < y1; yy++) {
        const row = yy * w;
        for (let xx = x0; xx < x1; xx++) pix[row + xx] = c;
      }
    },
    disc(cx, cy, r, c, blendMode = false) {
      const r2 = r * r;
      for (let y = -r; y <= r; y++) {
        for (let x = -r; x <= r; x++) {
          if (x * x + y * y <= r2) {
            if (blendMode) api.blend(cx + x, cy + y, c);
            else api.dot(cx + x, cy + y, c);
          }
        }
      }
    },
  };
  return api;
}

export function blit(dst, src, dx, dy, scale = 1, clip = null) {
  if (!src) return;
  const dw = Math.max(1, Math.round(src.w * scale));
  const dh = Math.max(1, Math.round(src.h * scale));
  const x0 = Math.round(dx);
  const y0 = Math.round(dy);
  const minX = clip ? clip.x : 0;
  const minY = clip ? clip.y : 0;
  const maxX = clip ? clip.x + clip.w : dst.w;
  const maxY = clip ? clip.y + clip.h : dst.h;
  for (let y = 0; y < dh; y++) {
    const sy = Math.min(src.h - 1, Math.floor((y * src.h) / dh));
    const dy = y0 + y;
    if (dy < minY || dy >= maxY) continue;
    const srow = sy * src.w;
    const drow = dy * dst.w;
    for (let x = 0; x < dw; x++) {
      const dxp = x0 + x;
      if (dxp < minX || dxp >= maxX) continue;
      const sx = Math.min(src.w - 1, Math.floor((x * src.w) / dw));
      const c = src.pix[srow + sx];
      if ((c >>> 24) === 0) continue;
      dst.pix[drow + dxp] = c;
    }
  }
}
