import { preprocess } from './preprocess';
import { normalizeVietnameseMath } from './nlp';
import { handleVectorCommand, handleMidpointCommand, handleCentroidCommand } from './vectors';
import { doSolveSystem, doSolve, doEvalAt, doFactor, doSimplify, doExpand } from './algebra';
import { doLimit, doSum, doDerivative, doIntegrate, doIndefiniteIntegrate } from './calculus';
import {
  doAsymptote,
  doMonotonic,
  doExtremum,
  doMinMax,
  doTable,
  doSurvey,
  doGraph,
} from './analysis';
import { toVectorArray, formatResult, friendlyError, roundNice } from './format';
import {
  tryStatIntercept,
  doPerm,
  doArrange,
  doCombine,
  doProb,
  doCondProb,
  doTotalProb,
  doBayes,
  doGroupedStat,
  doGroupedAll,
  doStatsAll,
} from './stats';
import { doDegToRad, doRadToDeg, doArithmeticTerm, doGeometricTerm } from './sequences';

/**
 * @param {string} raw
 * @returns {import('./types').ComputeResult}
 */
export function compute(raw) {
  try {
    const norm = normalizeVietnameseMath(raw);
    const expr = preprocess(norm.command);
    const result = smartEval(expr, norm.command);
    if (norm.changed && result && !result.error && !result.interpretedAs) {
      return { ...result, interpretedAs: norm.command, aiSource: 'rule' };
    }
    return result;
  } catch (e) {
    return { value: '⚠️ ' + friendlyError(e.message, raw), error: true };
  }
}

