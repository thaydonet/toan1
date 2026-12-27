import React, { useEffect, useRef, useState } from 'react';
import JXG from 'jsxgraph';
import KatexSpan from './KatexSpan';
import { degToPiFractionLatex } from '../../../lib/hoc-toan/thpt/trigHelpers';

const PRESET_ANGLES = [
  { deg: 0, label: '0°' },
  { deg: 30, label: '30°' },
  { deg: 45, label: '45°' },
  { deg: 60, label: '60°' },
  { deg: 90, label: '90°' },
  { deg: 120, label: '120°' },
  { deg: 135, label: '135°' },
  { deg: 150, label: '150°' },
  { deg: 180, label: '180°' },
  { deg: 270, label: '270°' },
  { deg: 360, label: '360°' },
];

export default function TrigCircle() {
  const boardRef = useRef<HTMLDivElement>(null);
  const boardInstanceRef = useRef<any>(null);
  const pointMRef = useRef<any>(null);

  // States để hiển thị
  const [angleDeg, setAngleDeg] = useState<number>(45);
  const [angleRad, setAngleRad] = useState<number>(Math.PI / 4);
  const [radLatex, setRadLatex] = useState<string>('\\frac{\\pi}{4}\\text{ rad}');
  const [sinVal, setSinVal] = useState<number>(Math.sqrt(2) / 2);
  const [cosVal, setCosVal] = useState<number>(Math.sqrt(2) / 2);
  const [tanVal, setTanVal] = useState<number>(1);
  const [cotVal, setCotVal] = useState<number>(1);

  // Xác định góc phần tư
  const getQuadrant = (deg: number) => {
    const normDeg = ((deg % 360) + 360) % 360;
    if (normDeg === 0 || normDeg === 90 || normDeg === 180 || normDeg === 270) return 'Trên trục tọa độ';
    if (normDeg > 0 && normDeg < 90) return 'Góc phần tư I';
    if (normDeg > 90 && normDeg < 180) return 'Góc phần tư II';
    if (normDeg > 180 && normDeg < 270) return 'Góc phần tư III';
    return 'Góc phần tư IV';
  };

  useEffect(() => {
    // Inject jsxgraph CSS nếu chưa có
    if (typeof document !== 'undefined' && !document.getElementById('jsxgraph-css')) {
      const link = document.createElement('link');
      link.id = 'jsxgraph-css';
      link.rel = 'stylesheet';
      link.href = '/jsxgraph.css';
      document.head.appendChild(link);
    }

    if (!boardRef.current) return;

    // Khởi tạo bảng JSXGraph
    const b = JXG.JSXGraph.initBoard(boardRef.current.id, {
      boundingbox: [-1.4, 1.4, 1.4, -1.4],
      axis: true,
      showCopyright: false,
      showNavigation: false,
      keepaspectratio: true,
      defaultAxes: {
        x: {
          name: 'x (cos)',
          withLabel: true,
          label: { position: 'rt', offset: [-15, 15], strokeColor: '#16a34a' }
        },
        y: {
          name: 'y (sin)',
          withLabel: true,
          label: { position: 'rt', offset: [15, -15], strokeColor: '#ea580c' }
        }
      }
    });

    boardInstanceRef.current = b;

    // Gốc O
    const origin = b.create('point', [0, 0], {
      name: 'O',
      fixed: true,
      visible: true,
      size: 2,
      color: '#1e293b',
      label: { offset: [-12, -12] }
    });

    // Đường tròn lượng giác R=1
    const circle = b.create('circle', [origin, 1], {
      strokeColor: '#2563eb',
      strokeWidth: 2.5,
      dash: 0
    });

    // Điểm gốc A(1, 0)
    const pointA = b.create('point', [1, 0], {
      name: 'A(1;0)',
      fixed: true,
      visible: true,
      size: 3,
      color: '#2563eb',
      label: { offset: [5, 12], strokeColor: '#1e40af', fontWeight: 'bold' }
    });

    // Điểm di chuyển M trên đường tròn
    const pointM: any = b.create('glider', [Math.sqrt(2) / 2, Math.sqrt(2) / 2, circle], {
      name: 'M',
      size: 5,
      color: '#dc2626',
      fillColor: '#ef4444',
      label: { offset: [10, 10], strokeColor: '#dc2626', fontWeight: 'bold' }
    });
    pointMRef.current = pointM;

    // Bán kính OM
    b.create('segment', [origin, pointM], {
      strokeColor: '#dc2626',
      strokeWidth: 2.5
    });

    // Cung góc AOM
    b.create('angle', [pointA, origin, pointM], {
      name: 'α',
      radius: 0.28,
      fillColor: '#fee2e2',
      strokeColor: '#dc2626',
      label: { strokeColor: '#dc2626', fontWeight: 'bold' }
    });

    // Hình chiếu của M lên Ox (cos)
    const pointCos = b.create('point', [() => pointM.X(), 0], { name: '', size: 0, visible: false });
    b.create('segment', [pointM, pointCos], { strokeColor: '#16a34a', dash: 2, strokeWidth: 1.5 });
    b.create('segment', [origin, pointCos], { strokeColor: '#16a34a', strokeWidth: 3.5 });

    // Hình chiếu của M lên Oy (sin)
    const pointSin = b.create('point', [0, () => pointM.Y()], { name: '', size: 0, visible: false });
    b.create('segment', [pointM, pointSin], { strokeColor: '#ea580c', dash: 2, strokeWidth: 1.5 });
    b.create('segment', [origin, pointSin], { strokeColor: '#ea580c', strokeWidth: 3.5 });

    // Cập nhật giá trị khi M di chuyển
    const updateValues = () => {
      const x = pointM.X();
      const y = pointM.Y();

      let rad = Math.atan2(y, x);
      if (rad < -1e-6) rad += 2 * Math.PI;
      if (Math.abs(rad) < 1e-6) rad = 0;
      const deg = (rad * 180) / Math.PI;

      setAngleRad(rad);
      setAngleDeg(deg);
      setCosVal(x);
      setSinVal(y);

      const radFormat = degToPiFractionLatex(deg);
      setRadLatex(radFormat.latex);

      if (Math.abs(x) > 0.001) {
        setTanVal(y / x);
      } else {
        setTanVal(NaN);
      }

      if (Math.abs(y) > 0.001) {
        setCotVal(x / y);
      } else {
        setCotVal(NaN);
      }
    };

    pointM.on('drag', updateValues);

    // Tính toán ban đầu
    updateValues();

    return () => {
      if (b) JXG.JSXGraph.freeBoard(b);
    };
  }, []);

  // Nhảy tới góc xác định khi click nút preset
  const moveToDeg = (targetDeg: number) => {
    if (!pointMRef.current || !boardInstanceRef.current) return;
    const rad = (targetDeg * Math.PI) / 180;
    const newX = Math.cos(rad);
    const newY = Math.sin(rad);
    pointMRef.current.moveTo([newX, newY], 300);

    setAngleDeg(targetDeg);
    setAngleRad(rad);
    setCosVal(newX);
    setSinVal(newY);
    const radFormat = degToPiFractionLatex(targetDeg);
    setRadLatex(radFormat.latex);

    if (Math.abs(newX) > 0.001) {
      setTanVal(newY / newX);
    } else {
      setTanVal(NaN);
    }

    if (Math.abs(newY) > 0.001) {
      setCotVal(newX / newY);
    } else {
      setCotVal(NaN);
    }
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '1.25rem',
      background: '#ffffff',
      padding: '1.5rem',
      borderRadius: '12px',
      border: '1px solid #cbd5e1',
      boxShadow: '0 6px 16px rgba(0,0,0,0.06)',
      marginBottom: '2rem'
    }}>
      {/* Header */}
      <div style={{ textAlign: 'center' }}>
        <h3 style={{ margin: 0, color: '#1e3a8a', fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
          <span>🎯</span> Mô hình Đường tròn lượng giác tương tác
        </h3>
        <p style={{ margin: '0.35rem 0 0 0', fontSize: '0.9rem', color: '#64748b' }}>
          Dùng chuột kéo điểm <strong style={{ color: '#dc2626' }}>M</strong> trên đường tròn để quan sát giá trị hình học của <KatexSpan math="\sin\alpha, \cos\alpha, \tan\alpha, \cot\alpha" />.
        </p>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '2rem', justifyContent: 'center', alignItems: 'center' }}>
        {/* Khung vẽ JSXGraph */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
          <div
            id="jsxgraph-trig-circle"
            ref={boardRef}
            style={{
              width: '380px',
              height: '380px',
              maxWidth: '90vw',
              maxHeight: '90vw',
              border: '2px solid #94a3b8',
              borderRadius: '8px',
              background: '#ffffff',
              boxShadow: 'inset 0 0 10px rgba(0,0,0,0.03)'
            }}
          />
          <div style={{ fontSize: '0.8rem', color: '#64748b', display: 'flex', gap: '1rem' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ width: '12px', height: '4px', background: '#16a34a', display: 'inline-block' }}></span>
              Trục <KatexSpan math="\cos" /> (Ox)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <span style={{ width: '12px', height: '4px', background: '#ea580c', display: 'inline-block' }}></span>
              Trục <KatexSpan math="\sin" /> (Oy)
            </span>
          </div>
        </div>

        {/* Bảng giá trị lượng giác & chi tiết */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: '1 1 280px', maxWidth: '380px' }}>
          {/* Card: Góc alpha */}
          <div style={{
            background: '#f8fafc',
            padding: '1rem 1.2rem',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 2px 4px rgba(0,0,0,0.03)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', borderBottom: '1px solid #cbd5e1', paddingBottom: '0.4rem' }}>
              <span style={{ fontWeight: 700, color: '#1e293b', fontSize: '1rem' }}>
                Số đo góc <KatexSpan math="\alpha" />
              </span>
              <span style={{
                background: '#e0e7ff',
                color: '#3730a3',
                fontSize: '0.75rem',
                fontWeight: 600,
                padding: '0.2rem 0.5rem',
                borderRadius: '999px'
              }}>
                {getQuadrant(angleDeg)}
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.25rem 0' }}>
              <span style={{ color: '#475569', fontSize: '0.9rem' }}>Theo Radian:</span>
              <span style={{ color: '#1d4ed8', fontWeight: 700, fontSize: '1.05rem' }}>
                <KatexSpan math={radLatex} />
              </span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.25rem 0' }}>
              <span style={{ color: '#475569', fontSize: '0.9rem' }}>Theo Độ:</span>
              <strong style={{ color: '#0f172a', fontSize: '1.05rem' }}>
                {angleDeg.toFixed(1)}°
              </strong>
            </div>
          </div>

          {/* Card: 4 giá trị lượng giác */}
          <div style={{
            background: '#f0fdf4',
            padding: '1rem 1.2rem',
            borderRadius: '8px',
            border: '1px solid #bbf7d0',
            boxShadow: '0 2px 4px rgba(16, 185, 129, 0.06)'
          }}>
            <h4 style={{ margin: '0 0 0.75rem 0', color: '#14532d', fontSize: '0.95rem', fontWeight: 700, borderBottom: '1px solid #bbf7d0', paddingBottom: '0.4rem' }}>
              📊 4 Giá trị lượng giác của <KatexSpan math="\alpha" />
            </h4>

            {/* cos */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.35rem 0', borderBottom: '1px solid #dcfce7' }}>
              <span style={{ color: '#15803d', fontWeight: 600 }}>
                <KatexSpan math="\cos\alpha" /> (Hoành độ <KatexSpan math="x_M" />):
              </span>
              <strong style={{ color: '#15803d', fontSize: '1.1rem' }}>
                {cosVal.toFixed(3)}
              </strong>
            </div>

            {/* sin */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.35rem 0', borderBottom: '1px solid #dcfce7' }}>
              <span style={{ color: '#c2410c', fontWeight: 600 }}>
                <KatexSpan math="\sin\alpha" /> (Tung độ <KatexSpan math="y_M" />):
              </span>
              <strong style={{ color: '#c2410c', fontSize: '1.1rem' }}>
                {sinVal.toFixed(3)}
              </strong>
            </div>

            {/* tan */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.35rem 0', borderBottom: '1px solid #dcfce7' }}>
              <span style={{ color: '#334155', fontWeight: 600 }}>
                <KatexSpan math="\tan\alpha = \frac{\sin\alpha}{\cos\alpha}" />:
              </span>
              <strong style={{ color: Number.isNaN(tanVal) ? '#dc2626' : '#0f172a', fontSize: '1.05rem' }}>
                {Number.isNaN(tanVal) ? 'Không xác định' : tanVal.toFixed(3)}
              </strong>
            </div>

            {/* cot */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.35rem 0' }}>
              <span style={{ color: '#334155', fontWeight: 600 }}>
                <KatexSpan math="\cot\alpha = \frac{\cos\alpha}{\sin\alpha}" />:
              </span>
              <strong style={{ color: Number.isNaN(cotVal) ? '#dc2626' : '#0f172a', fontSize: '1.05rem' }}>
                {Number.isNaN(cotVal) ? 'Không xác định' : cotVal.toFixed(3)}
              </strong>
            </div>
          </div>

          {/* Tọa độ điểm M */}
          <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '6px', padding: '0.6rem 0.9rem', fontSize: '0.85rem', color: '#991b1b' }}>
            📍 <strong>Tọa độ điểm biểu diễn: </strong>
            <KatexSpan math={`M(${cosVal.toFixed(3)};\\, ${sinVal.toFixed(3)})`} />
          </div>
        </div>
      </div>

      {/* Nút bấm nhanh góc */}
      <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', marginBottom: '0.5rem' }}>
          ⚡ Bấm chọn góc nhanh để xem điểm <strong style={{ color: '#dc2626' }}>M</strong> di chuyển:
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {PRESET_ANGLES.map((item) => (
            <button
              key={item.deg}
              type="button"
              onClick={() => moveToDeg(item.deg)}
              style={{
                background: Math.round(angleDeg) === item.deg ? '#dc2626' : '#f8fafc',
                color: Math.round(angleDeg) === item.deg ? '#ffffff' : '#334155',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                padding: '0.35rem 0.65rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                if (Math.round(angleDeg) !== item.deg) {
                  e.currentTarget.style.background = '#fee2e2';
                  e.currentTarget.style.borderColor = '#fca5a5';
                }
              }}
              onMouseLeave={(e) => {
                if (Math.round(angleDeg) !== item.deg) {
                  e.currentTarget.style.background = '#f8fafc';
                  e.currentTarget.style.borderColor = '#cbd5e1';
                }
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
