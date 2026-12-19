(function (ns) {
  "use strict";

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escapeCssString(str) {
    return String(str || "")
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\r?\n/g, " ");
  }

  function updatePrintPageStyle(cfg) {
    let styleEl = document.getElementById("dynamicPrintPageStyle");
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = "dynamicPrintPageStyle";
      document.head.appendChild(styleEl);
    }

    if (!cfg.showRunHF) {
      styleEl.textContent = `
        @page {
          size: A4 portrait;
          margin: 12mm 13mm 14mm 14mm;
          @top-left { content: none; }
          @top-right { content: none; }
          @bottom-left { content: none; }
          @bottom-right { content: none; }
        }
      `;
      return;
    }

    const headerLeft = escapeCssString(cfg.title);
    const headerRight = escapeCssString(cfg.runHeader);
    const footerLeft = escapeCssString(cfg.runFooter);
    const code = escapeCssString(cfg.code);

    styleEl.textContent = `
      @page {
        size: A4 portrait;
        margin: 17mm 13mm 17mm 14mm;

        @top-left {
          content: "${headerLeft}";
          font-family: "Times New Roman", Times, serif;
          font-size: 9pt;
          font-style: italic;
          color: #475569;
          vertical-align: bottom;
          padding-bottom: 4px;
          margin-bottom: 4mm;
          border-bottom: 0.75px solid #cbd5e1;
        }

        @top-right {
          content: "${headerRight}";
          font-family: "Times New Roman", Times, serif;
          font-size: 9pt;
          font-style: italic;
          color: #475569;
          vertical-align: bottom;
          padding-bottom: 4px;
          margin-bottom: 4mm;
          border-bottom: 0.75px solid #cbd5e1;
        }

        @bottom-left {
          content: "${footerLeft}";
          font-family: "Times New Roman", Times, serif;
          font-size: 9.5pt;
          color: #475569;
          vertical-align: top;
          padding-top: 4px;
          margin-top: 4mm;
          border-top: 0.75px solid #cbd5e1;
        }

        @bottom-right {
          content: "Mã đề ${code} - " counter(page) "/" counter(pages);
          font-family: "Times New Roman", Times, serif;
          font-size: 9.5pt;
          font-weight: 600;
          color: #475569;
          vertical-align: top;
          padding-top: 4px;
          margin-top: 4mm;
          border-top: 0.75px solid #cbd5e1;
        }
      }

      @page :first {
        margin-top: 12mm;
        @top-left {
          content: none;
          border-bottom: none;
        }
        @top-right {
          content: none;
          border-bottom: none;
        }
      }
    `;
  }

  function renderSolutionBox(q, shortAns) {
    const { formatContent } = ns.engine;
    return `
      <div class="explanation-box">
        <span class="explanation-title">Lời giải${shortAns ? ` (${shortAns})` : ""}:</span>
        ${q.explanation ? formatContent(q.explanation) : "<i>(Chưa có lời giải)</i>"}
      </div>`;
  }

  function renderAnswerKey(groups, code) {
    const { formatMsqAns } = ns.engine;
    let out = `<section class="answer-key-section"><div class="answer-key-title">BẢNG ĐÁP ÁN - MÃ ĐỀ ${escapeHtml(code)}</div>`;

    if (groups.mcq.length) {
      out += `<div class="part-heading">PHẦN I. Trắc nghiệm nhiều lựa chọn</div>`;
      for (let s = 0; s < groups.mcq.length; s += 10) {
        const sl = groups.mcq.slice(s, s + 10);
        out += `<table class="ans-table"><tr><th>Câu</th>${sl.map((_, i) => `<th>${s + i + 1}</th>`).join("")}</tr>`;
        out += `<tr><td><b>Đáp án</b></td>${sl.map(q => `<td><b>${escapeHtml((q.correct_option || "").toUpperCase())}</b></td>`).join("")}</tr></table>`;
      }
    }

    if (groups.msq.length) {
      out += `<div class="part-heading">PHẦN II. Trắc nghiệm đúng sai</div><table class="ans-table"><tr><th>Câu</th><th>Đáp án</th></tr>`;
      groups.msq.forEach((q, i) => {
        out += `<tr><td><b>Câu ${i + 1}</b></td><td>${formatMsqAns(q.correct_option)}</td></tr>`;
      });
      out += `</table>`;
    }

    if (groups.sa.length) {
      out += `<div class="part-heading">PHẦN III. Trả lời ngắn</div><table class="ans-table"><tr><th>Câu</th>${groups.sa.map((_, i) => `<th>Câu ${i + 1}</th>`).join("")}</tr>`;
      out += `<tr><td><b>Đáp số</b></td>${groups.sa.map(q => `<td><b>${escapeHtml(q.correct_option || "")}</b></td>`).join("")}</tr></table>`;
    }

    return out + `</section>`;
  }

  function buildWatermarkHtml(cfg) {
    if (cfg.wmType === "text") {
      return `<div class="watermark-layer"><div class="watermark-text">${escapeHtml(cfg.wmText)}</div></div>`;
    } else if (cfg.wmType === "ruled") {
      return `<div class="watermark-layer pattern-ruled"></div>`;
    } else if (cfg.wmType === "oli") {
      return `<div class="watermark-layer pattern-oli"></div>`;
    } else if (cfg.wmType === "math") {
      return `<div class="watermark-layer pattern-math"></div>`;
    } else if (cfg.wmType === "grid") {
      return `<div class="watermark-layer pattern-grid"></div>`;
    }
    return "";
  }

  function buildExamBodyHtml(resolvedQuestions, cfg) {
    const { formatContent, stripPrefix, extractStemMedia, detectCols, formatMsqAns, groupQuestions } = ns.engine;
    const groups = groupQuestions(resolvedQuestions);

    let bodyHtml = `
      <header class="exam-header">
        <div class="header-left">
          <div class="org-upper">${escapeHtml(cfg.dept)}</div>
          <div class="org-main">${escapeHtml(cfg.school)}</div>
          <hr class="short-hr" />
          <div class="exam-time">(Đề thi gồm ${resolvedQuestions.length} câu hỏi)</div>
        </div>
        <div class="header-right">
          <div class="exam-title">${escapeHtml(cfg.title)}</div>
          <div class="exam-sub">${escapeHtml(cfg.subject)}</div>
          <div class="exam-time">Thời gian làm bài: ${escapeHtml(cfg.time)}, không kể thời gian phát đề</div>
        </div>
      </header>

      <div class="student-info">
        <div>Họ và tên: .....................................................................</div>
        <div>SBD: ......................</div>
        <div class="exam-code-box">Mã đề ${escapeHtml(cfg.code)}</div>
      </div>
    `;

    const roman = ["I", "II", "III", "IV"];
    let pIdx = 1;

    if (groups.mcq.length) {
      bodyHtml += `<div class="part-heading">PHẦN ${roman[pIdx++ - 1]}. Câu trắc nghiệm nhiều phương án lựa chọn. <span class="part-note">Thí sinh trả lời từ câu 1 đến câu ${groups.mcq.length}.</span></div>`;
      groups.mcq.forEach((q, i) => {
        const corr = String(q.correct_option || "").trim().toUpperCase();
        const mk = (l) => (cfg.mode === "solution" && corr === l) ? "opt-correct-mark" : "";
        const extracted = extractStemMedia(q);
        const optionsHtml = `
          <div class="options-grid ${detectCols(q, cfg.colPref, extracted.hasMedia)}">
            <div class="option-item"><span class="opt-label ${mk("A")}">A.</span> ${formatContent(stripPrefix(q.option_a))}</div>
            <div class="option-item"><span class="opt-label ${mk("B")}">B.</span> ${formatContent(stripPrefix(q.option_b))}</div>
            <div class="option-item"><span class="opt-label ${mk("C")}">C.</span> ${formatContent(stripPrefix(q.option_c))}</div>
            <div class="option-item"><span class="opt-label ${mk("D")}">D.</span> ${formatContent(stripPrefix(q.option_d))}</div>
          </div>`;

        if (extracted.hasMedia) {
          bodyHtml += `
            <div class="question-item">
              <div class="mcq-immini">
                <div class="mcq-immini-content">
                  <div class="question-stem"><span class="q-num">Câu ${i + 1}.</span> ${formatContent(extracted.textHtml)}</div>
                  ${optionsHtml}
                </div>
                <div class="mcq-immini-media">
                  ${extracted.mediaHtml}
                </div>
              </div>
              ${cfg.mode === "solution" ? renderSolutionBox(q, `Chọn ${corr}`) : ""}
            </div>`;
        } else {
          bodyHtml += `
            <div class="question-item">
              <div class="question-stem"><span class="q-num">Câu ${i + 1}.</span> ${formatContent(extracted.textHtml)}</div>
              ${optionsHtml}
              ${cfg.mode === "solution" ? renderSolutionBox(q, `Chọn ${corr}`) : ""}
            </div>`;
        }
      });
    }

    const renderDedicatedMedia = (q) => {
      const parts = [];
      if (q && q.svg && String(q.svg).includes("<svg")) {
        parts.push(formatContent(q.svg));
      }
      if (q && q.image && String(q.image).trim()) {
        const imgVal = String(q.image).trim();
        parts.push(imgVal.startsWith("<img") ? imgVal : `<img src="${imgVal}" alt="Hình minh họa" />`);
      }
      return parts.length ? `<div class="stem-media-center">${parts.join("")}</div>` : "";
    };

    if (groups.msq.length) {
      bodyHtml += `<div class="part-heading">PHẦN ${roman[pIdx++ - 1]}. Câu trắc nghiệm đúng sai. <span class="part-note">Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.</span></div>`;
      groups.msq.forEach((q, i) => {
        bodyHtml += `
          <div class="question-item">
            <div class="question-stem"><span class="q-num">Câu ${i + 1}.</span> ${formatContent(q.question)}${renderDedicatedMedia(q)}</div>
            <div class="msq-options">
              <div><span class="opt-label">a)</span> ${formatContent(stripPrefix(q.option_a))}</div>
              <div><span class="opt-label">b)</span> ${formatContent(stripPrefix(q.option_b))}</div>
              <div><span class="opt-label">c)</span> ${formatContent(stripPrefix(q.option_c))}</div>
              <div><span class="opt-label">d)</span> ${formatContent(stripPrefix(q.option_d))}</div>
            </div>
            ${cfg.mode === "solution" ? renderSolutionBox(q, formatMsqAns(q.correct_option)) : ""}
          </div>`;
      });
    }

    if (groups.sa.length) {
      bodyHtml += `<div class="part-heading">PHẦN ${roman[pIdx++ - 1]}. Câu trắc nghiệm trả lời ngắn. <span class="part-note">Thí sinh trả lời từ câu 1 đến câu ${groups.sa.length}.</span></div>`;
      groups.sa.forEach((q, i) => {
        bodyHtml += `
          <div class="question-item">
            <div class="question-stem"><span class="q-num">Câu ${i + 1}.</span> ${formatContent(q.question)}${renderDedicatedMedia(q)}</div>
            ${cfg.mode === "student" ? `<div class="sa-line">Đáp số: ...............................</div>` : ""}
            ${cfg.mode === "solution" ? renderSolutionBox(q, `Đáp số: ${q.correct_option || ""}`) : ""}
          </div>`;
      });
    }

    if (groups.tl.length) {
      bodyHtml += `<div class="part-heading">PHẦN ${roman[pIdx++ - 1]}. Tự luận. <span class="part-note">Thí sinh trình bày lời giải chi tiết.</span></div>`;
      groups.tl.forEach((q, i) => {
        bodyHtml += `
          <div class="question-item">
            <div class="question-stem"><span class="q-num">Câu ${i + 1}.</span> ${formatContent(q.question)}${renderDedicatedMedia(q)}</div>
            ${cfg.mode === "solution" ? renderSolutionBox(q, "") : ""}
          </div>`;
      });
    }

    bodyHtml += `<div class="exam-end">-------------- HẾT --------------</div>`;
    if (cfg.mode === "answer_key") {
      bodyHtml += renderAnswerKey(groups, cfg.code);
    }

    return { bodyHtml, groups };
  }

  function promoteWideImminiToCenter(imminiEl) {
    if (!imminiEl || !imminiEl.parentNode) return;
    const contentEl = imminiEl.querySelector(".mcq-immini-content");
    const mediaEl = imminiEl.querySelector(".mcq-immini-media");
    const stemEl = contentEl && contentEl.querySelector(".question-stem");
    if (!contentEl || !mediaEl || !stemEl) return;

    const centerWrap = document.createElement("div");
    centerWrap.className = "stem-media-center";
    while (mediaEl.firstChild) {
      centerWrap.appendChild(mediaEl.firstChild);
    }
    stemEl.appendChild(centerWrap);

    const frag = document.createDocumentFragment();
    while (contentEl.firstChild) {
      frag.appendChild(contentEl.firstChild);
    }
    imminiEl.replaceWith(frag);
  }

  function adjustMcqMediaLayout(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll(".mcq-immini").forEach(imminiEl => {
      const imgs = imminiEl.querySelectorAll(".mcq-immini-media img");
      if (!imgs.length) return;

      const checkAndPromote = () => {
        const hasWideImg = Array.from(imgs).some(img => {
          if (!img.complete || !img.naturalWidth || !img.naturalHeight) return false;
          const ratio = img.naturalWidth / img.naturalHeight;
          return ratio >= 1.55 || (img.naturalWidth >= 420 && ratio >= 1.35);
        });
        if (hasWideImg) {
          promoteWideImminiToCenter(imminiEl);
        }
      };

      checkAndPromote();
      imgs.forEach(img => {
        if (!img.complete) {
          img.addEventListener("load", checkAndPromote, { once: true });
        }
      });
    });
  }

  function renderExam(sheetEl, resolvedQuestions, cfg) {
    if (!sheetEl || !Array.isArray(resolvedQuestions)) return;

    const wmHtml = buildWatermarkHtml(cfg);
    const { bodyHtml, groups } = buildExamBodyHtml(resolvedQuestions, cfg);

    updatePrintPageStyle(cfg);

    sheetEl.innerHTML = `
      <div class="page-frame"></div>
      ${wmHtml}
      <div class="print-wrapper">
        ${bodyHtml}
        ${cfg.showRunHF ? `
          <div class="running-footer screen-only-hf" style="margin-top: 20px;">
            <span>${escapeHtml(cfg.runFooter)}</span>
            <span><strong>Mã đề ${escapeHtml(cfg.code)} - 1/1</strong></span>
          </div>
        ` : ""}
      </div>
    `;

    if (typeof window.renderMathInElement === "function") {
      window.renderMathInElement(sheetEl, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "$", right: "$", display: false },
          { left: "\\(", right: "\\)", display: false },
          { left: "\\[", right: "\\]", display: true }
        ],
        throwOnError: false
      });
    }

    adjustMcqMediaLayout(sheetEl);

    return groups;
  }

  ns.renderer = { renderExam, buildWatermarkHtml, buildExamBodyHtml, adjustMcqMediaLayout, escapeHtml };
})(window.ExamPDF = window.ExamPDF || {});
