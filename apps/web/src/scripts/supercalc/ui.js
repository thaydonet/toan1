import { escHtml } from './format';
import {
  buildSolutionLatex,
  exportSolutionToPdf,
  exportSolutionToPng,
  extractAnswerLatex,
} from './export';
import { renderFunctionGraph, renderVariationTable } from './graph';
import { renderGeometryVisual } from './geometry-viz';
import { buildForumAskUrl, buildShareUrl, classifyMathTopic } from './platform-links';
import {
  askSocraticTutor,
  buildProgressiveHints,
  checkStudentAnswer,
  fetchTutorQuota,
} from './tutor';

const TUTOR_MAX_TURNS = 8;

function normalizeViewMode(mode) {
  if (mode === 'steps-first') return 'steps-first';
  if (mode === 'hints-only') return 'hints-only';
  return 'answer-first';
}

function renderKatexSafe(el) {
  if (el && window.renderMathInElement && window.katex) {
    try {
      window.renderMathInElement(el, {
        throwOnError: false,
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
        ],
        trust: true,
      });
    } catch {
      /* ignore katex error */
    }
  }
}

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
  let currentViewMode = normalizeViewMode(opts.viewMode);
  let canAssignClass = Boolean(opts.canAssignClass);
  const onFillInput = typeof opts.onFillInput === 'function' ? opts.onFillInput : null;
  const onRetryWithAi = typeof opts.onRetryWithAi === 'function' ? opts.onRetryWithAi : null;
  const onToggleFavorite =
    typeof opts.onToggleFavorite === 'function' ? opts.onToggleFavorite : null;
  const onAssignClass = typeof opts.onAssignClass === 'function' ? opts.onAssignClass : null;

  function setCanAssignClass(next) {
    canAssignClass = Boolean(next);
  }

  function syncFavoriteButton(historyId, isFavorite) {
    chatArea.querySelectorAll(`.sc-fav-btn[data-history-id="${historyId}"]`).forEach((btn) => {
      btn.classList.toggle('is-active', isFavorite);
      btn.textContent = isFavorite ? '⭐ Đã lưu' : '☆ Yêu thích';
      btn.setAttribute('aria-pressed', isFavorite ? 'true' : 'false');
    });
  }

  function getViewMode() {
    return currentViewMode;
  }

  function setViewMode(mode) {
    currentViewMode = normalizeViewMode(mode);
    const isStepsFirst = currentViewMode === 'steps-first';
    chatArea.querySelectorAll('.sc-result[data-has-steps="true"]').forEach((resEl) => {
      resEl.classList.toggle('is-steps-first', isStepsFirst);
      const panel = resEl.querySelector('.sc-steps-panel');
      if (panel) {
        panel.open = isStepsFirst;
      }
    });
    if (currentViewMode !== 'hints-only') {
      chatArea.querySelectorAll('.sc-result.is-hint-locked').forEach((resEl) => {
        resEl.classList.remove('is-hint-locked');
      });
    }
  }

  function buildTutorDrawer(query, result) {
    const drawer = document.createElement('div');
    drawer.className = 'sc-tutor-drawer';
    drawer.hidden = true;

    let hintLevel = 1;
    let stuckStepIndex;
    let initialized = false;
    let userTurns = 0;
    const messages = [];

    const head = document.createElement('div');
    head.className = 'sc-tutor-head';
    const titleWrap = document.createElement('div');
    titleWrap.className = 'sc-tutor-title-wrap';
    const titleEl = document.createElement('strong');
    titleEl.textContent = '🎓 Gia sư AI Socratic';
    const quotaEl = document.createElement('span');
    quotaEl.className = 'sc-tutor-quota';
    quotaEl.textContent = 'Đang kiểm tra lượt...';
    titleWrap.append(titleEl, quotaEl);

    const levelWrap = document.createElement('div');
    levelWrap.className = 'sc-tutor-levels';
    [1, 2, 3].forEach((lvl) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sc-tutor-lvl-btn${lvl === 1 ? ' is-active' : ''}`;
      btn.textContent = `Mức ${lvl}`;
      btn.addEventListener('click', () => {
        hintLevel = lvl;
        levelWrap.querySelectorAll('.sc-tutor-lvl-btn').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
      });
      levelWrap.appendChild(btn);
    });
    head.append(titleWrap, levelWrap);
    drawer.appendChild(head);

    const chips = document.createElement('div');
    chips.className = 'sc-tutor-chips';
    const stepCount = Math.min(5, Array.isArray(result.steps) ? result.steps.length : 0);
    for (let i = 1; i <= stepCount; i++) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'sc-tutor-chip';
      chip.textContent = `Em kẹt ở Bước ${i}`;
      chip.addEventListener('click', () => {
        stuckStepIndex = i;
        void sendTutorMsg(`Em bị kẹt ở Bước ${i}, thầy/cô gợi ý giúp em cách làm ạ.`);
      });
      chips.appendChild(chip);
    }
    const ideaChip = document.createElement('button');
    ideaChip.type = 'button';
    ideaChip.className = 'sc-tutor-chip';
    ideaChip.textContent = 'Giải thích ý tưởng';
    ideaChip.addEventListener('click', () => {
      stuckStepIndex = undefined;
      void sendTutorMsg('Thầy/cô gợi ý ý tưởng chính để giải bài này giúp em ạ.');
    });
    chips.appendChild(ideaChip);
    drawer.appendChild(chips);

    const thread = document.createElement('div');
    thread.className = 'sc-tutor-thread';
    const intro = document.createElement('div');
    intro.className = 'sc-tutor-msg is-tutor';
    intro.textContent =
      'Chào em! Em đang vướng ở bước nào? Chọn nhanh bên trên hoặc gõ câu hỏi để thầy/cô gợi mở nhé (dùng kết quả chuẩn của SuperCalc).';
    thread.appendChild(intro);
    drawer.appendChild(thread);

    const form = document.createElement('form');
    form.className = 'sc-tutor-form';
    const qInput = document.createElement('input');
    qInput.type = 'text';
    qInput.className = 'sc-tutor-input';
    qInput.placeholder = 'Hỏi gia sư: vì sao bước này đổi dấu?...';
    qInput.maxLength = 600;
    const sendBtn = document.createElement('button');
    sendBtn.type = 'submit';
    sendBtn.className = 'sc-tutor-send';
    sendBtn.textContent = 'Gửi';
    form.append(qInput, sendBtn);
    drawer.appendChild(form);

    function renderQuota(quota) {
      if (!quota) return;
      if (quota.usingPersonalKey) {
        quotaEl.textContent = 'Dùng Key cá nhân';
        return;
      }
      quotaEl.textContent = `Còn ${quota.dailyRemaining}/${quota.dailyLimit} lượt hôm nay`;
    }

    async function ensureQuotaLoaded() {
      if (initialized) return;
      initialized = true;
      const res = await fetchTutorQuota();
      renderQuota(res.quota);
      if (!res.aiConfigured && !res.quota.usingPersonalKey) {
        quotaEl.textContent = 'Chưa cấu hình AI';
      }
    }

    async function sendTutorMsg(rawText) {
      const text = rawText.trim();
      if (!text) return;
      if (userTurns >= TUTOR_MAX_TURNS) {
        const limitEl = document.createElement('div');
        limitEl.className = 'sc-tutor-msg is-error';
        limitEl.textContent = `Đã đạt giới hạn ${TUTOR_MAX_TURNS} lượt hỏi cho bài toán này.`;
        thread.appendChild(limitEl);
        return;
      }

      const uMsg = document.createElement('div');
      uMsg.className = 'sc-tutor-msg is-user';
      uMsg.textContent = text;
      thread.appendChild(uMsg);
      thread.scrollTop = thread.scrollHeight;

      const waiting = document.createElement('div');
      waiting.className = 'sc-tutor-msg is-tutor is-loading';
      waiting.textContent = 'Gia sư đang suy nghĩ...';
      thread.appendChild(waiting);
      thread.scrollTop = thread.scrollHeight;

      qInput.value = '';
      sendBtn.disabled = true;
      qInput.disabled = true;

      try {
        const res = await askSocraticTutor({
          problem: query,
          verifiedAnswer: result.value || result.latex || '',
          verifiedSteps: Array.isArray(result.steps) ? result.steps : [],
          hintLevel,
          stuckStepIndex,
          messages,
          studentMessage: text,
        });
        waiting.remove();
        userTurns += 1;
        messages.push({ role: 'user', text });
        messages.push({
          role: 'tutor',
          text: res.reply,
          guidingQuestion: res.guidingQuestion,
        });
        renderQuota(res.quota);

        const tMsg = document.createElement('div');
        tMsg.className = 'sc-tutor-msg is-tutor';
        const replyEl = document.createElement('div');
        replyEl.textContent = res.reply;
        renderKatexSafe(replyEl);
        tMsg.appendChild(replyEl);

        if (res.guidingQuestion) {
          const gEl = document.createElement('div');
          gEl.className = 'sc-tutor-question';
          gEl.textContent = `🤔 ${res.guidingQuestion}`;
          renderKatexSafe(gEl);
          tMsg.appendChild(gEl);
        }
        thread.appendChild(tMsg);
      } catch (err) {
        waiting.remove();
        const eMsg = document.createElement('div');
        eMsg.className = 'sc-tutor-msg is-error';
        eMsg.textContent = err instanceof Error ? err.message : String(err);
        thread.appendChild(eMsg);
      } finally {
        sendBtn.disabled = false;
        qInput.disabled = false;
        thread.scrollTop = thread.scrollHeight;
      }
    }

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      void sendTutorMsg(qInput.value);
    });

    return {
      el: drawer,
      open() {
        drawer.hidden = false;
        void ensureQuotaLoaded();
        qInput.focus();
      },
      toggle() {
        if (drawer.hidden) {
          drawer.hidden = false;
          void ensureQuotaLoaded();
          qInput.focus();
        } else {
          drawer.hidden = true;
        }
      },
    };
  }

  function buildHintBox(query, result, resultEl, onOpenTutor) {
    const hints = buildProgressiveHints(query, result);
    let unlocked = 0;

    const box = document.createElement('div');
    box.className = 'sc-hint-box';

    const title = document.createElement('div');
    title.className = 'sc-hint-box__title';
    title.textContent = '🧩 Chế độ Luyện gợi ý — thử tự giải trước khi xem đáp án';
    box.appendChild(title);

    const checkRow = document.createElement('form');
    checkRow.className = 'sc-hint-check';
    const ansInput = document.createElement('input');
    ansInput.type = 'text';
    ansInput.className = 'sc-hint-input';
    ansInput.placeholder = 'Nhập đáp án của em (VD: 2, 3 hoặc 9)...';
    const checkBtn = document.createElement('button');
    checkBtn.type = 'submit';
    checkBtn.className = 'sc-hint-btn is-primary';
    checkBtn.textContent = 'Kiểm tra';
    checkRow.append(ansInput, checkBtn);
    box.appendChild(checkRow);

    const feedbackEl = document.createElement('div');
    feedbackEl.className = 'sc-hint-feedback';
    feedbackEl.hidden = true;
    box.appendChild(feedbackEl);

    const hintsList = document.createElement('div');
    hintsList.className = 'sc-hint-list';
    box.appendChild(hintsList);

    const controls = document.createElement('div');
    controls.className = 'sc-hint-controls';

    const nextHintBtn = document.createElement('button');
    nextHintBtn.type = 'button';
    nextHintBtn.className = 'sc-hint-btn';
    nextHintBtn.textContent = `💡 Mở gợi ý 1/${hints.length}`;

    const revealBtn = document.createElement('button');
    revealBtn.type = 'button';
    revealBtn.className = 'sc-hint-btn';
    revealBtn.textContent = '👁 Hiện đáp án đầy đủ';

    const askTutorBtn = document.createElement('button');
    askTutorBtn.type = 'button';
    askTutorBtn.className = 'sc-hint-btn';
    askTutorBtn.textContent = '🎓 Hỏi gia sư AI';
    askTutorBtn.addEventListener('click', onOpenTutor);

    controls.append(nextHintBtn, revealBtn, askTutorBtn);
    box.appendChild(controls);

    function unlockSolution() {
      resultEl.classList.remove('is-hint-locked');
      box.remove();
    }

    nextHintBtn.addEventListener('click', () => {
      const h = hints[unlocked];
      if (!h) return;
      unlocked += 1;
      const item = document.createElement('div');
      item.className = 'sc-hint-item';
      const head = document.createElement('strong');
      head.textContent = `Gợi ý ${h.level} — ${h.title}: `;
      const body = document.createElement('span');
      body.textContent = h.text;
      item.append(head, body);
      if (h.latex) {
        const mathEl = document.createElement('div');
        mathEl.className = 'sc-hint-math';
        mathEl.textContent = `$$${h.latex}$$`;
        item.appendChild(mathEl);
      }
      hintsList.appendChild(item);
      renderKatexSafe(item);

      if (unlocked >= hints.length) {
        nextHintBtn.disabled = true;
        nextHintBtn.textContent = `Đã mở hết ${hints.length} gợi ý`;
      } else {
        nextHintBtn.textContent = `💡 Mở gợi ý ${unlocked + 1}/${hints.length}`;
      }
    });

    revealBtn.addEventListener('click', unlockSolution);

    checkRow.addEventListener('submit', (e) => {
      e.preventDefault();
      const check = checkStudentAnswer(ansInput.value, result);
      feedbackEl.hidden = false;
      feedbackEl.textContent = check.feedback;
      feedbackEl.className = `sc-hint-feedback ${check.correct ? 'is-ok' : 'is-err'}`;
      if (check.correct) {
        resultEl.classList.remove('is-hint-locked');
      }
    });

    return box;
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

  function buildActionsBar(resultEl, query, result, hasSteps, historyId) {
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

    const shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'sc-action-btn';
    shareBtn.textContent = '🔗 Chia sẻ';
    shareBtn.title = 'Sao chép link chia sẻ bài toán này';
    shareBtn.addEventListener('click', () => {
      const url = buildShareUrl(query, {
        origin: window.location.origin,
        stepsFirst: currentViewMode === 'steps-first',
      });
      copyToClipboard(url, shareBtn, '✅ Đã chép link');
    });
    bar.appendChild(shareBtn);

    if (onToggleFavorite) {
      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = 'sc-action-btn sc-fav-btn';
      favBtn.textContent = '☆ Yêu thích';
      favBtn.setAttribute('aria-pressed', 'false');
      if (historyId) favBtn.dataset.historyId = historyId;
      favBtn.addEventListener('click', () => {
        onToggleFavorite(query, result, favBtn, historyId);
      });
      bar.appendChild(favBtn);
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

  function buildPlatformLinks(query, result, onToggleTutor) {
    const meta = classifyMathTopic(query, result);
    const wrap = document.createElement('div');
    wrap.className = 'sc-platform-links';

    if (onToggleTutor) {
      const tutorBtn = document.createElement('button');
      tutorBtn.type = 'button';
      tutorBtn.className = 'sc-platform-link sc-tutor-trigger';
      tutorBtn.textContent = '🎓 Gia sư AI (Socratic)';
      tutorBtn.addEventListener('click', onToggleTutor);
      wrap.appendChild(tutorBtn);
    }

    const practiceLink = document.createElement('a');
    practiceLink.className = 'sc-platform-link';
    practiceLink.href = meta.practiceUrl;
    practiceLink.textContent = `🎯 Luyện ${meta.label}`;
    wrap.appendChild(practiceLink);

    const forumLink = document.createElement('a');
    forumLink.className = 'sc-platform-link';
    forumLink.href = buildForumAskUrl(query, result, window.location.origin);
    forumLink.textContent = '💬 Hỏi diễn đàn';
    wrap.appendChild(forumLink);

    if (canAssignClass && onAssignClass) {
      const assignBtn = document.createElement('button');
      assignBtn.type = 'button';
      assignBtn.className = 'sc-platform-link';
      assignBtn.textContent = '📋 Giao bài cho lớp';
      assignBtn.addEventListener('click', () => onAssignClass(query, result));
      wrap.appendChild(assignBtn);
    }

    return wrap;
  }

  function appendBotMsg(query, result, historyId) {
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
    if (!isError && result.visual && resultEl) {
      const vizWrap = document.createElement('div');
      vizWrap.className = 'sc-visual-block';
      try {
        if (result.visual.kind === 'function') {
          const vt = renderVariationTable(result.visual);
          if (vt) vizWrap.appendChild(vt);
          vizWrap.appendChild(renderFunctionGraph(result.visual));
        } else if (result.visual.kind === 'geometry') {
          vizWrap.appendChild(renderGeometryVisual(result.visual));
        }
        if (vizWrap.childElementCount > 0) {
          resultEl.appendChild(vizWrap);
        }
      } catch (err) {
        console.error('Visual render error:', err);
      }
    }
    if (!isError && resultEl) {
      const tutor = buildTutorDrawer(query, result);
      if (currentViewMode === 'hints-only') {
        resultEl.classList.add('is-hint-locked');
        resultEl.prepend(buildHintBox(query, result, resultEl, () => tutor.open()));
      }
      resultEl.appendChild(buildActionsBar(resultEl, query, result, hasSteps, historyId));
      resultEl.appendChild(buildPlatformLinks(query, result, () => tutor.toggle()));
      resultEl.appendChild(tutor.el);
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
    setCanAssignClass,
    syncFavoriteButton,
  };
}
