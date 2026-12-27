import type { ComputeResult, SolutionStep } from './types';
import { floatToFrac, roundNice } from './format';

const EPS = 1e-12;
const ZERO_TOL = 1e-9;

const SPECIAL_INTEGRAL_FN_RE =
  /\b(?:erf|erfc|Si|Ci|Ei|Li|FresnelS|FresnelC|gamma|loggamma|integrate)\s*\(/i;

interface Interval {
  a: number;
  b: number;
}

function fmtNum(n: number): string {
  const r = roundNice(n);
  return Object.is(r, -0) ? '0' : String(r);
}

function fmtParenNum(n: number): string {
  const s = fmtNum(n);
  return n < -EPS ? `(${s})` : s;
}

function fmtValueWithFrac(n: number): string {
  const s = fmtNum(n);
  const frac = floatToFrac(n);
  if (frac && frac !== s) {
    const [numPart, denPart] = frac.split('/');
    if (numPart && denPart) {
      const neg = numPart.startsWith('-');
      const num = neg ? numPart.slice(1) : numPart;
      return `${neg ? '-' : ''}\\frac{${num}}{${denPart}} \\approx ${s}`;
    }
  }
  return s;
}

function safeTex(exprStr: string): string {
  try {
    return math.parse(exprStr).toTex({ parenthesis: 'auto' });
  } catch {
    return exprStr;
  }
}

function opTex(op: string): string {
  switch (op) {
    case '<=':
      return '\\le';
    case '>=':
      return '\\ge';
    case '<':
    case '>':
    case '=':
      return op;
    default:
      return op;
  }
}

function flipOp(op: string): string {
  switch (op) {
    case '<':
      return '>';
    case '<=':
      return '>=';
    case '>':
      return '<';
    case '>=':
      return '<=';
    default:
      return op;
  }
}

function unwrapParens(node: MathJsNode): MathJsNode {
  let cur = node;
  while (cur.isParenthesisNode && cur.content) {
    cur = cur.content;
  }
  return cur;
}

function nodeContainsVar(node: MathJsNode, varName: string): boolean {
  const matches = node.filter((n) => Boolean(n.isSymbolNode && n.name === varName));
  return matches.length > 0;
}

function getFnName(node: MathJsNode): string {
  if (!node.fn) return '';
  return typeof node.fn === 'string' ? node.fn : node.fn.name;
}

function formatPolyTex(coeffs: number[], varName: string): string {
  const terms: string[] = [];
  for (let deg = coeffs.length - 1; deg >= 0; deg--) {
    const raw = roundNice(coeffs[deg]);
    if (Math.abs(raw) < EPS) continue;
    const isNeg = raw < 0;
    const abs = Math.abs(raw);
    const absStr = fmtNum(abs);

    let body: string;
    if (deg === 0) {
      body = absStr;
    } else if (deg === 1) {
      body = abs === 1 ? varName : `${absStr}${varName}`;
    } else {
      body = abs === 1 ? `${varName}^{${deg}}` : `${absStr}${varName}^{${deg}}`;
    }

    if (terms.length === 0) {
      terms.push(isNeg ? `-${body}` : body);
    } else {
      terms.push(isNeg ? `- ${body}` : `+ ${body}`);
    }
  }
  return terms.length > 0 ? terms.join(' ') : '0';
}

function extractPolynomial(diffExpr: string, varName: string): number[] | null {
  try {
    const rat = math.rationalize(diffExpr, {}, true);
    // Bắt buộc kiểm tra mẫu số: phân thức như (1/x) - 2 vẫn trả coefficients của tử số.
    if (rat.denominator) return null;
    if (!Array.isArray(rat.variables) || !Array.isArray(rat.coefficients)) return null;
    if (rat.variables.length > 1) return null;
    if (rat.variables.length === 1 && rat.variables[0] !== varName) return null;

    const coeffs = rat.coefficients.map((c) => Number(c));
    if (coeffs.some((c) => !Number.isFinite(c))) return null;

    while (coeffs.length > 1 && Math.abs(coeffs[coeffs.length - 1] ?? 0) < EPS) {
      coeffs.pop();
    }
    return coeffs.length > 0 ? coeffs : [0];
  } catch {
    return null;
  }
}

function checkConstantOp(c: number, op: string): boolean {
  if (op === '=') return Math.abs(c) < ZERO_TOL;
  if (op === '<') return c < -ZERO_TOL;
  if (op === '<=') return c <= ZERO_TOL;
  if (op === '>') return c > ZERO_TOL;
  if (op === '>=') return c >= -ZERO_TOL;
  return false;
}

function formatFractionSolutionLatex(num: number, den: number): string {
  const val = num / den;
  const valStr = fmtNum(val);
  const frac = floatToFrac(val);
  if (frac && frac !== valStr) {
    const [nStr, dStr] = frac.split('/');
    if (nStr && dStr) {
      const neg = nStr.startsWith('-');
      const absN = neg ? nStr.slice(1) : nStr;
      return `${neg ? '-' : ''}\\frac{${absN}}{${dStr}}`;
    }
  }
  return valStr;
}

/**
 * Giải chính xác phương trình & bất phương trình đa thức bậc 0, 1, 2
 * kèm lời giải từng bước bằng tiếng Việt + KaTeX.
 * Trả về `null` nếu không phải đa thức bậc ≤ 2 theo `varName`.
 */
export function solvePolynomialWithSteps(
  lhs: string,
  rhs: string,
  op: string,
  varName: string,
): ComputeResult | null {
  const coeffs = extractPolynomial(`(${lhs}) - (${rhs})`, varName);
  if (!coeffs || coeffs.length > 3) return null;

  const deg = coeffs.length - 1;
  const lhsTex = safeTex(lhs);
  const rhsTex = safeTex(rhs);
  const opLatex = opTex(op);
  const stdTex = formatPolyTex(coeffs, varName);

  // ---------- Bậc 0: hằng số ----------
  if (deg === 0) {
    const c = roundNice(coeffs[0]);
    const isTrue = checkConstantOp(c, op);
    const steps: SolutionStep[] = [
      {
        title: 'Chuyển vế và rút gọn',
        explanation: `Chuyển toàn bộ hạng tử sang vế trái rồi rút gọn biểu thức.`,
        latex: `${lhsTex} ${opLatex} ${rhsTex} \\Leftrightarrow ${fmtNum(c)} ${opLatex} 0`,
      },
      {
        title: 'Kết luận',
        explanation: isTrue
          ? `Mệnh đề ${fmtNum(c)} ${op} 0 luôn đúng với mọi giá trị của ${varName}.`
          : `Mệnh đề ${fmtNum(c)} ${op} 0 vô lý với mọi giá trị của ${varName}.`,
        latex: isTrue ? `${varName} \\in \\mathbb{R}` : `${varName} \\in \\emptyset`,
      },
    ];
    return {
      value: isTrue ? `Mọi ${varName} ∈ ℝ` : `Vô nghiệm`,
      latex: isTrue ? `${varName} \\in \\mathbb{R}` : `${varName} \\in \\emptyset`,
      detail: isTrue
        ? `<strong>${op === '=' ? 'Phương trình' : 'Bất phương trình'} nghiệm đúng với mọi ${varName}</strong>`
        : `<strong>${op === '=' ? 'Phương trình' : 'Bất phương trình'} vô nghiệm</strong>`,
      steps,
    };
  }

  // ---------- Bậc 1: a*x + b (op) 0 ----------
  if (deg === 1) {
    const b = roundNice(coeffs[0]);
    const a = roundNice(coeffs[1]);
    const root = roundNice(-b / a);
    const rootTex = formatFractionSolutionLatex(-b, a);
    const negB = roundNice(-b);

    if (op === '=') {
      const steps: SolutionStep[] = [
        {
          title: 'Đưa về dạng chuẩn bậc nhất',
          explanation: `Chuyển toàn bộ hạng tử sang vế trái để đưa về dạng a${varName} + b = 0 (với a = ${fmtNum(a)}, b = ${fmtNum(b)}).`,
          latex: `${lhsTex} = ${rhsTex} \\Leftrightarrow ${stdTex} = 0`,
        },
        {
          title: 'Chuyển hằng số sang vế phải',
          explanation: `Chuyển b = ${fmtNum(b)} sang vế phải và đổi dấu thành ${fmtNum(negB)}.`,
          latex: `${fmtNum(a)}${varName} = ${fmtNum(negB)}`,
        },
        {
          title: `Chia hai vế cho ${fmtNum(a)}`,
          explanation: `Vì a = ${fmtNum(a)} ≠ 0 nên phương trình có nghiệm duy nhất.`,
          latex: `${varName} = \\frac{${fmtNum(negB)}}{${fmtNum(a)}} = ${fmtValueWithFrac(root)}`,
        },
      ];
      return {
        value: `${varName} = ${fmtNum(root)}`,
        latex: `${varName} = ${rootTex}`,
        detail: `<strong>Phương trình bậc nhất</strong> có nghiệm duy nhất`,
        steps,
      };
    }

    // Bất phương trình bậc nhất
    const isNegA = a < 0;
    const finalOp = isNegA ? flipOp(op) : op;
    const finalOpTex = opTex(finalOp);
    const steps: SolutionStep[] = [
      {
        title: 'Đưa về dạng chuẩn bất phương trình bậc nhất',
        explanation: `Chuyển toàn bộ hạng tử sang vế trái để có a${varName} + b ${op} 0 (với a = ${fmtNum(a)}, b = ${fmtNum(b)}).`,
        latex: `${lhsTex} ${opLatex} ${rhsTex} \\Leftrightarrow ${stdTex} ${opLatex} 0`,
      },
      {
        title: 'Chuyển hằng số sang vế phải',
        explanation: `Chuyển b = ${fmtNum(b)} sang vế phải và đổi dấu.`,
        latex: `${fmtNum(a)}${varName} ${opLatex} ${fmtNum(negB)}`,
      },
      {
        title: isNegA
          ? `Chia hai vế cho ${fmtNum(a)} (âm) — đổi chiều`
          : `Chia hai vế cho ${fmtNum(a)} (dương) — giữ nguyên chiều`,
        explanation: isNegA
          ? `Vì ${fmtNum(a)} < 0 nên khi chia hai vế cho ${fmtNum(a)}, ta phải đổi chiều bất đẳng thức từ "${op}" thành "${finalOp}".`
          : `Vì ${fmtNum(a)} > 0 nên khi chia hai vế cho ${fmtNum(a)}, bất đẳng thức giữ nguyên chiều "${op}".`,
        latex: `${varName} ${finalOpTex} \\frac{${fmtNum(negB)}}{${fmtNum(a)}} \\Leftrightarrow ${varName} ${finalOpTex} ${rootTex}`,
      },
    ];
    return {
      value: `${varName} ${finalOp} ${fmtNum(root)}`,
      latex: `${varName} ${finalOpTex} ${rootTex}`,
      detail: `<strong>Tập nghiệm BPT bậc nhất</strong>`,
      steps,
    };
  }

  // ---------- Bậc 2: a*x^2 + b*x + c (op) 0 ----------
  const c = roundNice(coeffs[0]);
  const b = roundNice(coeffs[1]);
  const a = roundNice(coeffs[2]);
  const delta = roundNice(b * b - 4 * a * c);
  const deltaCalcTex = `${fmtParenNum(b)}^2 - 4 \\cdot ${fmtParenNum(a)} \\cdot ${fmtParenNum(c)} = ${fmtNum(delta)}`;

  // Phương trình bậc 2
  if (op === '=') {
    const steps: SolutionStep[] = [
      {
        title: 'Đưa về dạng chuẩn phương trình bậc hai',
        explanation: `Xác định các hệ số a = ${fmtNum(a)}, b = ${fmtNum(b)}, c = ${fmtNum(c)}.`,
        latex: `${lhsTex} = ${rhsTex} \\Leftrightarrow ${stdTex} = 0`,
      },
      {
        title: 'Tính biệt thức Δ = b² − 4ac',
        explanation: `Thay a, b, c vào công thức tính biệt thức.`,
        latex: `\\Delta = b^2 - 4ac = ${deltaCalcTex}`,
      },
    ];

    if (delta > EPS) {
      const sqrtDelta = Math.sqrt(delta);
      const r1Raw = (-b - sqrtDelta) / (2 * a);
      const r2Raw = (-b + sqrtDelta) / (2 * a);
      const [r1, r2] = r1Raw <= r2Raw ? [r1Raw, r2Raw] : [r2Raw, r1Raw];
      const r1Tex = fmtNum(r1);
      const r2Tex = fmtNum(r2);
      const r1Frac = formatFractionSolutionLatex(r1, 1);
      const r2Frac = formatFractionSolutionLatex(r2, 1);

      steps.push({
        title: 'Tìm hai nghiệm phân biệt',
        explanation: `Vì Δ = ${fmtNum(delta)} > 0 nên phương trình có 2 nghiệm thực phân biệt.`,
        latex: `\\begin{aligned} ${varName}_1 &= \\frac{${fmtNum(-b)} - \\sqrt{${fmtNum(delta)}}}{2 \\cdot ${fmtParenNum(a)}} = ${r1Frac === r1Tex ? r1Tex : `${r1Frac} \\approx ${r1Tex}`} \\\\ ${varName}_2 &= \\frac{${fmtNum(-b)} + \\sqrt{${fmtNum(delta)}}}{2 \\cdot ${fmtParenNum(a)}} = ${r2Frac === r2Tex ? r2Tex : `${r2Frac} \\approx ${r2Tex}`} \\end{aligned}`,
      });

      return {
        value: `${varName} = ${r1Tex}, ${varName} = ${r2Tex}`,
        latex: `\\left[ \\begin{aligned} ${varName} &= ${r1Frac} \\\\ ${varName} &= ${r2Frac} \\end{aligned} \\right.`,
        detail: `<strong>Phương trình bậc hai</strong> có 2 nghiệm thực phân biệt (Δ = ${fmtNum(delta)} > 0)`,
        steps,
      };
    }

    if (Math.abs(delta) <= EPS) {
      const r = roundNice(-b / (2 * a));
      const rFrac = formatFractionSolutionLatex(-b, 2 * a);
      steps.push({
        title: 'Tìm nghiệm kép',
        explanation: `Vì Δ = 0 nên phương trình có nghiệm kép duy nhất.`,
        latex: `${varName} = -\\frac{b}{2a} = \\frac{${fmtNum(-b)}}{2 \\cdot ${fmtParenNum(a)}} = ${fmtValueWithFrac(r)}`,
      });
      return {
        value: `${varName} = ${fmtNum(r)}`,
        latex: `${varName} = ${rFrac}`,
        detail: `<strong>Phương trình bậc hai</strong> có nghiệm kép (Δ = 0)`,
        steps,
      };
    }

    steps.push({
      title: 'Kết luận',
      explanation: `Vì Δ = ${fmtNum(delta)} < 0 nên phương trình vô nghiệm trên tập số thực ℝ.`,
      latex: `${varName} \\in \\emptyset`,
    });
    return {
      value: 'Phương trình vô nghiệm thực',
      latex: `${varName} \\in \\emptyset`,
      detail: `<strong>Phương trình bậc hai</strong> vô nghiệm thực (Δ = ${fmtNum(delta)} < 0)`,
      steps,
    };
  }

  // Bất phương trình bậc 2
  const sameAsA = a > 0 === (op === '>' || op === '>=');
  const inclusive = op === '<=' || op === '>=';
  const steps: SolutionStep[] = [
    {
      title: 'Đưa về dạng chuẩn tam thức bậc hai',
      explanation: `Đặt f(${varName}) = ${stdTex}. Ta có hệ số a = ${fmtNum(a)} (${a > 0 ? 'dương' : 'âm'}), b = ${fmtNum(b)}, c = ${fmtNum(c)}.`,
      latex: `${lhsTex} ${opLatex} ${rhsTex} \\Leftrightarrow ${stdTex} ${opLatex} 0`,
    },
    {
      title: `Giải phương trình f(${varName}) = 0`,
      explanation: `Tính biệt thức Δ = b² − 4ac để tìm nghiệm của tam thức.`,
      latex: `\\Delta = ${deltaCalcTex}`,
    },
  ];

  if (delta < -EPS) {
    steps.push({
      title: 'Xét dấu tam thức bậc hai',
      explanation: `Vì Δ = ${fmtNum(delta)} < 0 nên f(${varName}) luôn cùng dấu với hệ số a = ${fmtNum(a)} (${a > 0 ? '> 0' : '< 0'}) với mọi ${varName} ∈ ℝ.`,
      latex: `f(${varName}) ${a > 0 ? '> 0' : '< 0'} \\quad \\forall ${varName} \\in \\mathbb{R}`,
    });
    const solTex = sameAsA ? `${varName} \\in \\mathbb{R}` : `${varName} \\in \\emptyset`;
    const solVal = sameAsA ? `Mọi ${varName} ∈ ℝ` : 'Bất phương trình vô nghiệm';
    steps.push({
      title: 'Kết luận tập nghiệm',
      explanation: sameAsA
        ? `Dấu yêu cầu (${op} 0) cùng dấu với a nên mọi giá trị thực đều thỏa mãn.`
        : `Dấu yêu cầu (${op} 0) trái dấu với a nên không có giá trị thực nào thỏa mãn.`,
      latex: solTex,
    });
    return {
      value: solVal,
      latex: solTex,
      detail: `<strong>Tập nghiệm BPT bậc hai</strong> (Δ = ${fmtNum(delta)} < 0)`,
      steps,
    };
  }

  if (Math.abs(delta) <= EPS) {
    const x0 = roundNice(-b / (2 * a));
    const x0Tex = formatFractionSolutionLatex(-b, 2 * a);
    steps.push({
      title: 'Xét dấu tam thức bậc hai',
      explanation: `Vì Δ = 0 nên f(${varName}) = 0 tại nghiệm kép ${varName} = ${fmtNum(x0)}, và cùng dấu với a = ${fmtNum(a)} với mọi ${varName} ≠ ${fmtNum(x0)}.`,
      latex: `${varName}_0 = -\\frac{b}{2a} = ${x0Tex}`,
    });

    let solTex: string;
    let solVal: string;
    let reason: string;
    if (sameAsA && inclusive) {
      solTex = `${varName} \\in \\mathbb{R}`;
      solVal = `Mọi ${varName} ∈ ℝ`;
      reason = `Tam thức cùng dấu với a tại mọi ${varName} ≠ ${fmtNum(x0)} và bằng 0 tại ${varName} = ${fmtNum(x0)}.`;
    } else if (sameAsA && !inclusive) {
      solTex = `${varName} \\neq ${x0Tex}`;
      solVal = `${varName} ≠ ${fmtNum(x0)}`;
      reason = `Bất đẳng thức nghiêm ngặt nên loại nghiệm kép ${varName} = ${fmtNum(x0)}.`;
    } else if (!sameAsA && inclusive) {
      solTex = `${varName} = ${x0Tex}`;
      solVal = `${varName} = ${fmtNum(x0)}`;
      reason = `Tam thức không bao giờ trái dấu với a, chỉ bằng 0 tại đúng nghiệm kép ${varName} = ${fmtNum(x0)}.`;
    } else {
      solTex = `${varName} \\in \\emptyset`;
      solVal = 'Bất phương trình vô nghiệm';
      reason = `Tam thức không bao giờ trái dấu nghiêm ngặt với a.`;
    }
    steps.push({
      title: 'Kết luận tập nghiệm',
      explanation: reason,
      latex: solTex,
    });
    return {
      value: solVal,
      latex: solTex,
      detail: `<strong>Tập nghiệm BPT bậc hai</strong> (Δ = 0)`,
      steps,
    };
  }

  // delta > 0
  const sqrtDelta = Math.sqrt(delta);
  const r1Raw = (-b - sqrtDelta) / (2 * a);
  const r2Raw = (-b + sqrtDelta) / (2 * a);
  const [r1, r2] = r1Raw <= r2Raw ? [r1Raw, r2Raw] : [r2Raw, r1Raw];
  const r1Tex = formatFractionSolutionLatex(r1, 1);
  const r2Tex = formatFractionSolutionLatex(r2, 1);
  const r1Val = fmtNum(r1);
  const r2Val = fmtNum(r2);
  const signIn = a > 0 ? '-' : '+';
  const signOut = a > 0 ? '+' : '-';

  steps.push({
    title: 'Xét dấu tam thức bậc hai ("trong trái, ngoài cùng")',
    explanation: `Tam thức có 2 nghiệm ${r1Val} < ${r2Val}. Trong khoảng (${r1Val}; ${r2Val}) trái dấu với a (${signIn}), ngoài khoảng hai nghiệm cùng dấu với a (${signOut}).`,
    latex: `\\begin{array}{c|ccccc} ${varName} & -\\infty & ${r1Tex} & & ${r2Tex} & +\\infty \\\\ \\hline f(${varName}) & ${signOut} & 0 & ${signIn} & 0 & ${signOut} \\end{array}`,
  });

  const lt = inclusive ? '\\le' : '<';
  const gt = inclusive ? '\\ge' : '>';
  const ltStr = inclusive ? '<=' : '<';
  const gtStr = inclusive ? '>=' : '>';

  let solTex: string;
  let solVal: string;
  if (sameAsA) {
    solTex = `\\left[ \\begin{array}{l} ${varName} ${lt} ${r1Tex} \\\\ ${varName} ${gt} ${r2Tex} \\end{array} \\right.`;
    solVal = `${varName} ${ltStr} ${r1Val} hoặc ${varName} ${gtStr} ${r2Val}`;
  } else {
    solTex = `${r1Tex} ${lt} ${varName} ${lt} ${r2Tex}`;
    solVal = `${r1Val} ${ltStr} ${varName} ${ltStr} ${r2Val}`;
  }

  steps.push({
    title: 'Kết luận tập nghiệm',
    explanation: sameAsA
      ? `Chọn phần ngoài khoảng hai nghiệm vì dấu cần tìm cùng dấu với a.`
      : `Chọn phần trong khoảng hai nghiệm vì dấu cần tìm trái dấu với a.`,
    latex: solTex,
  });

  return {
    value: solVal,
    latex: solTex,
    detail: `<strong>Tập nghiệm BPT bậc hai</strong> (Δ = ${fmtNum(delta)} > 0)`,
    steps,
  };
}

/**
 * Sinh các bước tổng quát cho phương trình / bất phương trình phi đa thức hoặc bậc ≥ 3.
 */
export function buildGeneralSolveSteps(
  lhs: string,
  rhs: string,
  op: string,
  varName: string,
  roots: number[],
  intervals: Interval[],
  resultLatex: string,
): SolutionStep[] {
  const lhsTex = safeTex(lhs);
  const rhsTex = safeTex(rhs);
  const opLatex = opTex(op);
  const diffTex = safeTex(`(${lhs}) - (${rhs})`);

  const steps: SolutionStep[] = [
    {
      title: 'Chuyển vế đưa về dạng f(x) so sánh với 0',
      explanation: `Đưa toàn bộ biểu thức sang vế trái để xét hàm f(${varName}) = (${lhs}) - (${rhs}).`,
      latex: `${lhsTex} ${opLatex} ${rhsTex} \\Leftrightarrow ${diffTex} ${opLatex} 0`,
    },
    {
      title: `Tìm nghiệm của f(${varName}) = 0 trong khoảng [-200; 200]`,
      explanation:
        roots.length > 0
          ? `Tìm được ${roots.length} nghiệm xấp xỉ bằng phương pháp số (Brent).`
          : `Không tìm thấy nghiệm thực nào của f(${varName}) = 0 trong khoảng [-200; 200].`,
      latex:
        roots.length > 0
          ? roots.map((r) => `${varName} \\approx ${fmtNum(r)}`).join(',\\quad ')
          : `f(${varName}) \\neq 0 \\quad \\forall ${varName} \\in [-200; 200]`,
    },
  ];

  if (op === '=') {
    steps.push({
      title: 'Kết luận tập nghiệm',
      explanation:
        roots.length > 0
          ? `Tập hợp các nghiệm tìm được trong khoảng xét [-200; 200].`
          : `Phương trình không có nghiệm thực trong khoảng [-200; 200].`,
      latex: resultLatex,
    });
  } else {
    steps.push({
      title: 'Xét dấu trên các khoảng chia bởi nghiệm',
      explanation:
        intervals.length > 0
          ? `Các nghiệm chia khoảng [-200; 200] thành ${roots.length + 1} khoảng con. Thử điểm đại diện để chọn khoảng thỏa mãn điều kiện "${op} 0".`
          : `Không tìm thấy khoảng nào thỏa mãn bất phương trình trong [-200; 200].`,
      latex: resultLatex,
    });
  }

  return steps;
}

function formatLinearEqTex(row: number[], rhs: number, vars: string[]): string {
  const parts: string[] = [];
  row.forEach((coef, j) => {
    const val = roundNice(coef);
    if (Math.abs(val) < EPS) return;
    const isNeg = val < 0;
    const abs = Math.abs(val);
    const vName = vars[j] ?? `x_${j + 1}`;
    const term = abs === 1 ? vName : `${fmtNum(abs)}${vName}`;
    if (parts.length === 0) {
      parts.push(isNeg ? `-${term}` : term);
    } else {
      parts.push(isNeg ? `- ${term}` : `+ ${term}`);
    }
  });
  const lhs = parts.length > 0 ? parts.join(' ') : '0';
  return `${lhs} = ${fmtNum(rhs)}`;
}

function formatAugmentedMatrixTex(M: number[][], nVars: number): string {
  const cols = `${'c'.repeat(nVars)}|c`;
  const rows = M.map((row) => row.map((v) => fmtNum(v)).join(' & ')).join(' \\\\ ');
  return `\\left[ \\begin{array}{${cols}} ${rows} \\end{array} \\right]`;
}

/**
 * Giải hệ phương trình tuyến tính với lời giải từng bước:
 * - Hệ 2 ẩn: dùng định thức Cramer (có biện luận vô nghiệm / vô số nghiệm).
 * - Hệ 3+ ẩn: dùng phép khử Gauss hiển thị ma trận bậc thang + thế ngược.
 */
export function solveLinearSystemWithSteps(
  _eqs: string[],
  vars: string[],
  A: number[][],
  B: number[][],
): ComputeResult {
  const n = vars.length;
  const sysLatex = A.map((row, i) => formatLinearEqTex(row, B[i]?.[0] ?? 0, vars)).join(' \\\\ ');

  // Hệ 2 ẩn: Cramer
  if (n === 2) {
    const a1 = A[0]?.[0] ?? 0;
    const b1 = A[0]?.[1] ?? 0;
    const a2 = A[1]?.[0] ?? 0;
    const b2 = A[1]?.[1] ?? 0;
    const c1 = B[0]?.[0] ?? 0;
    const c2 = B[1]?.[0] ?? 0;
    const v1 = vars[0] ?? 'x';
    const v2 = vars[1] ?? 'y';

    const D = roundNice(a1 * b2 - a2 * b1);
    const D1 = roundNice(c1 * b2 - c2 * b1);
    const D2 = roundNice(a1 * c2 - a2 * c1);

    const steps: SolutionStep[] = [
      {
        title: 'Viết hệ phương trình ở dạng chuẩn',
        explanation: `Đưa hai phương trình về dạng a${v1} + b${v2} = c để áp dụng quy tắc Cramer.`,
        latex: `\\left\\{ \\begin{aligned} ${sysLatex} \\end{aligned} \\right.`,
      },
      {
        title: `Tính các định thức D, D${v1}, D${v2}`,
        explanation: `Tính định thức chính D và các định thức thay cột hệ số tự do.`,
        latex: `\\begin{aligned} D &= \\begin{vmatrix} ${fmtNum(a1)} & ${fmtNum(b1)} \\\\ ${fmtNum(a2)} & ${fmtNum(b2)} \\end{vmatrix} = ${fmtParenNum(a1)} \\cdot ${fmtParenNum(b2)} - ${fmtParenNum(a2)} \\cdot ${fmtParenNum(b1)} = ${fmtNum(D)} \\\\ D_${v1} &= \\begin{vmatrix} ${fmtNum(c1)} & ${fmtNum(b1)} \\\\ ${fmtNum(c2)} & ${fmtNum(b2)} \\end{vmatrix} = ${fmtParenNum(c1)} \\cdot ${fmtParenNum(b2)} - ${fmtParenNum(c2)} \\cdot ${fmtParenNum(b1)} = ${fmtNum(D1)} \\\\ D_${v2} &= \\begin{vmatrix} ${fmtNum(a1)} & ${fmtNum(c1)} \\\\ ${fmtNum(a2)} & ${fmtNum(c2)} \\end{vmatrix} = ${fmtParenNum(a1)} \\cdot ${fmtParenNum(c2)} - ${fmtParenNum(a2)} \\cdot ${fmtParenNum(c1)} = ${fmtNum(D2)} \\end{aligned}`,
      },
    ];

    if (Math.abs(D) < EPS) {
      if (Math.abs(D1) < EPS && Math.abs(D2) < EPS) {
        steps.push({
          title: 'Biện luận nghiệm',
          explanation: `Vì D = D${v1} = D${v2} = 0 nên hai phương trình tương đương, hệ có vô số nghiệm.`,
          latex: `D = D_${v1} = D_${v2} = 0`,
        });
        return {
          value: 'Hệ phương trình có vô số nghiệm',
          latex: '\\text{Vô số nghiệm}',
          detail: `<strong>Hệ phương trình 2 ẩn</strong> có vô số nghiệm (D = D${v1} = D${v2} = 0)`,
          steps,
        };
      }
      steps.push({
        title: 'Biện luận nghiệm',
        explanation: `Vì D = 0 nhưng có ít nhất một định thức con khác 0 nên hệ phương trình vô nghiệm.`,
        latex: `D = 0,\\; (D_${v1}, D_${v2}) \\neq (0, 0)`,
      });
      return {
        value: 'Hệ phương trình vô nghiệm',
        latex: '\\text{Vô nghiệm}',
        detail: `<strong>Hệ phương trình 2 ẩn</strong> vô nghiệm (D = 0)`,
        steps,
      };
    }

    const r1 = roundNice(D1 / D);
    const r2 = roundNice(D2 / D);
    const r1Tex = formatFractionSolutionLatex(D1, D);
    const r2Tex = formatFractionSolutionLatex(D2, D);

    steps.push({
      title: 'Tính giá trị từng ẩn theo công thức Cramer',
      explanation: `Vì D = ${fmtNum(D)} ≠ 0 nên hệ có nghiệm duy nhất.`,
      latex: `\\begin{aligned} ${v1} &= \\frac{D_${v1}}{D} = \\frac{${fmtNum(D1)}}{${fmtNum(D)}} = ${fmtValueWithFrac(r1)} \\\\ ${v2} &= \\frac{D_${v2}}{D} = \\frac{${fmtNum(D2)}}{${fmtNum(D)}} = ${fmtValueWithFrac(r2)} \\end{aligned}`,
    });

    const solLatex = `\\left\\{ \\begin{aligned} ${v1} &= ${r1Tex} \\\\ ${v2} &= ${r2Tex} \\end{aligned} \\right.`;
    steps.push({
      title: 'Kết luận',
      explanation: `Vậy hệ phương trình có nghiệm duy nhất (${v1}; ${v2}) = (${fmtNum(r1)}; ${fmtNum(r2)}).`,
      latex: solLatex,
    });

    return {
      value: `${v1} = ${fmtNum(r1)}, ${v2} = ${fmtNum(r2)}`,
      latex: solLatex,
      detail: `<strong>Giải hệ phương trình bậc nhất</strong> 2 ẩn (Cramer)`,
      steps,
    };
  }

  // Hệ n ≥ 3 ẩn: Khử Gauss trên ma trận bổ sung [A | B]
  const aug: number[][] = A.map((row, i) => [...row, B[i]?.[0] ?? 0]);
  const initAugTex = formatAugmentedMatrixTex(aug, n);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(aug[r]?.[col] ?? 0) > Math.abs(aug[pivotRow]?.[col] ?? 0)) {
        pivotRow = r;
      }
    }
    const rowCol = aug[col];
    const rowPivot = aug[pivotRow];
    if (!rowCol || !rowPivot) continue;
    if (pivotRow !== col) {
      aug[col] = rowPivot;
      aug[pivotRow] = rowCol;
    }
    const curPivotRow = aug[col];
    const pivot = curPivotRow?.[col] ?? 0;
    if (!curPivotRow || Math.abs(pivot) < EPS) continue;
    for (let r = col + 1; r < n; r++) {
      const targetRow = aug[r];
      if (!targetRow) continue;
      const factor = (targetRow[col] ?? 0) / pivot;
      if (Math.abs(factor) < EPS) continue;
      for (let c = col; c <= n; c++) {
        targetRow[c] = (targetRow[c] ?? 0) - factor * (curPivotRow[c] ?? 0);
      }
    }
  }
  const echelonTex = formatAugmentedMatrixTex(aug, n);

  const steps: SolutionStep[] = [
    {
      title: 'Viết hệ dưới dạng ma trận bổ sung [A | B]',
      explanation: `Biểu diễn ${n} phương trình theo thứ tự biến ${vars.join(', ')}.`,
      latex: `\\left\\{ \\begin{aligned} ${sysLatex} \\end{aligned} \\right. \\quad \\Rightarrow \\quad ${initAugTex}`,
    },
    {
      title: 'Khử Gauss về dạng bậc thang',
      explanation: `Dùng các phép biến đổi sơ cấp theo dòng (có chọn trụ từng phần) để đưa ma trận về dạng bậc thang trên.`,
      latex: echelonTex,
    },
  ];

  const X = math.lusolve(A, B);
  const prettyRoots = vars.map((v, i) => `${v} = ${fmtNum(X[i]?.[0] ?? 0)}`);
  const latexRoots = vars.map((v, i) => `${v} = ${fmtNum(X[i]?.[0] ?? 0)}`).join(' \\\\ ');
  const solLatex = `\\left\\{ \\begin{aligned} ${latexRoots} \\end{aligned} \\right.`;

  steps.push({
    title: 'Thế ngược tìm nghiệm',
    explanation: `Từ dòng cuối cùng của ma trận bậc thang, lần lượt thế ngược lên trên để tìm ${[...vars].reverse().join(', ')}.`,
    latex: solLatex,
  });

  return {
    value: prettyRoots.join(', '),
    latex: solLatex,
    detail: `<strong>Giải hệ phương trình bậc nhất</strong> ${n} ẩn (Khử Gauss)`,
    steps,
  };
}

