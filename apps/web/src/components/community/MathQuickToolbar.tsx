import type { RefObject } from 'react';
import { Eye, Pencil } from 'lucide-react';

interface MathQuickToolbarProps {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (next: string) => void;
  preview: boolean;
  onTogglePreview: () => void;
}

const SNIPPETS: ReadonlyArray<{
  label: string;
  title: string;
  snippet: string;
  cursorBack?: number;
}> = [
  { label: '$x$', title: 'Công thức cùng dòng ($...$)', snippet: '$  $', cursorBack: 2 },
  { label: '$$...$$', title: 'Công thức khối ($$...$$)', snippet: '\n$$\n\n$$\n', cursorBack: 4 },
  { label: 'a/b', title: 'Phân số', snippet: '$\\frac{a}{b}$', cursorBack: 1 },
  { label: '√', title: 'Căn bậc hai', snippet: '$\\sqrt{x}$', cursorBack: 1 },
  { label: 'xⁿ', title: 'Lũy thừa', snippet: '$x^{2}$', cursorBack: 1 },
  {
    label: 'Hệ PT',
    title: 'Hệ phương trình',
    snippet: '\n$$\\begin{cases} x + y = 5 \\\\ x - y = 1 \\end{cases}$$\n',
  },
  {
    label: 'Spoiler',
    title: 'Ẩn đáp án hoặc gợi ý (||...||)',
    snippet: '||nội dung ẩn||',
    cursorBack: 2,
  },
];

export function MathQuickToolbar({
  textareaRef,
  value,
  onChange,
  preview,
  onTogglePreview,
}: MathQuickToolbarProps) {
  const insertSnippet = (snippet: string, cursorBack = 0) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(value + snippet);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + snippet + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = Math.max(0, start + snippet.length - cursorBack);
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <div className="cm-toolbar">
      <div className="cm-toolbar__snippets" role="group" aria-label="Chèn công thức Toán">
        {SNIPPETS.map((item) => (
          <button
            key={item.label}
            type="button"
            className="cm-toolbar__btn"
            title={item.title}
            disabled={preview}
            onClick={() => insertSnippet(item.snippet, item.cursorBack)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className={`cm-toolbar__preview-btn ${preview ? 'is-active' : ''}`}
        onClick={onTogglePreview}
      >
        {preview ? (
          <>
            <Pencil size={13} /> Tiếp tục viết
          </>
        ) : (
          <>
            <Eye size={13} /> Xem trước
          </>
        )}
      </button>
    </div>
  );
}
