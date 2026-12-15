import { useMemo, useRef, useState } from 'react';
import 'katex/dist/katex.min.css';
import {
  LATEX_PRESETS,
  renderLatexPreview,
  type LatexPreset,
  type LatexPreviewMode,
} from '../../lib/cong-cu/latexChecker';

const MODES: ReadonlyArray<{ key: LatexPreviewMode; label: string }> = [
  { key: 'auto', label: 'Tự động' },
  { key: 'inline', label: 'Inline $…$' },
  { key: 'display', label: 'Display $$…$$' },
];

export default function LatexChecker() {
  const [code, setCode] = useState<string>(LATEX_PRESETS[0]?.code ?? '');
  const [mode, setMode] = useState<LatexPreviewMode>('auto');
  const [activePresetId, setActivePresetId] = useState<string>(LATEX_PRESETS[0]?.id ?? '');
  const [copied, setCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const preview = useMemo(() => renderLatexPreview(code, mode), [code, mode]);

  const insertPreset = (preset: LatexPreset) => {
    setCode(preset.code);
    setActivePresetId(preset.id);
    setCopied(false);
    textareaRef.current?.focus();
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="bg-white rounded-xl shadow-lg border-t-4 border-violet-600 overflow-hidden">
      <div className="bg-gradient-to-r from-violet-50 to-white px-6 py-4 border-b border-violet-100">
        <h2 className="text-xl font-bold text-violet-800">∑ Kiểm tra công thức LaTeX</h2>
        <p className="text-sm text-violet-700 mt-2">
          Dán hoặc gõ LaTeX toán ở khung trên, KaTeX render xuống khung dưới để kiểm tra xem công
          thức có hiển thị đúng không. Công thức sai cú pháp sẽ báo lỗi ngay bên dưới phần xem
          trước.
        </p>
      </div>

      <div className="p-6 flex flex-col gap-5">
        <div>
          <span id="latex-presets-label" className="font-semibold text-slate-800">
            Công thức hay dùng trong phổ thông — bấm để đưa vào ô soạn
          </span>
          <div
            role="group"
            aria-labelledby="latex-presets-label"
            className="mt-2 flex flex-wrap gap-2"
          >
            {LATEX_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => insertPreset(preset)}
                aria-pressed={activePresetId === preset.id && code === preset.code}
                className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-sm text-violet-800 hover:border-violet-400 hover:bg-violet-100 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <label htmlFor="latex-code" className="font-semibold text-slate-800">
              Code LaTeX
            </label>
            <div className="flex items-center gap-1" role="group" aria-label="Chế độ render">
              {MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setMode(m.key)}
                  aria-pressed={mode === m.key}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                    mode === m.key
                      ? 'bg-violet-600 text-white'
                      : 'bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <textarea
            ref={textareaRef}
            id="latex-code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setActivePresetId('');
              setCopied(false);
            }}
            spellCheck={false}
            placeholder={String.raw`$y = x^3 - 3x^2 + 1$`}
            className="w-full h-36 p-4 border border-violet-200 rounded-xl font-mono text-sm bg-white text-slate-800 focus:ring-2 focus:ring-violet-500 outline-none resize-y"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setCode('');
                setActivePresetId('');
                setCopied(false);
                textareaRef.current?.focus();
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-sm hover:bg-slate-200 cursor-pointer"
            >
              Xóa
            </button>
            <button
              type="button"
              onClick={() => void copyCode()}
              disabled={!code}
              className="px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 text-sm hover:bg-violet-100 disabled:opacity-50 cursor-pointer"
            >
              {copied ? 'Đã copy!' : 'Copy code LaTeX'}
            </button>
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Chế độ <strong>Tự động</strong>: giữ nguyên các dấu <code>$…$</code>, <code>$$…$$</code>
            , <code>\(…\)</code>, <code>\[…\]</code>; nếu chưa có dấu nào thì toàn bộ nội dung được
            coi là một công thức hiển thị. Văn bản thường lẫn công thức vẫn render kèm nhau.
          </p>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h3 className="font-semibold text-slate-800">Xem trước — KaTeX render</h3>
            {code.trim() &&
              (preview.error ? (
                <span className="badge bg-red-100 text-red-700 border border-red-200">
                  ❌ Có lỗi cú pháp
                </span>
              ) : (
                <span className="badge bg-emerald-100 text-emerald-700 border border-emerald-200">
                  ✅ Hợp lệ ({preview.formulaCount} công thức)
                </span>
              ))}
          </div>
          <div className="min-h-32 overflow-x-auto border border-slate-200 rounded-xl bg-white p-6 whitespace-pre-wrap">
            {code.trim() ? (
              <div dangerouslySetInnerHTML={{ __html: preview.html }} />
            ) : (
              <p className="text-sm text-slate-500 text-center">
                Công thức sẽ hiển thị ở đây sau khi bạn nhập LaTeX ở khung trên.
              </p>
            )}
          </div>
          {preview.error && (
            <p
              role="alert"
              className="mt-3 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm break-words"
            >
              <strong>KaTeX báo lỗi:</strong> {preview.error}
              <span className="block mt-1 text-xs">
                Hãy kiểm tra dấu ngoặc <code>{'{}'}</code>, lệnh như <code>\frac</code>,{' '}
                <code>\sqrt</code> và dấu đóng <code>$$</code>.
              </span>
            </p>
          )}
          <p className="text-xs text-slate-500 mt-2">
            Kiểm tra này xác nhận cú pháp hiển thị đúng theo KaTeX; đúng/sai về nội dung toán học
            vẫn do bạn tự đối chiếu.
          </p>
        </div>
      </div>
    </section>
  );
}
