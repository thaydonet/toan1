import { roundNice, escHtml } from './format';
import { findRootsNumerical } from './algebra';
import { analyzeFunctionForGraph } from './graph';

function detectVarName(exprStr) {
  let varName = 'x';
  try {
    const symbols = math
      .parse(exprStr)
      .filter(
        (n) =>
          n.isSymbolNode &&
          typeof math[n.name] === 'undefined' &&
          !['pi', 'e', 'i'].includes(n.name),
      );
    if (symbols.length > 0) varName = symbols[0].name;
  } catch {
    /* fallback to default var 'x' */
  }
  return varName;
}

function makeEvalFn(exprStr, varName) {
  const fn = math.parse(exprStr).compile();
  return function (v) {
    try {
      const s = {};
      s[varName] = v;
      const r = fn.evaluate(s);
      return typeof r === 'number' ? r : NaN;
    } catch {
      return NaN;
    }
  };
}

function uniqueSortedArr(arr) {
  const out = [];
  arr
    .slice()
    .sort((a, b) => a - b)
    .forEach(function (x) {
      if (
        !out.some(function (y) {
          return Math.abs(y - x) < 1e-7;
        })
      )
        out.push(x);
    });
  return out;
}

function parseCoeffArray(s) {
  let inner = String(s).trim();
  if (inner.charAt(0) === '[') inner = inner.slice(1);
  if (inner.charAt(inner.length - 1) === ']') inner = inner.slice(0, -1);
  inner = inner.trim();
  if (!inner) return [];
  return inner.split(',').map(function (t) {
    const tt = t.trim();
    try {
      return math.evaluate(tt);
    } catch {
      return parseFloat(tt);
    }
  });
}

function polyDivideArr(A, B) {
  const a = A.slice();
  const b = B.slice();
  const degA = a.length - 1;
  const degB = b.length - 1;
  const q = new Array(degA - degB + 1).fill(0);
  for (let i = degA; i >= degB; i--) {
    const coeff = a[i] / b[degB];
    const shift = i - degB;
    q[shift] = coeff;
    for (let j = 0; j <= degB; j++) {
      a[j + shift] -= coeff * b[j];
    }
  }
  return { q: q, r: a.slice(0, degB) };
}

function linearStrFmt(a, b) {
  if (a === 0) return String(roundNice(b));
  let s;
  if (a === 1) s = 'x';
  else if (a === -1) s = '-x';
  else s = roundNice(a) + 'x';
  if (b > 0) s += ' + ' + roundNice(b);
  else if (b < 0) s += ' - ' + roundNice(Math.abs(b));
  return s;
}

