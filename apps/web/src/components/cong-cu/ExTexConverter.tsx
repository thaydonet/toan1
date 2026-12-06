import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import sampleTex from '../../data/cong-cu/DE3.tex?raw';
import sampleJson from '../../data/cong-cu/quiz-bank-de3.json?raw';
import { jsonToExTex, texToExJson, withReferenceTikz } from '../../lib/cong-cu/exTexConverter';
import { downloadBlob } from '../../lib/cong-cu/textHelpers';

export default function ExTexConverter() {
  const [json, setJson] = useState('');
  const [tex, setTex] = useState('');
  const [title, setTitle] = useState('Toán 12');
  const [renderImages, setRenderImages] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [warnings, setWarnings] = useState<string[]>([]);
  const generation = useRef(0);

  useEffect(
    () => () => {
      generation.current += 1;
    },
    [],
  );

  const run = async (action: (current: number) => Promise<void>) => {
    if (busy) return;
    const current = ++generation.current;
    setBusy(true);
    setError('');
    setMessage('');
    setWarnings([]);
    try {
      await action(current);
    } catch (err: unknown) {
      if (current === generation.current) {
        setError(err instanceof Error ? err.message : 'Không thể chuyển đổi.');
      }
    } finally {
      if (current === generation.current) setBusy(false);
    }
  };

  const loadSample = () =>
    run(async (current) => {
      const quiz = await withReferenceTikz(sampleJson, sampleTex);
      if (current !== generation.current) return;
      setJson(JSON.stringify(quiz, null, 2));
      setTex(sampleTex);
      setTitle(quiz.title);
      setMessage(`Đã nạp mẫu DE3: ${quiz.questions.length} câu, kèm mã TikZ gốc từ DE3.tex.`);
    });

  const convertToTex = () =>
    run(async (current) => {
      const result = jsonToExTex(json);
      if (current !== generation.current) return;
      setTex(result.tex);
      setTitle(result.title);
      setWarnings(result.warnings);
      setMessage('Đã chuyển JSON sang LaTeX Ex_TeX.');
    });

  const convertToJson = () =>
    run(async (current) => {
      const result = await texToExJson(tex, title, renderImages, (msg) => {
        if (current === generation.current) setMessage(msg);
      });
      if (current !== generation.current) return;
      setJson(JSON.stringify(result.quiz, null, 2));
      setWarnings(result.warnings);
      setMessage(
        `Đã chuyển ${result.quiz.questions.length} câu sang JSON.${
          !renderImages && result.quiz.ex_tex
            ? ' Mã TikZ được lưu trong ex_tex; ảnh chưa được render.'
            : ''
        }`,
      );
    });

  const upload = (event: ChangeEvent<HTMLInputElement>, kind: 'json' | 'tex') => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    void run(async (current) => {
      const text = await file.text();
      if (current !== generation.current) return;
      if (kind === 'json') setJson(text);
      else setTex(text);
      setMessage(`Đã đọc ${file.name}.`);
    });
  };

  const download = (content: string, extension: 'json' | 'tex') => {
    const blob = new Blob([content], {
      type: extension === 'json' ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8',
    });
    downloadBlob(blob, `ex-tex.${extension}`);
  };

  const copy = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setMessage('Đã sao chép vào clipboard.');
    } catch {
      setError('Không thể sao chép tự động. Vui lòng chọn nội dung trong ô để sao chép.');
    }
  };

  const buttonClass =
    'px-3 py-2 rounded-lg border text-xs font-semibold text-indigo-700 border-indigo-200 bg-white hover:bg-indigo-50 disabled:opacity-50 cursor-pointer';

  return (
    <section
      className="bg-white rounded-xl shadow-lg border-t-4 border-indigo-600 overflow-hidden"
      aria-busy={busy}
    >
      <div className="bg-gradient-to-r from-indigo-50 to-white px-6 py-4 border-b border-indigo-100">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-indigo-800">Ex_TeX — JSON ↔ LaTeX</h2>
            <p className="text-sm text-indigo-700 mt-1">
              Hỗ trợ \choice, \choiceTF, \shortans, \loigiai, bảng và hình TikZ theo mẫu DE3.
            </p>
          </div>
          <button type="button" disabled={busy} onClick={loadSample} className={buttonClass}>
            Nạp mẫu DE3 (.tex + .json)
          </button>
        </div>
      </div>

      <div className="px-6 pt-5 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
          Tiêu đề JSON
          <input
            value={title}
            disabled={busy}
            onChange={(e) => setTitle(e.target.value)}
            className="border border-indigo-200 rounded-lg p-2 min-w-0 bg-white"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={renderImages}
            disabled={busy}
            onChange={(e) => setRenderImages(e.target.checked)}
          />
          Render TikZ qua Kroki và upload Cloudinary khi TeX → JSON
        </label>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6">
        {(['json', 'tex'] as const).map((kind) => {
          const content = kind === 'json' ? json : tex;
          return (
            <div key={kind}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <label htmlFor={`ex-tex-${kind}`} className="font-semibold text-slate-800">
                  {kind === 'json' ? 'JSON' : 'LaTeX Ex_TeX'}
                </label>
                <div className="flex gap-2">
                  <label className={`${buttonClass}`}>
                    Mở .{kind}
                    <input
                      type="file"
                      accept={kind === 'json' ? '.json,application/json' : '.tex,text/plain'}
                      disabled={busy}
                      onChange={(e) => upload(e, kind)}
                      className="sr-only"
                      aria-label={`Mở file ${kind}`}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={busy || !content.trim()}
                    onClick={() => copy(content)}
                    className={buttonClass}
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    disabled={busy || !content.trim()}
                    onClick={() => download(content, kind)}
                    className={buttonClass}
                  >
                    Tải .{kind}
                  </button>
                </div>
              </div>
              <textarea
                id={`ex-tex-${kind}`}
                value={content}
                disabled={busy}
                spellCheck={false}
                onChange={(e) => {
                  if (kind === 'json') setJson(e.target.value);
                  else setTex(e.target.value);
                  setError('');
                  setMessage('');
                  setWarnings([]);
                }}
                placeholder={
                  kind === 'json'
                    ? '{ "title": "Toán 12", "questions": [...] }'
                    : String.raw`\begin{ex}
Nội dung câu hỏi
\choice
{\True Đáp án A}{Đáp án B}{Đáp án C}{Đáp án D}
\loigiai{Lời giải}
\end{ex}`
                }
                className="w-full h-[420px] p-4 rounded-xl border border-indigo-200 font-mono text-sm bg-white text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none resize-y disabled:opacity-60"
              />
              <button
                type="button"
                disabled={busy || !content.trim()}
                onClick={kind === 'json' ? convertToTex : convertToJson}
                className="mt-3 w-full px-4 py-3 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {busy ? 'Đang xử lý…' : kind === 'json' ? 'JSON → LaTeX' : 'LaTeX → JSON'}
              </button>
            </div>
          );
        })}
      </div>

      <div className="px-6 pb-6 space-y-3">
        {message && (
          <p
            role="status"
            className="text-sm text-indigo-800 bg-indigo-50 border border-indigo-200 p-3 rounded-lg"
          >
            {message}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="text-sm text-red-700 bg-red-50 border border-red-200 p-3 rounded-lg"
          >
            {error}
          </p>
        )}
        {warnings.length > 0 && (
          <div
            role="status"
            className="text-sm text-amber-900 bg-amber-50 border border-amber-200 p-3 rounded-lg"
          >
            <p className="font-semibold mb-2">Lưu ý khi chuyển đổi</p>
            <ul className="list-disc pl-5 space-y-1">
              {warnings.map((warning, index) => (
                <li key={index} className="break-words">
                  {warning}
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="text-xs text-slate-500 leading-relaxed">
          File .tex xuất ra là các khối câu hỏi dùng trong tài liệu đã nạp gói ex_test và các gói vẽ
          hình. JSON giữ mã TikZ trong trường ex_tex để xuất ngược; nếu ảnh chỉ có URL, cần tải ảnh
          về theo đường dẫn ghi trong file .tex. Dùng “Nạp mẫu DE3” để khôi phục TikZ từ cặp file
          mẫu.
        </p>
      </div>
    </section>
  );
}