function flattenAddSubTerms(node: MathJsNode, sign = 1): Array<{ sign: number; node: MathJsNode }> {
  const cur = unwrapParens(node);
  if (cur.isOperatorNode && cur.args && cur.args.length === 2) {
    const [arg0, arg1] = cur.args;
    if (arg0 && arg1) {
      if (cur.op === '+') {
        return [...flattenAddSubTerms(arg0, sign), ...flattenAddSubTerms(arg1, sign)];
      }
      if (cur.op === '-') {
        return [...flattenAddSubTerms(arg0, sign), ...flattenAddSubTerms(arg1, -sign)];
      }
    }
  }
  return [{ sign, node: cur }];
}

function safeDiffTex(node: MathJsNode, varName: string): string {
  try {
    return math.simplify(math.derivative(node, varName)).toTex({ parenthesis: 'auto' });
  } catch {
    return `(${node.toTex({ parenthesis: 'auto' })})'`;
  }
}

/**
 * Sinh các bước giải đạo hàm (cấp 1, cấp n, và tính tại điểm).
 */
export function buildDerivativeSteps(
  exprStr: string,
  varName: string,
  order: number,
  drvByOrder: MathJsNode[],
  atValue?: string,
  finalVal?: number,
): SolutionStep[] {
  const steps: SolutionStep[] = [];
  const baseNode = math.parse(exprStr);
  const root = unwrapParens(baseNode);
  const exprTex = baseNode.toTex({ parenthesis: 'auto' });

  steps.push({
    title: order > 1 ? `Xác định hàm số và đạo hàm cần tính (cấp ${order})` : 'Xác định hàm số',
    explanation: `Cần tính đạo hàm ${order > 1 ? `cấp ${order} ` : ''}của biểu thức theo biến ${varName}.`,
    latex: `f(${varName}) = ${exprTex}`,
  });

  // Phân tích quy tắc đạo hàm cấp 1 theo cấu trúc AST
  const firstDrv = drvByOrder[0];
  const lastDrv = drvByOrder[drvByOrder.length - 1];
  const terms = flattenAddSubTerms(root);
  if (terms.length > 1) {
    const termLines = terms.map(({ sign, node }) => {
      const tTex = node.toTex({ parenthesis: 'auto' });
      const dTex = safeDiffTex(node, varName);
      const prefix = sign < 0 ? '-' : '';
      return `\\frac{d}{d${varName}}\\left(${prefix}${tTex}\\right) = ${sign < 0 ? `-${dTex.startsWith('-') ? `(${dTex})` : dTex}` : dTex}`;
    });
    steps.push({
      title: 'Áp dụng quy tắc tổng / hiệu',
      explanation: `Tách biểu thức thành ${terms.length} số hạng và lấy đạo hàm từng số hạng: (u ± v)' = u' ± v'.`,
      latex: `\\begin{aligned} ${termLines.join(' \\\\ ')} \\end{aligned}`,
    });
  } else if (
    root.isOperatorNode &&
    root.op === '*' &&
    root.args &&
    root.args[0] &&
    root.args[1] &&
    nodeContainsVar(root.args[0], varName) &&
    nodeContainsVar(root.args[1], varName)
  ) {
    const u = root.args[0];
    const v = root.args[1];
    steps.push({
      title: 'Áp dụng quy tắc tích (u · v)′ = u′v + uv′',
      explanation: `Đặt u = ${u.toString()} và v = ${v.toString()}.`,
      latex: `\\begin{aligned} u' &= ${safeDiffTex(u, varName)}, \\quad v' = ${safeDiffTex(v, varName)} \\\\ f'(${varName}) &= (${safeDiffTex(u, varName)}) \\cdot (${v.toTex({ parenthesis: 'auto' })}) + (${u.toTex({ parenthesis: 'auto' })}) \\cdot (${safeDiffTex(v, varName)}) \\end{aligned}`,
    });
  } else if (
    root.isOperatorNode &&
    root.op === '/' &&
    root.args &&
    root.args[0] &&
    root.args[1] &&
    nodeContainsVar(root.args[1], varName)
  ) {
    const u = root.args[0];
    const v = root.args[1];
    steps.push({
      title: 'Áp dụng quy tắc thương (u / v)′ = (u′v − uv′) / v²',
      explanation: `Đặt tử u = ${u.toString()} và mẫu v = ${v.toString()}.`,
      latex: `f'(${varName}) = \\frac{(${safeDiffTex(u, varName)}) \\cdot (${v.toTex({ parenthesis: 'auto' })}) - (${u.toTex({ parenthesis: 'auto' })}) \\cdot (${safeDiffTex(v, varName)})}{\\left(${v.toTex({ parenthesis: 'auto' })}\\right)^2}`,
    });
  } else if (root.isOperatorNode && root.op === '^' && firstDrv) {
    steps.push({
      title: 'Áp dụng quy tắc lũy thừa / hàm hợp',
      explanation: `Với hàm lũy thừa (uⁿ)′ = n·uⁿ⁻¹·u′ (hoặc (aᵘ)′ = aᵘ·ln(a)·u′ nếu biến nằm ở số mũ).`,
      latex: `\\frac{d}{d${varName}}\\left(${exprTex}\\right) = ${firstDrv.toTex({ parenthesis: 'auto' })}`,
    });
  } else if (root.isFunctionNode) {
    const fnName = getFnName(root);
    const ruleMap: Record<string, string> = {
      sin: "(\\sin u)' = \\cos u \\cdot u'",
      cos: "(\\cos u)' = -\\sin u \\cdot u'",
      tan: "(\\tan u)' = \\frac{1}{\\cos^2 u} \\cdot u'",
      exp: "(e^u)' = e^u \\cdot u'",
      log: "(\\ln u)' = \\frac{u'}{u}",
      sqrt: "(\\sqrt{u})' = \\frac{u'}{2\\sqrt{u}}",
    };
    steps.push({
      title: `Áp dụng đạo hàm hàm ${fnName} (và quy tắc hàm hợp)`,
      explanation: `Lấy đạo hàm theo công thức chuẩn cho hàm ${fnName}(u).`,
      latex: ruleMap[fnName] || `\\frac{d}{d${varName}}\\left(${exprTex}\\right)`,
    });
  } else if (firstDrv) {
    steps.push({
      title: 'Lấy đạo hàm theo quy tắc cơ bản',
      explanation: `Áp dụng công thức đạo hàm cơ bản (c′ = 0, (${varName})′ = 1, (k·u)′ = k·u′).`,
      latex: `\\frac{d}{d${varName}}\\left(${exprTex}\\right) = ${firstDrv.toTex({ parenthesis: 'auto' })}`,
    });
  }

  if (firstDrv) {
    steps.push({
      title: order > 1 ? 'Rút gọn đạo hàm cấp 1' : 'Rút gọn biểu thức kết quả',
      explanation: `Thu gọn các hạng tử đồng dạng sau khi lấy đạo hàm.`,
      latex: `f'(${varName}) = ${firstDrv.toTex({ parenthesis: 'auto' })}`,
    });
  }

  // Đạo hàm các cấp tiếp theo nếu order > 1
  for (let k = 1; k < order; k++) {
    const prevNode = drvByOrder[k - 1];
    const curNode = drvByOrder[k];
    if (!prevNode || !curNode) continue;
    const prevTex = prevNode.toTex({ parenthesis: 'auto' });
    const curTex = curNode.toTex({ parenthesis: 'auto' });
    const label =
      k + 1 <= 3 ? `f^{${"'".repeat(k + 1)}}(${varName})` : `f^{(${k + 1})}(${varName})`;
    steps.push({
      title: `Tính đạo hàm cấp ${k + 1}`,
      explanation: `Tiếp tục lấy đạo hàm của kết quả cấp ${k} theo biến ${varName} và rút gọn.`,
      latex: `${label} = \\frac{d}{d${varName}}\\left(${prevTex}\\right) = ${curTex}`,
    });
  }

  if (atValue !== undefined && finalVal !== undefined && lastDrv) {
    const lastTex = lastDrv.toTex({ parenthesis: 'auto' });
    const fLabel = order <= 3 ? `f^{${"'".repeat(order)}}` : `f^{(${order})}`;
    steps.push({
      title: `Thay ${varName} = ${atValue}`,
      explanation: `Thay giá trị ${varName} = ${atValue} vào biểu thức đạo hàm vừa tìm được.`,
      latex: `${fLabel}(${atValue}) = \\left. ${lastTex} \\right|_{${varName}=${atValue}} = ${fmtNum(finalVal)}`,
    });
  }

  return steps;
}

