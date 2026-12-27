import { roundNice } from './format';
import type { GeometryVisualSpec } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';
const W = 560;
const H = 320;

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

function fmtCoord(coords: number[]): string {
  return coords.map((v) => roundNice(v)).join('; ');
}

function ensureArrowMarker(defs: SVGDefsElement, id: string, color: string) {
  const marker = el('marker', {
    id,
    viewBox: '0 0 10 10',
    refX: 8,
    refY: 5,
    markerWidth: 6.5,
    markerHeight: 6.5,
    orient: 'auto-start-reverse',
  });
  marker.appendChild(el('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: color }));
  defs.appendChild(marker);
}

/**
 * Dựng khung trực quan hình học Oxy (2D) hoặc Oxyz (3D kéo xoay góc nhìn).
 */
export function renderGeometryVisual(spec: GeometryVisualSpec): HTMLElement {
  const card = document.createElement('div');
  card.className = 'sc-viz-card';

  const head = document.createElement('div');
  head.className = 'sc-viz-head';
  const title = document.createElement('div');
  title.className = 'sc-viz-title';
  title.textContent =
    spec.dim === 3 ? 'Minh họa không gian Oxyz (kéo để xoay 3D)' : 'Minh họa mặt phẳng tọa độ Oxy';
  head.appendChild(title);

  const controls = document.createElement('div');
  controls.className = 'sc-graph-controls';
  head.appendChild(controls);
  card.appendChild(head);

  const svg = el('svg', {
    class: `sc-graph-svg${spec.dim === 3 ? ' is-3d' : ''}`,
    viewBox: `0 0 ${W} ${H}`,
    role: 'img',
    'aria-label': spec.dim === 3 ? 'Minh họa hình học 3D Oxyz' : 'Minh họa hình học 2D Oxy',
  });
  card.appendChild(svg);

  // Gom toàn bộ tọa độ để tự căn tỉ lệ
  const allCoords: number[][] = [[0, 0, 0]];
  spec.points.forEach((p) => allCoords.push(p.coords));
  spec.vectors.forEach((v) => allCoords.push(v.from, v.to));
  spec.segments?.forEach((s) => allCoords.push(s.from, s.to));

  const uid = Math.random().toString(36).slice(2, 8);

  if (spec.dim === 2) {
    const xs = allCoords.map((c) => c[0] ?? 0);
    const ys = allCoords.map((c) => c[1] ?? 0);
    const minX = Math.min(...xs) - 1.5;
    const maxX = Math.max(...xs) + 1.5;
    const minY = Math.min(...ys) - 1.5;
    const maxY = Math.max(...ys) + 1.5;
    const spanX = Math.max(2, maxX - minX);
    const spanY = Math.max(2, maxY - minY);
    const scale = Math.min((W - 72) / spanX, (H - 56) / spanY);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const toX = (x: number) => W / 2 + (x - cx) * scale;
    const toY = (y: number) => H / 2 - (y - cy) * scale;

    const defs = el('defs', {});
    ensureArrowMarker(defs, `arr-axis-${uid}`, '#94a3b8');
    ensureArrowMarker(defs, `arr-vec-${uid}`, '#1a73e8');
    ensureArrowMarker(defs, `arr-vec2-${uid}`, '#7c3aed');
    svg.appendChild(defs);

    // Lưới nhẹ
    const grid = el('g', { class: 'sc-g-grid' });
    const gStep = Math.max(1, Math.ceil(Math.max(spanX, spanY) / 10));
    for (let x = Math.floor(minX / gStep) * gStep; x <= maxX; x += gStep) {
      grid.appendChild(el('line', { x1: toX(x), y1: 16, x2: toX(x), y2: H - 16 }));
    }
    for (let y = Math.floor(minY / gStep) * gStep; y <= maxY; y += gStep) {
      grid.appendChild(el('line', { x1: 20, y1: toY(y), x2: W - 20, y2: toY(y) }));
    }
    svg.appendChild(grid);

    // Trục Ox, Oy
    svg.appendChild(
      el('line', {
        x1: 20,
        y1: toY(0),
        x2: W - 18,
        y2: toY(0),
        class: 'sc-g-axis',
        'marker-end': `url(#arr-axis-${uid})`,
      }),
    );
    svg.appendChild(
      el('line', {
        x1: toX(0),
        y1: H - 16,
        x2: toX(0),
        y2: 18,
        class: 'sc-g-axis',
        'marker-end': `url(#arr-axis-${uid})`,
      }),
    );
    const oxLbl = el('text', { x: W - 26, y: toY(0) - 8, class: 'sc-g-axis-lbl' });
    oxLbl.textContent = 'x';
    const oyLbl = el('text', { x: toX(0) + 8, y: 26, class: 'sc-g-axis-lbl' });
    oyLbl.textContent = 'y';
    const oLbl = el('text', { x: toX(0) - 14, y: toY(0) + 15, class: 'sc-g-tick' });
    oLbl.textContent = 'O';
    svg.append(oxLbl, oyLbl, oLbl);

    // Đoạn thẳng / trung tuyến
    spec.segments?.forEach((s) => {
      svg.appendChild(
        el('line', {
          x1: toX(s.from[0] ?? 0),
          y1: toY(s.from[1] ?? 0),
          x2: toX(s.to[0] ?? 0),
          y2: toY(s.to[1] ?? 0),
          stroke: s.dashed ? '#7c3aed' : '#64748b',
          'stroke-width': s.dashed ? 1.6 : 1.9,
          ...(s.dashed ? { 'stroke-dasharray': '5 4' } : {}),
        }),
      );
    });

    // Vectơ
    spec.vectors.forEach((v, idx) => {
      const color = v.color || (idx === 0 ? '#1a73e8' : '#7c3aed');
      const markerId = idx === 0 ? `arr-vec-${uid}` : `arr-vec2-${uid}`;
      const x1 = toX(v.from[0] ?? 0);
      const y1 = toY(v.from[1] ?? 0);
      const x2 = toX(v.to[0] ?? 0);
      const y2 = toY(v.to[1] ?? 0);
      svg.appendChild(
        el('line', {
          x1,
          y1,
          x2,
          y2,
          stroke: color,
          'stroke-width': 2.5,
          'marker-end': `url(#${markerId})`,
        }),
      );
      if (v.label) {
        const lbl = el('text', {
          x: (x1 + x2) / 2 + 6,
          y: (y1 + y2) / 2 - 8,
          fill: color,
          class: 'sc-geo-lbl',
        });
        lbl.textContent = v.label;
        svg.appendChild(lbl);
      }
    });

    // Điểm
    spec.points.forEach((pt) => {
      const px = toX(pt.coords[0] ?? 0);
      const py = toY(pt.coords[1] ?? 0);
      const color = pt.color || '#1a73e8';
      svg.appendChild(
        el('circle', { cx: px, cy: py, r: 4.5, fill: color, stroke: '#fff', 'stroke-width': 1.5 }),
      );
      const lbl = el('text', { x: px + 8, y: py - 7, class: 'sc-geo-pt-lbl' });
      lbl.textContent = `${pt.label}(${fmtCoord(pt.coords)})`;
      svg.appendChild(lbl);
    });

    return card;
  }

  // ---------- 3D Oxyz ----------
  const DEFAULT_YAW = 0.65;
  const DEFAULT_PITCH = 0.42;
  let yaw = DEFAULT_YAW;
  let pitch = DEFAULT_PITCH;

  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'sc-viz-btn';
  resetBtn.textContent = '↺ Góc chuẩn Oxyz';
  controls.appendChild(resetBtn);

  const maxAbs = Math.max(
    3,
    ...allCoords.flatMap((c) => [Math.abs(c[0] ?? 0), Math.abs(c[1] ?? 0), Math.abs(c[2] ?? 0)]),
  );
  const axisLen = maxAbs * 1.15;
  const scale = Math.min(W, H) / (axisLen * 2.55);

  const project = (x: number, y: number, z: number) => {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const rx = -sy * x + cy * y;
    const ry = cy * x + sy * y;
    const screenX = W / 2 + rx * scale;
    const screenY = H / 2 + 12 - (z * cp - ry * sp) * scale;
    return { x: screenX, y: screenY };
  };

  const draw3D = () => {
    svg.innerHTML = '';
    const defs = el('defs', {});
    ensureArrowMarker(defs, `arr-x-${uid}`, '#ef4444');
    ensureArrowMarker(defs, `arr-y-${uid}`, '#10b981');
    ensureArrowMarker(defs, `arr-z-${uid}`, '#2563eb');
    ensureArrowMarker(defs, `arr-v3-${uid}`, '#1a73e8');
    ensureArrowMarker(defs, `arr-v3b-${uid}`, '#7c3aed');
    svg.appendChild(defs);

    // Lưới nhẹ mặt phẳng Oxy
    const grid = el('g', { class: 'sc-g-grid' });
    const gMax = Math.ceil(axisLen * 0.75);
    const step = Math.max(1, Math.ceil(gMax / 4));
    for (let i = -gMax; i <= gMax; i += step) {
      const a = project(i, -gMax, 0);
      const b = project(i, gMax, 0);
      const c = project(-gMax, i, 0);
      const d = project(gMax, i, 0);
      grid.appendChild(el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y }));
      grid.appendChild(el('line', { x1: c.x, y1: c.y, x2: d.x, y2: d.y }));
    }
    svg.appendChild(grid);

    // 3 trục Ox, Oy, Oz
    const origin = project(0, 0, 0);
    const px = project(axisLen, 0, 0);
    const py = project(0, axisLen, 0);
    const pz = project(0, 0, axisLen);
    svg.appendChild(
      el('line', {
        x1: origin.x,
        y1: origin.y,
        x2: px.x,
        y2: px.y,
        stroke: '#ef4444',
        'stroke-width': 1.8,
        'marker-end': `url(#arr-x-${uid})`,
      }),
    );
    svg.appendChild(
      el('line', {
        x1: origin.x,
        y1: origin.y,
        x2: py.x,
        y2: py.y,
        stroke: '#10b981',
        'stroke-width': 1.8,
        'marker-end': `url(#arr-y-${uid})`,
      }),
    );
    svg.appendChild(
      el('line', {
        x1: origin.x,
        y1: origin.y,
        x2: pz.x,
        y2: pz.y,
        stroke: '#2563eb',
        'stroke-width': 1.8,
        'marker-end': `url(#arr-z-${uid})`,
      }),
    );
    const lx = el('text', { x: px.x + 6, y: px.y + 4, fill: '#ef4444', class: 'sc-geo-lbl' });
    lx.textContent = 'x';
    const ly = el('text', { x: py.x + 6, y: py.y + 4, fill: '#10b981', class: 'sc-geo-lbl' });
    ly.textContent = 'y';
    const lz = el('text', { x: pz.x + 6, y: pz.y + 4, fill: '#2563eb', class: 'sc-geo-lbl' });
    lz.textContent = 'z';
    svg.append(lx, ly, lz);

    // Đoạn thẳng / trung tuyến
    spec.segments?.forEach((s) => {
      const a = project(s.from[0] ?? 0, s.from[1] ?? 0, s.from[2] ?? 0);
      const b = project(s.to[0] ?? 0, s.to[1] ?? 0, s.to[2] ?? 0);
      svg.appendChild(
        el('line', {
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          stroke: s.dashed ? '#7c3aed' : '#64748b',
          'stroke-width': s.dashed ? 1.5 : 1.8,
          ...(s.dashed ? { 'stroke-dasharray': '5 4' } : {}),
        }),
      );
    });

    // Vectơ 3D
    spec.vectors.forEach((v, idx) => {
      const a = project(v.from[0] ?? 0, v.from[1] ?? 0, v.from[2] ?? 0);
      const b = project(v.to[0] ?? 0, v.to[1] ?? 0, v.to[2] ?? 0);
      const color = v.color || (idx === 0 ? '#1a73e8' : '#7c3aed');
      const markerId = idx === 0 ? `arr-v3-${uid}` : `arr-v3b-${uid}`;
      svg.appendChild(
        el('line', {
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          stroke: color,
          'stroke-width': 2.5,
          'marker-end': `url(#${markerId})`,
        }),
      );
      if (v.label) {
        const lbl = el('text', {
          x: (a.x + b.x) / 2 + 6,
          y: (a.y + b.y) / 2 - 6,
          fill: color,
          class: 'sc-geo-lbl',
        });
        lbl.textContent = v.label;
        svg.appendChild(lbl);
      }
    });

    // Đường gióng xuống mặt phẳng Oxy + điểm
    spec.points.forEach((pt) => {
      const x = pt.coords[0] ?? 0;
      const y = pt.coords[1] ?? 0;
      const z = pt.coords[2] ?? 0;
      const p3 = project(x, y, z);
      const pFloor = project(x, y, 0);
      if (Math.abs(z) > 1e-6) {
        svg.appendChild(
          el('line', {
            x1: p3.x,
            y1: p3.y,
            x2: pFloor.x,
            y2: pFloor.y,
            stroke: '#94a3b8',
            'stroke-width': 1,
            'stroke-dasharray': '3 3',
          }),
        );
      }
      const color = pt.color || '#1a73e8';
      svg.appendChild(
        el('circle', {
          cx: p3.x,
          cy: p3.y,
          r: 4.5,
          fill: color,
          stroke: '#fff',
          'stroke-width': 1.5,
        }),
      );
      const lbl = el('text', { x: p3.x + 8, y: p3.y - 6, class: 'sc-geo-pt-lbl' });
      lbl.textContent = `${pt.label}(${fmtCoord(pt.coords)})`;
      svg.appendChild(lbl);
    });
  };

  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  svg.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    svg.setPointerCapture(e.pointerId);
  });
  svg.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    yaw += dx * 0.01;
    pitch = Math.max(-1.25, Math.min(1.25, pitch + dy * 0.01));
    draw3D();
  });
  svg.addEventListener('pointerup', () => {
    dragging = false;
  });
  svg.addEventListener('pointercancel', () => {
    dragging = false;
  });

  resetBtn.addEventListener('click', () => {
    yaw = DEFAULT_YAW;
    pitch = DEFAULT_PITCH;
    draw3D();
  });

  draw3D();
  return card;
}
