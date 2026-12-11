import { roundNice, floatToFrac } from './format';

function parseList(s) {
  return String(s)
    .split(',')
    .map(function (t) {
      return parseFloat(t.trim());
    })
    .filter(function (v) {
      return !isNaN(v);
    });
}

function gcd(a, b) {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

function assertProb(v, label) {
  if (isNaN(v) || v < -1e-9 || v > 1 + 1e-9) {
    throw new Error(label + ' phải là số trong đoạn [0; 1].');
  }
  return v;
}

export function tryStatIntercept(expr) {
  const statMatch = expr.match(/^(mean|median|variance|std)\(\[([^\]]+)\]\)$/i);
  if (!statMatch) return null;
  const fn = statMatch[1].toLowerCase();
  const val = math.evaluate(expr);
  const labels = {
    mean: 'Trung bình',
    median: 'Trung vị',
    variance: 'Phương sai',
    std: 'Độ lệch chuẩn',
  };
  const symbols = { mean: '\\overline{x}', median: 'M_e', variance: 'S^2', std: 'S' };
  const numText = statMatch[2].replace(/,/g, '; ');
  return {
    value: String(roundNice(val)),
    latex: `${symbols[fn]} = ${roundNice(val)}`,
    detail: `<strong>${labels[fn]}</strong> của mẫu số liệu $\\{${numText}\\}$`,
  };
}

export function doPerm(n) {
  if (!Number.isInteger(n) || n < 0) throw new Error('Hoán vị yêu cầu n nguyên không âm.');
  if (n > 170) throw new Error('n quá lớn (n ≤ 170 để tránh tràn số).');
  const val = math.permutations(n);
  return {
    value: String(val),
    latex: `P_{${n}} = ${n}! = ${val}`,
    detail: `<strong>Hoán vị</strong> tập hợp gồm ${n} phần tử ($P_n = n!$)`,
  };
}

export function doArrange(n, k) {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0) {
    throw new Error('Chỉnh hợp yêu cầu n, k nguyên không âm.');
  }
  if (k > n) throw new Error(`Chỉnh hợp A_${n}^{${k}}: yêu cầu k ≤ n.`);
  const val = math.permutations(n, k);
  return {
    value: String(val),
    latex: `A_{${n}}^{${k}} = \\frac{${n}!}{(${n}-${k})!} = ${val}`,
    detail: `<strong>Chỉnh hợp chập ${k} của ${n}</strong> ($A_n^k$)`,
  };
}

export function doCombine(n, k) {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0) {
    throw new Error('Tổ hợp yêu cầu n, k nguyên không âm.');
  }
  const val = k > n ? 0 : math.combinations(n, k);
  return {
    value: String(val),
    latex: `C_{${n}}^{${k}} = \\frac{${n}!}{${k}!(${n}-${k})!} = ${val}`,
    detail: `<strong>Tổ hợp chập ${k} của ${n}</strong> ($C_n^k$)`,
  };
}

export function doProb(a, b) {
  if (b === 0) throw new Error('Tổng số kết quả có thể phải khác 0.');
  if (a < -1e-9 || a > b + 1e-9) throw new Error('Số kết quả thuận lợi phải thoả 0 ≤ a ≤ b.');
  const val = a / b;
  const pct = roundNice(val * 100);
  let texFrac, strFrac;
  if (Number.isInteger(a) && Number.isInteger(b)) {
    const g = gcd(a, b);
    const ra = a / g,
      rb = b / g;
    texFrac = `\\frac{${ra}}{${rb}}`;
    strFrac = `${ra}/${rb}`;
  } else {
    texFrac = String(roundNice(val));
    strFrac = floatToFrac(val) || String(roundNice(val));
  }
  return {
    value: `${strFrac} ≈ ${roundNice(val)} (${pct}%)`,
    latex: `P = \\frac{${a}}{${b}} = ${texFrac} = ${roundNice(val)} \\approx ${pct}\\%`,
    detail: `<strong>Xác suất cổ điển</strong>: $P = \\frac{\\text{số kết quả thuận lợi}}{\\text{tổng số kết quả}}$`,
  };
}

