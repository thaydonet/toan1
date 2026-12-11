import { roundNice } from './format';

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

function decToFrac(x) {
  const s = String(x);
  const i = s.indexOf('.');
  if (i < 0) return [Math.round(x), 1];
  const dec = s.length - i - 1;
  const den = Math.pow(10, dec);
  return [Math.round(x * den), den];
}

function piParts(num, den) {
  const g = gcd(num, den);
  let n = num / g,
    d = den / g;
  const sign = n < 0 ? '-' : '';
  n = Math.abs(n);
  return { sign, n, d };
}

function piString(num, den) {
  const { sign, n, d } = piParts(num, den);
  if (n === 0) return '0';
  if (d === 1) return sign + (n === 1 ? 'π' : n + 'π');
  return sign + (n === 1 ? '' : n) + 'π/' + d;
}

function piLatex(num, den) {
  const { sign, n, d } = piParts(num, den);
  if (n === 0) return '0';
  if (d === 1) return sign + (n === 1 ? '\\pi' : n + '\\pi');
  return sign + '\\frac{' + n + '\\pi}{' + d + '}';
}

export function doDegToRad(deg) {
  const rad = (deg * Math.PI) / 180;
  const f = decToFrac(deg);
  return {
    value: `${piString(f[0], f[1] * 180)} rad ≈ ${roundNice(rad)}`,
    latex: `${roundNice(deg)}^{\\circ} = ${piLatex(f[0], f[1] * 180)} \\text{ rad} \\approx ${roundNice(rad)}`,
    detail: `<strong>Đổi độ sang radian</strong>: $\\alpha_{rad} = \\alpha_{độ} \\cdot \\frac{\\pi}{180}$`,
  };
}

export function doRadToDeg(coef, den) {
  const rad = (coef * Math.PI) / den;
  const deg = (rad * 180) / Math.PI;
  return {
    value: `${roundNice(deg)}°`,
    latex: `${piLatex(coef, den)} \\text{ rad} = ${roundNice(deg)}^{\\circ}`,
    detail: `<strong>Đổi radian sang độ</strong>: $\\alpha_{độ} = \\alpha_{rad} \\cdot \\frac{180}{\\pi}$`,
  };
}

export function doArithmeticTerm(u1, d, k) {
  if (!Number.isInteger(k) || k < 1) throw new Error('Số hạng k phải là số nguyên dương.');
  const un = u1 + (k - 1) * d;
  return {
    value: `u${k} = ${roundNice(un)}`,
    latex: `u_{${k}} = u_1 + (${k}-1)d = ${roundNice(u1)} + ${k - 1} \\cdot ${roundNice(d)} = ${roundNice(un)}`,
    detail: `<strong>Cấp số cộng</strong> ($u_1$, công sai $d$): $u_n = u_1 + (n-1)d$`,
  };
}

export function doGeometricTerm(u1, q, k) {
  if (!Number.isInteger(k) || k < 1) throw new Error('Số hạng k phải là số nguyên dương.');
  const un = u1 * Math.pow(q, k - 1);
  return {
    value: `u${k} = ${roundNice(un)}`,
    latex: `u_{${k}} = u_1 \\cdot q^{${k}-1} = ${roundNice(u1)} \\cdot ${roundNice(q)}^{${k - 1}} = ${roundNice(un)}`,
    detail: `<strong>Cấp số nhân</strong> ($u_1$, công bội $q$): $u_n = u_1 \\cdot q^{n-1}$`,
  };
}
