import { roundNice } from './format';

function parsePointsFromText(str) {
  const list = [];
  const ptRegex =
    /(?:([A-Za-z]\w*)\s*)?[([]\s*(-?\d*\.?\d+(?:\/[0-9]+)?)\s*[,;]\s*(-?\d*\.?\d+(?:\/[0-9]+)?)(?:\s*[,;]\s*(-?\d*\.?\d+(?:\/[0-9]+)?))?\s*[)\]]/g;
  let match;
  while ((match = ptRegex.exec(str)) !== null) {
    const defaultName = list.length === 0 ? 'A' : list.length === 1 ? 'B' : 'C';
    const name = match[1] || defaultName;
    const coords = [math.evaluate(match[2]), math.evaluate(match[3])];
    if (match[4] !== undefined) coords.push(math.evaluate(match[4]));
    list.push({ name, coords });
  }
  return list;
}

export function doVectorAB(ptA, ptB, nameA = 'A', nameB = 'B') {
  if (ptA.length !== ptB.length)
    throw new Error('Hai điểm phải cùng số chiều không gian (2D hoặc 3D).');
  const dim = ptA.length;
  const res = ptB.map((b, i) => b - ptA[i]);
  const resTex = res.map((v) => roundNice(v)).join(';\\; ');
  const resVal = res.map((v) => roundNice(v)).join('; ');
  let stepTex;
  if (dim === 2) {
    stepTex = `(${roundNice(ptB[0])} - (${roundNice(ptA[0])});\\; ${roundNice(ptB[1])} - (${roundNice(ptA[1])})) = (${resTex})`;
  } else {
    stepTex = `(${roundNice(ptB[0])} - (${roundNice(ptA[0])});\\; ${roundNice(ptB[1])} - (${roundNice(ptA[1])});\\; ${roundNice(ptB[2])} - (${roundNice(ptA[2])})) = (${resTex})`;
  }
  const len = math.norm(res);
  const dimStr = dim === 2 ? 'Oxy (2D)' : 'Oxyz (3D)';
  return {
    value: `(${resVal})`,
    latex: `\\vec{${nameA}${nameB}} = (x_{${nameB}} - x_{${nameA}};\\; y_{${nameB}} - y_{${nameA}}${dim === 3 ? `;\\; z_{${nameB}} - z_{${nameA}}` : ''}) = ${stepTex}`,
    detail: `<strong>Tọa độ vectơ $\\vec{${nameA}${nameB}}$</strong> trong ${dimStr} • Độ dài $|\\vec{${nameA}${nameB}}| = ${roundNice(len)}$`,
    visual: {
      kind: 'geometry',
      dim: dim === 3 ? 3 : 2,
      points: [
        { label: nameA, coords: ptA, color: '#1a73e8' },
        { label: nameB, coords: ptB, color: '#7c3aed' },
      ],
      vectors: [{ label: `${nameA}${nameB}`, from: ptA, to: ptB, color: '#1a73e8' }],
    },
  };
}

export function doMidpoint(ptA, ptB, nameA = 'A', nameB = 'B') {
  if (ptA.length !== ptB.length)
    throw new Error('Hai điểm phải cùng số chiều không gian (2D hoặc 3D).');
  const dim = ptA.length;
  const res = ptA.map((a, i) => (a + ptB[i]) / 2);
  const resTex = res.map((v) => roundNice(v)).join(';\\; ');
  const resVal = res.map((v) => roundNice(v)).join('; ');
  let stepTex;
  if (dim === 2) {
    stepTex = `\\left( \\frac{${roundNice(ptA[0])} + (${roundNice(ptB[0])})}{2};\\; \\frac{${roundNice(ptA[1])} + (${roundNice(ptB[1])})}{2} \\right) = (${resTex})`;
  } else {
    stepTex = `\\left( \\frac{${roundNice(ptA[0])} + (${roundNice(ptB[0])})}{2};\\; \\frac{${roundNice(ptA[1])} + (${roundNice(ptB[1])})}{2};\\; \\frac{${roundNice(ptA[2])} + (${roundNice(ptB[2])})}{2} \\right) = (${resTex})`;
  }
  const dimStr = dim === 2 ? 'Oxy (2D)' : 'Oxyz (3D)';
  return {
    value: `(${resVal})`,
    latex: `M = ${stepTex}`,
    detail: `<strong>Tọa độ trung điểm $M$ của đoạn $${nameA}${nameB}$</strong> trong ${dimStr}`,
    visual: {
      kind: 'geometry',
      dim: dim === 3 ? 3 : 2,
      points: [
        { label: nameA, coords: ptA, color: '#1a73e8' },
        { label: nameB, coords: ptB, color: '#1a73e8' },
        { label: 'M', coords: res, color: '#db2777' },
      ],
      vectors: [],
      segments: [{ from: ptA, to: ptB }],
    },
  };
}