export function doCondProb(pab, pb) {
  assertProb(pb, 'P(B)');
  if (pb <= 1e-12) throw new Error('P(B) phải lớn hơn 0.');
  assertProb(pab, 'P(A∩B)');
  if (pab > pb + 1e-9) throw new Error('Yêu cầu P(A∩B) ≤ P(B).');
  const r = pab / pb;
  return {
    value: String(roundNice(r)),
    latex: `P(A|B) = \\frac{P(A \\cap B)}{P(B)} = \\frac{${roundNice(pab)}}{${roundNice(pb)}} = ${roundNice(r)}`,
    detail: `<strong>Xác suất có điều kiện</strong> của $A$ khi $B$ đã xảy ra`,
  };
}

export function doTotalProb(pa, pba, pbac) {
  assertProb(pa, 'P(A)');
  assertProb(pba, 'P(B|A)');
  assertProb(pbac, "P(B|A')");
  const pb = pa * pba + (1 - pa) * pbac;
  const part2 = roundNice((1 - pa) * pbac);
  return {
    value: String(roundNice(pb)),
    latex: `\\begin{aligned} P(B) &= P(A) \\cdot P(B|A) + P(A') \\cdot P(B|A') \\\\ &= ${roundNice(pa)} \\cdot ${roundNice(pba)} + ${roundNice(1 - pa)} \\cdot ${roundNice(pbac)} \\\\ &= ${roundNice(pa * pba)} + ${part2} = ${roundNice(pb)} \\end{aligned}`,
    detail: `<strong>Công thức xác suất toàn phần</strong> với giả thuyết $A$ và $A'$`,
  };
}

export function doBayes(pa, pba, pbac) {
  assertProb(pa, 'P(A)');
  assertProb(pba, 'P(B|A)');
  assertProb(pbac, "P(B|A')");
  const num = pa * pba;
  const den = pa * pba + (1 - pa) * pbac;
  if (den <= 1e-12) throw new Error('P(B) = 0 nên không áp dụng được công thức Bayes.');
  const r = num / den;
  return {
    value: String(roundNice(r)),
    latex: `P(A|B) = \\frac{P(A) \\cdot P(B|A)}{P(A) \\cdot P(B|A) + P(A') \\cdot P(B|A')} = \\frac{${roundNice(num)}}{${roundNice(den)}} = ${roundNice(r)}`,
    detail: `<strong>Công thức Bayes</strong>: tính $P(A|B)$ từ giả thuyết $A$ và $A'$`,
  };
}

function parseGroupBody(bodyStr) {
  const segs = String(bodyStr).split('|');
  const groups = [];
  let freqSeg = null;
  const gRe = /\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/g;
  for (const seg of segs) {
    const ms = [...seg.matchAll(gRe)];
    if (ms.length) {
      ms.forEach(function (m) {
        groups.push({ a: parseFloat(m[1]), b: parseFloat(m[2]) });
      });
    } else if (seg.trim() !== '' && /^-?[\d.,\s]+$/.test(seg.trim())) {
      freqSeg = seg;
    }
  }
  if (groups.length < 2) throw new Error('Cần ít nhất 2 nhóm dạng (a;b). Ví dụ: (2;4) (4;6) (6;8)');
  let freqs;
  if (freqSeg !== null) {
    freqs = parseList(freqSeg);
    if (freqs.length !== groups.length) {
      throw new Error(`Số tần số (${freqs.length}) phải bằng số nhóm (${groups.length}).`);
    }
  } else {
    freqs = groups.map(() => 1);
  }
  groups.forEach(function (g, i) {
    g.f = freqs[i];
    g.mid = (g.a + g.b) / 2;
    g.h = Math.abs(g.b - g.a);
    if (g.h <= 0) throw new Error('Độ dài mỗi nhóm phải khác 0.');
  });
  return groups;
}

function quartileAt(sorted, pos) {
  let cum = 0,
    g = null,
    cfPrev = 0;
  for (let i = 0; i < sorted.length; i++) {
    cum += sorted[i].f;
    if (cum >= pos - 1e-9) {
      g = sorted[i];
      break;
    }
    cfPrev = cum;
  }
  if (!g) {
    g = sorted[sorted.length - 1];
    cfPrev = cum - g.f;
  }
  const value = g.a + ((pos - cfPrev) / g.f) * g.h;
  return { value, group: g, cfPrev, pos };
}

