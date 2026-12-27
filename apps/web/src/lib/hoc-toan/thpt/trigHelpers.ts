// Helper tính ước chung lớn nhất (GCD)
export function gcd(a: number, b: number): number {
  a = Math.abs(Math.round(a));
  b = Math.abs(Math.round(b));
  while (b) {
    const t = b;
    b = a % b;
    a = t;
  }
  return a || 1;
}

// Chuyển đổi số đo góc (độ) sang biểu diễn LaTeX phân số của pi
// Ví dụ: 60 -> "\\frac{\\pi}{3}", 150 -> "\\frac{5\\pi}{6}", 180 -> "\\pi", -45 -> "-\\frac{\\pi}{4}"
export function degToPiFractionLatex(deg: number): { latex: string; text: string; approxRad: number } {
  const approxRad = (deg * Math.PI) / 180;
  if (!Number.isFinite(deg)) {
    return { latex: '\\text{—}', text: '—', approxRad: 0 };
  }

  // Chuẩn hóa góc về giá trị số học
  let scale = 1;
  let tempDeg = deg;
  while (!Number.isInteger(tempDeg) && scale <= 100) {
    scale *= 10;
    tempDeg = Math.round(deg * scale * 1000) / 1000;
  }

  const numRaw = Math.round(deg * scale);
  const denRaw = 180 * scale;

  if (numRaw === 0) {
    return { latex: '0\\text{ rad}', text: '0 rad', approxRad: 0 };
  }

  const g = gcd(numRaw, denRaw);
  let num = numRaw / g;
  let den = denRaw / g;

  // Nếu mẫu số quá lớn (góc lẻ bất kỳ, vd: 57.3 độ), trả về số thập phân
  if (den > 360) {
    const approxStr = approxRad.toFixed(4);
    return {
      latex: `${approxStr}\\text{ rad}`,
      text: `${approxStr} rad`,
      approxRad
    };
  }

  const sign = num < 0 ? '-' : '';
  num = Math.abs(num);

  const numLatex = num === 1 ? '\\pi' : `${num}\\pi`;
  const numText = num === 1 ? 'π' : `${num}π`;

  if (den === 1) {
    return {
      latex: `${sign}${numLatex}\\text{ rad}`,
      text: `${sign}${numText} rad`,
      approxRad
    };
  }

  return {
    latex: `${sign}\\frac{${numLatex}}{${den}}\\text{ rad}`,
    text: `${sign}${numText}/${den} rad`,
    approxRad
  };
}

// Parse chuỗi góc radian nhập vào (hỗ trợ nhập: "pi/3", "2pi/3", "3.14", "-pi/4", "3*pi/2", v.v.)
export function parseRadianInput(input: string): { rad: number; deg: number } | null {
  const s = input.trim().toLowerCase().replace(/\s+/g, '');
  if (!s) return null;

  // Nếu chứa pi hoặc π
  if (s.includes('pi') || s.includes('π')) {
    let expr = s.replace(/π/g, 'pi');
    let sign = 1;
    if (expr.startsWith('-')) {
      sign = -1;
      expr = expr.slice(1);
    } else if (expr.startsWith('+')) {
      expr = expr.slice(1);
    }

    let num = 1;
    let den = 1;

    if (expr.includes('/')) {
      const parts = expr.split('/');
      if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
      const numPart = parts[0].replace('*', '');
      const denPart = parts[1];

      den = parseFloat(denPart);
      if (isNaN(den) || den === 0) return null;

      if (numPart === 'pi') {
        num = 1;
      } else {
        const coefStr = numPart.replace('pi', '');
        num = coefStr === '' ? 1 : parseFloat(coefStr);
        if (isNaN(num)) return null;
      }
    } else {
      const numPart = expr.replace('*', '');
      if (numPart === 'pi') {
        num = 1;
      } else {
        const coefStr = numPart.replace('pi', '');
        num = coefStr === '' ? 1 : parseFloat(coefStr);
        if (isNaN(num)) return null;
      }
    }

    const rad = sign * (num / den) * Math.PI;
    const deg = sign * (num / den) * 180;
    return { rad, deg };
  }

  // Nhập số thực thông thường
  const val = parseFloat(s);
  if (isNaN(val)) return null;
  const deg = (val * 180) / Math.PI;
  return { rad: val, deg };
}