/**
 * Sinh các bước tìm nguyên hàm (tích phân bất định).
 */
export function buildIndefiniteIntegralSteps(
  exprStr: string,
  varName: string,
  result: NerdamerResult,
): SolutionStep[] {
  const exprTex = safeTex(exprStr);
  const steps: SolutionStep[] = [
    {
      title: 'Thiết lập nguyên hàm cần tìm',
      explanation: `Tìm hàm F(${varName}) sao cho F′(${varName}) = f(${varName}).`,
      latex: `I = \\int ${exprTex} \\,d${varName}`,
    },
  ];

  let splitDone = false;
  try {
    const terms = flattenAddSubTerms(math.parse(exprStr));
    if (terms.length > 1 && typeof nerdamer !== 'undefined') {
      const lines = terms.map(({ sign, node }) => {
        const termStr = node.toString();
        const termRes = nerdamer(`integrate(${termStr}, ${varName})`);
        const prefix = sign < 0 ? '-' : '';
        return `\\int ${prefix}${node.toTex({ parenthesis: 'auto' })} \\,d${varName} = ${prefix}${termRes.toTeX()}`;
      });
      steps.push({
        title: 'Tách tổng / hiệu và tính nguyên hàm từng hạng tử',
        explanation: `Áp dụng tính chất tuyến tính ∫(u ± v)d${varName} = ∫ud${varName} ± ∫vd${varName}.`,
        latex: `\\begin{aligned} ${lines.join(' \\\\ ')} \\end{aligned}`,
      });
      splitDone = true;
    }
  } catch {
    splitDone = false;
  }

  if (!splitDone) {
    steps.push({
      title: 'Áp dụng công thức nguyên hàm cơ bản',
      explanation: `Tìm một nguyên hàm sơ cấp F(${varName}) tương ứng với hàm dưới dấu tích phân.`,
      latex: `F(${varName}) = ${result.toTeX()}`,
    });
  }

  steps.push({
    title: 'Cộng hằng số tích phân C',
    explanation: `Họ tất cả các nguyên hàm sai khác nhau một hằng số thực C.`,
    latex: `\\int ${exprTex} \\,d${varName} = ${result.toTeX()} + C`,
  });

  return steps;
}