function smartEval(expr, raw) {
  raw = raw || expr;

  // Vector AB handler: _vector(...)
  const vecMatch = expr.match(/^_vector\((.+)\)$/i);
  if (vecMatch) {
    return handleVectorCommand(vecMatch[1], raw);
  }

  // Midpoint handler: _midpoint(...)
  const midMatch = expr.match(/^_midpoint\((.+)\)$/i);
  if (midMatch) {
    return handleMidpointCommand(midMatch[1], raw);
  }

  // Centroid handler: _centroid(...)
  const centMatch = expr.match(/^_centroid\((.+)\)$/i);
  if (centMatch) {
    return handleCentroidCommand(centMatch[1], raw);
  }

  // Table function: _table(expr1|expr2|start|end|step)
  const tableMatch = expr.match(/^_table\((.+?)\|(.*?)\|(.+?)\|(.+?)\|(.+?)\)$/i);
  if (tableMatch) {
    return doTable(tableMatch[1], tableMatch[2], tableMatch[3], tableMatch[4], tableMatch[5]);
  }

  // Evaluate At: _evalAt(expr, var, val)
  const evalAtMatch = expr.match(/^_evalAt\(\s*(.+?)\s*,\s*([a-zA-Z]+)\s*,\s*(.+?)\s*\)$/i);
  if (evalAtMatch) {
    return doEvalAt(evalAtMatch[1], evalAtMatch[2], evalAtMatch[3]);
  }

  // Factorize: _factor(expr)
  const factorMatch = expr.match(/^_factor\(\s*(.+?)\s*\)$/i);
  if (factorMatch) {
    return doFactor(factorMatch[1]);
  }

  // Limit: _limit(expr, var, val)
  const limitMatch = expr.match(/^_limit\(\s*(.+?)\s*,\s*([a-zA-Z]+)\s*,\s*(.+?)\s*\)$/i);
  if (limitMatch) {
    return doLimit(limitMatch[1], limitMatch[2], limitMatch[3]);
  }

  // Summation: _sum(expr, var, startStr, endStr)
  const sumMatch = expr.match(
    /^_sum\(\s*(.+?)\s*,\s*([a-zA-Z]+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*\)$/i,
  );
  if (sumMatch) {
    return doSum(sumMatch[1], sumMatch[2], sumMatch[3], sumMatch[4]);
  }

  // Survey (khảo sát hàm số): _survey(expr)
  const surveyMatch = expr.match(/^_survey\(\s*(.+?)\s*\)$/i);
  if (surveyMatch) {
    return doSurvey(surveyMatch[1]);
  }

  // Graph (vẽ đồ thị): _graph(expr)
  const graphMatch = expr.match(/^_graph\(\s*(.+?)\s*\)$/i);
  if (graphMatch) {
    return doGraph(graphMatch[1]);
  }

  // Asymptote: _asymptote(expr)
  const asymMatch = expr.match(/^_asymptote\(\s*(.+?)\s*\)$/i);
  if (asymMatch) {
    return doAsymptote(asymMatch[1]);
  }

  // Monotonic: _monotonic(expr)
  const monoMatch = expr.match(/^_monotonic\(\s*(.+?)\s*\)$/i);
  if (monoMatch) {
    return doMonotonic(monoMatch[1]);
  }

  // Extremum: _extremum(expr)
  const extrMatch = expr.match(/^_extremum\(\s*(.+?)\s*\)$/i);
  if (extrMatch) {
    return doExtremum(extrMatch[1]);
  }

  // Min/max on interval: _minmax(expr, a, b, mode)
  const minmaxMatch = expr.match(
    /^_minmax\(\s*(.+?)\s*,\s*(.+?)\s*,\s*(.+?)\s*,\s*(min|max)\s*\)$/i,
  );
  if (minmaxMatch) {
    return doMinMax(minmaxMatch[1], minmaxMatch[2], minmaxMatch[3], minmaxMatch[4]);
  }

  // N-th Derivative with value: _derivativeNAt(expr, n, val)
  const drvNAtMatch = expr.match(/^_derivativeNAt\(\s*(.+?)\s*,\s*(\d+)\s*,\s*(.+?)\s*\)$/i);
  if (drvNAtMatch) {
    return doDerivative(drvNAtMatch[1], 'x', drvNAtMatch[3], parseInt(drvNAtMatch[2]));
  }

  // N-th Derivative: _derivativeN(expr, n)
  const drvNMatch = expr.match(/^_derivativeN\(\s*(.+?)\s*,\s*(\d+)\s*\)$/i);
  if (drvNMatch) {
    return doDerivative(drvNMatch[1], 'x', undefined, parseInt(drvNMatch[2]));
  }

  // Numerical integration: _integrate(expr, x, a, b)
  const intMatch = expr.match(/^_integrate\(\s*(.+?)\s*,\s*(\w+)\s*,\s*(.+?)\s*,\s*(.+?)\s*\)$/i);
  if (intMatch) {
    return doIntegrate(intMatch[1], intMatch[2], intMatch[3], intMatch[4]);
  }

  // Derivative with value: _derivativeAt(expr, val)
  const drvAtMatch = expr.match(/^_derivativeAt\(\s*(.+?)\s*,\s*(.+?)\s*\)$/i);
  if (drvAtMatch) {
    return doDerivative(drvAtMatch[1], 'x', drvAtMatch[2]);
  }

  // Derivative: _derivative('expr','x') or _derivative(expr, x)
  const drvMatch = expr.match(/^_derivative\(\s*['"]?(.+?)['"]?\s*,\s*['"]?(\w+)['"]?\s*\)$/i);
  if (drvMatch) {
    return doDerivative(drvMatch[1], drvMatch[2]);
  }

  // Indefinite Integral via Nerdamer
  const indefIntMatch = expr.match(/^(_?integrate)\(\s*(.+?)\s*(?:,\s*([A-Za-z]+))?\s*\)$/i);
  // If it only has 1 or 2 args, it's indefinite
  if (indefIntMatch) {
    return doIndefiniteIntegrate(indefIntMatch[2], indefIntMatch[3] || 'x');
  }

  // Equation solve: solve(eq, var) or solve(eq)
  const solveMatch = expr.match(/^solve\(\s*(.+?)\s*(?:,\s*(\w+))?\s*\)$/i);
  if (solveMatch) {
    const eq = solveMatch[1].replace(/=-=/g, '='); // Restore = from preprocess
    // Check if it's a linear system (contains commas or semicolons)
    if (eq.includes(',') || eq.includes(';')) {
      return doSolveSystem(eq);
    }
    const v = solveMatch[2] || 'x';
    return doSolve(eq, v);
  }

  // simplify
  const simpMatch = expr.match(/^simplify\(\s*(.+?)\s*\)$/i);
  if (simpMatch) {
    return doSimplify(simpMatch[1]);
  }

  // expand
  const expMatch = expr.match(/^expand\(\s*(.+?)\s*\)$/i);
  if (expMatch) {
    return doExpand(expMatch[1]);
  }

  // Degree ↔ radian & sequences (src/scripts/supercalc/sequences.js)
  const degM = expr.match(/^_degToRad\(\s*(-?[\d.]+)\s*\)$/i);
  if (degM) return doDegToRad(parseFloat(degM[1]));

  const radM = expr.match(/^_radToDeg\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/i);
  if (radM) return doRadToDeg(parseFloat(radM[1]), parseFloat(radM[2]));

  const arithM = expr.match(/^_arithmetic\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(\d+)\s*\)$/i);
  if (arithM)
    return doArithmeticTerm(parseFloat(arithM[1]), parseFloat(arithM[2]), parseInt(arithM[3], 10));

  const geomM = expr.match(/^_geometric\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(\d+)\s*\)$/i);
  if (geomM)
    return doGeometricTerm(parseFloat(geomM[1]), parseFloat(geomM[2]), parseInt(geomM[3], 10));

  // Statistics & probability intercepts (src/scripts/supercalc/stats.js)
  // Must run BEFORE math.parse below: these tokens are not valid mathjs syntax
  const statRes = tryStatIntercept(expr);
  if (statRes) return statRes;

  const permM = expr.match(/^_perm\(\s*(\d+)\s*\)$/i);
  if (permM) return doPerm(parseInt(permM[1], 10));

  const arrM = expr.match(/^_arrange\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
  if (arrM) return doArrange(parseInt(arrM[1], 10), parseInt(arrM[2], 10));

  const combM = expr.match(/^_combine\(\s*(\d+)\s*,\s*(\d+)\s*\)$/i);
  if (combM) return doCombine(parseInt(combM[1], 10), parseInt(combM[2], 10));

  const probM = expr.match(/^_prob\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/i);
  if (probM) return doProb(parseFloat(probM[1]), parseFloat(probM[2]));

  const condM = expr.match(/^_condProb\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/i);
  if (condM) return doCondProb(parseFloat(condM[1]), parseFloat(condM[2]));

  const tpM = expr.match(/^_totalProb\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/i);
  if (tpM) return doTotalProb(parseFloat(tpM[1]), parseFloat(tpM[2]), parseFloat(tpM[3]));

  const bayM = expr.match(/^_bayes\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/i);
  if (bayM) return doBayes(parseFloat(bayM[1]), parseFloat(bayM[2]), parseFloat(bayM[3]));

  const grpM = expr.match(
    /^_(groupMean|groupVar|groupStd|groupMedian|groupQuartile|groupAll)\((.+)\)$/i,
  );
  if (grpM) {
    if (grpM[1].toLowerCase() === 'groupall') return doGroupedAll(grpM[2]);
    return doGroupedStat(grpM[1], grpM[2]);
  }

  const statsAllM = expr.match(/^_statsAll\((.+)\)$/i);
  if (statsAllM) return doStatsAll(statsAllM[1]);

  // General math.js evaluation
  const scope = {
    angle: function (v1, v2) {
      const a1 = toVectorArray(v1) || (Array.isArray(v1) ? v1 : null);
      const a2 = toVectorArray(v2) || (Array.isArray(v2) ? v2 : null);
      if (a1 && a2) {
        let d = math.dot(a1, a2);
        let mag = math.norm(a1) * math.norm(a2);
        let cos0 = Math.max(-1, Math.min(1, d / mag));
        return (Math.acos(cos0) * 180) / Math.PI;
      }
      throw new Error('Lệnh angle yêu cầu 2 vectơ.');
    },
  };

  // Geometry OXY/OXYZ handling
  // Patterns like A(1;2), A(1,2), u(1;2;3), u(1,2,3) ignores mathjs builtin commands
  const points = {};
  const pointRegex =
    /\b(?!(?:gcd|lcm|combinations|permutations|distance|dot|cross|norm|max|min|pow|mod|log|log10|sin|cos|tan|asin|acos|atan|sinh|cosh|tanh|sqrt|cbrt|exp|abs|round|floor|ceil)\b)([A-Za-z]\w*)\s*\(\s*(-?\d*\.?\d+(?:\/[0-9]+)?)\s*[,;]\s*(-?\d*\.?\d+(?:\/[0-9]+)?)(?:\s*[,;]\s*(-?\d*\.?\d+(?:\/[0-9]+)?))?\s*\)/gi;
  let m;
  let processedExpr = expr;
  while ((m = pointRegex.exec(expr)) !== null) {
    const name = m[1];
    const coords = [math.evaluate(m[2]), math.evaluate(m[3])];
    if (m[4] !== undefined) coords.push(math.evaluate(m[4]));
    points[name] = coords;
    scope[name] = coords;
    // Replace in processedExpr with math.js vector format
    processedExpr = processedExpr.replace(m[0], `[${coords.join(',')}]`);
  }

  const node = math.parse(processedExpr);

  // Geometry step-by-step injection
  if (node.isFunctionNode && ['dot', 'cross', 'distance', 'norm', 'angle'].includes(node.fn.name)) {
    try {
      const fnName = node.fn.name;
      const args = node.args.map((a) => a.compile().evaluate(scope));
      const vecA =
        toVectorArray(args[0]) || (args[0] && args[0].toArray ? args[0].toArray() : args[0]);
      const vecB =
        toVectorArray(args[1]) || (args[1] && args[1].toArray ? args[1].toArray() : args[1]);

      if (Array.isArray(vecA)) {
        if (fnName === 'angle' && Array.isArray(vecB)) {
          let dotProduct = math.dot(vecA, vecB);
          let normA = math.norm(vecA);
          let normB = math.norm(vecB);
          let cos0 = dotProduct / (normA * normB);
          cos0 = Math.max(-1, Math.min(1, cos0));
          let deg = (Math.acos(cos0) * 180) / Math.PI;
          const is3D = vecA.length === 3;
          return {
            value: String(roundNice(deg)) + '°',
            latex: `\\cos(\\alpha) = \\frac{\\vec{u} \\cdot \\vec{v}}{|\\vec{u}| \\cdot |\\vec{v}|} = \\frac{${roundNice(dotProduct)}}{${roundNice(normA)} \\cdot ${roundNice(normB)}} = ${roundNice(cos0)} \\Rightarrow \\alpha \\approx ${roundNice(deg)}^\\circ`,
            detail: `<strong>Góc giữa 2 vectơ</strong> trong ${is3D ? 'Oxyz (3D)' : 'Oxy (2D)'}`,
            visual: {
              kind: 'geometry',
              dim: is3D ? 3 : 2,
              points: [],
              vectors: [
                { label: 'u', from: is3D ? [0, 0, 0] : [0, 0], to: vecA, color: '#1a73e8' },
                { label: 'v', from: is3D ? [0, 0, 0] : [0, 0], to: vecB, color: '#7c3aed' },
              ],
            },
          };
        }
        if (fnName === 'dot' && Array.isArray(vecB)) {
          const dotProduct = math.dot(vecA, vecB);
          const is3D = vecA.length === 3;
          const latex = is3D
            ? `\\vec{u} \\cdot \\vec{v} = (${vecA.join(';\\; ')}) \\cdot (${vecB.join(';\\; ')}) = ${vecA[0]}\\cdot${vecB[0]} + ${vecA[1]}\\cdot${vecB[1]} + ${vecA[2]}\\cdot${vecB[2]} = ${roundNice(dotProduct)}`
            : `\\vec{u} \\cdot \\vec{v} = (${vecA.join(';\\; ')}) \\cdot (${vecB.join(';\\; ')}) = ${vecA[0]}\\cdot${vecB[0]} + ${vecA[1]}\\cdot${vecB[1]} = ${roundNice(dotProduct)}`;
          return {
            value: String(roundNice(dotProduct)),
            latex,
            detail: `<strong>Tích vô hướng</strong> của hai vectơ trong ${is3D ? 'Oxyz' : 'Oxy'}`,
            visual: {
              kind: 'geometry',
              dim: is3D ? 3 : 2,
              points: [],
              vectors: [
                { label: 'u', from: is3D ? [0, 0, 0] : [0, 0], to: vecA, color: '#1a73e8' },
                { label: 'v', from: is3D ? [0, 0, 0] : [0, 0], to: vecB, color: '#7c3aed' },
              ],
            },
          };
        }
        if (fnName === 'cross' && Array.isArray(vecB)) {
          if (vecA.length !== 3 || vecB.length !== 3)
            throw new Error(
              'Tích có hướng (cross product) chỉ áp dụng cho không gian 3 chiều Oxyz.',
            );
          let res = math.cross(vecA, vecB);
          res = toVectorArray(res) || (res.toArray ? res.toArray() : res);
          const resTex = res.map((v) => roundNice(v)).join(';\\; ');
          const resVal = res.map((v) => roundNice(v)).join('; ');
          const latex = `[\\vec{u}, \\vec{v}] = \\left( ${resTex} \\right)`;
          return {
            value: `(${resVal})`,
            latex,
            detail: `<strong>Tích có hướng</strong> trong không gian Oxyz: $[\\vec{u}, \\vec{v}] = (${resTex})$`,
            visual: {
              kind: 'geometry',
              dim: 3,
              points: [],
              vectors: [
                { label: 'u', from: [0, 0, 0], to: vecA, color: '#1a73e8' },
                { label: 'v', from: [0, 0, 0], to: vecB, color: '#7c3aed' },
                { label: '[u,v]', from: [0, 0, 0], to: res, color: '#db2777' },
              ],
            },
          };
        }
        if (fnName === 'norm') {
          const len = math.norm(vecA);
          const is3D = vecA.length === 3;
          const sqSum = vecA.map((x) => `(${roundNice(x)})^2`).join(' + ');
          const detail = is3D
            ? `<strong>Độ dài vectơ</strong> trong Oxyz: $|\\vec{v}| = \\sqrt{${sqSum}} = ${roundNice(len)}$`
            : `<strong>Độ dài vectơ</strong> trong Oxy: $|\\vec{v}| = \\sqrt{${sqSum}} = ${roundNice(len)}$`;
          return {
            value: String(roundNice(len)),
            latex: `|\\vec{v}| = ${roundNice(len)}`,
            detail,
            visual: {
              kind: 'geometry',
              dim: is3D ? 3 : 2,
              points: [],
              vectors: [
                { label: 'v', from: is3D ? [0, 0, 0] : [0, 0], to: vecA, color: '#1a73e8' },
              ],
            },
          };
        }
        if (fnName === 'distance' && Array.isArray(vecB)) {
          const dist = math.distance(vecA, vecB);
          const is3D = vecA.length === 3 && vecB.length === 3;
          const sqDiff = vecA
            .map((x, i) => `(${roundNice(vecB[i])} - (${roundNice(x)}))^2`)
            .join(' + ');
          const detail = is3D
            ? `<strong>Khoảng cách</strong> giữa hai điểm trong Oxyz: $d = \\sqrt{${sqDiff}} = ${roundNice(dist)}$`
            : `<strong>Khoảng cách</strong> giữa hai điểm trong Oxy: $d = \\sqrt{${sqDiff}} = ${roundNice(dist)}$`;
          return {
            value: String(roundNice(dist)),
            latex: `d = ${roundNice(dist)}`,
            detail,
            visual: {
              kind: 'geometry',
              dim: is3D ? 3 : 2,
              points: [
                { label: 'A', coords: vecA, color: '#1a73e8' },
                { label: 'B', coords: vecB, color: '#7c3aed' },
              ],
              vectors: [],
              segments: [{ from: vecA, to: vecB }],
            },
          };
        }
      }
    } catch (e) {
      console.error(e);
    }
  }

  const compiled = node.compile();
  const val = compiled.evaluate(scope);
  if (val && val.entries) {
    // It's a ResultSet from multiple statements
    return formatResult(val.entries[val.entries.length - 1], raw);
  }
  return formatResult(val, raw);
}
