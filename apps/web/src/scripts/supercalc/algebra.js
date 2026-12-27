import { roundNice } from './format';
import {
  buildGeneralSolveSteps,
  solveLinearSystemWithSteps,
  solvePolynomialWithSteps,
} from './steps';
import { analyzeFunctionForGraph } from './graph';

export function doSolveSystem(eqStr) {
  try {
    const eqs = eqStr
      .split(/[,;]+/)
      .map((e) => e.replace(/[[\](){}]/g, '').trim())
      .filter((e) => e.includes('='));
    if (eqs.length < 2) return { value: 'Cần ít nhất 2 phương trình để giải hệ.', error: true };

    const lhsExprs = eqs.map((eq) => {
      const p = eq.split('=');
      return `(${p[0]}) - (${p[1]})`;
    });

    const varsSet = new Set();
    lhsExprs.forEach((expr) => {
      math
        .parse(expr)
        .filter((n) => n.isSymbolNode && typeof math[n.name] === 'undefined')
        .forEach((n) => varsSet.add(n.name));
    });
    const vars = Array.from(varsSet).sort();

    if (vars.length === 0) throw new Error('Không tìm thấy ẩn số hợp lệ.');
    if (eqs.length !== vars.length) {
      return {
        value: `Hệ có ${eqs.length} phương trình và ${vars.length} ẩn (${vars.join(', ')}). Yêu cầu số phương trình = số ẩn.`,
        error: true,
      };
    }

    const A = [];
    const B = [];
    const scope = {};
    vars.forEach((v) => (scope[v] = 0));

    lhsExprs.forEach((expr) => {
      const row = vars.map((v) => math.derivative(expr, v).evaluate(scope));
      A.push(row);
      B.push([-math.evaluate(expr, scope)]);
    });

    return solveLinearSystemWithSteps(eqs, vars, A, B);
  } catch (e) {
    if (e.message.includes('matrix is singular') || e.message.includes('singular')) {
      return { value: 'Hệ phương trình vô nghiệm hoặc có vô số nghiệm.', error: true };
    }
    return {
      value: 'Lỗi giải hệ phương trình: Hệ không phải tuyến tính bậc nhất hoặc sai cú pháp.',
      error: true,
    };
  }
}

