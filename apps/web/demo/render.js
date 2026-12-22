/* global document */
/** Desenho do mapa e das imagens de rua, executado no Chromium por `generate.mjs`. */

const INK = '#1a1a1a';

function trace(ctx, poly, toPx) {
  ctx.beginPath();
  for (const [x, y] of poly) ctx.lineTo(...toPx(x, y));
  ctx.closePath();
}

/** Mapa de sprint ilustrativo, com cores aproximadas da ISSprOM (não são os valores oficiais). */
export function drawMap({ SIZE, volumes, surfaces, trees }, scale) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE.width * scale;
  canvas.height = SIZE.height * scale;
  const ctx = canvas.getContext('2d');
  const toPx = (x, y) => [x * scale, (SIZE.height - y) * scale];
  ctx.fillStyle = '#ead9c0';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.lineJoin = 'round';
  const fills = { grass: '#ffcf6b', path: '#ead9c0', water: '#4fb3e8' };
  for (const { kind, poly } of surfaces) {
    trace(ctx, poly, toPx);
    ctx.fillStyle = fills[kind];
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = (kind === 'water' ? 0.7 : 0.25) * scale;
    ctx.stroke();
  }
  for (const [x, y, r] of trees) {
    ctx.beginPath();
    ctx.arc(...toPx(x, y), r * 0.55 * scale, 0, 7);
    ctx.fillStyle = '#3d9b46';
    ctx.fill();
  }
  for (const { kind, poly, water } of volumes) {
    trace(ctx, poly, toPx);
    ctx.fillStyle = water ? '#4fb3e8' : { building: '#a8a6a3', wall: INK, hedge: '#23803a' }[kind];
    ctx.fill();
    if (kind === 'hedge') continue;
    ctx.strokeStyle = INK;
    ctx.lineWidth = (kind === 'building' ? 0.8 : 0.7) * scale;
    ctx.stroke();
  }
  // Linhas de norte magnético e moldura.
  ctx.strokeStyle = 'rgba(30, 90, 160, 0.55)';
  ctx.lineWidth = 0.25 * scale;
  for (let x = 50; x < SIZE.width; x += 75) {
    ctx.beginPath();
    ctx.moveTo(...toPx(x, 0));
    ctx.lineTo(...toPx(x, SIZE.height));
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = scale;
  ctx.strokeRect(0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x, y) {
  const ix = Math.floor(x),
    iy = Math.floor(y);
  const fx = x - ix,
    fy = y - iy;
  const u = fx * fx * (3 - 2 * fx),
    v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy),
    b = hash(ix + 1, iy),
    c = hash(ix, iy + 1),
    d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function inside(poly, x, y) {
  let result = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i],
      [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) result = !result;
  }
  return result;
}

const EYE = 1.65;
const SUN = (() => {
  const azimuth = (215 * Math.PI) / 180,
    elevation = (42 * Math.PI) / 180;
  return [
    Math.sin(azimuth) * Math.cos(elevation),
    Math.cos(azimuth) * Math.cos(elevation),
    Math.sin(elevation),
  ];
})();

