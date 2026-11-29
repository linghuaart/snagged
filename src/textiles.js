import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  return canvas;
}

function toTexture(canvas, renderer, srgb = false) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildBrushedWool(renderer) {
  const size = 256;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const data = img.data;
  const rand = mulberry32(4217);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const twill = Math.sin(((x + y) / 4.0) * Math.PI * 2) * 0.5 + 0.5;
      const warp = Math.sin((x / 2.5) * Math.PI * 2) * 0.18;
      const weft = Math.sin((y / 2.5) * Math.PI * 2) * 0.16;
      const n = (rand() - 0.5) * 0.34;
      const v = Math.max(0, Math.min(1, 0.52 + (twill - 0.5) * 0.24 + warp + weft + n));
      const c = Math.round(v * 255);
      const idx = (y * size + x) * 4;
      data[idx] = c;
      data[idx + 1] = c;
      data[idx + 2] = c;
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  ctx.lineWidth = 0.8;
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 4 + rand() * 11;
    const ang = (rand() - 0.5) * 0.9 + Math.PI * 0.45;
    const lum = rand() > 0.5 ? 215 : 80;
    ctx.strokeStyle = `rgba(${lum},${lum},${lum},0.075)`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  return { canvas, map: toTexture(canvas, renderer, false) };
}

function buildFishnet(renderer) {
  const size = 256;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const step = 64;
  const strokeLines = (width, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    for (const slope of [-1, 1]) {
      ctx.beginPath();
      for (let k = -size * 2; k <= size * 2; k += step) {
        ctx.moveTo(k, 0);
        ctx.lineTo(k + slope * size, size);
      }
      ctx.stroke();
    }
  };

  strokeLines(12.5, 'rgba(255,255,255,0.28)');
  strokeLines(8.5, 'rgba(255,255,255,0.92)');
  strokeLines(4.0, 'rgba(255,255,255,1.0)');

  ctx.fillStyle = 'rgba(255,255,255,1.0)';
  for (let y = 0; y <= size; y += step * 0.5) {
    const offset = ((Math.round(y / (step * 0.5)) % 2) * step) * 0.5;
    for (let x = offset; x <= size; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, 5.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return { canvas, map: toTexture(canvas, renderer, false) };
}

/**
 * Architectural sheer vertical pinstripe rib pattern (复古竖条暗纹).
 */
function buildPinstripe(renderer) {
  const size = 256;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cols = 4;
  const step = size / cols;
  for (let i = 0; i < cols; i++) {
    const cx = i * step + step * 0.5;
    // Main crisp ribbed vertical wale
    const g = ctx.createLinearGradient(cx - 12, 0, cx + 12, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.0)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.96)');
    g.addColorStop(0.72, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - 12, 0, 24, size);

    // Subtle flanking hairline dot stitch
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let y = 4; y < size; y += 16) {
      ctx.fillRect(cx - 17, y, 2, 7);
      ctx.fillRect(cx + 15, y, 2, 7);
    }
  }

  return { canvas, map: toTexture(canvas, renderer, false) };
}