/**
 * Sinh các bước tính tích phân xác định:
 * Ưu tiên Newton–Leibniz (nếu có nguyên hàm sơ cấp và khớp Simpson < 1e-4),
 * ngược lại hiển thị các bước quy tắc Simpson.
 */
export function buildDefiniteIntegralSteps(
  fStr: string,
  varName: string,
  aStr: string,
  bStr: string,
  a: number,
  b: number,
  simpsonRounded: number,
): SolutionStep[] {
  const fTex = safeTex(fStr);
  const steps: SolutionStep[] = [
    {
      title: 'Thiết lập tích phân xác định',
      explanation: `Cần tính tích phân của hàm số f(${varName}) trên đoạn [${aStr}; ${bStr}].`,
      latex: `I = \\int_{${aStr}}^{${bStr}} ${fTex} \\,d${varName}`,
    },
  ];

  // Thử nhánh Newton–Leibniz với nguyên hàm sơ cấp
  if (typeof nerdamer !== 'undefined' && Number.isFinite(simpsonRounded)) {
    try {
      const anti = nerdamer(`integrate(${fStr}, ${varName})`);
      const antiStr = anti.toString();
      if (!SPECIAL_INTEGRAL_FN_RE.test(antiStr)) {
        const scopeB: Record<string, unknown> = { [varName]: b };
        const scopeA: Record<string, unknown> = { [varName]: a };
        const Fb = math.evaluate(antiStr, scopeB);
        const Fa = math.evaluate(antiStr, scopeA);
        if (
          typeof Fb === 'number' &&
          typeof Fa === 'number' &&
          Number.isFinite(Fb) &&
          Number.isFinite(Fa) &&
          Math.abs(Fb - Fa - simpsonRounded) < 1e-4
        ) {
          const antiTex = anti.toTeX();
          steps.push({
            title: `Tìm một nguyên hàm F(${varName})`,
            explanation: `Tính nguyên hàm bất định của biểu thức dưới dấu tích phân.`,
            latex: `F(${varName}) = \\int ${fTex} \\,d${varName} = ${antiTex}`,
          });
          steps.push({
            title: 'Áp dụng công thức Newton–Leibniz',
            explanation: `Thay cận trên ${bStr} và cận dưới ${aStr} vào F(${varName}) rồi lấy hiệu F(${bStr}) − F(${aStr}).`,
            latex: `I = \\Big[ ${antiTex} \\Big]_{${aStr}}^{${bStr}} = ${fmtNum(Fb)} - ${fmtParenNum(Fa)} = ${fmtNum(simpsonRounded)}`,
          });
          return steps;
        }
      }
    } catch {
      // Fallback sang bước Simpson
    }
  }

  // Fallback: quy tắc Simpson
  const n = 10000;
  const h = (b - a) / n;
  steps.push({
    title: 'Áp dụng quy tắc Simpson (tích phân số)',
    explanation: `Hàm không có nguyên hàm sơ cấp đơn giản hoặc không khớp kiểm tra biên, nên ta chia đoạn [${aStr}; ${bStr}] thành n = ${n} khoảng đều nhau với độ rộng bước h.`,
    latex: `h = \\frac{${bStr} - ${aStr}}{${n}} \\approx ${fmtNum(h)}`,
  });
  steps.push({
    title: 'Tính tổng xấp xỉ và làm tròn kết quả',
    explanation: `Cộng theo trọng số Simpson (1, 4, 2, 4, …, 2, 4, 1) rồi nhân với h/3.`,
    latex: `I \\approx \\frac{h}{3}\\left[ f(x_0) + 4\\sum_{\\text{lẻ}} f(x_i) + 2\\sum_{\\text{chẵn}} f(x_i) + f(x_n) \\right] \\approx ${fmtNum(simpsonRounded)}`,
  });
  return steps;
}

