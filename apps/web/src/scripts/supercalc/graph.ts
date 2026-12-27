import { roundNice } from './format';
import type { GraphFunctionSpec, VariationInterval, VariationPoint } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';
const VIEW_W = 640;
const VIEW_H = 360;
const PAD_L = 44;
const PAD_R = 20;
const PAD_T = 20;
const PAD_B = 34;

function fmtShort(n: number): string {
  const r = roundNice(n);
  if (Object.is(r, -0)) return '0';
  if (Math.abs(r) >= 1000) return r.toExponential(1);
  return String(Math.round(r * 1000) / 1000);
}

function makeEvalFn(exprStr: string, varName: string): ((v: number) => number) | null {
  try {
    const compiled = math.parse(exprStr).compile();
    return (v: number) => {
      try {
        const res = compiled.evaluate({ [varName]: v });
        return typeof res === 'number' && Number.isFinite(res) ? res : NaN;
      } catch {
        return NaN;
      }
    };
  } catch {
    return null;
  }
}

function dedupeSorted(arr: number[], tol = 1e-4): number[] {
  const sorted = arr.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  const out: number[] = [];
  for (const x of sorted) {
    const prev = out[out.length - 1];
    if (prev === undefined || Math.abs(x - prev) > tol) {
      out.push(roundNice(x));
    }
  }
  return out;
}

/**
 * Tìm nghiệm thực độc lập (chia khoảng + bisection) để tránh vòng lặp import với algebra.js/analysis.js.
 */
function findRealRoots(fn: (v: number) => number, lo: number, hi: number, step: number): number[] {
  const roots: number[] = [];
  for (let a = lo; a < hi; a += step) {
    const b = Math.min(hi, a + step);
    const fa = fn(a);
    const fb = fn(b);
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) continue;

    if (Math.abs(fa) < 1e-9) {
      roots.push(a);
      continue;
    }
    if (fa * fb < 0) {
      let left = a;
      let right = b;
      let fLeft = fa;
      for (let iter = 0; iter < 50; iter++) {
        const mid = (left + right) / 2;
        const fMid = fn(mid);
        if (!Number.isFinite(fMid)) break;
        if (Math.abs(fMid) < 1e-10 || Math.abs(right - left) < 1e-9) {
          roots.push(mid);
          break;
        }
        if (fLeft * fMid < 0) {
          right = mid;
        } else {
          left = mid;
          fLeft = fMid;
        }
      }
    }
  }
  return dedupeSorted(roots, 1e-3);
}

function unwrapParens(node: MathJsNode): MathJsNode {
  let cur = node;
  while (cur.isParenthesisNode && cur.content) {
    cur = cur.content;
  }
  return cur;
}

function formatLinearLabel(m: number, b: number): string {
  const rm = roundNice(m);
  const rb = roundNice(b);
  let s = rm === 1 ? 'x' : rm === -1 ? '-x' : `${rm}x`;
  if (rb > 0) s += ` + ${rb}`;
  else if (rb < 0) s += ` - ${Math.abs(rb)}`;
  return `y = ${s}`;
}

/**
 * Phân tích hàm số 1 biến thành đặc tả đồ thị & (tùy chọn) bảng biến thiên chuẩn SGK.
 * Không import từ algebra.js hay analysis.js để tránh circular import.
 */