function buildLace(renderer) {
  const size = 512;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.26)';
  ctx.lineWidth = 1.4;
  const hex = 16;
  for (const slope of [-1, 1]) {
    ctx.beginPath();
    for (let k = -size * 2; k <= size * 2; k += hex) {
      ctx.moveTo(k, 0);
      ctx.lineTo(k + slope * size, size);
    }
    ctx.stroke();
  }

  const tiled = (fn) => {
    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        ctx.save();
        ctx.translate(ox, oy);
        fn();
        ctx.restore();
      }
    }
  };

  tiled(() => {
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 5.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let y = 0; y <= size; y += 4) {
      const t = (y / size) * Math.PI * 2;
      const x1 = size * 0.25 + Math.sin(t) * 68;
      if (y === 0) ctx.moveTo(x1, y);
      else ctx.lineTo(x1, y);
    }
    ctx.stroke();

    ctx.beginPath();
    for (let y = 0; y <= size; y += 4) {
      const t = (y / size) * Math.PI * 2;
      const x2 = size * 0.75 - Math.sin(t) * 68;
      if (y === 0) ctx.moveTo(x2, y);
      else ctx.lineTo(x2, y);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.58)';
    ctx.lineWidth = 3.0;
    const drawTendril = (cx, cy, r, a0, a1) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1);
      ctx.stroke();
    };
    drawTendril(128, 128, 42, 0.2, 4.4);
    drawTendril(384, 384, 42, 0.2, 4.4);
    drawTendril(384, 128, 36, 1.5, 5.6);
    drawTendril(128, 384, 36, 1.5, 5.6);
  });

  const drawFlower = (cx, cy, radius, petals, rot) => {
    tiled(() => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);

      for (let i = 0; i < petals; i++) {
        ctx.save();
        ctx.rotate((i / petals) * Math.PI * 2);
        ctx.beginPath();
        ctx.ellipse(radius * 0.56, 0, radius * 0.48, radius * 0.27, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.62)';
        ctx.fill();
        ctx.lineWidth = 4.2;
        ctx.strokeStyle = 'rgba(255,255,255,0.96)';
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(radius * 0.22, 0);
        ctx.lineTo(radius * 0.78, 0);
        ctx.lineWidth = 2.0;
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.stroke();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fill();
      ctx.lineWidth = 4.0;
      ctx.strokeStyle = 'rgba(255,255,255,1.0)';
      ctx.stroke();

      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2 + 0.3;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * radius * 0.14, Math.sin(a) * radius * 0.14, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.fill();
      }
      ctx.restore();
    });
  };

  const drawLeaf = (cx, cy, rx, ry, ang) => {
    tiled(() => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-rx, 0);
      ctx.quadraticCurveTo(0, -ry, rx, 0);
      ctx.quadraticCurveTo(0, ry, -rx, 0);
      ctx.fillStyle = 'rgba(255,255,255,0.52)';
      ctx.fill();
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.stroke();
      ctx.restore();
    });
  };

  drawFlower(128, 128, 66, 6, 0.2);
  drawFlower(384, 384, 66, 6, 0.7);
  drawFlower(384, 128, 44, 5, 0.45);
  drawFlower(128, 384, 44, 5, 1.05);
  drawFlower(256, 256, 30, 5, 0.1);
  drawFlower(0, 0, 28, 5, 0.6);

  drawLeaf(210, 74, 36, 15, -0.55);
  drawLeaf(48, 198, 34, 14, 0.72);
  drawLeaf(462, 318, 36, 15, -0.62);
  drawLeaf(304, 440, 34, 14, 0.58);
  drawLeaf(256, 162, 26, 11, 1.12);
  drawLeaf(256, 350, 26, 11, -1.12);
  drawLeaf(162, 256, 26, 11, 0.25);
  drawLeaf(350, 256, 26, 11, -0.25);

  return { canvas, map: toTexture(canvas, renderer, false) };
}

