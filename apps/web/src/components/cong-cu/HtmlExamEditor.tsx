import {
  type ChangeEvent,
  type DragEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AlertCircle,
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  CheckCircle2,
  Code2,
  Columns2,
  Copy,
  Download,
  Eye,
  FileCode,
  Image as ImageIcon,
  Indent,
  Italic,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Minus,
  Outdent,
  Printer,
  Redo2,
  RefreshCw,
  RemoveFormatting,
  Replace,
  Scissors,
  Search,
  Sigma,
  Sparkles,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  Trash2,
  Underline,
  Undo2,
  Upload,
} from 'lucide-react';
import { downloadBlob } from '../../lib/cong-cu/textHelpers';

interface MathJaxItem {
  math: string;
  display: boolean;
  typesetRoot?: HTMLElement;
}

interface MathJaxWindow extends Window {
  MathJax?: {
    startup?: {
      document?: {
        math?: MathJaxItem[];
      };
    };
    typesetPromise?: () => Promise<void>;
    typeset?: () => void;
  };
}

const SAMPLE_MATH_EXAM_HTML = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ĐỀ THI KHẢO SÁT CHẤT LƯỢNG MÔN TOÁN 12</title>
  <!-- MathJax Configuration -->
  <script>
    window.MathJax = {
      tex: {
        inlineMath: [['$', '$'], ['\\\\(', '\\\\)']],
        displayMath: [['$$', '$$'], ['\\\\[', '\\\\]']],
        processEscapes: true,
        processEnvironments: true
      },
      options: {
        skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre'],
        renderActions: {
          addTexAttr: [150, function(doc) {
            for (const math of doc.math) {
              const node = math.typesetRoot;
              if (node) {
                node.setAttribute('data-tex', math.math);
                node.setAttribute('data-display', math.display ? 'true' : 'false');
                node.setAttribute('title', 'Bấm vào để chuyển về $' + math.math + '$ để sửa');
                node.classList.add('editable-mathjax-container');
              }
            }
          }, '']
        }
      }
    };
  </script>
  <script id="MathJax-script" async src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
  <style>
    body {
      font-family: 'Times New Roman', Times, serif;
      font-size: 13pt;
      line-height: 1.6;
      padding: 30px;
      max-width: 860px;
      margin: 0 auto;
      color: #111;
      background: #fff;
    }
    .exam-header {
      display: flex;
      justify-content: space-between;
      border-bottom: 2px solid #000;
      padding-bottom: 12px;
      margin-bottom: 20px;
    }
    .header-left { text-align: center; width: 45%; }
    .header-right { text-align: center; width: 50%; font-weight: bold; }
    h1 { text-align: center; font-size: 16pt; margin: 6px 0; text-transform: uppercase; }
    h2 { text-align: center; font-size: 13pt; font-weight: normal; margin-top: 0; }
    .section-header {
      font-weight: bold;
      margin-top: 18px;
      margin-bottom: 8px;
      text-transform: uppercase;
      font-size: 12pt;
      background: #f0f4f8;
      padding: 4px 8px;
      border-left: 4px solid #1e40af;
    }
    .question { margin-bottom: 14px; page-break-inside: avoid; }
    .options-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px 20px;
      margin-top: 6px;
      margin-left: 20px;
    }
    .options-4col {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px 12px;
      margin-top: 6px;
      margin-left: 20px;
    }
    .option-row { margin-bottom: 4px; margin-left: 20px; }
    .footer {
      margin-top: 30px;
      text-align: center;
      font-size: 11pt;
      border-top: 1px solid #ccc;
      padding-top: 8px;
      color: #555;
    }
    table.exam-table {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0;
    }
    table.exam-table th, table.exam-table td {
      border: 1px solid #333;
      padding: 6px 10px;
      text-align: center;
    }
    @media print {
      body { padding: 10mm; }
      .no-print { display: none !important; }
      @page { size: A4; margin: 20mm 15mm; }
    }
  </style>
</head>
<body>

  <div class="exam-header">
    <div class="header-left">
      <div>SỞ GIÁO DỤC VÀ ĐÀO TẠO</div>
      <div style="font-weight: bold;">TRƯỜNG THPT CHUYÊN</div>
    </div>
    <div class="header-right">
      <div>KIỂM TRA CHẤT LƯỢNG HỌC KỲ</div>
      <div>NĂM HỌC 2025 - 2026</div>
      <div style="font-size: 11pt; font-weight: normal; margin-top: 4px;">Môn: TOÁN - Thời gian: 90 phút</div>
    </div>
  </div>

  <h1>ĐỀ THI MÔN TOÁN 12</h1>
  <h2>(Mã đề thi: 101)</h2>

  <div class="section-header">PHẦN I: CÂU TRẮC NGHIỆM NHIỀU PHƯƠNG ÁN LỰA CHỌN</div>

  <div class="question">
    <div><b>Câu 1:</b> Cho hàm số $y = f(x)$ có bảng biến thiên như hình vẽ. Hàm số đã cho đồng biến trên khoảng nào dưới đây?</div>
    <div class="options-4col">
      <div><b>A.</b> $(-\\infty; -1)$</div>
      <div><b>B.</b> $(-1; 1)$</div>
      <div><b>C.</b> $(1; +\\infty)$</div>
      <div><b>D.</b> $(0; 2)$</div>
    </div>
  </div>

  <div class="question">
    <div><b>Câu 2:</b> Tìm nguyên hàm của hàm số $f(x) = 2x + \\sin x$.</div>
    <div class="options-grid">
      <div><b>A.</b> $\\int f(x)dx = x^2 - \\cos x + C$</div>
      <div><b>B.</b> $\\int f(x)dx = x^2 + \\cos x + C$</div>
      <div><b>C.</b> $\\int f(x)dx = 2 - \\cos x + C$</div>
      <div><b>D.</b> $\\int f(x)dx = x^2 + \\sin x + C$</div>
    </div>
  </div>

  <div class="question">
    <div><b>Câu 3:</b> Trong không gian $Oxyz$, cho mặt cầu $(S): (x-1)^2 + (y+2)^2 + (z-3)^2 = 16$. Tọa độ tâm $I$ và bán kính $R$ của mặt cầu là:</div>
    <div class="options-grid">
      <div><b>A.</b> $I(1; -2; 3), R = 4$</div>
      <div><b>B.</b> $I(-1; 2; -3), R = 4$</div>
      <div><b>C.</b> $I(1; -2; 3), R = 16$</div>
      <div><b>D.</b> $I(-1; 2; -3), R = 16$</div>
    </div>
  </div>

  <div class="section-header">PHẦN II: CÂU TRẮC NGHIỆM ĐÚNG SAI</div>

  <div class="question">
    <div><b>Câu 4:</b> Cho hàm số $f(x) = x^3 - 3x^2 + 2$. Xét tính đúng/sai của các mệnh đề sau:</div>
    <div class="option-row"><b>a)</b> Đạo hàm của hàm số là $f'(x) = 3x^2 - 6x$.</div>
    <div class="option-row"><b>b)</b> Hàm số đạt cực đại tại điểm $x = 2$.</div>
    <div class="option-row"><b>c)</b> Giá trị cực tiểu của hàm số bằng $-2$.</div>
    <div class="option-row"><b>d)</b> Phương trình tiếp tuyến của đồ thị tại điểm có hoành độ $x = 1$ có hệ số góc bằng $-3$.</div>
  </div>

  <div class="section-header">PHẦN III: CÂU TRẮC NGHIỆM TRẢ LỜI NGẮN</div>

  <div class="question">
    <div><b>Câu 5:</b> Cho hình chóp $S.ABC$ có đáy $ABC$ là tam giác vuông tại $B$, $AB = 3, BC = 4$, cạnh bên $SA$ vuông góc với mặt phẳng đáy và $SA = 5$. Tính thể tích khối chóp $S.ABC$.</div>
  </div>

  <div class="footer">--- HẾT --- (Cán bộ coi thi không giải thích gì thêm)</div>

  <div style="page-break-before: always;"></div>
  <h1>ĐÁP ÁN & HƯỚNG DẪN CHẤM</h1>
  <table class="exam-table">
    <thead>
      <tr style="background-color: #f3f4f6;">
        <th>Câu</th>
        <th>Đáp án</th>
        <th>Ghi chú</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>1</td><td><b>A</b></td><td>Đồng biến trên $(-\\infty; -1)$</td></tr>
      <tr><td>2</td><td><b>A</b></td><td>$\\int (2x + \\sin x)dx = x^2 - \\cos x + C$</td></tr>
      <tr><td>3</td><td><b>A</b></td><td>Tâm $I(1; -2; 3)$, $R = \\sqrt{16} = 4$</td></tr>
      <tr><td>4</td><td><b>a) Đ - b) S - c) Đ - d) Đ</b></td><td>Cực tiểu tại $x=2, y_{ct}=-2$</td></tr>
      <tr><td>5</td><td><b>10</b></td><td>$V = \\frac{1}{3} S_{ABC} \\cdot SA = \\frac{1}{3} \\cdot \\frac{1}{2} \\cdot 3 \\cdot 4 \\cdot 5 = 10$</td></tr>
    </tbody>
  </table>

