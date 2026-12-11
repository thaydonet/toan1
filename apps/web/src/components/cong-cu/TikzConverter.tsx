import { useEffect, useRef, useState } from 'react';
import { renderTikzToSvg, uploadSvgToCloudinary } from '../../lib/cong-cu/latexParser';

const EXAMPLE = String.raw`\begin{tikzpicture}
  \draw[->] (-1,0) -- (4,0) node[right] {$x$};
  \draw[->] (0,-1) -- (0,3) node[above] {$y$};
  \draw[blue,thick] (0,0) -- (3,2) -- (3,0) -- cycle;
  \node[below left] at (0,0) {$O$};
\end{tikzpicture}`;

const HISTORY_KEY = 'toan1_tikz_render_history_v1';
const HISTORY_LIMIT = 10;

type RenderedImage = {
  id: string;
  svg: string;
  url: string;
  savedUrl?: string;
};

export default function TikzConverter() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [svg, setSvg] = useState('');
  const [preview, setPreview] = useState('');
  const [url, setUrl] = useState('');
  const [history, setHistory] = useState<RenderedImage[]>([]);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [zoom, setZoom] = useState(100);
  const request = useRef(0);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]') as RenderedImage[];
      if (Array.isArray(saved)) setHistory(saved.slice(0, HISTORY_LIMIT));
    } catch {
      localStorage.removeItem(HISTORY_KEY);
    }
  }, []);

  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  useEffect(() => {
    if (!svg) {
      setPreview('');
      return;
    }
    const objectUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [svg]);

  const convert = async () => {
    if (busy || !code.trim()) return;
    const current = ++request.current;
    setBusy(true);
    setError('');
    setSvg('');
    setUrl('');
    setCopied(false);
    setZoom(100);
    try {
      const result = await renderTikzToSvg(code.trim());
      if (current !== request.current) return;
      const renderedSvg = result.svg ?? '';
      setSvg(renderedSvg);
      setUrl('');
      if (renderedSvg) {
        const image: RenderedImage = {
          id: `${Date.now()}`,
          svg: renderedSvg,
          url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(renderedSvg)}`,
        };
        setHistory((currentHistory) => {
          const next = [image, ...currentHistory].slice(0, HISTORY_LIMIT);
          localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
          return next;
        });
      }
      setError(result.error ?? '');
    } catch (err: unknown) {
      if (current === request.current) {
        setError(
          err instanceof Error ? err.message : 'Không thể chuyển đổi TikZ. Vui lòng thử lại.',
        );
      }
    } finally {
      if (current === request.current) setBusy(false);
    }
  };

  const saveToCloudinary = async () => {
    if (!svg || busy) return;
    setBusy(true);
    setError('');
    const savedUrl = await uploadSvgToCloudinary(svg, `tikz-${Date.now()}`);
    if (!savedUrl) {
      setError('Không thể lưu ảnh lên Cloudinary. Vui lòng thử lại.');
    } else {
      setUrl(savedUrl);
      setHistory((currentHistory) => {
        const next = currentHistory.map((image, index) =>
          index === 0 ? { ...image, savedUrl } : image,
        );
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
        return next;
      });
    }
    setBusy(false);
  };

  const copyUrl = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      setError('Không thể sao chép tự động. Bạn có thể chọn và sao chép link ảnh bên dưới.');
    }
  };

  return (
    <section className="bg-white rounded-xl shadow-lg border-t-4 border-blue-600 overflow-hidden">
      <div className="bg-gradient-to-r from-blue-50 to-white px-6 py-4 border-b border-blue-100">
        <h2 className="text-xl font-bold text-blue-800">TikZ → SVG</h2>
        <p className="text-sm text-blue-700 mt-2">
          <strong>Biên dịch TeX Engine siêu tốc:</strong> Hình TikZ được render tự động qua{' '}
          <strong>Kroki TeX Engine</strong> (hỗ trợ <code>tkz-tab</code>, <code>tkz-euclide</code>,{' '}
          <code>pgfplots</code>) thành ảnh SVG (.svg), giữ nét khi phóng to, rồi upload lên
          Cloudinary.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6">
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <label htmlFor="tikz-code" className="font-semibold text-slate-800">
              Code TikZ
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setCode(EXAMPLE);
                setError('');
              }}
              className="text-sm text-blue-700 hover:underline disabled:opacity-50 cursor-pointer"
            >
              Dùng ví dụ
            </button>
          </div>
          <textarea
            id="tikz-code"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setCopied(false);
            }}
            disabled={busy}
            spellCheck={false}
            placeholder={EXAMPLE}
            className="w-full h-96 p-4 border border-blue-200 rounded-xl font-mono text-sm bg-white text-slate-800 focus:ring-2 focus:ring-blue-500 outline-none resize-y disabled:opacity-60"
          />
          <p className="text-xs text-slate-500 mt-2">
            Dán khối \begin{'{tikzpicture}'}…\end{'{tikzpicture}'} hoặc tài liệu TeX hoàn chỉnh.
            Nhấn Convert để biên dịch.
          </p>
          <button
            type="button"
            onClick={convert}
            disabled={busy || !code.trim()}
            className="mt-4 w-full px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {busy ? 'Đang xử lý…' : 'Render SVG'}
          </button>
        </div>

        <div aria-busy={busy}>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="font-semibold text-slate-800">Hình đã render</h3>
            {preview && (
              <a
                href={preview}
                download="tikz.svg"
                className="text-sm text-blue-700 hover:underline"
              >
                Tải SVG
              </a>
            )}
          </div>
          <div className="h-96 overflow-auto border border-slate-200 rounded-xl bg-white p-4">
            {preview ? (
              <img
                src={preview}
                alt="Hình TikZ đã biên dịch"
                style={{ width: `${zoom}%`, maxWidth: 'none' }}
              />
            ) : (
              <div
                role="status"
                className="h-full flex items-center justify-center text-center text-sm text-slate-500"
              >
                {busy
                  ? 'Đang xử lý qua Kroki TeX Engine…'
                  : 'Ảnh SVG sẽ hiển thị ở đây sau khi Convert.'}
              </div>
            )}
          </div>
          {preview && (
            <label className="flex items-center gap-3 mt-3 text-sm text-slate-600">
              Phóng to {zoom}%
              <input
                aria-label="Phóng to ảnh SVG"
                type="range"
                min="50"
                max="300"
                step="25"
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="flex-1"
              />
            </label>
          )}
          {preview && !url && (
            <button
              type="button"
              onClick={saveToCloudinary}
              disabled={busy}
              className="mt-3 w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
            >
              ☁️ Lưu ảnh vào Cloudinary
            </button>
          )}
          {url && (
            <div className="mt-4">
              <label htmlFor="tikz-url" className="text-sm font-semibold text-emerald-700">
                Đã upload lên Cloudinary
              </label>
              <div className="flex gap-2 mt-2">
                <input
                  id="tikz-url"
                  readOnly
                  value={url}
                  onFocus={(e) => e.target.select()}
                  className="min-w-0 flex-1 rounded-lg border border-slate-200 p-2 text-xs bg-white"
                />
                <button
                  type="button"
                  onClick={copyUrl}
                  className="px-3 py-2 rounded-lg bg-blue-50 text-blue-700 text-sm cursor-pointer"
                >
                  {copied ? 'Đã copy!' : 'Copy link'}
                </button>
              </div>
              <div className="border-t border-slate-200 bg-slate-50 p-6">
                <h3 className="mb-4 text-base font-semibold text-slate-800">
                  10 hình ảnh đã render gần nhất
                </h3>
                {history.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    Các hình ảnh sau khi render sẽ được lưu lại tại đây.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    {history.map((image) => (
                      <a
                        key={image.id}
                        href={image.savedUrl ?? image.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-slate-200 bg-white p-2 hover:border-blue-400"
                      >
                        <img
                          src={image.savedUrl ?? image.url}
                          alt="Hình TikZ đã render"
                          className="h-28 w-full object-contain"
                        />
                        <span className="mt-1 block text-center text-xs text-slate-500">
                          {image.savedUrl ? 'Đã lưu Cloudinary' : 'Chưa lưu Cloudinary'}
                        </span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="mt-4 p-3 rounded-lg border border-red-200 bg-red-50 text-red-700 text-sm break-words"
            >
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