function buildTartan(renderer, palette) {
  const size = 256;
  const canvas = makeCanvas(size);
  const ctx = canvas.getContext('2d');
  const [cBase, cDark, cMid, cAccent] = palette;
  const rgb = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

  ctx.fillStyle = rgb(cBase);
  ctx.fillRect(0, 0, size, size);

  const drawBands = (vertical) => {
    const bands = [
      { pos: 0, w: 46, color: cDark, alpha: 0.78 },
      { pos: 54, w: 12, color: cMid, alpha: 0.65 },
      { pos: 72, w: 6, color: cDark, alpha: 0.82 },
      { pos: 112, w: 32, color: cMid, alpha: 0.68 },
      { pos: 125, w: 6, color: cAccent, alpha: 0.88 },
      { pos: 170, w: 8, color: cDark, alpha: 0.84 },
      { pos: 186, w: 18, color: cDark, alpha: 0.76 },
      { pos: 214, w: 4, color: cAccent, alpha: 0.86 },
      { pos: 230, w: 16, color: cMid, alpha: 0.65 },
    ];
    for (const b of bands) {
      ctx.fillStyle = rgb(b.color, vertical ? b.alpha * 0.56 : b.alpha);
      if (vertical) ctx.fillRect(b.pos, 0, b.w, size);
      else ctx.fillRect(0, b.pos, size, b.w);
    }
  };

  drawBands(false);
  drawBands(true);

  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  const rand = mulberry32(9913);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const twill = ((x + y) & 3) < 2 ? 1.045 : 0.955;
      const micro = 1.0 + (rand() - 0.5) * 0.04;
      const f = twill * micro;
      const i = (y * size + x) * 4;
      d[i] = Math.min(255, Math.round(d[i] * f));
      d[i + 1] = Math.min(255, Math.round(d[i + 1] * f));
      d[i + 2] = Math.min(255, Math.round(d[i + 2] * f));
    }
  }
  ctx.putImageData(img, 0, 0);

  return { canvas, map: toTexture(canvas, renderer, true) };
}

export function createTextiles(renderer) {
  const brushedWool = buildBrushedWool(renderer);
  const fishnet = buildFishnet(renderer);
  const lace = buildLace(renderer);
  const pinstripe = buildPinstripe(renderer);
  const blueTartan = buildTartan(renderer, [
    [117, 137, 154],
    [54, 74, 96],
    [85, 103, 125],
    [205, 206, 190],
  ]);
  const redTartan = buildTartan(renderer, [
    [147, 48, 53],
    [71, 42, 50],
    [40, 38, 47],
    [193, 141, 116],
  ]);

  return {
    brushedWool: brushedWool.map,
    brushedWoolCanvas: brushedWool.canvas,
    stockings: [
      { name: '墨黑', ivory: 0, pattern: 0, gloss: 1.0, sheerBoost: 1.0, tint: [0.052, 0.054, 0.060], sheen: [0.76, 0.72, 0.69] },
      { name: '珍珠白', ivory: 1, pattern: 0, gloss: 1.0, sheerBoost: 1.0, tint: [0.925, 0.910, 0.882], sheen: [1.0, 0.99, 0.96] },
      { name: '黑色细网格', ivory: 0, pattern: 1, gloss: 1.0, sheerBoost: 1.0, map: fishnet.map, canvas: fishnet.canvas, repeat: [26, 40], tint: [0.035, 0.036, 0.042], sheen: [0.74, 0.71, 0.68] },
      { name: '白色蕾丝提花', ivory: 1, pattern: 2, gloss: 1.0, sheerBoost: 1.0, map: lace.map, canvas: lace.canvas, repeat: [5, 11], tint: [0.94, 0.93, 0.90], sheen: [1.0, 0.99, 0.96] },
      { name: '焦糖棕', ivory: 0, pattern: 0, gloss: 1.15, sheerBoost: 0.96, tint: [0.185, 0.105, 0.072], sheen: [0.92, 0.76, 0.64] },
      { name: '竖条暗纹', ivory: 0, pattern: 3, gloss: 1.05, sheerBoost: 1.0, map: pinstripe.map, canvas: pinstripe.canvas, repeat: [11, 20], tint: [0.056, 0.058, 0.066], sheen: [0.78, 0.75, 0.72] },
      { name: '水光油亮黑', ivory: 0, pattern: 0, gloss: 1.95, sheerBoost: 1.24, tint: [0.026, 0.028, 0.036], sheen: [0.84, 0.85, 0.90] },
      { name: '勃艮第酒红', ivory: 0, pattern: 0, gloss: 1.35, sheerBoost: 1.18, tint: [0.195, 0.022, 0.048], sheen: [0.84, 0.42, 0.50] },
    ],
    skirts: [
      { name: '墨黑双线百褶短裙', short: '墨黑双线', style: 0 },
      { name: '灰蓝格纹百褶短裙', short: '灰蓝格纹', style: 1, map: blueTartan.map, canvas: blueTartan.canvas },
      { name: '红黑格纹百褶短裙', short: '红黑格纹', style: 2, map: redTartan.map, canvas: redTartan.canvas },
      { name: '白色短裙', short: '白色短裙', style: 3 },
      { name: '驼色毛呢百褶短裙', short: '驼色毛呢', style: 4 },
    ],
  };
}

