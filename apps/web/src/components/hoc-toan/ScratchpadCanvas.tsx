import { useEffect, useRef, useState } from 'react';

const INK_COLORS = [
  { id: 'dark', label: 'Mực đen', value: '#1e293b' },
  { id: 'blue', label: 'Mực xanh', value: '#0284c7' },
  { id: 'red', label: 'Mực đỏ', value: '#dc2626' },
] as const;

export default function ScratchpadCanvas() {
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState<string>(INK_COLORS[0].value);
  const [eraser, setEraser] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, [open]);

  const getPoint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    lastPointRef.current = getPoint(event);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    const next = getPoint(event);
    const prev = lastPointRef.current ?? next;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(next.x, next.y);
    ctx.strokeStyle = eraser ? '#ffffff' : color;
    ctx.lineWidth = eraser ? 16 : 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    lastPointRef.current = next;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  return (
    <div className="learn-scratchpad">
      <button
        type="button"
        className="learn-scratchpad-toggle"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        ✏️ Bảng nháp tay {open ? '(Thu gọn)' : ''}
      </button>
      {open && (
        <div className="learn-scratchpad-box">
          <div className="learn-scratchpad-toolbar" role="toolbar" aria-label="Công cụ bảng nháp">
            {INK_COLORS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={!eraser && color === item.value ? 'active' : ''}
                onClick={() => {
                  setColor(item.value);
                  setEraser(false);
                }}
                aria-label={item.label}
              >
                <span className="scratchpad-dot" style={{ background: item.value }} />
                {item.label}
              </button>
            ))}
            <button
              type="button"
              className={eraser ? 'active' : ''}
              onClick={() => setEraser((prev) => !prev)}
            >
              🧽 Tẩy
            </button>
            <button type="button" onClick={clearCanvas}>
              🗑️ Xóa sạch
            </button>
          </div>
          <canvas
            ref={canvasRef}
            width={560}
            height={220}
            className="learn-scratchpad-canvas"
            aria-label="Vùng vẽ nháp đặt tính"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />
        </div>
      )}
    </div>
  );
}
