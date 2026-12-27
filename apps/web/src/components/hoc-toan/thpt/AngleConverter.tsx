import React, { useState, useEffect } from 'react';
import { degToPiFractionLatex, parseRadianInput } from '../../../lib/hoc-toan/thpt/trigHelpers';
import KatexSpan from './KatexSpan';

const COMMON_ANGLES = [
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

export default function AngleConverter() {
  const [degreeStr, setDegreeStr] = useState<string>('60');
  const [radianStr, setRadianStr] = useState<string>('pi/3');

  // Kết quả chi tiết
  const [exactRadLatex, setExactRadLatex] = useState<string>('\\frac{\\pi}{3}\\text{ rad}');
  const [approxRad, setApproxRad] = useState<number>(Math.PI / 3);
  const [degNum, setDegNum] = useState<number>(60);
  const [lastEdited, setLastEdited] = useState<'deg' | 'rad'>('deg');

  // Tính toán khi nhập độ
  const handleDegreeChange = (val: string) => {
    setDegreeStr(val);
    setLastEdited('deg');

    if (val.trim() === '' || isNaN(Number(val))) {
      setRadianStr('');
      setExactRadLatex('');
      return;
    }

    const d = Number(val);
    setDegNum(d);
    const converted = degToPiFractionLatex(d);
    setExactRadLatex(converted.latex);
    setApproxRad(converted.approxRad);
    setRadianStr(converted.text.replace(' rad', ''));
  };

  // Tính toán khi nhập radian (hỗ trợ nhập cả "pi/3", "2pi/3", "3.1415", ...)
  const handleRadianChange = (val: string) => {
    setRadianStr(val);
    setLastEdited('rad');

    const parsed = parseRadianInput(val);
    if (!parsed) {
      if (val.trim() === '') {
        setDegreeStr('');
        setExactRadLatex('');
      }
      return;
    }

    setDegNum(parsed.deg);
    setDegreeStr(parsed.deg % 1 === 0 ? parsed.deg.toString() : parsed.deg.toFixed(2));
    const converted = degToPiFractionLatex(parsed.deg);
    setExactRadLatex(converted.latex);
    setApproxRad(parsed.rad);
  };

  const handleSelectPreset = (deg: number) => {
    handleDegreeChange(deg.toString());
  };

  return (
    <div style={{
      background: 'linear-gradient(145deg, #f8fafc 0%, #f1f5f9 100%)',
      border: '1px solid #cbd5e1',
      borderRadius: '12px',
      padding: '1.5rem',
      marginBottom: '1.75rem',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.05)',
      fontFamily: 'inherit'
    }}>
      {/* Tiêu đề công cụ */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem' }}>
        <span style={{ fontSize: '1.5rem' }}>🔄</span>
        <div>
          <h3 style={{ margin: 0, color: '#1e3a8a', fontSize: '1.15rem', fontWeight: 700 }}>
            Công cụ chuyển đổi Độ ↔ Radian
          </h3>
          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.85rem', color: '#64748b' }}>
            Hỗ trợ hiển thị phân số chính xác của <KatexSpan math="\pi" /> (ví dụ: <KatexSpan math="60^\circ \to \frac{\pi}{3}" />)
          </p>
        </div>
      </div>

      {/* Hai ô nhập liệu */}
      <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: '1 1 180px', maxWidth: '240px' }}>
          <label htmlFor="degInput" style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1e293b' }}>
            Độ (<KatexSpan math="a^\circ" />)
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="degInput"
              type="number"
              value={degreeStr}
              onChange={(e) => handleDegreeChange(e.target.value)}
              placeholder="VD: 60, 150..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.6rem 2rem 0.6rem 0.75rem',
                borderRadius: '8px',
                border: '1.5px solid #94a3b8',
                fontSize: '1rem',
                fontWeight: 600,
                color: '#0f172a',
                outline: 'none',
                background: '#fff'
              }}
            />
            <span style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#64748b', fontWeight: 600 }}>
              °
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', color: '#3b82f6', marginTop: '1.2rem' }}>
          ⇄
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', flex: '1 1 180px', maxWidth: '240px' }}>
          <label htmlFor="radInput" style={{ fontSize: '0.9rem', fontWeight: 600, color: '#1e293b' }}>
            Radian (<KatexSpan math="\alpha\text{ rad}" />)
          </label>
          <div style={{ position: 'relative' }}>
            <input
              id="radInput"
              type="text"
              value={radianStr}
              onChange={(e) => handleRadianChange(e.target.value)}
              placeholder="VD: pi/3, 2pi/3, 1.5..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.6rem 2.5rem 0.6rem 0.75rem',
                borderRadius: '8px',
                border: '1.5px solid #94a3b8',
                fontSize: '1rem',
                fontWeight: 600,
                color: '#0f172a',
                outline: 'none',
                background: '#fff'
              }}
            />
            <span style={{ position: 'absolute', right: '0.6rem', top: '50%', transform: 'translateY(-50%)', fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
              rad
            </span>
          </div>
        </div>
      </div>

      {/* Hộp hiển thị kết quả phân số LaTeX chi tiết */}
      {exactRadLatex && (
        <div style={{
          background: '#ffffff',
          border: '1px solid #bfdbfe',
          borderRadius: '10px',
          padding: '1rem 1.25rem',
          marginBottom: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem',
          boxShadow: '0 2px 6px rgba(59, 130, 246, 0.08)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.9rem', color: '#475569', fontWeight: 600 }}>
              🎯 Kết quả Radian chính xác:
            </span>
            <span style={{
              background: '#eff6ff',
              border: '1px solid #93c5fd',
              borderRadius: '6px',
              padding: '0.35rem 0.9rem',
              color: '#1d4ed8',
              fontSize: '1.2rem',
              fontWeight: 700
            }}>
              <KatexSpan math={exactRadLatex} />
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.9rem', color: '#64748b' }}>
            <span>Giá trị xấp xỉ số thập phân:</span>
            <strong style={{ color: '#0f172a' }}>≈ {approxRad.toFixed(4)} rad</strong>
          </div>

          <div style={{ borderTop: '1px dashed #e2e8f0', paddingTop: '0.5rem', fontSize: '0.85rem', color: '#475569' }}>
            {lastEdited === 'deg' ? (
              <div>
                <strong>Công thức đổi từ độ: </strong>
                <KatexSpan math={`\\alpha = ${degNum}^\\circ \\cdot \\frac{\\pi}{180^\\circ} = ${exactRadLatex}`} />
              </div>
            ) : (
              <div>
                <strong>Công thức đổi từ radian: </strong>
                <KatexSpan math={`a^\\circ = \\alpha \\cdot \\frac{180^\\circ}{\\pi} = ${degNum.toFixed(2)}^\\circ`} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Thanh chọn nhanh góc đặc biệt */}
      <div>
        <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#475569', marginBottom: '0.5rem' }}>
          ⚡ Chọn nhanh các góc đặc biệt thường gặp:
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {COMMON_ANGLES.map((item) => (
            <button
              key={item.deg}
              type="button"
              onClick={() => handleSelectPreset(item.deg)}
              style={{
                background: degNum === item.deg ? '#2563eb' : '#ffffff',
                color: degNum === item.deg ? '#ffffff' : '#334155',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                padding: '0.35rem 0.65rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                boxShadow: degNum === item.deg ? '0 2px 4px rgba(37,99,235,0.3)' : 'none'
              }}
              onMouseEnter={(e) => {
                if (degNum !== item.deg) {
                  e.currentTarget.style.background = '#f1f5f9';
                  e.currentTarget.style.borderColor = '#94a3b8';
                }
              }}
              onMouseLeave={(e) => {
                if (degNum !== item.deg) {
                  e.currentTarget.style.background = '#ffffff';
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