export function analyzeFunctionForGraph(
  exprStr: string,
  varName = 'x',
  options: { includeVariationTable?: boolean } = {},
): GraphFunctionSpec | null {
  const evalF = makeEvalFn(exprStr, varName);
  if (!evalF) return null;

  // Kiểm tra hàm có ít nhất 3 giá trị hữu hạn trên [-10, 10]
  let finiteCount = 0;
  for (let x = -10; x <= 10; x += 0.5) {
    if (Number.isFinite(evalF(x))) finiteCount++;
  }
  if (finiteCount < 3) return null;

  let rootNode: MathJsNode;
  try {
    rootNode = unwrapParens(math.parse(exprStr));
  } catch {
    return null;
  }

  // 1. Tiệm cận đứng (nếu là phân thức u/v)
  const vertical: number[] = [];
  if (rootNode.isOperatorNode && rootNode.op === '/' && rootNode.args?.[0] && rootNode.args?.[1]) {
    const numFn = makeEvalFn(rootNode.args[0].toString(), varName);
    const denFn = makeEvalFn(rootNode.args[1].toString(), varName);
    if (numFn && denFn) {
      const denRoots = findRealRoots(denFn, -30, 30, 0.2);
      for (const r of denRoots) {
        const nv = numFn(r);
        if (!Number.isFinite(nv) || Math.abs(nv) > 1e-5) {
          vertical.push(r);
        }
      }
    }
  }

  // 2. Tiệm cận ngang / xiên bằng ước lượng tiệm cận tại x lớn (loại trừ hàm tuần hoàn)
  let horizontal: number | undefined;
  let slant: { m: number; b: number; label: string } | undefined;
  const fPos1 = evalF(1e3);
  const fPos2 = evalF(1e4);
  const fNeg1 = evalF(-1e3);
  const fNeg2 = evalF(-1e4);
  if (
    Number.isFinite(fPos1) &&
    Number.isFinite(fPos2) &&
    Number.isFinite(fNeg1) &&
    Number.isFinite(fNeg2)
  ) {
    if (
      Math.abs(fPos2 - fPos1) < 5e-2 &&
      Math.abs(fNeg2 - fNeg1) < 5e-2 &&
      Math.abs(fPos2 - fNeg2) < 5e-2
    ) {
      const cand = Math.round(fPos2 * 1e4) / 1e4;
      if (Math.abs(evalF(5e4) - cand) < 2e-2) {
        horizontal = roundNice(cand);
      }
    } else if (rootNode.isOperatorNode && rootNode.op === '/') {
      const mPos = fPos2 / 1e4;
      const mNeg = fNeg2 / -1e4;
      if (
        Number.isFinite(mPos) &&
        Number.isFinite(mNeg) &&
        Math.abs(mPos) > 1e-4 &&
        Math.abs(mPos - mNeg) < 1e-3
      ) {
        const m = Math.round(mPos * 1e4) / 1e4;
        const bPos = fPos2 - m * 1e4;
        const bNeg = fNeg2 - m * -1e4;
        if (Math.abs(bPos - bNeg) < 5e-2) {
          const b = Math.round(bPos * 1e4) / 1e4;
          const mNice = Math.abs(m - Math.round(m)) < 1e-3 ? Math.round(m) : roundNice(m);
          const bNice = Math.abs(b - Math.round(b)) < 1e-3 ? Math.round(b) : roundNice(b);
          slant = { m: mNice, b: bNice, label: formatLinearLabel(mNice, bNice) };
        }
      }
    }
  }

  // 3. Đạo hàm & cực trị
  let evalFp: ((v: number) => number) | null;
  const extrema: Array<{ x: number; y: number; kind: 'max' | 'min' }> = [];
  const criticalPoints: number[] = [];
  try {
    const drvNode = math.simplify(math.derivative(rootNode, varName));
    evalFp = makeEvalFn(drvNode.toString(), varName);
    if (evalFp) {
      const rawCrits = findRealRoots(evalFp, -25, 25, 0.25);
      for (const r of rawCrits) {
        if (vertical.some((v) => Math.abs(v - r) < 1e-2)) continue;
        const y = evalF(r);
        if (!Number.isFinite(y)) continue;
        criticalPoints.push(r);
        const eps = 0.05;
        const sl = Math.sign(evalFp(r - eps));
        const sr = Math.sign(evalFp(r + eps));
        if (sl > 0 && sr < 0) {
          extrema.push({ x: roundNice(r), y: roundNice(y), kind: 'max' });
        } else if (sl < 0 && sr > 0) {
          extrema.push({ x: roundNice(r), y: roundNice(y), kind: 'min' });
        }
      }
    }
  } catch {
    evalFp = null;
  }

  // 4. Giao trục Ox và Oy
  const xIntercepts = findRealRoots(evalF, -25, 25, 0.25).filter(
    (r) => !vertical.some((v) => Math.abs(v - r) < 1e-2),
  );
  const y0 = evalF(0);
  const yIntercept = Number.isFinite(y0) ? roundNice(y0) : null;

  const spec: GraphFunctionSpec = {
    kind: 'function',
    expr: exprStr,
    varName,
    asymptotes: {
      vertical,
      ...(horizontal !== undefined ? { horizontal } : {}),
      ...(slant ? { slant } : {}),
    },
    extrema,
    xIntercepts,
    yIntercept,
  };

  // 5. Bảng biến thiên (tùy chọn cho bài khảo sát / đơn điệu / cực trị / tiệm cận)
  if (options.includeVariationTable && evalFp) {
    const combined: Array<{ x: number; isDisc: boolean }> = [
      ...extrema.map((e) => ({ x: e.x, isDisc: false })),
      ...vertical.map((v) => ({ x: v, isDisc: true })),
    ].sort((a, b) => a.x - b.x);

    const points: VariationPoint[] = [];
    for (const item of combined) {
      const prev = points[points.length - 1];
      if (prev && Math.abs(prev.x - item.x) < 1e-3) continue;
      points.push({
        x: item.x,
        label: fmtShort(item.x),
        isDiscontinuity: item.isDisc,
        ...(item.isDisc ? {} : { y: roundNice(evalF(item.x)) }),
      });
    }

    const intervals: VariationInterval[] = [];
    const sampleXs: number[] = [];
    if (points.length === 0) {
      sampleXs.push(0);
    } else {
      const first = points[0];
      if (first) sampleXs.push(first.x - 1);
      for (let i = 0; i < points.length - 1; i++) {
        const cur = points[i];
        const nxt = points[i + 1];
        if (cur && nxt) sampleXs.push((cur.x + nxt.x) / 2);
      }
      const last = points[points.length - 1];
      if (last) sampleXs.push(last.x + 1);
    }

    for (const sx of sampleXs) {
      const slope = evalFp(sx);
      if (!Number.isFinite(slope) || Math.abs(slope) < 1e-9) {
        intervals.push({ sign: '0', trend: 'flat' });
      } else if (slope > 0) {
        intervals.push({ sign: '+', trend: 'up' });
      } else {
        intervals.push({ sign: '-', trend: 'down' });
      }
    }

    spec.variationTable = { points, intervals };
  }

  return spec;
}