export function doAsymptote(exprStr) {
  try {
    const varName = detectVarName(exprStr);
    const node = math.parse(exprStr);
    let numStr, denStr;
    if (node.type === 'OperatorNode' && node.op === '/') {
      numStr = node.args[0].toString().replace(/\s+/g, '');
      denStr = node.args[1].toString().replace(/\s+/g, '');
    } else {
      numStr = exprStr.replace(/\s+/g, '');
      denStr = '1';
    }
    const numFn = makeEvalFn(numStr, varName);
    const denFn = makeEvalFn(denStr, varName);

    const results = [];

    const denRoots = findRootsNumerical(denFn, -200, 200, 0.25, 1e-9);
    denRoots.forEach(function (r) {
      const nv = numFn(r);
      if (isNaN(nv) || !isFinite(nv) || Math.abs(nv) > 1e-6) {
        results.push({ label: 'Tiệm cận đứng', latex: varName + ' = ' + roundNice(r) });
      }
    });

    let degNum = 0,
      degDen = 0,
      coeffNum = [],
      coeffDen = [];
    if (typeof nerdamer !== 'undefined') {
      try {
        degNum = parseInt(nerdamer('deg(' + numStr + ')').toString(), 10) || 0;
      } catch {
        /* ignore nerdamer parse error */
      }
      try {
        degDen = parseInt(nerdamer('deg(' + denStr + ')').toString(), 10) || 0;
      } catch {
        /* ignore nerdamer parse error */
      }
      try {
        coeffNum = parseCoeffArray(nerdamer('coeffs(' + numStr + ', ' + varName + ')').toString());
      } catch {
        /* ignore nerdamer parse error */
      }
      try {
        coeffDen = parseCoeffArray(nerdamer('coeffs(' + denStr + ', ' + varName + ')').toString());
      } catch {
        /* ignore nerdamer parse error */
      }
    }

    if (degDen > 0) {
      if (degNum < degDen) {
        results.push({ label: 'Tiệm cận ngang', latex: 'y = 0' });
      } else if (degNum === degDen) {
        const lcN = coeffNum.length ? coeffNum[coeffNum.length - 1] : 1;
        const lcD = coeffDen.length ? coeffDen[coeffDen.length - 1] : 1;
        results.push({ label: 'Tiệm cận ngang', latex: 'y = ' + roundNice(lcN / lcD) });
      } else if (degNum === degDen + 1) {
        const q = polyDivideArr(coeffNum, coeffDen).q;
        results.push({
          label: 'Tiệm cận xiên',
          latex: 'y = ' + linearStrFmt(q[1] || 0, q[0] || 0),
        });
      }
    }

    let html = '<div>';
    if (results.length === 0) {
      html += '<div>Hàm số không có tiệm cận.</div>';
    } else {
      results.forEach(function (r) {
        html +=
          '<div style="margin:.2rem 0;"><strong>' +
          escHtml(r.label) +
          ':</strong> $' +
          escHtml(r.latex) +
          '$</div>';
      });
    }
    html += '</div>';

    const value = results.length
      ? results
          .map(function (r) {
            return r.label + ': ' + r.latex;
          })
          .join('; ')
      : 'Không có tiệm cận';
    return {
      value: value,
      fullHtml: html,
      detail: '<strong>Tiệm cận</strong> của <em>' + escHtml(exprStr) + '</em>',
      visual:
        analyzeFunctionForGraph(exprStr, varName, { includeVariationTable: true }) ?? undefined,
    };
  } catch (e) {
    throw new Error('Không xác định được tiệm cận: ' + e.message, { cause: e });
  }
}

export function doMonotonic(exprStr) {
  try {
    const varName = detectVarName(exprStr);
    const fNode = math.simplify(math.parse(exprStr));
    const fpNode = math.simplify(math.derivative(fNode, varName));
    const evalFp = makeEvalFn(fpNode.toString(), varName);

    const crit = findRootsNumerical(evalFp, -200, 200, 0.25, 1e-9);

    let disc = [];
    const node = math.parse(exprStr);
    if (node.type === 'OperatorNode' && node.op === '/') {
      disc = findRootsNumerical(
        makeEvalFn(node.args[1].toString(), varName),
        -200,
        200,
        0.25,
        1e-9,
      );
    }

    const points = uniqueSortedArr(crit.concat(disc));

    const intervals = [];
    if (points.length === 0) {
      intervals.push({ a: '-∞', b: '+∞', sample: 0 });
    } else {
      intervals.push({ a: '-∞', b: roundNice(points[0]), sample: points[0] - 1 });
      for (let i = 0; i < points.length - 1; i++) {
        intervals.push({
          a: roundNice(points[i]),
          b: roundNice(points[i + 1]),
          sample: (points[i] + points[i + 1]) / 2,
        });
      }
      intervals.push({
        a: roundNice(points[points.length - 1]),
        b: '+∞',
        sample: points[points.length - 1] + 1,
      });
    }

    const inc = [],
      dec = [];
    intervals.forEach(function (iv) {
      const s = Math.sign(evalFp(iv.sample));
      const label = '(' + iv.a + '; ' + iv.b + ')';
      if (s > 0) inc.push(label);
      else if (s < 0) dec.push(label);
    });

    let html = '<div>';
    html +=
      '<div><strong>Đồng biến:</strong> ' + (inc.length ? inc.join(', ') : 'không có') + '</div>';
    html +=
      '<div><strong>Nghịch biến:</strong> ' + (dec.length ? dec.join(', ') : 'không có') + '</div>';
    html += '</div>';

    return {
      value:
        'Đồng biến: ' +
        (inc.join(', ') || 'không có') +
        '; Nghịch biến: ' +
        (dec.join(', ') || 'không có'),
      fullHtml: html,
      detail: '<strong>Chiều biến thiên</strong> của <em>' + escHtml(exprStr) + '</em>',
      visual:
        analyzeFunctionForGraph(exprStr, varName, { includeVariationTable: true }) ?? undefined,
    };
  } catch (e) {
    throw new Error('Không xét được tính đơn điệu: ' + e.message, { cause: e });
  }
}