function computeGroupStats(groups) {
  const sorted = groups.slice().sort(function (u, v) {
    return u.a - v.a;
  });
  const n = sorted.reduce(function (s, g) {
    return s + g.f;
  }, 0);
  let sum = 0;
  sorted.forEach(function (g) {
    sum += g.f * g.mid;
  });
  const mean = sum / n;
  let sqSum = 0;
  sorted.forEach(function (g) {
    sqSum += g.f * (g.mid - mean) * (g.mid - mean);
  });
  const variance = sqSum / n;
  const std = Math.sqrt(variance);

  const q1 = quartileAt(sorted, n / 4);
  const q2 = quartileAt(sorted, n / 2);
  const q3 = quartileAt(sorted, (3 * n) / 4);
  const median = q2.value;
  const iqr = q3.value - q1.value;

  let maxI = 0;
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].f > sorted[maxI].f) maxI = i;
  }
  const mf = sorted[maxI];
  const d1 = maxI > 0 ? mf.f - sorted[maxI - 1].f : mf.f;
  const d2 = maxI < sorted.length - 1 ? mf.f - sorted[maxI + 1].f : mf.f;
  const mode = d1 + d2 > 0 ? mf.a + (d1 / (d1 + d2)) * mf.h : mf.a;

  return {
    sorted,
    n,
    mean,
    variance,
    std,
    q1,
    q2,
    q3,
    median,
    iqr,
    medianGroup: q2.group,
    cfPrev: q2.cfPrev,
    modeGroup: mf,
    mode,
  };
}

export function doGroupedStat(kind, bodyStr) {
  const groups = parseGroupBody(bodyStr);
  const n = groups.reduce(function (s, g) {
    return s + g.f;
  }, 0);
  const groupsTex = groups
    .map(function (g) {
      return `\\left(${roundNice(g.a)};${roundNice(g.b)}\\right)`;
    })
    .join(';\\; ');

  if (kind === 'groupMean') {
    let sum = 0;
    groups.forEach(function (g) {
      sum += g.f * g.mid;
    });
    const mean = sum / n;
    const terms = groups
      .map(function (g) {
        return `${roundNice(g.f)} \\cdot ${roundNice(g.mid)}`;
      })
      .join(' + ');
    return {
      value: String(roundNice(mean)),
      latex: `\\overline{x} = \\frac{\\sum n_i x_i}{n} = \\frac{${terms}}{${roundNice(n)}} = ${roundNice(mean)}`,
      detail: `<strong>Trung bình ghép nhóm</strong>, $x_i$ là giá trị đại diện (giữa nhóm) của các nhóm $${groupsTex}$`,
    };
  }

  if (kind === 'groupVar' || kind === 'groupStd') {
    let sum = 0;
    groups.forEach(function (g) {
      sum += g.f * g.mid;
    });
    const mean = sum / n;
    let sqSum = 0;
    groups.forEach(function (g) {
      sqSum += g.f * (g.mid - mean) * (g.mid - mean);
    });
    const variance = sqSum / n;
    const terms = groups
      .map(function (g) {
        return `${roundNice(g.f)}(${roundNice(g.mid)} - ${roundNice(mean)})^2`;
      })
      .join(' + ');
    if (kind === 'groupVar') {
      return {
        value: String(roundNice(variance)),
        latex: `S^2 = \\frac{\\sum n_i (x_i - \\overline{x})^2}{n} = \\frac{${terms}}{${roundNice(n)}} = ${roundNice(variance)}`,
        detail: `<strong>Phương sai ghép nhóm</strong> với $\\overline{x} = ${roundNice(mean)}$`,
      };
    }
    return {
      value: String(roundNice(Math.sqrt(variance))),
      latex: `S = \\sqrt{S^2} = \\sqrt{${roundNice(variance)}} = ${roundNice(Math.sqrt(variance))}`,
      detail: `<strong>Độ lệch chuẩn ghép nhóm</strong>, với $S^2 = ${roundNice(variance)}$, $\\overline{x} = ${roundNice(mean)}$`,
    };
  }

  if (kind === 'groupMedian') {
    const sorted = groups.slice().sort(function (u, v) {
      return u.a - v.a;
    });
    let cum = 0;
    const pos = n / 2;
    let mg = null,
      cfPrev = 0;
    for (let i = 0; i < sorted.length; i++) {
      cum += sorted[i].f;
      if (cum >= pos - 1e-9) {
        mg = sorted[i];
        break;
      }
      cfPrev = cum;
    }
    if (!mg) {
      mg = sorted[sorted.length - 1];
      cfPrev = cum - mg.f;
    }
    const me = mg.a + ((pos - cfPrev) / mg.f) * mg.h;
    return {
      value: String(roundNice(me)),
      latex: `M_e = L + \\frac{\\frac{n}{2} - c}{n_{M_e}} \\cdot h = ${roundNice(mg.a)} + \\frac{${roundNice(pos)} - ${roundNice(cfPrev)}}{${roundNice(mg.f)}} \\cdot ${roundNice(mg.h)} = ${roundNice(me)}`,
      detail: `<strong>Trung vị ghép nhóm</strong>: nhóm chứa $M_e$ là $\\left(${roundNice(mg.a)};${roundNice(mg.b)}\\right)$, với $n = ${roundNice(n)}$, $c = ${roundNice(cfPrev)}$, $h = ${roundNice(mg.h)}$`,
    };
  }

  if (kind === 'groupQuartile') {
    const st = computeGroupStats(groups);
    const q1 = st.q1,
      q2 = st.q2,
      q3 = st.q3;
    const iqr = st.iqr;
    return {
      value: `Q1=${roundNice(q1.value)}; Q2=${roundNice(q2.value)}; Q3=${roundNice(q3.value)}; ΔQ=${roundNice(iqr)}`,
      latex: `\\begin{aligned} Q_1 &= ${roundNice(q1.value)} \\\\ Q_2 &= ${roundNice(q2.value)} \\\\ Q_3 &= ${roundNice(q3.value)} \\\\ \\Delta_Q &= Q_3 - Q_1 = ${roundNice(iqr)} \\end{aligned}`,
      detail:
        `<strong>Tứ phân vị ghép nhóm</strong> với $n = ${roundNice(st.n)}$:` +
        ` $Q_1 = ${roundNice(q1.group.a)} + \\frac{${roundNice(q1.pos)} - ${roundNice(q1.cfPrev)}}{${roundNice(q1.group.f)}} \\cdot ${roundNice(q1.group.h)} = ${roundNice(q1.value)}$,` +
        ` $Q_3 = ${roundNice(q3.group.a)} + \\frac{${roundNice(q3.pos)} - ${roundNice(q3.cfPrev)}}{${roundNice(q3.group.f)}} \\cdot ${roundNice(q3.group.h)} = ${roundNice(q3.value)}$.`,
    };
  }

  throw new Error('Loại thống kê ghép nhóm chưa hỗ trợ: ' + kind);
}