/**
 * Dựng bảng biến thiên HTML chuẩn SGK gồm 3 hàng: x, y', y.
 */
export function renderVariationTable(spec: GraphFunctionSpec): HTMLElement | null {
  const vt = spec.variationTable;
  if (!vt) return null;

  const wrap = document.createElement('div');
  wrap.className = 'sc-vtable-wrap';

  const title = document.createElement('div');
  title.className = 'sc-vtable-title';
  title.textContent = `Bảng biến thiên của y = ${spec.expr}`;
  wrap.appendChild(title);

  const table = document.createElement('table');
  table.className = 'sc-vtable';

  // Hàng x
  const trX = document.createElement('tr');
  const thX = document.createElement('th');
  thX.textContent = spec.varName;
  trX.appendChild(thX);

  const addCell = (tr: HTMLTableRowElement, text: string, cls = '') => {
    const td = document.createElement('td');
    td.textContent = text;
    if (cls) td.className = cls;
    tr.appendChild(td);
    return td;
  };

  addCell(trX, '-∞', 'sc-vt-inf');
  vt.points.forEach((pt) => {
    addCell(trX, '', 'sc-vt-gap');
    addCell(trX, pt.label, 'sc-vt-pt');
  });
  addCell(trX, '', 'sc-vt-gap');
  addCell(trX, '+∞', 'sc-vt-inf');

  // Hàng y'
  const trD = document.createElement('tr');
  const thD = document.createElement('th');
  thD.textContent = "y'";
  trD.appendChild(thD);

  addCell(trD, '', 'sc-vt-inf');
  vt.intervals.forEach((iv, idx) => {
    addCell(
      trD,
      iv.sign,
      iv.sign === '+' ? 'sc-vt-sign is-pos' : iv.sign === '-' ? 'sc-vt-sign is-neg' : 'sc-vt-sign',
    );
    const pt = vt.points[idx];
    if (pt) {
      addCell(
        trD,
        pt.isDiscontinuity ? '‖' : '0',
        pt.isDiscontinuity ? 'sc-vt-asym' : 'sc-vt-zero',
      );
    }
  });
  addCell(trD, '', 'sc-vt-inf');

  // Hàng y
  const trY = document.createElement('tr');
  const thY = document.createElement('th');
  thY.textContent = 'y';
  trY.appendChild(thY);

  addCell(trY, '', 'sc-vt-inf');
  vt.intervals.forEach((iv, idx) => {
    const arrow = iv.trend === 'up' ? '↗' : iv.trend === 'down' ? '↘' : '→';
    addCell(
      trY,
      arrow,
      iv.trend === 'up'
        ? 'sc-vt-arrow is-up'
        : iv.trend === 'down'
          ? 'sc-vt-arrow is-down'
          : 'sc-vt-arrow',
    );
    const pt = vt.points[idx];
    if (pt) {
      addCell(
        trY,
        pt.isDiscontinuity ? '‖' : pt.y !== undefined ? fmtShort(pt.y) : '',
        pt.isDiscontinuity ? 'sc-vt-asym' : 'sc-vt-val',
      );
    }
  });
  addCell(trY, '', 'sc-vt-inf');

  table.appendChild(trX);
  table.appendChild(trD);
  table.appendChild(trY);
  wrap.appendChild(table);
  return wrap;
}