export function doExtremum(exprStr) {
  try {
    const varName = detectVarName(exprStr);
    const fNode = math.simplify(math.parse(exprStr));
    const fpNode = math.simplify(math.derivative(fNode, varName));
    const evalFp = makeEvalFn(fpNode.toString(), varName);
    const evalF = makeEvalFn(fNode.toString(), varName);

    const crit = uniqueSortedArr(findRootsNumerical(evalFp, -200, 200, 0.25, 1e-9));

    const maxs = [],
      mins = [];
    crit.forEach(function (r, i) {
      const y = evalF(r);
      if (!isFinite(y)) return;
      const left = i === 0 ? r - 1 : (crit[i - 1] + r) / 2;
      const right = i === crit.length - 1 ? r + 1 : (r + crit[i + 1]) / 2;
      const sl = Math.sign(evalFp(left));
      const sr = Math.sign(evalFp(right));
      if (sl > 0 && sr < 0) maxs.push({ x: r, y: y });
      else if (sl < 0 && sr > 0) mins.push({ x: r, y: y });
    });

    const count = maxs.length + mins.length;
    let html = '<div>';
    if (count === 0) {
      html += '<div>Hàm số không có cực trị.</div>';
    } else {
      html += '<div>Hàm số có <strong>' + count + '</strong> cực trị.</div>';
      maxs.forEach(function (p) {
        html +=
          '<div style="margin:.2rem 0;">Cực đại tại $' +
          varName +
          ' = ' +
          roundNice(p.x) +
          '$, $y = ' +
          roundNice(p.y) +
          '$</div>';
      });
      mins.forEach(function (p) {
        html +=
          '<div style="margin:.2rem 0;">Cực tiểu tại $' +
          varName +
          ' = ' +
          roundNice(p.x) +
          '$, $y = ' +
          roundNice(p.y) +
          '$</div>';
      });
    }
    html += '</div>';

    let value = '';
    if (count === 0) {
      value = 'Không có cực trị';
    } else {
      const parts = [];
      maxs.forEach(function (p) {
        parts.push('Cực đại tại x = ' + roundNice(p.x) + ' (y = ' + roundNice(p.y) + ')');
      });
      mins.forEach(function (p) {
        parts.push('Cực tiểu tại x = ' + roundNice(p.x) + ' (y = ' + roundNice(p.y) + ')');
      });
      value = count + ' cực trị: ' + parts.join('; ');
    }
    return {
      value: value,
      fullHtml: html,
      detail: '<strong>Cực trị</strong> của <em>' + escHtml(exprStr) + '</em>',
      visual:
        analyzeFunctionForGraph(exprStr, varName, { includeVariationTable: true }) ?? undefined,
    };
  } catch (e) {
    throw new Error('Không tìm được cực trị: ' + e.message, { cause: e });
  }
}