export function doSolve(eqStr, varName) {
  try {
    const ineqMatchPattern = /(<=|>=|<|>|=)/;
    let ineqMatch = eqStr.match(ineqMatchPattern);
    const op = ineqMatch ? ineqMatch[0] : '=';
    let lhs = eqStr;
    let rhs = '0';

    if (ineqMatch) {
      const idx = eqStr.indexOf(ineqMatch[0]);
      lhs = eqStr.substring(0, idx).trim();
      rhs = eqStr.substring(idx + ineqMatch[0].length).trim();
    }

    const diff = `(${lhs}) - (${rhs})`;
    const attachGraph = (res) => {
      const vis = analyzeFunctionForGraph(diff, varName, { includeVariationTable: false });
      return vis ? { ...res, visual: vis } : res;
    };

    const polyRes = solvePolynomialWithSteps(lhs, rhs, op, varName);
    if (polyRes) return attachGraph(polyRes);

    const diffFn = math.parse(diff).compile();
    const evalDiff = (v) => {
      const s = {};
      s[varName] = v;
      return diffFn.evaluate(s);
    };

    let roots = findRootsNumerical(evalDiff, -200, 200, 0.5, 1e-9);
    roots = roots.sort((a, b) => a - b);

    if (op === '=') {
      if (roots.length === 0) {
        const resLatex = `${varName} \\in \\emptyset`;
        return {
          value: 'Không tìm được nghiệm thực trong khoảng [-200, 200]',
          detail: 'Hãy kiểm tra lại phương trình.',
          steps: buildGeneralSolveSteps(lhs, rhs, op, varName, roots, [], resLatex),
        };
      }
      const prettyRoots = roots.map((r) => `${varName} = ${roundNice(r)}`);
      const latexRoots = roots.map((r) => `${varName} = ${roundNice(r)}`).join('\\\\ ');
      const detail =
        roots.length > 1
          ? `<strong>${roots.length} nghiệm thực</strong> khoảng [-200, 200]`
          : `<strong>Nghiệm thực</strong>`;
      const latex =
        roots.length > 1
          ? `\\left[ \\begin{aligned} ${latexRoots} \\end{aligned} \\right.`
          : `\\begin{aligned} ${latexRoots} \\end{aligned}`;
      return attachGraph({
        value: prettyRoots.join(', '),
        latex: latex,
        detail,
        steps: buildGeneralSolveSteps(lhs, rhs, op, varName, roots, [], latex),
      });
    }

    // Inequality logic
    const isStrict = op === '<' || op === '>';
    const checkCondition = (val) => {
      const y = evalDiff(val);
      if (op === '<') return y < -1e-9;
      if (op === '<=') return y <= 1e-9;
      if (op === '>') return y > 1e-9;
      if (op === '>=') return y >= -1e-9;
      return false;
    };

    const points = [-200, ...roots, 200];
    const intervals = [];
    for (let i = 0; i < points.length - 1; i++) {
      const mid = (points[i] + points[i + 1]) / 2;
      if (checkCondition(mid)) {
        intervals.push({ a: points[i], b: points[i + 1] });
      }
    }

    if (intervals.length === 0) {
      const validRoots = roots.filter((r) => checkCondition(r));
      if (validRoots.length > 0) {
        const prettyRts = validRoots.map((r) => `${varName} = ${roundNice(r)}`).join(', ');
        const ltxRts = validRoots.map((r) => `${varName} = ${roundNice(r)}`).join('\\quad ');
        return {
          value: prettyRts,
          latex: ltxRts,
          detail: `<strong>Nghiệm điểm duy nhất</strong>`,
          steps: buildGeneralSolveSteps(lhs, rhs, op, varName, roots, intervals, ltxRts),
        };
      }
      const emptyTex = `${varName} \\in \\emptyset`;
      return {
        value: 'Bất phương trình vô nghiệm',
        latex: emptyTex,
        detail: 'Trong khoảng xét [-200, 200]',
        steps: buildGeneralSolveSteps(lhs, rhs, op, varName, roots, intervals, emptyTex),
      };
    }

    let latexParts = [];
    let strParts = [];
    for (let iv of intervals) {
      if (iv.a === -200 && iv.b === 200) {
        latexParts.push(`${varName} \\in \\mathbb{R}`);
        strParts.push(`Mọi ${varName}`);
      } else if (iv.a === -200) {
        latexParts.push(`${varName} ${isStrict ? '<' : '\\le'} ${roundNice(iv.b)}`);
        strParts.push(`${varName} ${isStrict ? '<' : '<='} ${roundNice(iv.b)}`);
      } else if (iv.b === 200) {
        latexParts.push(`${varName} ${isStrict ? '>' : '\\ge'} ${roundNice(iv.a)}`);
        strParts.push(`${varName} ${isStrict ? '>' : '>='} ${roundNice(iv.a)}`);
      } else {
        latexParts.push(
          `${roundNice(iv.a)} ${isStrict ? '<' : '\\le'} ${varName} ${isStrict ? '<' : '\\le'} ${roundNice(iv.b)}`,
        );
        strParts.push(
          `${roundNice(iv.a)} ${isStrict ? '<' : '<='} ${varName} ${isStrict ? '<' : '<='} ${roundNice(iv.b)}`,
        );
      }
    }

    const latex =
      latexParts.length > 1
        ? `\\left[ \\begin{array}{l} ${latexParts.join('\\\\ ')} \\end{array} \\right.`
        : latexParts[0];

    return attachGraph({
      value: strParts.join(' hoặc '),
      latex: latex,
      detail: `<strong>Tập nghiệm BPT</strong> (khoảng xét [-200, 200])`,
      steps: buildGeneralSolveSteps(lhs, rhs, op, varName, roots, intervals, latex),
    });
  } catch (e) {
    throw new Error('Không thể giải: ' + e.message, { cause: e });
  }
}

function brentsMethod(f, a, b, tol) {
  let fa = f(a),
    fb = f(b);
  if (fa * fb > 0) return null;
  if (Math.abs(fa) < tol) return a;
  if (Math.abs(fb) < tol) return b;
  let c = a,
    fc = fa,
    s,
    d = b - a,
    e = d;
  for (let i = 0; i < 100; i++) {
    if (Math.abs(fc) < Math.abs(fb)) {
      [a, b, c] = [b, c, b];
      [fa, fb, fc] = [fb, fc, fb];
    }
    let tol1 = 2 * 1e-15 * Math.abs(b) + 0.5 * tol;
    let m = 0.5 * (c - b);
    if (Math.abs(m) <= tol1 || Math.abs(fb) < tol) return b;
    if (Math.abs(e) < tol1 || Math.abs(fa) <= Math.abs(fb)) {
      d = e = m;
    } else {
      let p, q, r;
      if (a === c) {
        s = fb / fa;
        p = 2 * m * s;
        q = 1 - s;
      } else {
        q = fa / fc;
        r = fb / fc;
        s = fb / fa;
        p = s * (2 * m * q * (q - r) - (b - a) * (r - 1));
        q = (q - 1) * (r - 1) * (s - 1);
      }
      if (p > 0) q = -q;
      else p = -p;
      if (2 * p < Math.min(3 * m * q - Math.abs(tol1 * q), Math.abs(e * q))) {
        e = d;
        d = p / q;
      } else {
        d = e = m;
      }
    }
    a = b;
    fa = fb;
    b += Math.abs(d) > tol1 ? d : m > 0 ? tol1 : -tol1;
    fb = f(b);
    if (fb * fc > 0) {
      c = a;
      fc = fa;
      e = d = b - a;
    }
  }
  return b;
}

