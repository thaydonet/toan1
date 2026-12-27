import { roundNice } from './format';
import {
  buildDefiniteIntegralSteps,
  buildDerivativeSteps,
  buildIndefiniteIntegralSteps,
  buildLimitSteps,
} from './steps';

export function doLimit(exprStr, varName, valStr) {
  try {
    if (typeof nerdamer !== 'undefined') {
      const result = nerdamer(`limit(${exprStr}, ${varName}, ${valStr})`);
      let parseTex = '';
      try {
        parseTex = math.parse(exprStr).toTex({ parenthesis: 'auto' });
      } catch {
        parseTex = exprStr;
      }
      let displayValStr = valStr === 'Infinity' ? '\\infty' : valStr;
      return {
        value: result.toString(),
        latex: `\\lim_{${varName} \\to ${displayValStr}} \\left( ${parseTex} \\right) = ${result.toTeX()}`,
        detail: `<strong>Giới hạn hàm số</strong> khi $${varName}$ tiến tới $${valStr === 'Infinity' ? '+\\infty' : valStr}$`,
        steps: buildLimitSteps(exprStr, varName, valStr, result),
      };
    }
    throw new Error('Tính giới hạn cần thư viện Nerdamer.');
  } catch (e) {
    throw new Error('Tính giới hạn: ' + e.message, { cause: e });
  }
}

export function doSum(exprStr, varName, startStr, endStr) {
  try {
    if (typeof nerdamer !== 'undefined') {
      const result = nerdamer(`sum(${exprStr}, ${varName}, ${startStr}, ${endStr})`);
      let parseTex = '';
      try {
        parseTex = math.parse(exprStr).toTex({ parenthesis: 'auto' });
      } catch {
        parseTex = exprStr;
      }
      return {
        value: result.toString(),
        latex: `\\sum_{${varName}=${startStr}}^{${endStr}} ${parseTex} = ${result.toTeX()}`,
        detail: `<strong>Tổng chuỗi số</strong>`,
      };
    }
    throw new Error('Tính tổng chuỗi cần thư viện Nerdamer.');
  } catch (e) {
    throw new Error('Tính tổng chuỗi: ' + e.message, { cause: e });
  }
}

export function doDerivative(exprStr, varName, atValue, order = 1) {
  try {
    const node = math.parse(exprStr);
    let drvNode = node;
    let parseTex = node.toTex({ parenthesis: 'auto' });

    // Calculate taking N derivatives
    const drvByOrder = [];
    for (let i = 0; i < order; i++) {
      drvNode = math.derivative(drvNode, varName);
      drvNode = math.simplify(drvNode); // Tự động rút gọn sau khi đạo hàm tránh tràn bộ nhớ
      drvByOrder.push(drvNode);
    }

    const simplified = drvNode;
    let derivNotation =
      order === 1 ? `\\frac{d}{d${varName}}` : `\\frac{d^{${order}}}{d${varName}^{${order}}}`;
    let detailLabel = order === 1 ? `Đạo hàm` : `Đạo hàm cấp ${order}`;

    if (atValue !== undefined) {
      const num = math.evaluate(atValue);
      const scope = {};
      scope[varName] = num;
      const val = simplified.evaluate(scope);
      return {
        value: String(roundNice(val)),
        latex: `\\left. ${derivNotation} \\left( ${parseTex} \\right) \\right|_{${varName}=${atValue}} = ${roundNice(val)}`,
        detail: `<strong>${detailLabel} tại một điểm</strong> ${varName} = ${atValue}`,
        steps: buildDerivativeSteps(exprStr, varName, order, drvByOrder, atValue, val),
      };
    }
    return {
      value: simplified.toString(),
      latex: `${derivNotation} \\left( ${parseTex} \\right) = ${simplified.toTex()}`,
      detail: `<strong>${detailLabel}</strong> của biểu thức theo <em>${varName}</em>`,
      steps: buildDerivativeSteps(exprStr, varName, order, drvByOrder),
    };
  } catch (e) {
    throw new Error(`Không tính được đạo hàm cấp ${order}: ` + e.message, { cause: e });
  }
}

export function doIntegrate(fStr, varName, aStr, bStr) {
  try {
    const fn = math.parse(fStr).compile();
    const a = math.evaluate(aStr),
      b = math.evaluate(bStr);
    const n = 10000;
    const h = (b - a) / n;
    let sum = 0;
    const scope = {};
    for (let i = 0; i <= n; i++) {
      scope[varName] = a + i * h;
      const fv = fn.evaluate(scope);
      const coef = i === 0 || i === n ? 1 : i % 2 === 0 ? 2 : 4;
      sum += coef * fv;
    }
    const result = (h / 3) * sum;
    const rounded = roundNice(result);
    let parseTex = '';
    try {
      parseTex = math.parse(fStr).toTex({ parenthesis: 'auto' });
    } catch {
      parseTex = fStr;
    }
    return {
      value: `∫[${aStr} → ${bStr}] ${fStr} d${varName} = ${rounded}`,
      latex: `\\int_{${aStr}}^{${bStr}} ${parseTex} \\,d${varName} = ${rounded}`,
      detail: `<strong>Tích phân xác định</strong> (Simpson's rule, n=${n})`,
      steps: buildDefiniteIntegralSteps(fStr, varName, aStr, bStr, a, b, rounded),
    };
  } catch (e) {
    throw new Error('Không tính được tích phân: ' + e.message, { cause: e });
  }
}

export function doIndefiniteIntegrate(exprStr, varName = 'x') {
  if (typeof nerdamer === 'undefined') {
    throw new Error('Tính nguyên hàm cần thư viện Nerdamer.');
  }
  try {
    const result = nerdamer(`integrate(${exprStr}, ${varName})`);
    let parseTex = '';
    try {
      parseTex = math.parse(exprStr).toTex({ parenthesis: 'auto' });
    } catch {
      parseTex = nerdamer(exprStr).toTeX();
    }
    return {
      value: result.toString() + ' + C',
      latex: `\\int ${parseTex} \\,d${varName} = ` + result.toTeX() + ' + C',
      detail: `<strong>Nguyên hàm</strong> (tích phân bất định)`,
      steps: buildIndefiniteIntegralSteps(exprStr, varName, result),
    };
  } catch (e) {
    throw new Error('Chưa thể tính nguyên hàm này (chỉ hỗ trợ hàm cơ bản).', { cause: e });
  }
}