export function doMinMax(exprStr, aStr, bStr, mode) {
  try {
    const varName = detectVarName(exprStr);
    const fNode = math.simplify(math.parse(exprStr));
    const fpNode = math.simplify(math.derivative(fNode, varName));
    const evalFp = makeEvalFn(fpNode.toString(), varName);
    const evalF = makeEvalFn(fNode.toString(), varName);

    let A = math.evaluate(aStr),
      B = math.evaluate(bStr);
    if (A > B) {
      const t = A;
      A = B;
      B = t;
    }

    const step = Math.max(0.0005, (B - A) / 2000);
    const crit = findRootsNumerical(evalFp, A, B, step, 1e-9);

    const cands = [
      { x: A, y: evalF(A) },
      { x: B, y: evalF(B) },
    ];
    crit.forEach(function (r) {
      if (r > A + 1e-9 && r < B - 1e-9) cands.push({ x: r, y: evalF(r) });
    });

    const finite = cands.filter(function (c) {
      return isFinite(c.y);
    });
    if (finite.length === 0) throw new Error('Hàm số không xác định trên đoạn đã cho.');

    let minC = finite[0],
      maxC = finite[0];
    finite.forEach(function (c) {
      if (c.y < minC.y) minC = c;
      if (c.y > maxC.y) maxC = c;
    });

    let html = '<div>';
    if (mode === 'min' || mode === 'both') {
      html +=
        '<div style="margin:.2rem 0;"><strong>GTNN:</strong> $y = ' +
        roundNice(minC.y) +
        '$ tại $' +
        varName +
        ' = ' +
        roundNice(minC.x) +
        '$</div>';
    }
    if (mode === 'max' || mode === 'both') {
      html +=
        '<div style="margin:.2rem 0;"><strong>GTLN:</strong> $y = ' +
        roundNice(maxC.y) +
        '$ tại $' +
        varName +
        ' = ' +
        roundNice(maxC.x) +
        '$</div>';
    }
    html += '</div>';

    let value = '';
    if (mode === 'min') value = 'GTNN = ' + roundNice(minC.y) + ' tại x = ' + roundNice(minC.x);
    else if (mode === 'max')
      value = 'GTLN = ' + roundNice(maxC.y) + ' tại x = ' + roundNice(maxC.x);
    else
      value =
        'GTNN = ' +
        roundNice(minC.y) +
        ' tại x = ' +
        roundNice(minC.x) +
        '; GTLN = ' +
        roundNice(maxC.y) +
        ' tại x = ' +
        roundNice(maxC.x);

    return {
      value: value,
      fullHtml: html,
      detail:
        '<strong>GTLN/GTNN</strong> của <em>' +
        escHtml(exprStr) +
        '</em> trên đoạn [' +
        escHtml(String(A)) +
        '; ' +
        escHtml(String(B)) +
        ']',
      visual:
        analyzeFunctionForGraph(exprStr, varName, { includeVariationTable: true }) ?? undefined,
    };
  } catch (e) {
    throw new Error('Không tính được min/max: ' + e.message, { cause: e });
  }
}

export function doSurvey(exprStr) {
  try {
    const varName = detectVarName(exprStr);
    const fNode = math.simplify(math.parse(exprStr));
    const fpNode = math.simplify(math.derivative(fNode, varName));
    const visual = analyzeFunctionForGraph(exprStr, varName, { includeVariationTable: true });
    if (!visual) {
      throw new Error('Không khảo sát được hàm số này.');
    }

    const lines = [];
    lines.push(
      `<div><strong>Hàm số:</strong> $y = ${escHtml(fNode.toTex({ parenthesis: 'auto' }))}$</div>`,
    );
    lines.push(
      `<div><strong>Đạo hàm:</strong> $y' = ${escHtml(fpNode.toTex({ parenthesis: 'auto' }))}$</div>`,
    );

    if (visual.asymptotes?.vertical?.length) {
      lines.push(
        `<div><strong>Tiệm cận đứng:</strong> $${visual.asymptotes.vertical.map((v) => `${varName} = ${roundNice(v)}`).join(',\\; ')}$</div>`,
      );
    }
    if (visual.asymptotes?.horizontal !== undefined) {
      lines.push(
        `<div><strong>Tiệm cận ngang:</strong> $y = ${roundNice(visual.asymptotes.horizontal)}$</div>`,
      );
    }
    if (visual.asymptotes?.slant) {
      lines.push(
        `<div><strong>Tiệm cận xiên:</strong> $${escHtml(visual.asymptotes.slant.label)}$</div>`,
      );
    }

    if (visual.extrema && visual.extrema.length > 0) {
      visual.extrema.forEach((ext) => {
        const lbl = ext.kind === 'max' ? 'Cực đại' : 'Cực tiểu';
        lines.push(
          `<div><strong>${lbl}:</strong> $(${roundNice(ext.x)};\\; ${roundNice(ext.y)})$</div>`,
        );
      });
    } else {
      lines.push('<div><strong>Cực trị:</strong> Hàm số không có cực trị.</div>');
    }

    if (visual.xIntercepts && visual.xIntercepts.length > 0) {
      lines.push(
        `<div><strong>Giao Ox:</strong> $${visual.xIntercepts.map((x) => `(${roundNice(x)};\\; 0)`).join(',\\; ')}$</div>`,
      );
    }
    if (visual.yIntercept !== null && visual.yIntercept !== undefined) {
      lines.push(`<div><strong>Giao Oy:</strong> $(0;\\; ${roundNice(visual.yIntercept)})$</div>`);
    }

    return {
      value: `y' = ${fpNode.toString()}`,
      latex: `y' = ${fpNode.toTex({ parenthesis: 'auto' })}`,
      fullHtml: `<div>${lines.join('')}</div>`,
      detail: `<strong>Khảo sát hàm số</strong> <em>${escHtml(exprStr)}</em> (kèm bảng biến thiên &amp; đồ thị)`,
      visual,
    };
  } catch (e) {
    throw new Error('Không khảo sát được hàm số: ' + e.message, { cause: e });
  }
}