function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function computeNiceStep(span: number): number {
  const raw = span / 8;
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1e-6))));
  const norm = raw / pow;
  if (norm < 1.5) return pow;
  if (norm < 3.5) return 2 * pow;
  if (norm < 7.5) return 5 * pow;
  return 10 * pow;
}

/**
 * Dựng đồ thị hàm số SVG tương tác (pan, zoom, hover tooltip, tiệm cận, cực trị, giao trục).
 */
export function renderFunctionGraph(spec: GraphFunctionSpec): HTMLElement {
  const evalF = makeEvalFn(spec.expr, spec.varName);
  const card = document.createElement('div');
  card.className = 'sc-viz-card';

  const head = document.createElement('div');
  head.className = 'sc-viz-head';
  const title = document.createElement('div');
  title.className = 'sc-viz-title';
  title.textContent = `Đồ thị hàm số y = ${spec.expr}`;
  head.appendChild(title);

  const controls = document.createElement('div');
  controls.className = 'sc-graph-controls';
  const zoomInBtn = document.createElement('button');
  zoomInBtn.type = 'button';
  zoomInBtn.className = 'sc-viz-btn';
  zoomInBtn.textContent = '+';
  zoomInBtn.title = 'Phóng to';
  const zoomOutBtn = document.createElement('button');
  zoomOutBtn.type = 'button';
  zoomOutBtn.className = 'sc-viz-btn';
  zoomOutBtn.textContent = '−';
  zoomOutBtn.title = 'Thu nhỏ';
  const resetBtn = document.createElement('button');
  resetBtn.type = 'button';
  resetBtn.className = 'sc-viz-btn';
  resetBtn.textContent = '↺ Đặt lại';
  resetBtn.title = 'Đặt lại khung nhìn mặc định';
  controls.append(zoomInBtn, zoomOutBtn, resetBtn);
  head.appendChild(controls);
  card.appendChild(head);

  // Tính khung nhìn mặc định bao phủ các điểm đặc trưng
  const interestX: number[] = [-5, 5];
  const interestY: number[] = [-4, 4];
  spec.extrema?.forEach((p) => {
    if (Math.abs(p.x) <= 20 && Math.abs(p.y) <= 50) {
      interestX.push(p.x);
      interestY.push(p.y);
    }
  });
  spec.xIntercepts?.forEach((x) => {
    if (Math.abs(x) <= 20) interestX.push(x);
  });
  spec.asymptotes?.vertical.forEach((v) => {
    if (Math.abs(v) <= 20) interestX.push(v - 2, v + 2);
  });
  if (spec.asymptotes?.horizontal !== undefined && Math.abs(spec.asymptotes.horizontal) <= 30) {
    interestY.push(spec.asymptotes.horizontal - 2, spec.asymptotes.horizontal + 2);
  }
  if (
    spec.yIntercept !== null &&
    spec.yIntercept !== undefined &&
    Math.abs(spec.yIntercept) <= 30
  ) {
    interestY.push(spec.yIntercept);
  }

  const initXMin = Math.min(...interestX) - 1;
  const initXMax = Math.max(...interestX) + 1;
  const initYMin = Math.min(...interestY) - 1;
  const initYMax = Math.max(...interestY) + 1;

  let xMin = initXMin;
  let xMax = initXMax;
  let yMin = initYMin;
  let yMax = initYMax;

  const plotW = VIEW_W - PAD_L - PAD_R;
  const plotH = VIEW_H - PAD_T - PAD_B;

  const stage = document.createElement('div');
  stage.className = 'sc-graph-stage';
  const svg = createSvgEl('svg', {
    class: 'sc-graph-svg',
    viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
    role: 'img',
    'aria-label': `Đồ thị hàm số y = ${spec.expr}`,
  });
  const tooltip = document.createElement('div');
  tooltip.className = 'sc-graph-tooltip';
  tooltip.hidden = true;
  stage.append(svg, tooltip);
  card.appendChild(stage);

  const clipId = `sc-clip-${Math.random().toString(36).slice(2, 9)}`;

  const toPxX = (x: number) => PAD_L + ((x - xMin) / (xMax - xMin)) * plotW;
  const toPxY = (y: number) => PAD_T + ((yMax - y) / (yMax - yMin)) * plotH;
  const fromPxX = (px: number) => xMin + ((px - PAD_L) / plotW) * (xMax - xMin);

  function draw() {
    svg.innerHTML = '';

    const defs = createSvgEl('defs', {});
    const clip = createSvgEl('clipPath', { id: clipId });
    clip.appendChild(createSvgEl('rect', { x: PAD_L, y: PAD_T, width: plotW, height: plotH }));
    defs.appendChild(clip);
    svg.appendChild(defs);

    const xStep = computeNiceStep(xMax - xMin);
    const yStep = computeNiceStep(yMax - yMin);

    // Lưới tọa độ
    const gridG = createSvgEl('g', { class: 'sc-g-grid' });
    const xStart = Math.ceil(xMin / xStep) * xStep;
    for (let x = xStart; x <= xMax + 1e-9; x += xStep) {
      const px = toPxX(x);
      gridG.appendChild(createSvgEl('line', { x1: px, y1: PAD_T, x2: px, y2: VIEW_H - PAD_B }));
      if (Math.abs(x) > 1e-9) {
        const lbl = createSvgEl('text', {
          x: px,
          y: VIEW_H - PAD_B + 15,
          'text-anchor': 'middle',
          class: 'sc-g-tick',
        });
        lbl.textContent = fmtShort(x);
        svg.appendChild(lbl);
      }
    }
    const yStart = Math.ceil(yMin / yStep) * yStep;
    for (let y = yStart; y <= yMax + 1e-9; y += yStep) {
      const py = toPxY(y);
      gridG.appendChild(createSvgEl('line', { x1: PAD_L, y1: py, x2: VIEW_W - PAD_R, y2: py }));
      if (Math.abs(y) > 1e-9) {
        const lbl = createSvgEl('text', {
          x: PAD_L - 7,
          y: py + 4,
          'text-anchor': 'end',
          class: 'sc-g-tick',
        });
        lbl.textContent = fmtShort(y);
        svg.appendChild(lbl);
      }
    }
    svg.appendChild(gridG);

    // Trục tọa độ Ox, Oy
    if (yMin <= 0 && yMax >= 0) {
      const py0 = toPxY(0);
      svg.appendChild(
        createSvgEl('line', {
          x1: PAD_L,
          y1: py0,
          x2: VIEW_W - PAD_R,
          y2: py0,
          class: 'sc-g-axis',
        }),
      );
      const xLab = createSvgEl('text', {
        x: VIEW_W - PAD_R - 4,
        y: py0 - 6,
        class: 'sc-g-axis-lbl',
      });
      xLab.textContent = spec.varName;
      svg.appendChild(xLab);
    }
    if (xMin <= 0 && xMax >= 0) {
      const px0 = toPxX(0);
      svg.appendChild(
        createSvgEl('line', {
          x1: px0,
          y1: PAD_T,
          x2: px0,
          y2: VIEW_H - PAD_B,
          class: 'sc-g-axis',
        }),
      );
      const yLab = createSvgEl('text', { x: px0 + 6, y: PAD_T + 12, class: 'sc-g-axis-lbl' });
      yLab.textContent = 'y';
      svg.appendChild(yLab);
    }

    const clipped = createSvgEl('g', { 'clip-path': `url(#${clipId})` });

    // Tiệm cận
    spec.asymptotes?.vertical.forEach((vx) => {
      if (vx >= xMin && vx <= xMax) {
        const px = toPxX(vx);
        clipped.appendChild(
          createSvgEl('line', {
            x1: px,
            y1: PAD_T,
            x2: px,
            y2: VIEW_H - PAD_B,
            class: 'sc-g-asym',
          }),
        );
      }
    });
    if (spec.asymptotes?.horizontal !== undefined) {
      const hy = spec.asymptotes.horizontal;
      if (hy >= yMin && hy <= yMax) {
        const py = toPxY(hy);
        clipped.appendChild(
          createSvgEl('line', {
            x1: PAD_L,
            y1: py,
            x2: VIEW_W - PAD_R,
            y2: py,
            class: 'sc-g-asym',
          }),
        );
      }
    }
    if (spec.asymptotes?.slant) {
      const { m, b } = spec.asymptotes.slant;
      clipped.appendChild(
        createSvgEl('line', {
          x1: toPxX(xMin),
          y1: toPxY(m * xMin + b),
          x2: toPxX(xMax),
          y2: toPxY(m * xMax + b),
          class: 'sc-g-asym',
        }),
      );
    }

    // Đường cong hàm số (tách đoạn tại tiệm cận hoặc bước nhảy lớn)
    if (evalF) {
      const samples = 420;
      const ySpan = yMax - yMin;
      let seg: string[] = [];
      let prevX = NaN;
      let prevY = NaN;
      const vAsyms = spec.asymptotes?.vertical ?? [];

      const flush = () => {
        if (seg.length >= 2) {
          clipped.appendChild(
            createSvgEl('polyline', {
              points: seg.join(' '),
              fill: 'none',
              class: 'sc-g-curve',
            }),
          );
        }
        seg = [];
      };

      for (let i = 0; i <= samples; i++) {
        const x = xMin + ((xMax - xMin) * i) / samples;
        const y = evalF(x);
        const crossedAsym = Number.isFinite(prevX) && vAsyms.some((va) => prevX <= va && x >= va);
        if (
          !Number.isFinite(y) ||
          crossedAsym ||
          Math.abs(y) > Math.max(1e4, ySpan * 100) ||
          (Number.isFinite(prevY) && Math.abs(y - prevY) > ySpan * 2.5)
        ) {
          flush();
          prevX = x;
          prevY = NaN;
          continue;
        }
        seg.push(`${toPxX(x).toFixed(2)},${toPxY(y).toFixed(2)}`);
        prevX = x;
        prevY = y;
      }
      flush();
    }

    // Các điểm đặc biệt
    spec.xIntercepts?.forEach((rx) => {
      if (rx >= xMin && rx <= xMax) {
        clipped.appendChild(
          createSvgEl('circle', {
            cx: toPxX(rx),
            cy: toPxY(0),
            r: 4,
            class: 'sc-g-pt-root',
          }),
        );
      }
    });
    if (spec.yIntercept !== null && spec.yIntercept !== undefined) {
      if (spec.yIntercept >= yMin && spec.yIntercept <= yMax && xMin <= 0 && xMax >= 0) {
        clipped.appendChild(
          createSvgEl('circle', {
            cx: toPxX(0),
            cy: toPxY(spec.yIntercept),
            r: 4,
            class: 'sc-g-pt-root',
          }),
        );
      }
    }
    spec.extrema?.forEach((ext) => {
      if (ext.x >= xMin && ext.x <= xMax && ext.y >= yMin && ext.y <= yMax) {
        const cx = toPxX(ext.x);
        const cy = toPxY(ext.y);
        clipped.appendChild(
          createSvgEl('circle', {
            cx,
            cy,
            r: 5,
            class: ext.kind === 'max' ? 'sc-g-pt-max' : 'sc-g-pt-min',
          }),
        );
      }
    });

    svg.appendChild(clipped);

    // Chấm hover
    const hoverLine = createSvgEl('line', {
      x1: 0,
      y1: PAD_T,
      x2: 0,
      y2: VIEW_H - PAD_B,
      class: 'sc-g-hover-line',
      visibility: 'hidden',
    });
    const hoverDot = createSvgEl('circle', {
      cx: 0,
      cy: 0,
      r: 4.5,
      class: 'sc-g-hover-dot',
      visibility: 'hidden',
    });
    svg.append(hoverLine, hoverDot);

    svg.onpointermove = (e) => {
      if (dragging || !evalF) return;
      const rect = svg.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * VIEW_W;
      if (px < PAD_L || px > VIEW_W - PAD_R) {
        hoverLine.setAttribute('visibility', 'hidden');
        hoverDot.setAttribute('visibility', 'hidden');
        tooltip.hidden = true;
        return;
      }
      const x = fromPxX(px);
      const y = evalF(x);
      if (!Number.isFinite(y)) {
        hoverLine.setAttribute('visibility', 'hidden');
        hoverDot.setAttribute('visibility', 'hidden');
        tooltip.hidden = true;
        return;
      }
      const py = toPxY(y);
      hoverLine.setAttribute('x1', String(px));
      hoverLine.setAttribute('x2', String(px));
      hoverLine.setAttribute('visibility', 'visible');
      if (py >= PAD_T && py <= VIEW_H - PAD_B) {
        hoverDot.setAttribute('cx', String(px));
        hoverDot.setAttribute('cy', String(py));
        hoverDot.setAttribute('visibility', 'visible');
      } else {
        hoverDot.setAttribute('visibility', 'hidden');
      }
      tooltip.textContent = `(${fmtShort(x)}; ${fmtShort(y)})`;
      tooltip.hidden = false;
      const pctX = Math.min(82, Math.max(8, (px / VIEW_W) * 100));
      tooltip.style.left = `${pctX}%`;
    };
    svg.onpointerleave = () => {
      hoverLine.setAttribute('visibility', 'hidden');
      hoverDot.setAttribute('visibility', 'hidden');
      tooltip.hidden = true;
    };
  }

  // Pan bằng pointer drag
  let dragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let origBounds = { xMin, xMax, yMin, yMax };

  svg.addEventListener('pointerdown', (e) => {
    dragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    origBounds = { xMin, xMax, yMin, yMax };
    svg.setPointerCapture(e.pointerId);
    tooltip.hidden = true;
  });
  svg.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const rect = svg.getBoundingClientRect();
    const dx = ((e.clientX - dragStartX) / rect.width) * (origBounds.xMax - origBounds.xMin);
    const dy = ((e.clientY - dragStartY) / rect.height) * (origBounds.yMax - origBounds.yMin);
    xMin = origBounds.xMin - dx;
    xMax = origBounds.xMax - dx;
    yMin = origBounds.yMin + dy;
    yMax = origBounds.yMax + dy;
    draw();
  });
  svg.addEventListener('pointerup', () => {
    dragging = false;
  });
  svg.addEventListener('pointercancel', () => {
    dragging = false;
  });

  const zoom = (factor: number) => {
    const cx = (xMin + xMax) / 2;
    const cy = (yMin + yMax) / 2;
    const halfX = ((xMax - xMin) / 2) * factor;
    const halfY = ((yMax - yMin) / 2) * factor;
    xMin = cx - halfX;
    xMax = cx + halfX;
    yMin = cy - halfY;
    yMax = cy + halfY;
    draw();
  };

  zoomInBtn.addEventListener('click', () => zoom(0.75));
  zoomOutBtn.addEventListener('click', () => zoom(1.35));
  resetBtn.addEventListener('click', () => {
    xMin = initXMin;
    xMax = initXMax;
    yMin = initYMin;
    yMax = initYMax;
    draw();
  });

  draw();

  // Chú giải điểm đặc biệt
  const legendItems: string[] = [];
  if (spec.extrema && spec.extrema.length > 0) {
    spec.extrema.forEach((ext) => {
      legendItems.push(
        `${ext.kind === 'max' ? 'CĐ' : 'CT'}(${fmtShort(ext.x)}; ${fmtShort(ext.y)})`,
      );
    });
  }
  if (spec.asymptotes?.vertical.length) {
    legendItems.push(
      `TCĐ: ${spec.asymptotes.vertical.map((v) => `${spec.varName}=${fmtShort(v)}`).join(', ')}`,
    );
  }
  if (spec.asymptotes?.horizontal !== undefined) {
    legendItems.push(`TCN: y=${fmtShort(spec.asymptotes.horizontal)}`);
  }
  if (spec.asymptotes?.slant) {
    legendItems.push(`TCX: ${spec.asymptotes.slant.label}`);
  }
  if (legendItems.length > 0) {
    const legend = document.createElement('div');
    legend.className = 'sc-viz-legend';
    legend.textContent = legendItems.join(' · ');
    card.appendChild(legend);
  }

  return card;
}
