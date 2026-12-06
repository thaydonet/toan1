import { useMemo, useRef, useState } from 'react';
import {
  LOP12_TOOL_CATEGORIES,
  LOP12_TOOLS,
  type Lop12Category,
  type ToolWorkbenchTab,
} from '../../lib/cong-cu/lop12Tools';
import {
  validateJsonContent,
  type QuizJsonValidationResult,
} from '../../lib/cong-cu/quizJsonValidator';
import {
  generateQuizShortcode,
  parseQuizShortcode,
  type ToolQuizJson,
} from '../../lib/cong-cu/wordpressShortcode';
import ExTexConverter from './ExTexConverter';
import HtmlExamEditor from './HtmlExamEditor';
import TikzConverter from './TikzConverter';

const TABS: ReadonlyArray<{
  key: ToolWorkbenchTab;
  label: string;
  icon: string;
  active: string;
  inactive: string;
}> = [
  {
    key: 'ex_tex',
    label: 'Ex_TeX',
    icon: '📝',
    active: 'bg-indigo-600 text-white shadow-md border border-indigo-600',
    inactive: 'bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-50',
  },
  {
    key: 'tikz',
    label: 'TikZ → SVG',
    icon: '📐',
    active: 'bg-blue-600 text-white shadow-md border border-blue-600',
    inactive: 'bg-white text-blue-700 border border-blue-200 hover:bg-blue-50',
  },
  {
    key: 'json',
    label: 'JSON',
    icon: '📦',
    active: 'bg-amber-500 text-white shadow-md border border-amber-500',
    inactive: 'bg-white text-amber-700 border border-amber-200 hover:bg-amber-50',
  },
  {
    key: 'shortcode',
    label: 'Shortcode',
    icon: '🧩',
    active: 'bg-fuchsia-600 text-white shadow-md border border-fuchsia-600',
    inactive: 'bg-white text-fuchsia-700 border border-fuchsia-200 hover:bg-fuchsia-50',
  },
  {
    key: 'html',
    label: 'Sửa HTML',
    icon: '🌐',
    active: 'bg-emerald-600 text-white shadow-md border border-emerald-600',
    inactive: 'bg-white text-emerald-700 border border-emerald-200 hover:bg-emerald-50',
  },
];

function CopyButton({
  text,
  color = 'gray',
  label = 'Copy',
  onCopied,
}: {
  text: string;
  color?: 'amber' | 'fuchsia' | 'gray';
  label?: string;
  onCopied: (msg: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!text) return;
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      onCopied(`Đã sao chép ${label === 'Copy' ? 'nội dung' : label.toLowerCase()} vào clipboard!`);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const colorClasses = copied
    ? 'bg-emerald-100 text-emerald-700 border-emerald-300 shadow-sm'
    : color === 'amber'
      ? 'bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-200'
      : color === 'fuchsia'
        ? 'bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200 hover:bg-fuchsia-200'
        : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200';

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`px-3 py-1.5 text-xs font-semibold rounded-md border flex items-center gap-1.5 transition-all shadow-sm cursor-pointer ${colorClasses}`}
      title="Copy to clipboard"
    >
      {copied ? '✅ Đã copy!' : `📋 ${label}`}
    </button>
  );
}