export function findRootsNumerical(f, lo, hi, step, tol) {
  const roots = [];
  for (let a = lo; a < hi; a += step) {
    const b = a + step;
    try {
      const fa = f(a),
        fb = f(b);
      if (isNaN(fa) || isNaN(fb) || !isFinite(fa) || !isFinite(fb)) continue;
      if (fa * fb < 0) {
        const r = brentsMethod(f, a, b, tol);
        if (r !== null) {
          // Dedup
          if (!roots.some((x) => Math.abs(x - r) < 1e-6)) {
            roots.push(r);
          }
        }
      } else if (Math.abs(fa) < tol) {
        if (!roots.some((x) => Math.abs(x - a) < 1e-6)) roots.push(a);
      }
    } catch {
      /* ignore invalid evaluation point */
    }
  }
  return roots;
}

export function doEvalAt(exprStr, varName, valStr) {
  try {
    const val = math.evaluate(valStr);
    const scope = {};
    scope[varName] = val;
    const fn = math.parse(exprStr).compile();
    const result = fn.evaluate(scope);
    let parseTex = '';
    try {
      parseTex = math.parse(exprStr).toTex({ parenthesis: 'auto' });
    } catch {
      parseTex = exprStr;
    }
    return {
      value: String(roundNice(result)),
      latex: `\\left. ${parseTex} \\right|_{${varName}=${valStr}} = ${roundNice(result)}`,
      detail: `<strong>Giá trị biểu thức</strong> tại $${varName} = ${valStr}$`,
    };
  } catch (e) {
    throw new Error('Không tính được giá trị: ' + e.message, { cause: e });
  }
}

export function doFactor(exprStr) {
  try {
    if (typeof nerdamer !== 'undefined') {
      const result = nerdamer(`factor(${exprStr})`);
      return {
        value: result.toString(),
        latex: result.toTeX(),
        detail: `<strong>Phân tích thành nhân tử</strong> của <em>${exprStr}</em>`,
      };
    }
    throw new Error('Lệnh này cần thư viện Nerdamer.');
  } catch (e) {
    throw new Error('Phân tích nhân tử: ' + e.message, { cause: e });
  }
}

export function doSimplify(exprStr) {
  try {
    let resultNode;
    try {
      resultNode = math.rationalize(exprStr);
      // Sometimes rationalize leaves Unary minus unsimplified, but usually very clean.
    } catch {
      resultNode = math.simplify(exprStr);
    }
    return {
      value: resultNode.toString(),
      latex: resultNode.toTex(),
      detail: `<strong>Biểu thức rút gọn</strong> của <em>${exprStr}</em>`,
    };
  } catch (e) {
    throw new Error(e.message, { cause: e });
  }
}

export function doExpand(exprStr) {
  try {
    if (typeof nerdamer !== 'undefined') {
      try {
        const result = nerdamer(`expand(${exprStr})`);
        return {
          value: result.toString(),
          latex: result.toTeX(),
          detail: `<strong>Khai triển</strong> của <em>${exprStr}</em>`,
        };
      } catch {
        /* fallback if nerdamer fails */
      } // fallback if nerdamer fails
    }
    const node = math.parse(exprStr);
    let expanded = math.simplify(node, [
      'n1 * (n2 + n3) -> n1 * n2 + n1 * n3',
      '(n1 + n2) * n3 -> n1 * n3 + n2 * n3',
      '(n1 + n2) ^ 2 -> n1 ^ 2 + 2 * n1 * n2 + n2 ^ 2',
      '(n1 - n2) ^ 2 -> n1 ^ 2 - 2 * n1 * n2 + n2 ^ 2',
      '(n1 + n2) * (n1 - n2) -> n1 ^ 2 - n2 ^ 2',
      'n1 ^ 2 - n2 ^ 2 -> (n1 - n2) * (n1 + n2)',
    ]);
    // Try alternative: evaluate to get numeric if possible, or use rationalize
    if (!expanded.toString().includes('^') && exprStr.includes('^')) {
      expanded = math.rationalize(math.parse(exprStr));
      expanded = math.simplify(expanded);
    }
    return {
      value: expanded.toString(),
      latex: expanded.toTex(),
      detail: `<strong>Khai triển</strong> của <em>${exprStr}</em>`,
    };
  } catch (e) {
    throw new Error(e.message, { cause: e });
  }
}