export function doGroupedAll(bodyStr) {
  const groups = parseGroupBody(bodyStr);
  const st = computeGroupStats(groups);
  const g = st.sorted;

  let rows = '';
  let cum = 0;
  g.forEach(function (gr) {
    cum += gr.f;
    rows += `<tr><td>$\\left(${roundNice(gr.a)};${roundNice(gr.b)}\\right)$</td><td>$${roundNice(gr.mid)}$</td><td>${roundNice(gr.f)}</td><td>${roundNice(cum)}</td></tr>`;
  });
  const table = `<div class="sc-table-wrapper"><table class="sc-table">
    <thead><tr><th>Nhóm</th><th>Giá trị đại diện $x_i$</th><th>Tần số $n_i$</th><th>Tích lũy</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;

  const summary =
    `<div style="margin-top:.5rem;">` +
    `<div>Cỡ mẫu <strong>n = ${roundNice(st.n)}</strong></div>` +
    `<div>Trung bình <strong>$\\overline{x} = ${roundNice(st.mean)}$</strong></div>` +
    `<div>Phương sai <strong>$S^2 = ${roundNice(st.variance)}$</strong>, độ lệch chuẩn <strong>$S = ${roundNice(st.std)}$</strong></div>` +
    `<div>Tứ phân vị: <strong>$Q_1 = ${roundNice(st.q1.value)}$</strong>, <strong>$Q_2 = ${roundNice(st.q2.value)}$</strong>, <strong>$Q_3 = ${roundNice(st.q3.value)}$</strong></div>` +
    `<div>Khoảng tứ phân vị: <strong>$\\Delta_Q = Q_3 - Q_1 = ${roundNice(st.iqr)}$</strong></div>` +
    `<div>Trung vị <strong>$M_e = ${roundNice(st.median)}$</strong>, mốt <strong>$M_o = ${roundNice(st.mode)}$</strong></div>` +
    `<div style="margin-top:.4rem;"><strong>Bước tính tứ phân vị:</strong> $Q_1$: nhóm $\\left(${roundNice(st.q1.group.a)};${roundNice(st.q1.group.b)}\\right)$ → $Q_1 = ${roundNice(st.q1.group.a)} + \\frac{${roundNice(st.q1.pos)} - ${roundNice(st.q1.cfPrev)}}{${roundNice(st.q1.group.f)}} \\cdot ${roundNice(st.q1.group.h)} = ${roundNice(st.q1.value)}$; $Q_3$: nhóm $\\left(${roundNice(st.q3.group.a)};${roundNice(st.q3.group.b)}\\right)$ → $Q_3 = ${roundNice(st.q3.group.a)} + \\frac{${roundNice(st.q3.pos)} - ${roundNice(st.q3.cfPrev)}}{${roundNice(st.q3.group.f)}} \\cdot ${roundNice(st.q3.group.h)} = ${roundNice(st.q3.value)}$</div>` +
    `<div><strong>Bước tính trung vị:</strong> nhóm chứa $M_e$ là $\\left(${roundNice(st.medianGroup.a)};${roundNice(st.medianGroup.b)}\\right)$, $c = ${roundNice(st.cfPrev)}$, $h = ${roundNice(st.medianGroup.h)}$ → $M_e = ${roundNice(st.medianGroup.a)} + \\frac{${roundNice(st.n / 2)} - ${roundNice(st.cfPrev)}}{${roundNice(st.medianGroup.f)}} \\cdot ${roundNice(st.medianGroup.h)} = ${roundNice(st.median)}$</div>` +
    `<div><strong>Bước tính mốt:</strong> nhóm có tần số lớn nhất $\\left(${roundNice(st.modeGroup.a)};${roundNice(st.modeGroup.b)}\\right)$ → $M_o = ${roundNice(st.mode)}$</div>` +
    `</div>`;

  return {
    value: `n=${roundNice(st.n)}; x̄=${roundNice(st.mean)}; S²=${roundNice(st.variance)}; S=${roundNice(st.std)}; Q1=${roundNice(st.q1.value)}; Q2=${roundNice(st.q2.value)}; Q3=${roundNice(st.q3.value)}; ΔQ=${roundNice(st.iqr)}; Me=${roundNice(st.median)}; Mo=${roundNice(st.mode)}`,
    fullHtml: table + summary,
    latex: `\\begin{aligned} n &= ${roundNice(st.n)} \\\\ \\overline{x} &= ${roundNice(st.mean)} \\\\ S^2 &= ${roundNice(st.variance)} \\\\ S &= ${roundNice(st.std)} \\\\ Q_1 &= ${roundNice(st.q1.value)} \\\\ Q_2 &= ${roundNice(st.q2.value)} \\\\ Q_3 &= ${roundNice(st.q3.value)} \\\\ \\Delta_Q &= ${roundNice(st.iqr)} \\\\ M_e &= ${roundNice(st.median)} \\\\ M_o &= ${roundNice(st.mode)} \\end{aligned}`,
    detail: '',
  };
}

function medianOf(arr) {
  const n = arr.length;
  if (n === 0) return NaN;
  if (n % 2 === 1) return arr[(n - 1) / 2];
  return (arr[n / 2 - 1] + arr[n / 2]) / 2;
}

function quartilesOf(data) {
  const n = data.length;
  const q2 = medianOf(data);
  let lower, upper;
  if (n % 2 === 0) {
    lower = data.slice(0, n / 2);
    upper = data.slice(n / 2);
  } else {
    lower = data.slice(0, (n - 1) / 2);
    upper = data.slice((n + 1) / 2);
  }
  return { q1: medianOf(lower), q2, q3: medianOf(upper) };
}

export function doStatsAll(bodyStr) {
  const segs = String(bodyStr).split('|');
  let vals = parseList(segs[0]);
  if (vals.length < 2) throw new Error('Cần ít nhất 2 giá trị. Ví dụ: thống kê 2 3 4 tần số 2 4 6');
  let freqs = null;
  if (segs[1] && segs[1].trim() !== '') {
    freqs = parseList(segs[1]);
    if (freqs.length !== vals.length)
      throw new Error(`Số tần số (${freqs.length}) phải bằng số giá trị (${vals.length}).`);
    freqs.forEach(function (f) {
      if (f < 0 || !Number.isInteger(f)) throw new Error('Tần số phải là số nguyên không âm.');
    });
  } else {
    const map = {};
    vals.forEach(function (v) {
      map[v] = (map[v] || 0) + 1;
    });
    const sortedVals = Object.keys(map)
      .map(Number)
      .sort(function (a, b) {
        return a - b;
      });
    freqs = sortedVals.map(function (v) {
      return map[v];
    });
    vals = sortedVals;
  }

  const data = [];
  vals.forEach(function (v, i) {
    const f = freqs[i];
    for (let k = 0; k < f; k++) data.push(v);
  });
  data.sort(function (a, b) {
    return a - b;
  });
  const n = data.length;

  let sum = 0;
  data.forEach(function (x) {
    sum += x;
  });
  const mean = sum / n;
  let sqSum = 0;
  data.forEach(function (x) {
    sqSum += (x - mean) * (x - mean);
  });
  const variance = sqSum / n;
  const std = Math.sqrt(variance);

  const qs = quartilesOf(data);
  const q1 = qs.q1,
    q2 = qs.q2,
    q3 = qs.q3;
  const iqr = q3 - q1;
  const range = data[n - 1] - data[0];

  const freqMap = {};
  vals.forEach(function (v, i) {
    freqMap[v] = (freqMap[v] || 0) + (freqs ? freqs[i] : 1);
  });
  let maxF = 0;
  vals.forEach(function (v) {
    if (freqMap[v] > maxF) maxF = freqMap[v];
  });
  const modes = [];
  vals.forEach(function (v) {
    if (freqMap[v] === maxF && modes.indexOf(v) === -1) modes.push(v);
  });

  const lo = q1 - 1.5 * iqr;
  const hi = q3 + 1.5 * iqr;
  const outliers = [];
  vals.forEach(function (v) {
    if ((v < lo || v > hi) && outliers.indexOf(v) === -1) outliers.push(v);
  });

  const rows = vals
    .map(function (v, i) {
      return `<tr><td>${roundNice(v)}</td><td>${roundNice(freqs ? freqs[i] : 1)}</td></tr>`;
    })
    .join('');
  const table = `<div class="sc-table-wrapper"><table class="sc-table"><thead><tr><th>Giá trị $x_i$</th><th>Tần số $n_i$</th></tr></thead><tbody>${rows}</tbody></table></div>`;

  const modeStr = modes.length ? modes.map(roundNice).join(', ') : 'không có';
  const outlierStr = outliers.length ? outliers.map(roundNice).join(', ') : 'không có';

  const summary =
    `<div style="margin-top:.5rem;">` +
    `<div>Cỡ mẫu <strong>n = ${roundNice(n)}</strong></div>` +
    `<div>Số trung bình <strong>$\\overline{x} = ${roundNice(mean)}$</strong></div>` +
    `<div>Trung vị <strong>$M_e = ${roundNice(q2)}$</strong></div>` +
    `<div>Tứ phân vị: <strong>$Q_1 = ${roundNice(q1)}$</strong>, <strong>$Q_2 = ${roundNice(q2)}$</strong>, <strong>$Q_3 = ${roundNice(q3)}$</strong></div>` +
    `<div>Mốt: <strong>${modeStr}</strong></div>` +
    `<div>Phương sai <strong>$s^2 = ${roundNice(variance)}$</strong>, độ lệch chuẩn <strong>$s = ${roundNice(std)}$</strong></div>` +
    `<div>Khoảng biến thiên <strong>$R = ${roundNice(range)}$</strong></div>` +
    `<div>Khoảng tứ phân vị <strong>$\\Delta_Q = Q_3 - Q_1 = ${roundNice(iqr)}$</strong></div>` +
    `<div>Giá trị bất thường (quy tắc $1{,}5\\Delta_Q$): <strong>${outlierStr}</strong></div>` +
    `</div>`;

  return {
    value: `n=${roundNice(n)}; x̄=${roundNice(mean)}; Me=${roundNice(q2)}; Q1=${roundNice(q1)}; Q3=${roundNice(q3)}; ΔQ=${roundNice(iqr)}; s=${roundNice(std)}; R=${roundNice(range)}; mốt=${modeStr}`,
    fullHtml: table + summary,
    latex: `\\begin{aligned} n &= ${roundNice(n)} \\\\ \\overline{x} &= ${roundNice(mean)} \\\\ M_e &= ${roundNice(q2)} \\\\ Q_1 &= ${roundNice(q1)} \\\\ Q_3 &= ${roundNice(q3)} \\\\ \\Delta_Q &= ${roundNice(iqr)} \\\\ R &= ${roundNice(range)} \\\\ s &= ${roundNice(std)} \\end{aligned}`,
    detail: '',
  };
}