export function renderStockingSwatch(canvas, styleIndex, wardrobe, denier = 20) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const item = wardrobe.stockings[styleIndex] || wardrobe.stockings[0];
  const isIvory = item.ivory === 1;
  const denT = (denier - 8) / 52;

  ctx.clearRect(0, 0, w, h);

  const skinGrad = ctx.createLinearGradient(0, 0, w, h);
  skinGrad.addColorStop(0, '#c89b84');
  skinGrad.addColorStop(0.45, '#deb49e');
  skinGrad.addColorStop(1, '#a97d6a');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, w, h);

  if (item.pattern === 0) {
    const baseAlpha = isIvory ? 0.62 + denT * 0.34 : 0.78 + denT * 0.20;
    const g = ctx.createLinearGradient(0, 0, w, h * 0.85);
    if (isIvory) {
      g.addColorStop(0, `rgba(218,214,206,${baseAlpha})`);
      g.addColorStop(0.35, `rgba(248,246,240,${Math.min(0.97, baseAlpha + 0.14)})`);
      g.addColorStop(0.62, `rgba(210,206,198,${baseAlpha})`);
      g.addColorStop(1, `rgba(235,232,225,${baseAlpha})`);
    } else if (styleIndex === 4) {
      // Espresso / caramel bronze sheer
      const a = 0.68 + denT * 0.26;
      g.addColorStop(0, `rgba(56,31,20,${Math.min(0.96, a + 0.14)})`);
      g.addColorStop(0.42, `rgba(128,82,58,${a * 0.88})`);
      g.addColorStop(0.72, `rgba(64,37,24,${Math.min(0.96, a + 0.10)})`);
      g.addColorStop(1, `rgba(98,60,40,${a})`);
    } else if (styleIndex === 6) {
      // Liquid-silk high-gloss sheer oil black
      const a = 0.64 + denT * 0.26;
      g.addColorStop(0, `rgba(12,14,18,${Math.min(0.96, a + 0.18)})`);
      g.addColorStop(0.32, `rgba(116,118,128,${a * 0.76})`);
      g.addColorStop(0.48, `rgba(195,192,196,${a * 0.68})`);
      g.addColorStop(0.68, `rgba(18,20,26,${Math.min(0.96, a + 0.16)})`);
      g.addColorStop(1, `rgba(42,45,54,${a})`);
    } else if (styleIndex === 7) {
      // Editorial Burgundy wine sheer
      const a = 0.70 + denT * 0.24;
      g.addColorStop(0, `rgba(68,14,24,${Math.min(0.96, a + 0.14)})`);
      g.addColorStop(0.42, `rgba(148,44,62,${a * 0.84})`);
      g.addColorStop(0.72, `rgba(74,16,28,${Math.min(0.96, a + 0.12)})`);
      g.addColorStop(1, `rgba(116,30,46,${a})`);
    } else {
      g.addColorStop(0, `rgba(20,22,27,${Math.min(0.98, baseAlpha + 0.16)})`);
      g.addColorStop(0.42, `rgba(68,70,76,${baseAlpha * 0.90})`);
      g.addColorStop(0.70, `rgba(26,28,33,${Math.min(0.98, baseAlpha + 0.12)})`);
      g.addColorStop(1, `rgba(48,50,56,${baseAlpha})`);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = isIvory ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 4) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 12, h);
      ctx.stroke();
    }
  } else if (item.pattern === 1) {
    ctx.fillStyle = 'rgba(26,28,33,0.22)';
    ctx.fillRect(0, 0, w, h);
    const tile = document.createElement('canvas');
    tile.width = tile.height = 36;
    const tctx = tile.getContext('2d');
    tctx.drawImage(item.canvas, 0, 0, 36, 36);
    tctx.globalCompositeOperation = 'source-in';
    tctx.fillStyle = '#15171c';
    tctx.fillRect(0, 0, 36, 36);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat');
    ctx.fillRect(0, 0, w, h);
  } else if (item.pattern === 3) {
    // Sheer charcoal + architectural vertical pinstripe ribs
    ctx.fillStyle = `rgba(24,26,32,${0.54 + denT * 0.28})`;
    ctx.fillRect(0, 0, w, h);
    const tile = document.createElement('canvas');
    tile.width = tile.height = 56;
    const tctx = tile.getContext('2d');
    tctx.drawImage(item.canvas, 0, 0, 56, 56);
    tctx.globalCompositeOperation = 'source-in';
    tctx.fillStyle = '#101218';
    tctx.fillRect(0, 0, 56, 56);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat');
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.fillStyle = 'rgba(242,238,230,0.45)';
    ctx.fillRect(0, 0, w, h);
    const tile = document.createElement('canvas');
    tile.width = tile.height = 112;
    const tctx = tile.getContext('2d');
    tctx.drawImage(item.canvas, 0, 0, 112, 112);
    tctx.globalCompositeOperation = 'source-in';
    tctx.fillStyle = '#faf8f2';
    tctx.fillRect(0, 0, 112, 112);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat');
    ctx.fillRect(0, 0, w, h);
  }

  const shade = ctx.createLinearGradient(0, 0, w, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.24)');
  shade.addColorStop(0.28, 'rgba(255,255,255,0.08)');
  shade.addColorStop(0.55, 'rgba(0,0,0,0.03)');
  shade.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
}

