import React, { useEffect, useRef, useState } from 'react';
import { normalizeInlineLimitOperators } from '../../../lib/katexHelpers';

interface KatexSpanProps {
  math: string;
  display?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export default function KatexSpan({ math, display = false, className = '', style }: KatexSpanProps) {
  const [renderedHtml, setRenderedHtml] = useState<string>('');
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let active = true;
    let attempts = 0;

    const render = () => {
      if (!active) return;
      const w = typeof window !== 'undefined' ? (window as any) : null;
      if (w && w.katex && typeof w.katex.renderToString === 'function') {
        try {
          const html = w.katex.renderToString(normalizeInlineLimitOperators(math, display), {
            displayMode: display,
            throwOnError: false,
          });
          if (active) setRenderedHtml(html);
          return;
        } catch (e) {
          console.error('KaTeX render error:', e);
        }
      }

      if (attempts < 20) {
        attempts++;
        setTimeout(render, 100);
      }
    };

    render();

    return () => {
      active = false;
    };
  }, [math, display]);

  if (renderedHtml) {
    return (
      <span
        ref={spanRef}
        className={className}
        style={style}
        dangerouslySetInnerHTML={{ __html: renderedHtml }}
      />
    );
  }

  // Fallback khi chưa render
  return (
    <span ref={spanRef} className={className} style={style}>
      {math}
    </span>
  );
}
