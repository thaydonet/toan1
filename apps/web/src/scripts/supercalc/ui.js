import { escHtml } from './format';

window.copyText = (btn) => {
  const text = btn.dataset.copy;
  navigator.clipboard.writeText(text).then(() => {
    const original = btn.innerHTML;
    btn.innerHTML = '✅ Đã chép';
    btn.classList.add('is-success');
    setTimeout(() => {
      btn.innerHTML = original;
      btn.classList.remove('is-success');
    }, 2000);
  });
};

export function createChatUI(chatArea) {
  function appendUserMsg(text) {
    const div = document.createElement('div');
    div.className = 'sc-msg sc-msg--user';
    div.innerHTML = `
      <div class="sc-avatar sc-avatar--user">Bạn</div>
      <div class="sc-bubble sc-bubble--user">${escHtml(text)}</div>
    `;
    chatArea.appendChild(div);
    chatArea.scrollTop = chatArea.scrollHeight;
  }

  function appendTyping() {
    const div = document.createElement('div');
    div.className = 'sc-msg sc-msg--bot';
    div.innerHTML = `
      <div class="sc-avatar sc-avatar--bot" aria-hidden="true">✦</div>
      <div class="sc-bubble sc-bubble--bot">
        <div class="sc-typing"><span></span><span></span><span></span></div>
      </div>
    `;
    chatArea.appendChild(div);
    chatArea.scrollTop = chatArea.scrollHeight;
    return div;
  }

  function appendBotMsg(query, result) {
    const div = document.createElement('div');
    div.className = 'sc-msg sc-msg--bot';

    const isError = result.error;
    const extraHtml = result.detail ? `<div class="sc-result-detail">${result.detail}</div>` : '';

    div.innerHTML = `
      <div class="sc-avatar sc-avatar--bot" aria-hidden="true">✦</div>
      <div class="sc-bubble sc-bubble--bot ${isError ? 'sc-bubble--error' : 'sc-bubble--math'}">
        <div class="sc-result">
          <div class="sc-result-value" id="res-${Date.now()}"></div>
          ${extraHtml}
        </div>
      </div>
    `;
    chatArea.appendChild(div);

    // Separator line after calculation
    const hr = document.createElement('hr');
    hr.className = 'sc-divider';
    chatArea.appendChild(hr);

    // Formatting result inline
    const lastRes = div.querySelector('.sc-result-value');
    if (isError) {
      lastRes.textContent = result.value;
    } else if (window.renderMathInElement && window.katex) {
      try {
        let rawQ = query.trim();
        const latexVal = result.latex || result.value;

        let content = '';
        if (result.fullHtml) {
          content = result.fullHtml;
        } else if (/^khai\s*triển/i.test(rawQ)) {
          let expr = rawQ.replace(/^khai\s*triển/i, '').trim();
          content = `Khai triển của $\\displaystyle ${expr}$ = $\\displaystyle ${latexVal}$`;
        } else if (/^phân\s*tích/i.test(rawQ)) {
          let expr = rawQ.replace(/^phân\s*tích/i, '').trim();
          content = `Nhân tử hóa $\\displaystyle ${expr} = ${latexVal}$`;
        } else if (/^rút\s*gọn/i.test(rawQ)) {
          let expr = rawQ.replace(/^rút\s*gọn/i, '').trim();
          content = `Rút gọn $\\displaystyle ${expr}$ = $\\displaystyle ${latexVal}$`;
        } else if (/^(giải|solve|hệ)/i.test(rawQ)) {
          let expr = rawQ
            .replace(/^(giải\s*phương\s*trình|giải|solve|hệ\s*phương\s*trình|hệ)/i, '')
            .trim();
          if (expr.startsWith('(') && expr.endsWith(')')) {
            expr = expr.substring(1, expr.length - 1);
          }
          content = `$\\displaystyle ${expr} \\Leftrightarrow ${latexVal}$`;
        } else if (/^(tính|giá\s*trị)/i.test(rawQ)) {
          content = `$\\displaystyle ${latexVal}$`;
        } else if (
          /^_?derivative|^(đạo\s*hàm|derivative)\b/i.test(latexVal) ||
          /^(đạo\s*hàm|derivative)\b/i.test(rawQ)
        ) {
          // Because doDerivative returns full latex equation
          content = `$\\displaystyle ${latexVal}$`;
        } else if (/^(tích\s*phân|nguyên\s*hàm|integrate)/i.test(rawQ)) {
          content = `$\\displaystyle ${latexVal}$`;
        } else if (/^(lim|giới\s*hạn)/i.test(rawQ)) {
          content = `$\\displaystyle ${latexVal}$`;
        } else if (/^(tổng|sum)/i.test(rawQ)) {
          content = `$\\displaystyle ${latexVal}$`;
        } else if (/^(góc)\b/i.test(rawQ)) {
          content = `Góc giữa 2 vectơ: $\\displaystyle ${latexVal}$`;
        } else if (
          /^(trung\s*bình|mean|trung\s*vị|median|phương\s*sai|variance|độ\s*lệch\s*chuẩn|std)/i.test(
            rawQ,
          )
        ) {
          content = `$\\displaystyle ${latexVal}$`;
        } else if (/^(vecto|vector|vec|trung\s*điểm|trọng\s*tâm)\b/i.test(rawQ)) {
          content = `$\\displaystyle ${latexVal}$`;
        } else {
          // General math
          if (latexVal.includes('=')) {
            content = `$\\displaystyle ${latexVal}$`;
          } else if (
            /^[0-9A-Za-z+\-*/^().,;=\s\\]+$/.test(rawQ) &&
            !/^(solve|distance|dot|cross|norm|derivative|integrate)/.test(rawQ)
          ) {
            let parsedQ = formatMathQueryForDisplay(rawQ);
            content = `$\\displaystyle ${parsedQ} = ${latexVal}$`;
          } else {
            content = `Kết quả: $\\displaystyle ${latexVal}$`;
          }
        }

        lastRes.innerHTML = content;
        window.renderMathInElement(lastRes, {
          throwOnError: false,
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
          ],
          trust: true,
          macros: { '\\f': '#1f(#2)' },
        });
        const detailEl = div.querySelector('.sc-result-detail');
        if (detailEl) {
          window.renderMathInElement(detailEl, {
            throwOnError: false,
            delimiters: [
              { left: '$$', right: '$$', display: true },
              { left: '$', right: '$', display: false },
            ],
            trust: true,
          });
        }
      } catch (e) {
        console.error('KaTeX renderMathInElement error:', e);
        lastRes.textContent = query + ' = ' + result.value;
      }
    } else {
      lastRes.textContent = query + ' = ' + result.value;
    }
  }

  function formatMathQueryForDisplay(rawQ) {
    let q = rawQ.trim();
    // Replace commas with semicolons inside parentheses for points e.g. A(1, 2) -> A(1; 2)
    q = q.replace(/([A-Za-z]\w*)\s*\(\s*([^()]+?)\s*\)/g, (m, name, coords) => {
      return name + '(' + coords.replace(/,/g, '; ') + ')';
    });
    // Replace standalone tuples (1, 2) or (1; 2) with (1; 2)
    q = q.replace(
      /\(\s*(-?\d*\.?\d+(?:\/[0-9]+)?)\s*[,;]\s*(-?\d*\.?\d+(?:\/[0-9]+)?)(?:\s*[,;]\s*(-?\d*\.?\d+(?:\/[0-9]+)?))?\s*\)/g,
      (m, x, y, z) => {
        return z !== undefined ? `(${x};\\; ${y};\\; ${z})` : `(${x};\\; ${y})`;
      },
    );
    // Replace * with \cdot
    q = q.replace(/\*/g, ' \\cdot ');
    return q;
  }

  return { appendUserMsg, appendTyping, appendBotMsg };
}
