(function (root, create) {
  if (typeof module === 'object' && module.exports) module.exports = create(require('./scan-sheet'));
  else root.AGARTUU_SCAN_READER = create(root.AGARTUU_SCAN_SHEET);
})(globalThis, layout => {
  'use strict';

  function grayscale({ width, height, data }) {
    const pixels = new Uint8Array(width * height);
    for (let i = 0; i < pixels.length; i++) {
      const j = i * 4;
      pixels[i] = (data[j] * 77 + data[j + 1] * 150 + data[j + 2] * 29) >> 8;
    }
    return { width, height, pixels };
  }

  function markers({ width, height, pixels }, threshold) {
    const visited = new Uint8Array(pixels.length);
    const queue = new Int32Array(pixels.length);
    const candidates = [];
    const minimum = Math.max(20, pixels.length * 0.000075);
    for (let start = 0; start < pixels.length; start++) {
      if (visited[start] || pixels[start] >= threshold) continue;
      let head = 0, tail = 1, sumX = 0, sumY = 0;
      let x0 = width, x1 = 0, y0 = height, y1 = 0;
      visited[start] = 1;
      queue[0] = start;
      function add(index) {
        if (!visited[index] && pixels[index] < threshold) {
          visited[index] = 1;
          queue[tail++] = index;
        }
      }
      while (head < tail) {
        const point = queue[head++];
        const x = point % width, y = Math.floor(point / width);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x);
        y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        sumX += x; sumY += y;
        if (x) add(point - 1);
        if (x + 1 < width) add(point + 1);
        if (y) add(point - width);
        if (y + 1 < height) add(point + width);
      }
      const w = x1 - x0 + 1, h = y1 - y0 + 1;
      if (tail >= minimum && tail <= pixels.length * .025 && w / h >= .47 && w / h <= 2.13 && tail / (w * h) >= .64) {
        candidates.push({ x: sumX / tail, y: sumY / tail, area: tail });
      }
    }
    return candidates;
  }

  function transform(points) {
    const [a, b, c, d] = points;
    const ax = b[0] - c[0], bx = d[0] - c[0];
    const ay = b[1] - c[1], by = d[1] - c[1];
    const dx = a[0] - b[0] + c[0] - d[0], dy = a[1] - b[1] + c[1] - d[1];
    const denominator = ax * by - bx * ay;
    if (Math.abs(denominator) < 100) return null;
    const g = (dx * by - bx * dy) / denominator;
    const h = (ax * dy - dx * ay) / denominator;
    const ratios = [1, 1 + g, 1 + h, 1 + g + h];
    if (Math.min(...ratios) < .25 || Math.max(...ratios) > 4) return null;
    const [x0, y0] = layout.corners[0];
    const [x1, y1] = layout.corners[2];
    return (x, y) => {
      const u = (x - x0) / (x1 - x0), v = (y - y0) / (y1 - y0);
      const scale = 1 + g * u + h * v;
      return [
        (a[0] + (b[0] * (1 + g) - a[0]) * u + (d[0] * (1 + h) - a[0]) * v) / scale,
        (a[1] + (b[1] * (1 + g) - a[1]) * u + (d[1] * (1 + h) - a[1]) * v) / scale
      ];
    };
  }

  function inkDensity(image, project, x, y, radius, border) {
    function gray(dx, dy) {
      const location = project(x + dx, y + dy);
      const col = Math.round(location[0]), row = Math.round(location[1]);
      if (col < 0 || col >= image.width || row < 0 || row >= image.height) return 255;
      return image.pixels[row * image.width + col];
    }
    const background = [gray(border, 0), gray(-border, 0), gray(0, border), gray(0, -border)].sort((a, b) => a - b)[2];
    const darker = background - Math.max(23, background * .19);
    let dark = 0, samples = 0;
    for (let dy = -radius; dy <= radius; dy += 2) for (let dx = -radius; dx <= radius; dx += 2) {
      if (dx * dx + dy * dy > radius * radius) continue;
      if (gray(dx, dy) < darker) dark++;
      samples++;
    }
    return dark / samples;
  }

  function classify(densities) {
    const order = densities.map((density, option) => ({ density, option })).sort((a, b) => b.density - a.density);
    const [first, second] = order;
    if (first.density < .13) return { answer: null, status: 'blank' };
    if (first.density >= .43 && second.density < .24 && first.density - second.density >= .28) {
      return { answer: first.option, status: 'marked' };
    }
    return { answer: null, status: 'review' };
  }

  function fromCorners(image, points) {
    if (!Array.isArray(points) || points.length !== 4 ||
      points.some(point => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))) return null;
    const turns = points.map((a, i) => {
      const b = points[(i + 1) % 4], c = points[(i + 2) % 4];
      return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    });
    if (turns.some(turn => turn < image.width * image.height * .02)) return null;
    for (let rotation = 0; rotation < 4; rotation++) {
      const rotated = points.slice(rotation).concat(points.slice(0, rotation));
      const project = transform(rotated);
      if (!project) continue;
      const bits = Array.from({ length: 68 }, (_, i) => inkDensity(image, project, ...layout.cell(i), 5, 10) >= .56 ? 1 : 0);
      const code = layout.codeFromBits(bits);
      if (!code) continue;
      const rows = Array.from({ length: 30 }, (_, i) => {
        const densities = layout.bubbles(i).map(([x, y]) => inkDensity(image, project, x, y, 7, 18));
        return { ...classify(densities), densities };
      });
      return { code, rows, corners: rotated };
    }
    return null;
  }

  function read(source, manual) {
    const image = grayscale(source);
    if (manual) return fromCorners(image, manual);
    for (const threshold of [115, 155]) {
      const found = markers(image, threshold).sort((a, b) => b.area - a.area);
      if (found.length < 4) continue;
      const largest = found[0].area;
      const strong = found.filter(marker => marker.area >= largest * .18).slice(0, 18);
      const ranked = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([dx, dy]) =>
        strong.slice().sort((a, b) => (dx * (b.x - a.x) / image.width + dy * (b.y - a.y) / image.height)).slice(0, 2));
      for (let mask = 0; mask < 16; mask++) {
        const selected = ranked.map((options, index) => options[(mask >> index) & 1]);
        if (selected.some(marker => !marker) || new Set(selected).size !== 4) continue;
        const result = fromCorners(image, selected.map(({ x, y }) => [x, y]));
        if (result) return result;
      }
    }
    return null;
  }

  return { read, classify, transform };
});