</body>
</html>`;

type ViewMode = 'visual' | 'code' | 'split';

export function HtmlExamEditor() {
  const [htmlContent, setHtmlContent] = useState<string>(SAMPLE_MATH_EXAM_HTML);
  const [fileName, setFileName] = useState<string>('De_thi_toan_da_sua.html');
  const [viewMode, setViewMode] = useState<ViewMode>('visual');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const [showSearch, setShowSearch] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [replaceQuery, setReplaceQuery] = useState<string>('');
  const [matchCase, setMatchCase] = useState<boolean>(false);

  const [showTableModal, setShowTableModal] = useState<boolean>(false);
  const [tableRows, setTableRows] = useState<number>(3);
  const [tableCols, setTableCols] = useState<number>(3);
  const [showImageModal, setShowImageModal] = useState<boolean>(false);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [showLinkModal, setShowLinkModal] = useState<boolean>(false);
  const [linkUrl, setLinkUrl] = useState<string>('');
  const [linkText, setLinkText] = useState<string>('');
  const [showMathPalette, setShowMathPalette] = useState<boolean>(false);

  const [fontSize, setFontSize] = useState<string>('3');
  const [fontFamily, setFontFamily] = useState<string>('Times New Roman');

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const editorContainerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageFileInputRef = useRef<HTMLInputElement | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const changeSourceRef = useRef<'iframe' | 'code' | 'external'>('external');

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ type, text });
    setTimeout(() => setToastMessage(null), 3500);
  }, []);

  const prepareHtmlForIframe = (rawHtml: string): string => {
    let prepared = rawHtml;

    if (!prepared.includes('MathJax') && !prepared.includes('mathjax')) {
      const mathJaxScript = `
  <script>
    window.MathJax = {
      tex: {
        inlineMath: [['$', '$'], ['\\\\(', '\\\\)']],
        displayMath: [['$$', '$$'], ['\\\\[', '\\\\]']],
        processEscapes: true,
        processEnvironments: true
      },
      options: {
        skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre'],
        renderActions: {
          addTexAttr: [150, function(doc) {
            for (const math of doc.math) {
              const node = math.typesetRoot;
              if (node) {
                node.setAttribute('data-tex', math.math);
                node.setAttribute('data-display', math.display ? 'true' : 'false');
                node.setAttribute('title', 'Bấm vào để chuyển về $' + math.math + '$ để sửa');
                node.classList.add('editable-mathjax-container');
              }
            }
          }, '']
        }
      }
    };
  </script>
  <script id="MathJax-script" async src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>`;

      if (prepared.includes('</head>')) {
        prepared = prepared.replace('</head>', `${mathJaxScript}\n</head>`);
      } else {
        prepared = `${mathJaxScript}\n${prepared}`;
      }
    }

    const editingStyle = `
  <style id="__editor_helper_styles__">
    [contenteditable="true"] { outline: none; min-height: 100vh; }
    [contenteditable="true"]:focus { outline: none; }
    .exam-table td, .exam-table th { min-width: 30px; }
    mjx-container, .MathJax, .katex, .editable-mathjax-container {
      cursor: pointer !important;
      transition: all 0.2s ease !important;
      border-radius: 4px !important;
      padding: 1px 3px !important;
      display: inline-block !important;
    }
    mjx-container:hover, .MathJax:hover, .katex:hover, .editable-mathjax-container:hover {
      background-color: rgba(16, 185, 129, 0.15) !important;
      outline: 1.5px dashed #059669 !important;
    }
    .editable-latex-raw {
      background-color: #fef3c7 !important;
      color: #92400e !important;
      border: 1.5px solid #f59e0b !important;
      border-radius: 4px !important;
      padding: 2px 6px !important;
      font-family: Consolas, Monaco, "Courier New", monospace !important;
      font-weight: bold !important;
      font-size: 0.95em !important;
      cursor: text !important;
      display: inline-block !important;
      box-shadow: 0 1px 3px rgba(0,0,0,0.08) !important;
    }
    .editable-latex-raw:focus {
      outline: 2px solid #d97706 !important;
      background-color: #fffbeb !important;
    }
  </style>`;

    if (prepared.includes('</head>')) {
      prepared = prepared.replace('</head>', `${editingStyle}\n</head>`);
    } else {
      prepared = `${editingStyle}\n${prepared}`;
    }

    return prepared;
  };

  const extractCleanHtmlFromDoc = useCallback((doc: Document): string => {
    if (!doc.documentElement) return '';
    const clone = doc.documentElement.cloneNode(true) as HTMLElement;

    const helper = clone.querySelector('#__editor_helper_styles__');
    if (helper) helper.remove();

    clone.querySelectorAll('.editable-latex-raw').forEach((span) => {
      const text = span.textContent ?? '';
      span.replaceWith(doc.createTextNode(text));
    });

    const body = clone.querySelector('body');
    if (body) {
      body.removeAttribute('contenteditable');
      body.removeAttribute('spellcheck');
    }

    clone.querySelectorAll('mjx-container, .MathJax, .katex').forEach((formulaNode) => {
      let tex = formulaNode.getAttribute('data-tex');
      const isDisplay =
        formulaNode.getAttribute('data-display') === 'true' ||
        formulaNode.getAttribute('display') === 'true';

      if (!tex) {
        const annot = formulaNode.querySelector('annotation[encoding="application/x-tex"]');
        if (annot?.textContent) {
          tex = annot.textContent;
        }
      }

      if (tex) {
        const rawDelimitedTex = isDisplay ? `$$${tex}$$` : `$${tex}$`;
        formulaNode.replaceWith(doc.createTextNode(rawDelimitedTex));
      }
    });

    clone.querySelectorAll('.editable-mathjax-container').forEach((node) => {
      node.classList.remove('editable-mathjax-container');
    });

    return `<!DOCTYPE html>\n${clone.outerHTML}`;
  }, []);

  const handleRerenderMath = useCallback(() => {
    const iframe = iframeRef.current;
    const win = iframe?.contentWindow as MathJaxWindow | null;
    const doc = iframe?.contentDocument;
    if (!win || !doc) return;

    const rawSpans = doc.querySelectorAll('.editable-latex-raw');
    rawSpans.forEach((span) => {
      const text = span.textContent ?? '';
      span.replaceWith(doc.createTextNode(text));
    });

    if (win.MathJax?.typesetPromise) {
      win.MathJax.typesetPromise()
        .then(() => {
          if (win.MathJax?.startup?.document?.math) {
            for (const math of win.MathJax.startup.document.math) {
              if (math.typesetRoot) {
                math.typesetRoot.setAttribute('data-tex', math.math);
                math.typesetRoot.setAttribute('data-display', math.display ? 'true' : 'false');
                math.typesetRoot.setAttribute(
                  'title',
                  `Bấm vào để chuyển về $${math.math}$ để sửa`,
                );
                math.typesetRoot.classList.add('editable-mathjax-container');
              }
            }
          }

          changeSourceRef.current = 'iframe';
          setHtmlContent(extractCleanHtmlFromDoc(doc));
          notify('Đã render lại toàn bộ công thức MathJax!', 'success');
        })
        .catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : String(err);
          notify(`Lỗi render MathJax: ${msg}`, 'error');
        });
    } else if (win.MathJax?.typeset) {
      win.MathJax.typeset();
      changeSourceRef.current = 'iframe';
      setHtmlContent(extractCleanHtmlFromDoc(doc));
      notify('Đã render lại công thức MathJax!', 'success');
    } else {
      notify('Đang tải MathJax, vui lòng thử lại sau vài giây...', 'info');
    }
  }, [extractCleanHtmlFromDoc, notify]);

  const updateIframeContent = useCallback(
    (content: string) => {
      const iframe = iframeRef.current;
      if (!iframe) return;

      try {
        const doc = iframe.contentDocument ?? iframe.contentWindow?.document;
        const win = iframe.contentWindow as MathJaxWindow | null;
        if (!doc || !win) return;

        const prepared = prepareHtmlForIframe(content);
        doc.open();
        doc.write(prepared);
        doc.close();

        if (doc.body) {
          doc.body.contentEditable = 'true';
          doc.designMode = 'on';

          const handleIframeInput = () => {
            changeSourceRef.current = 'iframe';
            if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
            debounceTimerRef.current = setTimeout(() => {
              if (doc.documentElement) {
                setHtmlContent(extractCleanHtmlFromDoc(doc));
              }
            }, 300);
          };

          doc.body.addEventListener('input', handleIframeInput);
          doc.body.addEventListener('keyup', handleIframeInput);
          doc.body.addEventListener('paste', handleIframeInput);

          const handleFormulaClick = (e: MouseEvent) => {
            const target = e.target as HTMLElement | null;
            if (!target) return;
            if (target.closest('.editable-latex-raw')) return;

            const formulaNode = target.closest(
              'mjx-container, .MathJax, .katex, .editable-mathjax-container',
            ) as HTMLElement | null;
            if (!formulaNode) return;

            e.preventDefault();
            e.stopPropagation();

            let tex = formulaNode.getAttribute('data-tex');
            let isDisplay =
              formulaNode.getAttribute('data-display') === 'true' ||
              formulaNode.getAttribute('display') === 'true';

            if (!tex) {
              const annot = formulaNode.querySelector('annotation[encoding="application/x-tex"]');
              if (annot?.textContent) {
                tex = annot.textContent;
              }
            }

            if (!tex && win.MathJax?.startup?.document?.math) {
              for (const math of win.MathJax.startup.document.math) {
                if (
                  math.typesetRoot === formulaNode ||
                  (math.typesetRoot && formulaNode.contains(math.typesetRoot))
                ) {
                  tex = math.math;
                  isDisplay = math.display;
                  break;
                }
              }
            }

            if (!tex) {
              const txt = formulaNode.textContent?.trim() ?? '';
              if (txt) tex = txt;
            }

            if (tex) {
              const cleanTex = tex
                .trim()
                .replace(/^(\$\$|\$)(.*)(\$\$|\$)$/, '$2')
                .trim();
              const rawDelimitedTex = isDisplay ? `$$${cleanTex}$$` : `$${cleanTex}$`;

              const span = doc.createElement('span');
              span.className = 'editable-latex-raw';
              span.textContent = rawDelimitedTex;
              span.setAttribute('contenteditable', 'true');
              span.setAttribute(
                'title',
                'Sửa công thức LaTeX. Bấm nút "Render Math" (hoặc nhấn Ctrl+Enter) khi sửa xong.',
              );

              formulaNode.replaceWith(span);

              const winSel = win.getSelection();
              if (winSel) {
                const range = doc.createRange();
                range.selectNodeContents(span);
                const offset = isDisplay ? 2 : 1;
                if (span.firstChild && rawDelimitedTex.length > offset * 2) {
                  range.setStart(span.firstChild, offset);
                  range.setEnd(span.firstChild, rawDelimitedTex.length - offset);
                }
                winSel.removeAllRanges();
                winSel.addRange(range);
              }
              span.focus();

              handleIframeInput();
              notify(
                `Đã chuyển công thức về "${rawDelimitedTex}". Sửa xong bấm "Render Math" hoặc Ctrl+Enter!`,
                'info',
              );
            }
          };

          doc.body.addEventListener('click', handleFormulaClick);

          const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              const target = e.target as HTMLElement | null;
              if (target?.closest('.editable-latex-raw')) {
                e.preventDefault();
                handleRerenderMath();
              }
            }
          };

          doc.body.addEventListener('keydown', handleKeyDown);
        }
      } catch (err) {
        console.warn('Cannot update iframe content:', err);
      }
    },
    [extractCleanHtmlFromDoc, handleRerenderMath, notify],
  );

  const handleIframeLoad = () => {
    const doc = iframeRef.current?.contentDocument;
    if (doc && (!doc.body || doc.body.innerHTML.trim() === '')) {
      updateIframeContent(htmlContent);
    }
  };

  const handleSwitchViewMode = (newMode: ViewMode) => {
    if (newMode === viewMode) return;

    if ((viewMode === 'visual' || viewMode === 'split') && newMode === 'code') {
      const doc = iframeRef.current?.contentDocument;
      if (doc?.documentElement) {
        changeSourceRef.current = 'iframe';
        setHtmlContent(extractCleanHtmlFromDoc(doc));
      }
    }

    if (viewMode === 'code' && (newMode === 'visual' || newMode === 'split')) {
      const doc = iframeRef.current?.contentDocument;
      if (changeSourceRef.current === 'code' || !doc?.body || doc.body.innerHTML.trim() === '') {
        updateIframeContent(htmlContent);
      }
    }

    setViewMode(newMode);
  };

  useEffect(() => {
    if (changeSourceRef.current === 'iframe') return;
    if (viewMode === 'visual' || viewMode === 'split') {
      updateIframeContent(htmlContent);
    }
  }, [htmlContent, viewMode, updateIframeContent]);

  const execCmd = (cmd: string, val?: string) => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument ?? iframe?.contentWindow?.document;
    const win = iframe?.contentWindow;
    if (!doc || !win) return;

    win.focus();
    doc.execCommand(cmd, false, val);

    changeSourceRef.current = 'iframe';
    if (doc.documentElement) {
      setHtmlContent(extractCleanHtmlFromDoc(doc));
    }
  };

  const insertHtmlAtCursor = (htmlToInsert: string) => {
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument ?? iframe?.contentWindow?.document;
    const win = iframe?.contentWindow;
    if (!doc || !win) return;

    win.focus();
    const sel = win.getSelection();

    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      range.deleteContents();

      const el = doc.createElement('div');
      el.innerHTML = htmlToInsert;
      const frag = doc.createDocumentFragment();
      let node: Node | null;
      let lastNode: Node | null = null;

      while ((node = el.firstChild) !== null) {
        lastNode = frag.appendChild(node);
      }

      range.insertNode(frag);
      if (lastNode) {
        range.setStartAfter(lastNode);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    } else if (doc.body) {
      doc.body.innerHTML += htmlToInsert;
    }

    changeSourceRef.current = 'iframe';
    if (doc.documentElement) {
      setHtmlContent(extractCleanHtmlFromDoc(doc));
    }
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result;
      if (typeof text === 'string') {
        changeSourceRef.current = 'external';
        setHtmlContent(text);
        setFileName(`${file.name.replace(/\.[^/.]+$/, '')}_edited.html`);
        notify(
          `Đã mở thành công file "${file.name}" (${(file.size / 1024).toFixed(1)} KB)!`,
          'success',
        );
      }
    };
    reader.onerror = () => notify('Không thể đọc file HTML này!', 'error');
    reader.readAsText(file, 'UTF-8');
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith('.html') || file.name.endsWith('.htm'))) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result;
        if (typeof text === 'string') {
          changeSourceRef.current = 'external';
          setHtmlContent(text);
          setFileName(`${file.name.replace(/\.[^/.]+$/, '')}_edited.html`);
          notify(`Đã nạp file "${file.name}"!`, 'success');
        }
      };
      reader.readAsText(file, 'UTF-8');
    }
  };

  const getCleanHtmlForExport = (): string => {
    const doc = iframeRef.current?.contentDocument;
    if (doc) {
      return extractCleanHtmlFromDoc(doc);
    }
    return htmlContent;
  };

  const handleDownload = () => {
    try {
      const cleanHtml = getCleanHtmlForExport();
      const blob = new Blob([cleanHtml], { type: 'text/html;charset=utf-8' });
      const exportName = fileName.trim().endsWith('.html')
        ? fileName.trim()
        : `${fileName.trim() || 'de-toan'}.html`;
      downloadBlob(blob, exportName);
      notify(`Đã lưu file "${exportName}" xuống máy thành công!`, 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      notify(`Lỗi lưu file: ${msg}`, 'error');
    }
  };

  const handlePrint = () => {
    const iframe = iframeRef.current;
    if (iframe?.contentWindow) {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    } else {
      window.print();
    }
  };

  const handleCopyHtml = () => {
    const cleanHtml = getCleanHtmlForExport();
    void navigator.clipboard.writeText(cleanHtml).then(() => {
      setCopied(true);
      notify('Đã copy toàn bộ mã HTML vào bộ nhớ tạm!', 'success');
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleBeautifyHtml = () => {
    try {
      let formatted = '';
      const reg = /(>)(<)(\/*)/g;
      const xml = htmlContent.replace(reg, '$1\r\n$2$3');
      let pad = 0;
      xml.split('\r\n').forEach((node) => {
        let indent = 0;
        if (/.+<\/\w[^>]*>$/.test(node)) {
          indent = 0;
        } else if (/^<\/\w/.test(node)) {
          if (pad !== 0) pad -= 1;
        } else if (/^<\w[^>]*[^/]>.*$/.test(node)) {
          indent = 1;
        }
        formatted += `${'  '.repeat(pad)}${node}\r\n`;
        pad += indent;
      });
      changeSourceRef.current = 'code';
      setHtmlContent(formatted.trim());
      notify('Đã định dạng mã HTML gọn gàng!', 'success');
    } catch {
      notify('Không thể định dạng tự động đoạn HTML này.', 'info');
    }
  };

  const handleFindAndReplace = (replaceAll = false) => {
    if (!searchQuery) return;
    try {
      const flags = matchCase ? (replaceAll ? 'g' : '') : replaceAll ? 'gi' : 'i';
      const escaped = searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, flags);

      if (!regex.test(htmlContent)) {
        notify(`Không tìm thấy "${searchQuery}"`, 'info');
        return;
      }

      if (replaceAll) {
        const count = (htmlContent.match(new RegExp(escaped, matchCase ? 'g' : 'gi')) ?? []).length;
        const updated = htmlContent.replace(regex, replaceQuery);
        changeSourceRef.current = 'external';
        setHtmlContent(updated);
        notify(`Đã thay thế ${count} vị trí phù hợp!`, 'success');
      } else {
        const updated = htmlContent.replace(regex, replaceQuery);
        changeSourceRef.current = 'external';
        setHtmlContent(updated);
        notify('Đã thay thế vị trí đầu tiên tìm thấy!', 'success');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      notify(`Lỗi tìm kiếm: ${msg}`, 'error');
    }
  };

  const handleInsertTable = () => {
    const rows = Math.max(1, Math.min(20, tableRows));
    const cols = Math.max(1, Math.min(10, tableCols));

    let tblHtml =
      '<table class="exam-table" style="width: 100%; border-collapse: collapse; margin: 12px 0;">\n  <thead>\n    <tr style="background: #f8fafc;">\n';
    for (let c = 1; c <= cols; c += 1) {
      tblHtml += `      <th style="border: 1px solid #333; padding: 6px 10px;">Cột ${c}</th>\n`;
    }
    tblHtml += '    </tr>\n  </thead>\n  <tbody>\n';
    for (let r = 1; r <= rows; r += 1) {
      tblHtml += '    <tr>\n';
      for (let c = 1; c <= cols; c += 1) {
        tblHtml += `      <td style="border: 1px solid #333; padding: 6px 10px;">Ô ${r},${c}</td>\n`;
      }
      tblHtml += '    </tr>\n';
    }
    tblHtml += '  </tbody>\n</table><p><br></p>';

    insertHtmlAtCursor(tblHtml);
    setShowTableModal(false);
    notify(`Đã chèn bảng ${rows} hàng x ${cols} cột!`, 'success');
  };

  const handleImageFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl === 'string') {
        insertHtmlAtCursor(
          `<p style="text-align: center;"><img src="${dataUrl}" alt="Hình minh họa" style="max-width: 450px; max-height: 350px; display: inline-block; border-radius: 4px;" /></p><p><br></p>`,
        );
        setShowImageModal(false);
        notify('Đã chèn ảnh thành công (nhúng trực tiếp vào file HTML)!', 'success');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleInsertImageUrl = () => {
    if (!imageUrl.trim()) return;
    insertHtmlAtCursor(
      `<p style="text-align: center;"><img src="${imageUrl.trim()}" alt="Exam illustration" style="max-width: 450px; max-height: 350px; display: inline-block;" /></p><p><br></p>`,
    );
    setImageUrl('');
    setShowImageModal(false);
    notify('Đã chèn hình ảnh từ URL!', 'success');
  };

  const handleInsertLink = () => {
    if (!linkUrl.trim()) return;
    const text = linkText.trim() || linkUrl.trim();
    insertHtmlAtCursor(
      `<a href="${linkUrl.trim()}" target="_blank" rel="noopener noreferrer" style="color: #2563eb; text-decoration: underline;">${text}</a>`,
    );
    setLinkUrl('');
    setLinkText('');
    setShowLinkModal(false);
    notify('Đã chèn liên kết!', 'success');
  };

  const stats = useMemo(() => {
    const textOnly = htmlContent
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const words = textOnly ? textOnly.split(' ').length : 0;
    const chars = textOnly.length;
    const sizeKb = (new Blob([htmlContent]).size / 1024).toFixed(1);
    return { words, chars, sizeKb };
  }, [htmlContent]);

  return (
    <div
      ref={editorContainerRef}
      className={`flex flex-col bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden transition-all duration-300 ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none h-screen' : 'min-h-[750px] mb-8'
      }`}
    >
      {toastMessage && (
        <div
          className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-lg shadow-xl text-sm font-medium border ${
            toastMessage.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500'
              : toastMessage.type === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-slate-800 text-white border-slate-700'
          }`}
        >
          {toastMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-200" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-200" />
          )}
          <span>{toastMessage.text}</span>
        </div>
      )}

      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-white px-5 py-3 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-md">
            <FileCode className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-slate-800 m-0">Trình sửa HTML Đề Toán</h2>
              <span className="px-2 py-0.5 text-[11px] font-bold uppercase rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                WYSIWYG &amp; Code
              </span>
            </div>
            <p className="text-xs text-slate-500 m-0">
              Bấm trực tiếp vào công thức Toán để mở lại dạng <strong>$latex$</strong> sửa nhanh,
              rồi bấm <strong>Render Math</strong> để hiển thị lại.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".html,.htm"
            className="hidden"
            onChange={handleFileUpload}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-50 text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
            title="Mở file HTML từ máy tính"
          >
            <Upload className="w-4 h-4 text-emerald-600" />
            <span>Mở file HTML</span>
          </button>

          <button
            type="button"
            onClick={() => {
              changeSourceRef.current = 'external';
              setHtmlContent(SAMPLE_MATH_EXAM_HTML);
              setFileName('De_thi_toan_mau_101.html');
              notify('Đã nạp đề thi toán mẫu 101!', 'info');
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-100/70 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
            title="Nạp một đề thi toán mẫu thử nghiệm"
          >
            <Sparkles className="w-4 h-4 text-amber-600" />
            <span>Đề mẫu</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
            title="Lưu file HTML xuống máy tính"
          >
            <Download className="w-4 h-4" />
            <span>Lưu file (.html)</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
            title="In đề hoặc Lưu dưới dạng PDF"
          >
            <Printer className="w-4 h-4" />
            <span>In / PDF</span>
          </button>

          <button
            type="button"
            onClick={handleCopyHtml}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-medium rounded-lg shadow-xs transition-colors cursor-pointer"
            title="Sao chép toàn bộ mã HTML"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <Copy className="w-4 h-4 text-slate-500" />
            )}
            <span>{copied ? 'Đã chép' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="bg-slate-50 px-5 py-2 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <span className="font-semibold text-slate-600 flex-shrink-0">Tên file lưu:</span>
          <input
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            className="w-full px-2.5 py-1 bg-white border border-slate-300 rounded text-slate-800 font-medium text-xs focus:ring-1 focus:ring-emerald-500 outline-none"
            placeholder="nhap-ten-file.html"
          />
        </div>

        <div className="flex items-center gap-1 bg-slate-200/80 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => handleSwitchViewMode('visual')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'visual'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Trực quan</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchViewMode('code')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'code'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Mã HTML</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchViewMode('split')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded text-xs font-semibold transition-all cursor-pointer ${
              viewMode === 'split'
                ? 'bg-white text-emerald-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span>Chia đôi</span>
          </button>
        </div>

        <div className="flex items-center gap-3 text-slate-500 font-mono text-[11px]">
          <span>
            Dung lượng: <strong className="text-slate-700">{stats.sizeKb} KB</strong>
          </span>
          <span>•</span>
          <span>
            Số từ: <strong className="text-slate-700">{stats.words}</strong>
          </span>
          <span>•</span>
          <span>
            Ký tự: <strong className="text-slate-700">{stats.chars}</strong>
          </span>
        </div>
      </div>

      <div className="bg-white px-4 py-2 border-b border-slate-200 flex flex-wrap items-center gap-1 shadow-xs sticky top-0 z-30">
        <div className="flex items-center border-r border-slate-200 pr-1.5 mr-1 gap-0.5">
          <button
            type="button"
            onClick={() => execCmd('undo')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Hoàn tác (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('redo')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Làm lại (Ctrl+Y)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center border-r border-slate-200 pr-1.5 mr-1 gap-1">
          <select
            onChange={(e) => execCmd('formatBlock', e.target.value)}
            className="px-2 py-1 bg-white border border-slate-200 rounded text-xs text-slate-700 outline-none hover:border-slate-300"
            defaultValue="P"
            title="Kiểu định dạng đoạn"
          >
            <option value="P">Văn bản thường</option>
            <option value="H1">Tiêu đề lớn (H1)</option>
            <option value="H2">Tiêu đề vừa (H2)</option>
            <option value="H3">Tiêu đề mục (H3)</option>
            <option value="H4">Tiêu đề nhỏ (H4)</option>
            <option value="BLOCKQUOTE">Trích dẫn</option>
          </select>

          <select
            value={fontFamily}
            onChange={(e) => {
              setFontFamily(e.target.value);
              execCmd('fontName', e.target.value);
            }}
            className="px-2 py-1 bg-white border border-slate-200 rounded text-xs text-slate-700 outline-none hover:border-slate-300"
            title="Phông chữ"
          >
            <option value="Times New Roman">Times New Roman</option>
            <option value="Arial">Arial</option>
            <option value="Roboto">Roboto</option>
            <option value="Courier New">Courier New</option>
            <option value="Georgia">Georgia</option>
          </select>

          <select
            value={fontSize}
            onChange={(e) => {
              setFontSize(e.target.value);
              execCmd('fontSize', e.target.value);
            }}
            className="px-2 py-1 bg-white border border-slate-200 rounded text-xs text-slate-700 outline-none hover:border-slate-300"
            title="Cỡ chữ"
          >
            <option value="2">11pt (Nhỏ)</option>
            <option value="3">13pt (Chuẩn đề)</option>
            <option value="4">15pt (Trung bình)</option>
            <option value="5">18pt (Lớn)</option>
            <option value="6">24pt (Rất lớn)</option>
          </select>
        </div>

        <div className="flex items-center border-r border-slate-200 pr-1.5 mr-1 gap-0.5">
          <button
            type="button"
            onClick={() => execCmd('bold')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 font-bold transition-colors cursor-pointer"
            title="In đậm (Ctrl+B)"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('italic')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="In nghiêng (Ctrl+I)"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('underline')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Gạch chân (Ctrl+U)"
          >
            <Underline className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('strikeThrough')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Gạch ngang"
          >
            <Strikethrough className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('subscript')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Chỉ số dưới (X₂)"
          >
            <Subscript className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('superscript')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Chỉ số trên / Lũy thừa (X²)"
          >
            <Superscript className="w-4 h-4" />
          </button>

          <label
            className="p-1 hover:bg-slate-100 rounded cursor-pointer relative flex items-center"
            title="Màu chữ"
          >
            <span className="font-bold text-xs text-rose-600 border-b-2 border-rose-600 px-0.5">
              A
            </span>
            <input
              type="color"
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              onChange={(e) => execCmd('foreColor', e.target.value)}
            />
          </label>

          <label
            className="p-1 hover:bg-slate-100 rounded cursor-pointer relative flex items-center"
            title="Màu nền / Highlight"
          >
            <span className="bg-yellow-200 text-slate-800 text-xs px-1 rounded font-bold">H</span>
            <input
              type="color"
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              onChange={(e) => execCmd('hiliteColor', e.target.value)}
            />
          </label>

          <button
            type="button"
            onClick={() => execCmd('removeFormat')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Xóa định dạng"
          >
            <RemoveFormatting className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        <div className="flex items-center border-r border-slate-200 pr-1.5 mr-1 gap-0.5">
          <button
            type="button"
            onClick={() => execCmd('justifyLeft')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Căn trái"
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('justifyCenter')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Căn giữa"
          >
            <AlignCenter className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('justifyRight')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Căn phải"
          >
            <AlignRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('justifyFull')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Căn đều 2 bên"
          >
            <AlignJustify className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center border-r border-slate-200 pr-1.5 mr-1 gap-0.5">
          <button
            type="button"
            onClick={() => execCmd('insertUnorderedList')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Danh sách chấm"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('insertOrderedList')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Danh sách số"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('outdent')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Giảm thụt lề"
          >
            <Outdent className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('indent')}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Tăng thụt lề"
          >
            <Indent className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center border-r border-slate-200 pr-1.5 mr-1 gap-0.5">
          <button
            type="button"
            onClick={() => setShowTableModal(true)}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors flex items-center gap-1 cursor-pointer"
            title="Chèn bảng"
          >
            <Table className="w-4 h-4 text-emerald-600" />
          </button>
          <button
            type="button"
            onClick={() => setShowImageModal(true)}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Chèn hình ảnh (từ máy tính hoặc link)"
          >
            <ImageIcon className="w-4 h-4 text-blue-600" />
          </button>
          <button
            type="button"
            onClick={() => setShowLinkModal(true)}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Chèn liên kết"
          >
            <Link2 className="w-4 h-4 text-indigo-600" />
          </button>
          <button
            type="button"
            onClick={() =>
              insertHtmlAtCursor(
                '<hr style="border: 0; border-top: 1px solid #999; margin: 16px 0;" />',
              )
            }
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Đường kẻ ngang"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              insertHtmlAtCursor(
                '<div style="page-break-before: always; margin: 24px 0; border-top: 2px dashed #94a3b8; text-align: center; color: #64748b; font-size: 10pt;" class="no-print">--- NGẮT TRANG IN A4 ---</div>',
              )
            }
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Chèn dấu ngắt trang in A4"
          >
            <Scissors className="w-4 h-4 text-amber-600" />
          </button>
        </div>

        <div className="flex items-center border-r border-slate-200 pr-1.5 mr-1 gap-1">
          <button
            type="button"
            onClick={() => setShowMathPalette(!showMathPalette)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer ${
              showMathPalette
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-purple-50 text-purple-800 hover:bg-purple-100 border border-purple-200'
            }`}
            title="Mở bảng ký hiệu toán học & công thức LaTeX"
          >
            <Sigma className="w-3.5 h-3.5" />
            <span>Ký hiệu Toán</span>
          </button>

          <button
            type="button"
            onClick={handleRerenderMath}
            className="flex items-center gap-1.5 px-3 py-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded text-xs font-bold shadow-xs transition-all cursor-pointer"
            title="Biên dịch lại toàn bộ công thức $...$ thành hình công thức Toán học"
          >
            <RefreshCw className="w-3.5 h-3.5 text-white" />
            <span>Render Math</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowSearch(!showSearch)}
            className={`p-1.5 rounded transition-colors cursor-pointer ${
              showSearch ? 'bg-amber-100 text-amber-800' : 'hover:bg-slate-100 text-slate-700'
            }`}
            title="Tìm kiếm & Thay thế (Search & Replace)"
          >
            <Search className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleBeautifyHtml}
            className="p-1.5 hover:bg-slate-100 rounded text-slate-700 transition-colors cursor-pointer"
            title="Tự động căn lề và định dạng mã HTML (Beautify)"
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('Bạn có chắc chắn muốn xóa toàn bộ nội dung hiện tại?')) {
                changeSourceRef.current = 'external';
                setHtmlContent(
                  '<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="UTF-8">\n  <title>Đề thi mới</title>\n</head>\n<body>\n  <p>Nhập nội dung đề thi tại đây...</p>\n</body>\n</html>',
                );
                notify('Đã làm trống văn bản!', 'info');
              }
            }}
            className="p-1.5 hover:bg-rose-50 rounded text-rose-600 transition-colors cursor-pointer"
            title="Xóa trắng nội dung"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {showMathPalette && (
        <div className="bg-purple-50/90 border-b border-purple-200 p-3 text-xs flex flex-wrap gap-2 items-center">
          <div className="font-bold text-purple-900 mr-2 flex items-center gap-1">
            <Sigma className="w-4 h-4" />
            <span>Chèn nhanh:</span>
          </div>

          <button
            type="button"
            onClick={() => insertHtmlAtCursor(' $x$ ')}
            className="px-2 py-1 bg-white border border-purple-300 hover:bg-purple-100 rounded font-mono font-bold text-purple-900 cursor-pointer"
          >
            $ Inline $
          </button>

          <button
            type="button"
            onClick={() => insertHtmlAtCursor('<p style="text-align: center;">$$f(x) = ...$$</p>')}
            className="px-2 py-1 bg-white border border-purple-300 hover:bg-purple-100 rounded font-mono font-bold text-purple-900 cursor-pointer"
          >
            $$ Display $$
          </button>

          <button
            type="button"
            onClick={() => insertHtmlAtCursor(' $\\frac{a}{b}$ ')}
            className="px-2 py-1 bg-white border border-purple-300 hover:bg-purple-100 rounded font-mono text-purple-900 cursor-pointer"
          >
            {'\\frac{a}{b}'}
          </button>

          <button
            type="button"
            onClick={() => insertHtmlAtCursor(' $\\sqrt{x}$ ')}
            className="px-2 py-1 bg-white border border-purple-300 hover:bg-purple-100 rounded font-mono text-purple-900 cursor-pointer"
          >
            {'\\sqrt{x}'}
          </button>

          <button
            type="button"
            onClick={() => insertHtmlAtCursor(' $\\int_{a}^{b} f(x)dx$ ')}
            className="px-2 py-1 bg-white border border-purple-300 hover:bg-purple-100 rounded font-mono text-purple-900 cursor-pointer"
          >
            \int
          </button>

          <button
            type="button"
            onClick={() => insertHtmlAtCursor(' $\\sum_{i=1}^{n}$ ')}
            className="px-2 py-1 bg-white border border-purple-300 hover:bg-purple-100 rounded font-mono text-purple-900 cursor-pointer"
          >
            \sum
          </button>

          <button
            type="button"
            onClick={() => insertHtmlAtCursor(' $\\lim_{x \\to 0}$ ')}
            className="px-2 py-1 bg-white border border-purple-300 hover:bg-purple-100 rounded font-mono text-purple-900 cursor-pointer"
          >
            \lim
          </button>

          <button
            type="button"
            onClick={() => insertHtmlAtCursor(' $\\vec{u}$ ')}
            className="px-2 py-1 bg-white border border-purple-300 hover:bg-purple-100 rounded font-mono text-purple-900 cursor-pointer"
          >
            \vec
          </button>

          <div className="flex flex-wrap gap-1 ml-2 pl-2 border-l border-purple-300">
            {[
              '±',
              '×',
              '÷',
              '≤',
              '≥',
              '≠',
              '≈',
              '∞',
              'π',
              'α',
              'β',
              'γ',
              'Δ',
              'θ',
              '∈',
              '∉',
              '⊂',
              '∪',
              '∩',
              '∅',
              '→',
              '⇒',
              '⇔',
              '∠',
              '△',
              'ℝ',
            ].map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => insertHtmlAtCursor(` ${sym} `)}
                className="w-6 h-6 flex items-center justify-center bg-white border border-purple-200 hover:bg-purple-200 rounded text-slate-800 font-semibold cursor-pointer"
                title={`Chèn ký hiệu ${sym}`}
              >
                {sym}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowMathPalette(false)}
            className="ml-auto text-purple-500 hover:text-purple-800 font-bold px-1 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {showSearch && (
        <div className="bg-amber-50/90 border-b border-amber-200 p-2.5 text-xs flex flex-wrap gap-2 items-center">
          <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
            <span className="font-semibold text-amber-900">Tìm:</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Chuỗi cần tìm..."
              className="w-full px-2.5 py-1 bg-white border border-amber-300 rounded text-slate-800 outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
            <span className="font-semibold text-amber-900">Thay thế:</span>
            <input
              type="text"
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              placeholder="Thay thế bằng..."
              className="w-full px-2.5 py-1 bg-white border border-amber-300 rounded text-slate-800 outline-none"
            />
          </div>

          <label className="flex items-center gap-1 text-amber-900 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={matchCase}
              onChange={(e) => setMatchCase(e.target.checked)}
              className="rounded text-amber-600 focus:ring-amber-500"
            />
            <span>Phân biệt hoa/thường</span>
          </label>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleFindAndReplace(false)}
              disabled={!searchQuery}
              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-semibold rounded shadow-xs cursor-pointer flex items-center gap-1"
            >
              <Replace className="w-3.5 h-3.5" />
              <span>Thay 1</span>
            </button>
            <button
              type="button"
              onClick={() => handleFindAndReplace(true)}
              disabled={!searchQuery}
              className="px-3 py-1 bg-amber-700 hover:bg-amber-800 disabled:opacity-50 text-white font-semibold rounded shadow-xs cursor-pointer"
            >
              Thay tất cả
            </button>
            <button
              type="button"
              onClick={() => setShowSearch(false)}
              className="p-1 text-slate-400 hover:text-slate-600 text-sm ml-1 cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <div
        className="flex-1 flex overflow-hidden relative"
        onDrop={handleDrop}
        onDragOver={(e) => e.preventDefault()}
      >
        <div
          className={`flex-1 flex flex-col bg-slate-100/50 ${
            viewMode === 'code' ? 'hidden' : 'flex'
          } ${viewMode === 'split' ? 'border-r border-slate-300' : ''}`}
        >
          <div className="bg-slate-200/50 px-3 py-1 text-[11px] font-semibold text-slate-600 flex items-center justify-between border-b border-slate-200">
            <span className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                GIAO DIỆN TRỰC QUAN (Bấm vào chữ để sửa; bấm vào công thức để mở dạng{' '}
                <strong>$latex$</strong>)
              </span>
            </span>
            <span className="text-slate-400 hidden sm:inline">Chuẩn in ấn A4</span>
          </div>
          <iframe
            ref={iframeRef}
            onLoad={handleIframeLoad}
            title="HTML Visual Editor"
            className="w-full flex-1 border-0 bg-white"
            style={{ minHeight: isFullscreen ? 'calc(100vh - 160px)' : '620px' }}
          />
        </div>

        <div
          className={`flex-1 flex flex-col bg-slate-900 text-slate-100 ${
            viewMode === 'visual' ? 'hidden' : 'flex'
          }`}
        >
          <div className="bg-slate-800 px-3 py-1 text-[11px] font-semibold text-slate-300 flex items-center justify-between border-b border-slate-700">
            <span className="flex items-center gap-1.5">
              <Code2 className="w-3.5 h-3.5 text-amber-400" />
              <span>MÃ NGUỒN HTML</span>
            </span>
            <span className="text-slate-400">Cập nhật tự động sang giao diện</span>
          </div>
          <textarea
            value={htmlContent}
            onChange={(e) => {
              changeSourceRef.current = 'code';
              setHtmlContent(e.target.value);
            }}
            spellCheck={false}
            className="w-full flex-1 p-4 bg-slate-950 text-emerald-300 font-mono text-sm leading-relaxed outline-none resize-none focus:ring-0 border-0"
            style={{ minHeight: isFullscreen ? 'calc(100vh - 160px)' : '620px' }}
            placeholder="Nhập hoặc dán mã HTML tại đây..."
          />
        </div>
      </div>

      <div className="bg-slate-50 px-5 py-2.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span className="text-emerald-600 font-bold">💡 Mẹo sửa công thức Toán:</span>
          <span>
            Bấm trực tiếp vào bất kỳ công thức Toán nào trên đề thi để mở dạng <code>$latex$</code>{' '}
            (khung vàng). Sửa xong, bấm <strong>Render Math</strong> (hoặc{' '}
            <strong>Ctrl + Enter</strong>) để hiển thị lại.
          </span>
        </div>
      </div>

      {showTableModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-sm border border-slate-200">
            <h3 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
              <Table className="w-5 h-5 text-emerald-600" />
              <span>Chèn bảng vào đề thi</span>
            </h3>
            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Số hàng (Rows):
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={tableRows}
                  onChange={(e) => setTableRows(parseInt(e.target.value, 10) || 1)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Số cột (Columns):
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={tableCols}
                  onChange={(e) => setTableCols(parseInt(e.target.value, 10) || 1)}
                  className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleInsertTable}
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-sm transition-colors cursor-pointer"
              >
                Chèn bảng
              </button>
              <button
                type="button"
                onClick={() => setShowTableModal(false)}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold rounded-lg text-sm cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}

      {showImageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-md border border-slate-200">
            <h3 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
              <ImageIcon className="w-5 h-5 text-blue-600" />
              <span>Chèn hình ảnh vào đề thi</span>
            </h3>

            <div className="mb-4 p-4 border-2 border-dashed border-blue-300 hover:border-blue-500 rounded-xl bg-blue-50/50 text-center">
              <input
                ref={imageFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageFileSelected}
              />
              <button
                type="button"
                onClick={() => imageFileInputRef.current?.click()}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg text-xs shadow-xs cursor-pointer"
              >
                📁 Chọn ảnh từ máy tính
              </button>
              <p className="text-[11px] text-blue-600 mt-2 mb-0">
                Ảnh sẽ được mã hóa Base64 nhúng thẳng vào file HTML.
              </p>
            </div>

            <div className="mb-5">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hoặc dán URL ảnh trực tuyến:
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://.../hinh-anh.png"
                  className="flex-1 px-3 py-1.5 border border-slate-300 rounded text-sm outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={handleInsertImageUrl}
                  disabled={!imageUrl.trim()}
                  className="px-4 py-1.5 bg-slate-800 text-white font-semibold text-xs rounded hover:bg-slate-900 disabled:opacity-50 cursor-pointer"
                >
                  Chèn link
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowImageModal(false)}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold rounded-lg text-sm cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {showLinkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xl shadow-2xl p-6 w-full max-w-sm border border-slate-200">
            <h3 className="text-base font-bold text-slate-800 mb-3 flex items-center gap-2">
              <Link2 className="w-5 h-5 text-indigo-600" />
              <span>Chèn liên kết</span>
            </h3>
            <div className="space-y-3 mb-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Địa chỉ URL:
                </label>
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Văn bản hiển thị:
                </label>
                <input
                  type="text"
                  value={linkText}
                  onChange={(e) => setLinkText(e.target.value)}
                  placeholder="Nhập chữ hiển thị (tùy chọn)..."
                  className="w-full px-3 py-1.5 border border-slate-300 rounded text-sm outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleInsertLink}
                disabled={!linkUrl.trim()}
                className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold rounded-lg text-sm transition-colors cursor-pointer"
              >
                Chèn liên kết
              </button>
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="px-4 py-2 border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold rounded-lg text-sm cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default HtmlExamEditor;