export function MathToolsHub() {
  const [activeTab, setActiveTab] = useState<ToolWorkbenchTab>('json');
  const [jsonInput, setJsonInput] = useState('');
  const [jsonValidation, setJsonValidation] = useState<QuizJsonValidationResult | null>(null);
  const [shortcodeOutput, setShortcodeOutput] = useState('');
  const [error, setError] = useState('');
  const [copyToast, setCopyToast] = useState<string | null>(null);

  const [category, setCategory] = useState<Lop12Category>('all');
  const [toolQuery, setToolQuery] = useState('');

  const jsonTextareaRef = useRef<HTMLTextAreaElement>(null);
  const workbenchRef = useRef<HTMLElement>(null);

  const triggerCopyToast = (msg: string) => {
    setCopyToast(msg);
    setTimeout(() => setCopyToast(null), 3000);
  };

  const parseJson = (json: string): ToolQuizJson => {
    try {
      if (!json.trim()) throw new Error('Vui lòng nhập JSON.');
      return JSON.parse(json) as ToolQuizJson;
    } catch (err: unknown) {
      throw new Error(`Lỗi cú pháp JSON: ${err instanceof Error ? err.message : String(err)}`, {
        cause: err,
      });
    }
  };

  const handleValidateJson = () => {
    if (!jsonInput.trim()) {
      setJsonValidation({
        isValid: false,
        type: 'error',
        message: 'Vui lòng nhập hoặc dán nội dung JSON để kiểm tra.',
      });
      return;
    }

    const val = validateJsonContent(jsonInput);
    if (val.start !== undefined && jsonTextareaRef.current) {
      jsonTextareaRef.current.focus();
      jsonTextareaRef.current.setSelectionRange(val.start, val.end ?? val.start + 10);
      const linesBefore = jsonInput.slice(0, val.start).split('\n').length;
      jsonTextareaRef.current.scrollTop = Math.max(0, (linesBefore - 4) * 20);
    }

    setJsonValidation(val);
  };

  const convertJsonToShortcode = () => {
    try {
      const data = parseJson(jsonInput);
      setShortcodeOutput(generateQuizShortcode(data));
      setError('');
      setActiveTab('shortcode');
    } catch (err: unknown) {
      setError(`Lỗi: ${err instanceof Error ? err.message : String(err)}`);
      handleValidateJson();
    }
  };

  const convertShortcodeToJson = () => {
    try {
      const data = parseQuizShortcode(shortcodeOutput);
      setJsonInput(JSON.stringify(data, null, 2));
      setError('');
      setActiveTab('json');
    } catch (err: unknown) {
      setError(`Lỗi: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const openWorkbenchTab = (tab: ToolWorkbenchTab) => {
    setActiveTab(tab);
    setError('');
    workbenchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const filteredTools = useMemo(() => {
    const q = toolQuery.trim().toLocaleLowerCase('vi');
    return LOP12_TOOLS.filter((tool) => {
      if (category !== 'all' && tool.category !== category) return false;
      if (!q) return true;
      return (
        tool.name.toLocaleLowerCase('vi').includes(q) ||
        tool.description.toLocaleLowerCase('vi').includes(q) ||
        tool.tags.some((t) => t.toLocaleLowerCase('vi').includes(q))
      );
    });
  }, [category, toolQuery]);

  return (
    <div className="cong-cu-hub flex flex-col gap-8">
      {/* BLOCK A: Bộ công cụ Chuyển đổi & Soạn thảo trực tiếp (từ quizbank16/cong-cu) */}
      <section
        ref={workbenchRef}
        id="bo-chuyen-doi"
        className="panel overflow-hidden scroll-mt-20"
        aria-labelledby="workbench-title"
      >
        <div className="panel-bar">
          <div>
            <h2
              id="workbench-title"
              className="m-0 text-base font-bold text-white sm:text-lg"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              🧰 Bộ công cụ Chuyển đổi &amp; Soạn thảo Toán học
            </h2>
          </div>
          <span className="badge">Chạy trực tiếp trên trình duyệt</span>
        </div>

        <div className="p-4 sm:p-6 bg-slate-50/70">
          <p className="text-sm text-ink-2 mb-4">
            Chuyển đổi qua lại giữa <strong>LaTeX Ex_TeX</strong>, <strong>TikZ → SVG</strong>,{' '}
            <strong>JSON Quiz Bank</strong>, <strong>WordPress Shortcode</strong> và{' '}
            <strong>trình soạn thảo HTML đề Toán</strong> hỗ trợ MathJax.
          </p>

          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 mb-5 rounded-r shadow-sm">
              <div className="flex items-center gap-2">
                <span className="text-xl">⚠️</span>
                <div>
                  <p className="font-bold m-0">Có lỗi xảy ra</p>
                  <p className="text-sm m-0">{error}</p>
                </div>
              </div>
            </div>
          )}

          <div
            className="flex flex-wrap gap-2 mb-6 border-b border-slate-200 pb-4"
            role="tablist"
            aria-label="Công cụ chuyển đổi"
          >
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  setError('');
                }}
                className={`px-4 py-2 rounded-lg font-semibold text-sm flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === tab.key ? tab.active : tab.inactive
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {activeTab === 'json' && (
            <div className="bg-white rounded-xl shadow-lg border-t-4 border-amber-500 overflow-hidden">
              <div className="bg-gradient-to-r from-amber-50 to-white px-6 py-4 border-b border-amber-100 flex flex-wrap justify-between items-center gap-3">
                <div className="flex items-center gap-3">
                  <span className="p-2 bg-amber-100 rounded-lg text-2xl">📦</span>
                  <div>
                    <h3
                      className="text-lg font-bold text-amber-800 m-0"
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      JSON Quiz Bank &amp; Validator
                    </h3>
                    <p className="text-xs text-amber-600 m-0">
                      Kiểm tra cú pháp JSON, thống kê MCQ/MSQ/SA/TL và chuyển sang Shortcode
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setJsonInput('');
                      setJsonValidation(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-100 hover:bg-amber-200 rounded-md border border-amber-200 transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                  <CopyButton
                    text={jsonInput}
                    color="amber"
                    label="Copy JSON"
                    onCopied={triggerCopyToast}
                  />
                </div>
              </div>

              <div className="p-6 bg-amber-50/30">
                <textarea
                  ref={jsonTextareaRef}
                  className={`w-full h-64 p-4 border rounded-xl font-mono text-sm outline-none resize-y shadow-inner transition-all ${
                    jsonValidation?.type === 'error'
                      ? 'border-red-400 ring-2 ring-red-300 bg-red-50/20 text-slate-900'
                      : jsonValidation?.type === 'warning'
                        ? 'border-amber-400 ring-2 ring-amber-300 bg-amber-50/20 text-slate-900'
                        : jsonValidation?.type === 'success'
                          ? 'border-emerald-400 ring-2 ring-emerald-300 bg-emerald-50/20 text-slate-900'
                          : 'border-amber-200 bg-white text-slate-700 focus:ring-2 focus:ring-amber-500 focus:border-amber-500'
                  }`}
                  value={jsonInput}
                  onChange={(e) => {
                    setJsonInput(e.target.value);
                    if (jsonValidation) setJsonValidation(null);
                  }}
                  placeholder='{ "title": "...", "questions": [...] }'
                />

                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={handleValidateJson}
                    disabled={!jsonInput.trim()}
                    className="flex-1 min-w-[160px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 px-4 rounded-lg shadow transition-colors flex justify-center items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <span>🔍 Kiểm tra JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={convertJsonToShortcode}
                    disabled={!jsonInput.trim()}
                    className="flex-1 min-w-[150px] bg-fuchsia-600 hover:bg-fuchsia-700 text-white font-semibold py-2.5 px-4 rounded-lg shadow transition-colors flex justify-center items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <span>JSON ➜ Shortcode</span>
                  </button>
                </div>

                {jsonValidation && (
                  <div
                    className={`mt-4 p-4 rounded-xl border transition-all ${
                      jsonValidation.type === 'error'
                        ? 'bg-red-50 border-red-300 text-red-900 shadow-sm'
                        : jsonValidation.type === 'warning'
                          ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-sm'
                          : 'bg-emerald-50 border-emerald-300 text-emerald-900 shadow-sm'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2 font-bold text-base">
                        <span>
                          {jsonValidation.type === 'error'
                            ? '❌'
                            : jsonValidation.type === 'warning'
                              ? '⚠️'
                              : '✅'}
                        </span>
                        <span>{jsonValidation.message}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setJsonValidation(null)}
                        className="text-gray-400 hover:text-gray-600 text-sm p-1 cursor-pointer"
                        title="Đóng thông báo"
                      >
                        ✕
                      </button>
                    </div>

                    {jsonValidation.start !== undefined && jsonValidation.type !== 'success' && (
                      <div className="mt-2.5 px-3 py-2 bg-white/95 rounded-lg border border-amber-300 text-xs font-medium text-amber-900 flex items-center gap-2 shadow-xs">
                        <span className="text-sm">👉</span>
                        <span>
                          <strong>Đã tự động cuộn và bôi đen vị trí lỗi</strong> trong khung JSON
                          bên trên để bạn sửa ngay.
                        </span>
                      </div>
                    )}

                    {jsonValidation.stats && (
                      <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                        <span className="px-2.5 py-1 bg-white/90 rounded-full border border-gray-200 text-gray-800 shadow-xs">
                          Tổng: {jsonValidation.stats.total} câu
                        </span>
                        <span className="px-2.5 py-1 bg-blue-100 text-blue-800 rounded-full border border-blue-200">
                          Trắc nghiệm: {jsonValidation.stats.mcq}
                        </span>
                        <span className="px-2.5 py-1 bg-purple-100 text-purple-800 rounded-full border border-purple-200">
                          Đúng/Sai: {jsonValidation.stats.msq}
                        </span>
                        <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 rounded-full border border-indigo-200">
                          Điền ngắn: {jsonValidation.stats.sa}
                        </span>
                        <span className="px-2.5 py-1 bg-teal-100 text-teal-800 rounded-full border border-teal-200">
                          Tự luận: {jsonValidation.stats.tl}
                        </span>
                      </div>
                    )}

                    {jsonValidation.errorLine !== undefined && (
                      <div className="mt-2.5 text-sm font-medium text-red-700">
                        📍 Vị trí lỗi: <strong>Dòng {jsonValidation.errorLine}</strong>
                        {jsonValidation.errorColumn !== undefined && (
                          <span>
                            , <strong>Cột {jsonValidation.errorColumn}</strong>
                          </span>
                        )}
                      </div>
                    )}

                    {jsonValidation.errorSnippet && (
                      <pre className="mt-2 p-3 bg-red-100/80 border border-red-200 rounded-lg font-mono text-xs text-red-950 overflow-x-auto whitespace-pre">
                        {jsonValidation.errorSnippet}
                      </pre>
                    )}

                    {jsonValidation.suggestion && (
                      <div className="mt-2.5 p-3 bg-white/95 border border-red-200 rounded-lg text-xs leading-relaxed text-red-800 font-medium">
                        {jsonValidation.suggestion}
                      </div>
                    )}

                    {jsonValidation.details && jsonValidation.details.length > 0 && (
                      <div className="mt-2.5 bg-white/90 border border-amber-200 rounded-lg p-3 max-h-48 overflow-y-auto">
                        <div className="font-semibold text-xs mb-1">
                          Chi tiết ({jsonValidation.details.length}):
                        </div>
                        <ul className="list-disc pl-5 text-xs space-y-1">
                          {jsonValidation.details.map((d, i) => (
                            <li key={i}>{d}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'shortcode' && (
            <div className="bg-white rounded-xl shadow-lg border-t-4 border-fuchsia-500 overflow-hidden">
              <div className="bg-gradient-to-r from-fuchsia-50 to-white px-6 py-4 border-b border-fuchsia-100 flex flex-wrap justify-between items-center gap-3">
                <div className="flex items-center gap-3">
                  <span className="p-2 bg-fuchsia-100 rounded-lg text-2xl">🧩</span>
                  <div>
                    <h3
                      className="text-lg font-bold text-fuchsia-800 m-0"
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      WordPress Shortcode
                    </h3>
                    <p className="text-xs text-fuchsia-600 m-0">
                      Chuyển đổi qua lại giữa Shortcode bài thi WordPress và JSON
                    </p>
                  </div>
                </div>
                <CopyButton
                  text={shortcodeOutput}
                  color="fuchsia"
                  label="Copy Shortcode"
                  onCopied={triggerCopyToast}
                />
              </div>

              <div className="p-6 bg-fuchsia-50/30">
                <div className="mb-3 px-3.5 py-2.5 bg-fuchsia-50/90 border border-fuchsia-200 rounded-lg text-xs text-fuchsia-900 flex items-start gap-2.5 shadow-xs">
                  <span className="text-base leading-none mt-0.5">💡</span>
                  <div className="leading-relaxed">
                    <strong>Định dạng tối ưu WordPress:</strong> Giữ nguyên các thẻ hình ảnh{' '}
                    <code>&lt;img ... /&gt;</code> và bảng <code>&lt;table&gt;</code>; công thức
                    LaTeX tự động giữ <strong>2 dấu gạch chéo</strong> (<code>\\frac12</code>,{' '}
                    <code>\\sqrt</code>...); các ký tự đặc biệt ngoài thẻ được mã hóa HTML an toàn.
                  </div>
                </div>
                <textarea
                  className="w-full h-56 p-4 border border-fuchsia-200 rounded-xl font-mono text-sm focus:ring-2 focus:ring-fuchsia-500 focus:border-fuchsia-500 outline-none resize-y bg-white text-slate-700 shadow-inner"
                  value={shortcodeOutput}
                  onChange={(e) => setShortcodeOutput(e.target.value)}
                  placeholder="[quiz_set]..."
                />
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={convertShortcodeToJson}
                    disabled={!shortcodeOutput.trim()}
                    className="flex-1 min-w-[160px] bg-white border border-fuchsia-300 text-fuchsia-700 hover:bg-fuchsia-50 font-semibold py-2 px-4 rounded-lg shadow-sm transition-colors flex justify-center items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <span>Shortcode ➜ JSON</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tikz' && <TikzConverter />}
          {activeTab === 'ex_tex' && <ExTexConverter />}
          {activeTab === 'html' && <HtmlExamEditor />}
        </div>
      </section>

      {/* BLOCK B: Hệ sinh thái 10 Công cụ Toán học từ tool.lop12.com */}
      <section id="kho-tool-lop12" className="panel overflow-hidden scroll-mt-20">
        <div className="panel-bar-soft flex flex-wrap items-center justify-between gap-2">
          <h2
            className="m-0 text-base font-extrabold text-ink sm:text-lg"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            🚀 Bộ công cụ Toán học từ tool.lop12.com
          </h2>
          <a
            className="text-xs font-bold text-brand hover:underline"
            href="https://tool.lop12.com/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Mở trang chủ tool.lop12.com ↗
          </a>
        </div>

        <div className="p-4 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-5">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo nhóm công cụ">
              {LOP12_TOOL_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={category === cat.id}
                  onClick={() => setCategory(cat.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                    category === cat.id
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-emerald-50'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 bg-white border border-slate-300 rounded-lg px-3 py-1.5 text-sm sm:w-64">
              <span className="text-slate-400" aria-hidden="true">
                🔎
              </span>
              <input
                type="search"
                value={toolQuery}
                onChange={(e) => setToolQuery(e.target.value)}
                placeholder="Tìm Casio, trộn đề, PDF..."
                aria-label="Tìm công cụ từ tool.lop12.com"
                className="w-full bg-transparent outline-none text-sm text-ink"
              />
            </label>
          </div>

          {filteredTools.length === 0 ? (
            <p className="text-sm text-muted py-6 text-center">
              Không tìm thấy công cụ phù hợp với từ khóa “{toolQuery}”.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredTools.map((tool) => (
                <article
                  key={tool.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs hover:border-emerald-400 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        <span aria-hidden="true">{tool.icon}</span>
                        <span>{tool.badge}</span>
                      </span>
                      <span className="text-[11px] font-medium text-slate-500">
                        {tool.categoryLabel}
                      </span>
                    </div>

                    <h3
                      className="text-base font-bold text-ink mb-1.5 leading-snug"
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      {tool.name}
                    </h3>
                    <p className="text-xs text-ink-2 leading-relaxed mb-3">{tool.description}</p>
                  </div>

                  <div>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {tool.tags.map((tag) => (
                        <span key={tag} className="badge">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <a
                        href={tool.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors text-center"
                      >
                        Mở trên tool.lop12.com ↗
                      </a>
                      {tool.localTab && (
                        <button
                          type="button"
                          onClick={() => openWorkbenchTab(tool.localTab!)}
                          className="inline-flex items-center justify-center px-3 py-2 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Dùng ngay tại đây
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {copyToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900/95 text-white text-xs font-semibold rounded-xl shadow-2xl backdrop-blur border border-slate-700/60">
          <span className="text-emerald-400 text-base">✅</span>
          <span>{copyToast}</span>
        </div>
      )}
    </div>
  );
}