export function renderSkirtSwatch(canvas, skirtIndex, wardrobe) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const item = wardrobe.skirts[skirtIndex] || wardrobe.skirts[0];

  ctx.clearRect(0, 0, w, h);

  if (skirtIndex === 0) {
    ctx.fillStyle = '#25272c';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = ctx.createPattern(wardrobe.brushedWoolCanvas, 'repeat');
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#c5c1b6';
    ctx.fillRect(0, h * 0.72, w, h * 0.065);
    ctx.fillRect(0, h * 0.83, w, h * 0.065);
  } else if (skirtIndex === 3) {
    ctx.fillStyle = '#e9e7e0';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = ctx.createPattern(wardrobe.brushedWoolCanvas, 'repeat');
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  } else if (skirtIndex === 4) {
    // Editorial warm camel brushed wool
    ctx.fillStyle = '#b49470';
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = ctx.createPattern(wardrobe.brushedWoolCanvas, 'repeat');
    ctx.fillRect(0, 0, w, h);
    ctx.globalAlpha = 1;
  } else {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 128;
    tile.getContext('2d').drawImage(item.canvas, 0, 0, 128, 128);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat');
    ctx.fillRect(0, 0, w, h);
  }

  const pleats = 7;
  for (let i = 0; i < pleats; i++) {
    const x0 = (i / pleats) * w;
    const pw = w / pleats;
    const g = ctx.createLinearGradient(x0, 0, x0 + pw, 0);
    g.addColorStop(0, 'rgba(0,0,0,0.34)');
    g.addColorStop(0.18, 'rgba(255,255,255,0.09)');
    g.addColorStop(0.82, 'rgba(0,0,0,0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0.32)');
    ctx.fillStyle = g;
    ctx.fillRect(x0, 0, pw, h);
  }
}