export function doCentroid(ptA, ptB, ptC, nameA = 'A', nameB = 'B', nameC = 'C') {
  if (ptA.length !== ptB.length || ptB.length !== ptC.length)
    throw new Error('Các điểm phải cùng số chiều không gian.');
  const dim = ptA.length;
  const res = ptA.map((a, i) => (a + ptB[i] + ptC[i]) / 3);
  const resTex = res.map((v) => roundNice(v)).join(';\\; ');
  const resVal = res.map((v) => roundNice(v)).join('; ');
  const dimStr = dim === 2 ? 'Oxy (2D)' : 'Oxyz (3D)';
  const mBC = ptB.map((b, i) => (b + ptC[i]) / 2);
  const mCA = ptC.map((c, i) => (c + ptA[i]) / 2);
  const mAB = ptA.map((a, i) => (a + ptB[i]) / 2);
  return {
    value: `(${resVal})`,
    latex: `G = \\left( ${resTex} \\right)`,
    detail: `<strong>Tọa độ trọng tâm $G$ của tam giác $${nameA}${nameB}${nameC}$</strong> trong ${dimStr}`,
    visual: {
      kind: 'geometry',
      dim: dim === 3 ? 3 : 2,
      points: [
        { label: nameA, coords: ptA, color: '#1a73e8' },
        { label: nameB, coords: ptB, color: '#1a73e8' },
        { label: nameC, coords: ptC, color: '#1a73e8' },
        { label: 'G', coords: res, color: '#db2777' },
      ],
      vectors: [],
      segments: [
        { from: ptA, to: ptB },
        { from: ptB, to: ptC },
        { from: ptC, to: ptA },
        { from: ptA, to: mBC, dashed: true },
        { from: ptB, to: mCA, dashed: true },
        { from: ptC, to: mAB, dashed: true },
      ],
    },
  };
}

export function handleVectorCommand(body, _raw) {
  const pts = parsePointsFromText(body);
  if (pts.length >= 2) {
    return doVectorAB(pts[0].coords, pts[1].coords, pts[0].name, pts[1].name);
  }
  throw new Error(
    'Vui lòng nhập 2 điểm để tìm vectơ, ví dụ: vecto A(1,2), B(3,4) hoặc vecto A(1,2,3), B(4,5,6)',
  );
}

export function handleMidpointCommand(body, _raw) {
  const pts = parsePointsFromText(body);
  if (pts.length >= 2) {
    return doMidpoint(pts[0].coords, pts[1].coords, pts[0].name, pts[1].name);
  }
  throw new Error('Vui lòng nhập 2 điểm để tìm trung điểm, ví dụ: trung điểm A(1,2), B(3,4)');
}

export function handleCentroidCommand(body, _raw) {
  const pts = parsePointsFromText(body);
  if (pts.length >= 3) {
    return doCentroid(
      pts[0].coords,
      pts[1].coords,
      pts[2].coords,
      pts[0].name,
      pts[1].name,
      pts[2].name,
    );
  }
  throw new Error(
    'Vui lòng nhập 3 điểm để tìm trọng tâm tam giác, ví dụ: trọng tâm A(1,2), B(3,4), C(5,6)',
  );
}