/** Vista ao nível dos olhos, por lançamento de raios sobre os volumes, as árvores e o chão. */
export function drawView({ volumes, surfaces, trees }, camera, width, height) {
  const edges = volumes.flatMap((volume, index) =>
    volume.poly.map(([ax, ay], i) => {
      const [bx, by] = volume.poly[(i + 1) % volume.poly.length];
      return {
        volume,
        index,
        ax,
        ay,
        dx: bx - ax,
        dy: by - ay,
        length: Math.hypot(bx - ax, by - ay),
      };
    }),
  );
  const hitEdge = (edge, ox, oy, rx, ry) => {
    const det = rx * edge.dy - ry * edge.dx;
    if (Math.abs(det) < 1e-9) return undefined;
    const qx = edge.ax - ox,
      qy = edge.ay - oy;
    const t = (qx * edge.dy - qy * edge.dx) / det;
    const u = (qx * ry - qy * rx) / det;
    return t > 0.02 && u >= 0 && u <= 1 ? { t, u } : undefined;
  };
  const crowns = trees.flatMap(([x, y, r], i) => [
    { x, y, z: 3.4 + r * 0.8, r, i },
    { x: x + r * 0.45, y: y - r * 0.3, z: 3 + r * 0.55, r: r * 0.7, i },
    { x: x - r * 0.45, y: y + r * 0.35, z: 3.2 + r * 0.6, r: r * 0.7, i },
  ]);
  const hitCrown = (c, ox, oy, oz, dx, dy, dz) => {
    const px = ox - c.x,
      py = oy - c.y,
      pz = oz - c.z;
    const b = px * dx + py * dy + pz * dz;
    const d = b * b - (px * px + py * py + pz * pz - c.r * c.r);
    if (d < 0) return undefined;
    const t = -b - Math.sqrt(d);
    return t > 0.02 ? t : undefined;
  };
  const shaded = (x, y, z) => {
    for (const edge of edges) {
      const hit = hitEdge(edge, x, y, SUN[0], SUN[1]);
      if (hit !== undefined && z + hit.t * SUN[2] < edge.volume.h) return true;
    }
    return crowns.some(
      (c) =>
        hitCrown(c, x, y, z, ...SUN) !== undefined &&
        hash(Math.floor(x * 3), Math.floor(y * 3 + z * 3)) > 0.12,
    );
  };

  const wallColor = (edge, u, z) => {
    const { volume } = edge;
    const s = u * edge.length;
    let [r, g, b] = volume.color;
    let k = 0.94 + 0.1 * noise(s * 1.7, z * 1.7);
    if (volume.kind === 'hedge') k = 0.65 + 0.6 * noise(s * 7, z * 7);
    if (volume.kind === 'building' && volume.h > 4) {
      const bays = Math.max(1, Math.round(edge.length / 3.6));
      const bay = (u * bays) % 1,
        column = Math.floor(u * bays);
      const floors = Math.max(1, Math.floor((volume.h - 0.6) / 3.3)),
        floor = Math.floor(z / 3.3);
      const fz = z / 3.3 - floor;
      const door = floor === 0 && column % 6 === 2;
      if (door && bay > 0.28 && bay < 0.72 && fz < 0.72)
        [r, g, b] = bay > 0.48 && bay < 0.52 ? [40, 32, 28] : [92, 62, 46];
      else if (!door && floor < floors && bay > 0.27 && bay < 0.73 && fz > 0.3 && fz < 0.8) {
        const frame =
          bay < 0.31 || bay > 0.69 || fz < 0.34 || fz > 0.76 || Math.abs(bay - 0.5) < 0.012;
        const sky = 0.5 + 0.5 * hash(column + edge.index * 7, floor);
        [r, g, b] = frame ? [238, 236, 230] : [58 + 50 * sky, 76 + 60 * sky, 92 + 70 * sky];
      } else if (z < 0.7) k *= 0.78;
      else if (z > volume.h - 0.45) k *= 1.12;
    }
    return [r * k, g * k, b * k];
  };
  const groundColor = (x, y, distance) => {
    const detail = Math.max(0, 1 - distance / 60);
    let kind = 'paved';
    for (const surface of surfaces) if (inside(surface.poly, x, y)) kind = surface.kind;
    if (kind === 'grass') {
      const k =
        0.82 + 0.22 * noise(x * 0.6, y * 0.6) + 0.25 * detail * (noise(x * 14, y * 14) - 0.5);
      return [112 * k, 148 * k, 66 * k];
    }
    if (kind === 'water') {
      const k = 0.9 + 0.2 * noise(x * 1.2, y * 5);
      return [92 * k, 134 * k, 158 * k];
    }
    const k = 0.93 + 0.1 * noise(x * 0.8, y * 0.8);
    if (kind === 'path') return [206 * k, 190 * k, 160 * k];
    const joint = ((x % 1.2) + 1.2) % 1.2 < 0.05 || ((y % 1.2) + 1.2) % 1.2 < 0.05;
    const j = joint ? 1 - 0.18 * detail : 1;
    return [190 * k * j, 184 * k * j, 174 * k * j];
  };

  const heading = (camera.heading * Math.PI) / 180;
  const forward = [Math.sin(heading), Math.cos(heading)],
    right = [Math.cos(heading), -Math.sin(heading)];
  const focal = width / 2 / Math.tan((78 * Math.PI) / 360);
  const horizon = height * 0.56;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);

  for (let px = 0; px < width; px += 1) {
    const side = (px + 0.5 - width / 2) / focal;
    const rx = forward[0] + right[0] * side,
      ry = forward[1] + right[1] * side;
    const walls = edges
      .flatMap((edge) => {
        const hit = hitEdge(edge, camera.x, camera.y, rx, ry);
        return hit === undefined ? [] : [{ edge, ...hit }];
      })
      .sort((a, b) => a.t - b.t);
    const trunks = trees
      .flatMap(([x, y, r]) => {
        const qx = x - camera.x,
          qy = y - camera.y;
        const t = (qx * rx + qy * ry) / (rx * rx + ry * ry);
        const off = Math.hypot(qx - rx * t, qy - ry * t),
          radius = 0.07 * r;
        return t > 0.3 && off < radius
          ? [{ t, h: 3 + r * 0.4, shade: 0.6 + 0.4 * (1 - off / radius) }]
          : [];
      })
      .sort((a, b) => a.t - b.t);
    for (let py = 0; py < height; py += 1) {
      const up = (horizon - py - 0.5) / focal;
      const n = Math.hypot(rx, ry, up);
      const dx = rx / n,
        dy = ry / n,
        dz = up / n;
      let best = up < 0 ? EYE / -up : Infinity;
      let color, normal, point;
      const wall = walls.find(({ t, edge }) => {
        const z = EYE + up * t;
        return z >= 0 && z <= edge.volume.h;
      });
      if (wall !== undefined && wall.t < best) {
        best = wall.t;
        const { edge, u, t } = wall;
        const z = EYE + up * t;
        normal = [edge.dy / edge.length, -edge.dx / edge.length, 0];
        if (normal[0] * rx + normal[1] * ry > 0) normal = normal.map((v) => -v);
        color = wallColor(edge, u, z);
        point = [camera.x + rx * t + normal[0] * 0.05, camera.y + ry * t + normal[1] * 0.05, z];
      }
      const trunk = trunks.find(({ t, h }) => EYE + up * t < h && EYE + up * t >= 0);
      if (trunk !== undefined && trunk.t < best) {
        best = trunk.t;
        color = [104 * trunk.shade, 82 * trunk.shade, 62 * trunk.shade];
        normal = undefined;
        point = undefined;
      }
      for (const c of crowns) {
        const distance = hitCrown(c, camera.x, camera.y, EYE, dx, dy, dz);
        if (distance === undefined || distance / n >= best) continue;
        const hx = camera.x + dx * distance,
          hy = camera.y + dy * distance,
          hz = EYE + dz * distance;
        const leaf = noise(hx * 5 + hz * 3, hy * 5 - hz * 4);
        const nx = (hx - c.x) / c.r,
          ny = (hy - c.y) / c.r,
          nz = (hz - c.z) / c.r;
        // Bordos irregulares: descarta parte dos pontos rasantes.
        if (-(nx * dx + ny * dy + nz * dz) < 0.42 * leaf) continue;
        best = distance / n;
        const k =
          0.5 + 0.5 * Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) + 0.45 * (leaf - 0.5);
        const tone = 0.9 + 0.25 * hash(c.i, 3);
        color = [92 * k * tone, 134 * k * tone, 58 * k];
        normal = undefined;
        point = undefined;
      }
      if (color === undefined && best < Infinity) {
        const x = camera.x + rx * best,
          y = camera.y + ry * best;
        color = groundColor(x, y, best);
        normal = [0, 0, 1];
        point = [x, y, 0.01];
      }
      let rgb;
      if (color === undefined) {
        const h = Math.max(0, dz);
        const cloud =
          Math.max(
            0,
            noise((dx / (h + 0.12)) * 1.1 + 9, (dy / (h + 0.12)) * 1.1) * 0.7 +
              noise((dx / (h + 0.12)) * 3, (dy / (h + 0.12)) * 3) * 0.3 -
              0.5,
          ) * 1.6;
        rgb = [206 - 110 * h + 60 * cloud, 224 - 72 * h + 40 * cloud, 240 - 24 * h + 12 * cloud];
      } else {
        let light = 1;
        if (normal !== undefined && point !== undefined) {
          const facing = normal[0] * SUN[0] + normal[1] * SUN[1] + normal[2] * SUN[2];
          light = facing > 0 && !shaded(...point) ? 0.62 + 0.55 * facing : 0.56;
        }
        const haze = 1 - Math.exp(-(best * n) / 700);
        rgb = color.map((v, i) => v * light * (1 - haze) + [206, 220, 234][i] * haze);
      }
      const at = (py * width + px) * 4;
      image.data[at] = rgb[0];
      image.data[at + 1] = rgb[1];
      image.data[at + 2] = rgb[2];
      image.data[at + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  // Reduz para metade: suaviza os contornos.
  const output = document.createElement('canvas');
  output.width = width / 2;
  output.height = height / 2;
  const out = output.getContext('2d');
  out.imageSmoothingQuality = 'high';
  out.drawImage(canvas, 0, 0, output.width, output.height);
  return output.toDataURL('image/jpeg', 0.84);
}