/**
 * Sinh các bước tính giới hạn hàm số (thay trực tiếp, 0/0 kèm L'Hôpital, ∞/∞).
 */
export function buildLimitSteps(
  exprStr: string,
  varName: string,
  valStr: string,
  result: NerdamerResult,
): SolutionStep[] {
  const exprTex = safeTex(exprStr);
  const displayVal =
    valStr === 'Infinity' ? '+\\infty' : valStr === '-Infinity' ? '-\\infty' : valStr;
  const resTex = result.toTeX();
  const steps: SolutionStep[] = [
    {
      title: 'Viết giới hạn cần tính',
      explanation: `Xét xu hướng của biểu thức khi ${varName} tiến tới ${valStr === 'Infinity' ? '+∞' : valStr === '-Infinity' ? '-∞' : valStr}.`,
      latex: `L = \\lim_{${varName} \\to ${displayVal}} \\left(${exprTex}\\right)`,
    },
  ];

  let root: MathJsNode | null;
  try {
    root = unwrapParens(math.parse(exprStr));
  } catch {
    root = null;
  }

  const isInf = valStr === 'Infinity' || valStr === '-Infinity';
  const isQuotient = Boolean(
    root && root.isOperatorNode && root.op === '/' && root.args?.length === 2,
  );

  if (isInf) {
    const qNum = root?.args?.[0];
    const qDen = root?.args?.[1];
    if (isQuotient && qNum && qDen) {
      steps.push({
        title: 'Nhận diện dạng vô định ∞/∞',
        explanation: `Khi ${varName} → ${valStr === 'Infinity' ? '+∞' : '-∞'}, cả tử và mẫu cùng tăng lớn. Chia tử và mẫu cho lũy thừa bậc cao nhất của ${varName} để khử dạng vô định.`,
        latex: `L = \\lim_{${varName} \\to ${displayVal}} \\frac{${qNum.toTex({ parenthesis: 'auto' })}}{${qDen.toTex({ parenthesis: 'auto' })}}`,
      });
    } else {
      steps.push({
        title: `Phân tích xu hướng khi ${varName} → ${valStr === 'Infinity' ? '+∞' : '-∞'}`,
        explanation: `Xét số hạng chiếm ưu thế (bậc cao nhất hoặc tăng nhanh nhất) khi ${varName} ra vô cực.`,
      });
    }
  } else {
    try {
      const x0 = math.evaluate(valStr);
      const scope: Record<string, unknown> = { [varName]: x0 };
      let handled = false;
      const qNum = root?.args?.[0];
      const qDen = root?.args?.[1];

      if (isQuotient && qNum && qDen) {
        const uVal = Number(qNum.evaluate(scope));
        const vVal = Number(qDen.evaluate(scope));
        if (
          Number.isFinite(uVal) &&
          Number.isFinite(vVal) &&
          Math.abs(uVal) < ZERO_TOL &&
          Math.abs(vVal) < ZERO_TOL
        ) {
          steps.push({
            title: 'Nhận diện dạng vô định 0/0',
            explanation: `Khi thay ${varName} = ${valStr}, cả tử số và mẫu số đều bằng 0 nên xuất hiện dạng vô định 0/0.`,
            latex: `\\frac{u(${valStr})}{v(${valStr})} = \\frac{0}{0}`,
          });
          const du = math.simplify(math.derivative(qNum, varName));
          const dv = math.simplify(math.derivative(qDen, varName));
          steps.push({
            title: "Áp dụng quy tắc L'Hôpital (hoặc khử nhân tử chung)",
            explanation: `Lấy đạo hàm riêng tử số u′(${varName}) và mẫu số v′(${varName}), sau đó tính lại giới hạn.`,
            latex: `L = \\lim_{${varName} \\to ${displayVal}} \\frac{${du.toTex({ parenthesis: 'auto' })}}{${dv.toTex({ parenthesis: 'auto' })}}`,
          });
          handled = true;
        }
      }

      if (!handled && root) {
        const direct = Number(root.evaluate(scope));
        let resNum = NaN;
        try {
          resNum = Number(math.evaluate(result.toString()));
        } catch {
          resNum = NaN;
        }
        if (
          Number.isFinite(direct) &&
          (!Number.isFinite(resNum) || Math.abs(direct - resNum) < 1e-6)
        ) {
          steps.push({
            title: `Thay trực tiếp ${varName} = ${valStr}`,
            explanation: `Hàm số xác định và liên tục tại ${varName} = ${valStr} nên ta thay trực tiếp giá trị vào biểu thức.`,
            latex: `L = \\left. ${exprTex} \\right|_{${varName}=${valStr}} = ${fmtNum(direct)}`,
          });
        }
      }
    } catch {
      // Bỏ qua nếu không đánh giá trực tiếp được
    }
  }

  steps.push({
    title: 'Kết luận',
    explanation: `Vậy giá trị giới hạn cần tìm là:`,
    latex: `\\lim_{${varName} \\to ${displayVal}} \\left(${exprTex}\\right) = ${resTex}`,
  });

  return steps;
}