export function doGraph(exprStr) {
  try {
    const varName = detectVarName(exprStr);
    const visual = analyzeFunctionForGraph(exprStr, varName, { includeVariationTable: false });
    if (!visual) {
      throw new Error('Không vẽ được đồ thị cho biểu thức này.');
    }
    const fNode = math.parse(exprStr);
    return {
      value: `y = ${exprStr}`,
      latex: `y = ${fNode.toTex({ parenthesis: 'auto' })}`,
      detail: `<strong>Đồ thị hàm số</strong> <em>y = ${escHtml(exprStr)}</em>`,
      visual,
    };
  } catch (e) {
    throw new Error('Không vẽ được đồ thị: ' + e.message, { cause: e });
  }
}

export function doTable(expr1Str, expr2Str, startStr, endStr, stepStr) {
  try {
    const start = math.evaluate(startStr);
    const end = math.evaluate(endStr);
    const step = math.evaluate(stepStr);

    if (step === 0) throw new Error('Bước nhảy không được bằng 0');
    if (Math.abs((end - start) / step) > 200)
      throw new Error('Số lượng phần tử quá lớn (tối đa 200 dòng). Hãy tăng bước nhảy.');
    if (Math.sign(end - start) !== Math.sign(step) && start !== end)
      throw new Error('Bước nhảy ngược hướng với khoảng [Từ, Đến].');

    // Attempt to auto-detect variable
    let varName = 'x';
    const parsed1 = math.parse(expr1Str);
    let symbols = parsed1.filter(
      (n) => n.isSymbolNode && typeof math[n.name] === 'undefined' && !['pi', 'e'].includes(n.name),
    );
    if (symbols.length > 0) varName = symbols[0].name;

    const fn1 = parsed1.compile();
    let fn2 = null;
    let hasG = false;

    if (expr2Str.trim() !== '') {
      hasG = true;
      const parsed2 = math.parse(expr2Str);
      if (symbols.length === 0) {
        symbols = parsed2.filter(
          (n) =>
            n.isSymbolNode && typeof math[n.name] === 'undefined' && !['pi', 'e'].includes(n.name),
        );
        if (symbols.length > 0) varName = symbols[0].name;
      }
      fn2 = parsed2.compile();
    }

    const scope = {};

    let thead = `<tr><th>$${varName}$</th><th>$f(${varName})$</th>${hasG ? `<th>$g(${varName})$</th>` : ''}</tr>`;

    let html = `<div class="sc-table-wrapper"><table class="sc-table">
      <thead>${thead}</thead>
      <tbody>`;

    let i = 0;
    let curr = start;

    const formatVal = (val) => {
      if (typeof val === 'number') {
        if (!isFinite(val)) return '\\text{Không xác định}';
        return String(roundNice(val));
      } else if (val === null || val === undefined || Number.isNaN(val)) {
        return '\\text{Lỗi}';
      } else {
        return math.format(val);
      }
    };

    while ((step > 0 ? curr <= end + 1e-9 : curr >= end - 1e-9) && i <= 200) {
      scope[varName] = curr;

      let val1;
      try {
        val1 = fn1.evaluate(scope);
      } catch {
        val1 = NaN;
      }

      let rowHtml = `<tr><td>$${roundNice(curr)}$</td><td>$${formatVal(val1)}$</td>`;

      if (hasG) {
        let val2;
        try {
          val2 = fn2.evaluate(scope);
        } catch {
          val2 = NaN;
        }
        rowHtml += `<td>$${formatVal(val2)}$</td>`;
      }

      rowHtml += `</tr>`;
      html += rowHtml;

      curr += step;
      i++;
    }

    html += `</tbody></table></div>`;

    return {
      value: `Bảng giá trị của ${expr1Str}${hasG ? ' và ' + expr2Str : ''}`,
      fullHtml: html,
      detail: `<strong>Bảng giá trị</strong> (MODE TABLE) trên đoạn $[${roundNice(start)}; ${roundNice(end)}]$ bước nhảy ${roundNice(step)}`,
    };
  } catch (e) {
    throw new Error('Lập bảng: ' + e.message, { cause: e });
  }
}
