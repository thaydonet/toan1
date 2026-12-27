import { escHtml } from './format';
import {
  buildSolutionLatex,
  exportSolutionToPdf,
  exportSolutionToPng,
  extractAnswerLatex,
} from './export';

function flashButton(btn, label, isSuccess = true) {
  const original = btn.dataset.label || btn.textContent;
  btn.dataset.label = original;
  btn.textContent = label;
  if (isSuccess) btn.classList.add('is-success');
  else btn.classList.add('is-error');
  setTimeout(() => {
    btn.textContent = original;
    btn.classList.remove('is-success', 'is-error');
  }, 1800);
}

function copyToClipboard(text, btn, successLabel = '✅ Đã chép') {
  if (!navigator.clipboard) {
    flashButton(btn, '⚠️ Không hỗ trợ', false);
    return;
  }
  navigator.clipboard
    .writeText(text)
    .then(() => flashButton(btn, successLabel, true))
    .catch(() => flashButton(btn, '⚠️ Lỗi chép', false));
}

window.copyText = (btn) => {
  const text = btn.dataset.copy;
  if (text) copyToClipboard(text, btn);
};

export function createChatUI(chatArea, opts = {}) {
  let currentViewMode = opts.viewMode === 'steps-first' ? 'steps-first' : 'answer-first';
  const onFillInput = typeof opts.onFillInput === 'function' ? opts.onFillInput : null;
  const onRetryWithAi = typeof opts.onRetryWithAi === 'function' ? opts.onRetryWithAi : null;

  function getViewMode() {
    return currentViewMode;
  }

  function setViewMode(mode) {
    currentViewMode = mode === 'steps-first' ? 'steps-first' : 'answer-first';
    const isStepsFirst = currentViewMode === 'steps-first';
    chatArea.querySelectorAll('.sc-result[data-has-steps="true"]').forEach((resEl) => {
      resEl.classList.toggle('is-steps-first', isStepsFirst);
      const panel = resEl.querySelector('.sc-steps-panel');
      if (panel) {
        panel.open = isStepsFirst;
      }
    });
  }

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

  function appendUserImageMsg(previewUrl, caption = 'Ảnh đề toán') {
    const div = document.createElement('div');
    div.className = 'sc-msg sc-msg--user';
    const safeCap = escHtml(caption);
    div.innerHTML = `
      <div class="sc-avatar sc-avatar--user">Bạn</div>
      <div class="sc-bubble sc-bubble--user sc-bubble--user-img">
        <img class="sc-user-img" src="${escHtml(previewUrl)}" alt="${safeCap}" />
        <div class="sc-user-img-cap">${safeCap}</div>
      </div>
    `;
    chatArea.appendChild(div);
    chatArea.scrollTop = chatArea.scrollHeight;
  }

  function appendTyping(label = '') {
    const div = document.createElement('div');
    div.className = 'sc-msg sc-msg--bot';
    const labelHtml = label ? `<span class="sc-typing-label">${escHtml(label)}</span>` : '';
    div.innerHTML = `
      <div class="sc-avatar sc-avatar--bot" aria-hidden="true">✦</div>
      <div class="sc-bubble sc-bubble--bot">
        <div class="sc-typing"><span></span><span></span><span></span>${labelHtml}</div>
      </div>
    `;
    chatArea.appendChild(div);
    chatArea.scrollTop = chatArea.scrollHeight;
    return div;
  }

  function buildStepsPanel(steps, openByDefault) {
    const panel = document.createElement('details');
    panel.className = 'sc-steps-panel';
    if (openByDefault) panel.open = true;

    const summary = document.createElement('summary');
    summary.className = 'sc-steps-summary';
    summary.innerHTML = `
      <span class="sc-steps-summary__label">
        <span class="sc-steps-chevron" aria-hidden="true">▸</span>
        <span>Lời giải từng bước</span>
        <span class="sc-steps-count">${steps.length} bước</span>
      </span>
    `;

    const toggleAllBtn = document.createElement('button');
    toggleAllBtn.type = 'button';
    toggleAllBtn.className = 'sc-steps-toggle-all';
    toggleAllBtn.textContent = 'Thu gọn tất cả';
    summary.appendChild(toggleAllBtn);
    panel.appendChild(summary);

    const list = document.createElement('div');
    list.className = 'sc-steps-list';

    steps.forEach((step, idx) => {
      const item = document.createElement('details');
      item.className = 'sc-step';
      item.open = true;

      const stepSum = document.createElement('summary');
      stepSum.className = 'sc-step__head';
      stepSum.innerHTML = `
        <span class="sc-step__num">${idx + 1}</span>
        <span class="sc-step__title">${escHtml(step.title)}</span>
      `;
      item.appendChild(stepSum);

      const body = document.createElement('div');
      body.className = 'sc-step__body';
      if (step.explanation) {
        const expEl = document.createElement('p');
        expEl.className = 'sc-step-explanation';
        expEl.textContent = step.explanation;
        body.appendChild(expEl);
      }
      if (step.latex) {
        const mathEl = document.createElement('div');
        mathEl.className = 'sc-step-math';
        mathEl.innerHTML = `$$${escHtml(step.latex)}$$`;
        body.appendChild(mathEl);
      }
      item.appendChild(body);
      list.appendChild(item);
    });

    panel.appendChild(list);

    const syncToggleAllText = () => {
      const stepEls = Array.from(list.querySelectorAll('.sc-step'));
      const anyOpen = stepEls.some((el) => el.open);
      toggleAllBtn.textContent = anyOpen ? 'Thu gọn tất cả' : 'Mở tất cả';
    };

    toggleAllBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const stepEls = Array.from(list.querySelectorAll('.sc-step'));
      const anyOpen = stepEls.some((el) => el.open);
      stepEls.forEach((el) => {
        el.open = !anyOpen;
      });
      if (!panel.open && !anyOpen) panel.open = true;
      syncToggleAllText();
    });

    list.addEventListener('toggle', syncToggleAllText, true);

    return panel;
  }

  function buildActionsBar(resultEl, query, result, hasSteps) {
    const bar = document.createElement('div');
    bar.className = 'sc-actions';

    const copyLatexBtn = document.createElement('button');
    copyLatexBtn.type = 'button';
    copyLatexBtn.className = 'sc-action-btn';
    copyLatexBtn.textContent = 'Chép LaTeX';
    copyLatexBtn.title = 'Sao chép công thức LaTeX đáp án';
    copyLatexBtn.addEventListener('click', () => {
      copyToClipboard(extractAnswerLatex(result), copyLatexBtn, '✅ Đã chép');
    });
    bar.appendChild(copyLatexBtn);

    if (hasSteps) {
      const copyStepsBtn = document.createElement('button');
      copyStepsBtn.type = 'button';
      copyStepsBtn.className = 'sc-action-btn';
      copyStepsBtn.textContent = 'Chép từng bước';
      copyStepsBtn.title = 'Sao chép toàn bộ lời giải dạng Markdown/LaTeX';
      copyStepsBtn.addEventListener('click', () => {
        copyToClipboard(buildSolutionLatex(query, result), copyStepsBtn, '✅ Đã chép');
      });
      bar.appendChild(copyStepsBtn);
    }

    const pngBtn = document.createElement('button');
    pngBtn.type = 'button';
    pngBtn.className = 'sc-action-btn';
    pngBtn.textContent = 'Xuất ảnh';
    pngBtn.title = 'Tải lời giải dạng ảnh PNG sắc nét';
    pngBtn.addEventListener('click', async () => {
      pngBtn.disabled = true;
      const prev = pngBtn.textContent;
      pngBtn.textContent = 'Đang xuất...';
      try {
        await exportSolutionToPng(resultEl, query);
        pngBtn.textContent = prev;
        flashButton(pngBtn, '✅ Đã lưu', true);
      } catch (err) {
        console.error('Export PNG error:', err);
        pngBtn.textContent = prev;
        flashButton(pngBtn, '⚠️ Lỗi xuất', false);
      } finally {
        pngBtn.disabled = false;
      }
    });
    bar.appendChild(pngBtn);

    const pdfBtn = document.createElement('button');
    pdfBtn.type = 'button';
    pdfBtn.className = 'sc-action-btn';
    pdfBtn.textContent = 'Xuất PDF';
    pdfBtn.title = 'In hoặc lưu lời giải dạng PDF vector';
    pdfBtn.addEventListener('click', () => {
      exportSolutionToPdf(resultEl, query);
    });
    bar.appendChild(pdfBtn);

    return bar;
  }

  function appendBotMsg(query, result) {
    const div = document.createElement('div');
    div.className = 'sc-msg sc-msg--bot';

    const isError = Boolean(result.error);
    const hasSteps = !isError && Array.isArray(result.steps) && result.steps.length > 0;
    const isStepsFirst = hasSteps && currentViewMode === 'steps-first';
    const extraHtml = result.detail ? `<div class="sc-result-detail">${result.detail}</div>` : '';

    div.innerHTML = `
      <div class="sc-avatar sc-avatar--bot" aria-hidden="true">✦</div>
      <div class="sc-bubble sc-bubble--bot ${isError ? 'sc-bubble--error' : 'sc-bubble--math'}">
        <div class="sc-result ${isStepsFirst ? 'is-steps-first' : ''}" data-has-steps="${hasSteps ? 'true' : 'false'}">
          <div class="sc-result-value" id="res-${Date.now()}"></div>
          ${extraHtml}
        </div>
      </div>
    `;
    chatArea.appendChild(div);

    const resultEl = div.querySelector('.sc-result');

    if (!isError && result.interpretedAs && resultEl) {
      const badge = document.createElement('div');
      badge.className = 'sc-interpreted-badge';
      const sourceLabel =
        result.aiSource === 'ocr'
          ? '📷 Đọc từ ảnh:'
          : result.aiSource === 'llm'
            ? '✨ AI chuyển đề:'
            : '↳ Đã hiểu:';
      const textWrap = document.createElement('div');
      textWrap.className = 'sc-interpreted-text';
      if (result.extractedText) {
        const ext = document.createElement('div');
        ext.className = 'sc-extracted-line';
        ext.textContent = `Đề: ${result.extractedText}`;
        textWrap.appendChild(ext);
      }
      const cmdLine = document.createElement('div');
      cmdLine.className = 'sc-interpreted-cmd';
      const lbl = document.createElement('span');
      lbl.textContent = `${sourceLabel} `;
      const code = document.createElement('code');
      code.textContent = result.interpretedAs;
      cmdLine.appendChild(lbl);
      cmdLine.appendChild(code);
      if (result.aiNote) {
        const note = document.createElement('span');
        note.className = 'sc-interpreted-note';
        note.textContent = ` · ${result.aiNote}`;
        cmdLine.appendChild(note);
      }
      textWrap.appendChild(cmdLine);
      badge.appendChild(textWrap);

      if (onFillInput) {
        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'sc-edit-cmd-btn';
        editBtn.textContent = 'Sửa lệnh';
        editBtn.addEventListener('click', () => onFillInput(result.interpretedAs));
        badge.appendChild(editBtn);
      }

      resultEl.prepend(badge);
    }

    let stepsPanel = null;
    if (hasSteps && resultEl) {
      stepsPanel = buildStepsPanel(result.steps, isStepsFirst);
      resultEl.appendChild(stepsPanel);
    }
    if (!isError && resultEl) {
      resultEl.appendChild(buildActionsBar(resultEl, query, result, hasSteps));
    }

    if (isError && resultEl && onRetryWithAi && query.trim().length >= 3) {
      const retryWrap = document.createElement('div');
      retryWrap.className = 'sc-error-actions';
      const retryBtn = document.createElement('button');
      retryBtn.type = 'button';
      retryBtn.className = 'sc-retry-ai-btn';
      retryBtn.textContent = '✨ Nhờ AI đọc đề bài';
      retryBtn.addEventListener('click', () => onRetryWithAi(query, div));
      retryWrap.appendChild(retryBtn);
      resultEl.appendChild(retryWrap);
    }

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
        let rawQ = (result.interpretedAs || query).trim();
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
          // Gỡ phần khai báo biến ", x" ở cuối solve(eq, x) trước khi hiển thị
          expr = expr.replace(/,\s*[a-zA-Z]\s*$/, '').trim();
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
        const katexOpts = {
          throwOnError: false,
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
          ],
          trust: true,
          macros: { '\\f': '#1f(#2)' },
        };
        window.renderMathInElement(lastRes, katexOpts);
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
        if (stepsPanel) {
          window.renderMathInElement(stepsPanel, katexOpts);
        }
      } catch (e) {
        console.error('KaTeX renderMathInElement error:', e);
        lastRes.textContent = query + ' = ' + result.value;
      }
    } else {
      lastRes.textContent = query + ' = ' + result.value;
    }
    return div;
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

  return {
    appendUserMsg,
    appendUserImageMsg,
    appendTyping,
    appendBotMsg,
    setViewMode,
    getViewMode,
  };
}
