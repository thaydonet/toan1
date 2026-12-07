import { useState } from 'react';
import { KeyRound, Save } from 'lucide-react';
import {
  GEMINI_MODELS,
  getGeminiUserConfig,
  saveGeminiUserConfig,
} from '../../lib/exam/geminiService';

export function GeminiKeyPanel() {
  const initial = getGeminiUserConfig();
  const [apiKey, setApiKey] = useState(initial.apiKey);
  const [model, setModel] = useState(initial.model);
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = () => {
    saveGeminiUserConfig({ apiKey, model });
    setSavedMsg('Đã lưu cấu hình Gemini trên trình duyệt.');
    window.setTimeout(() => setSavedMsg(''), 2500);
  };

  return (
    <div
      style={{
        padding: '0.85rem',
        borderRadius: '0.85rem',
        background: '#f5faf7',
        border: '1.5px solid #c4dfcf',
        marginBottom: '0.9rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          marginBottom: '0.5rem',
          flexWrap: 'wrap',
        }}
      >
        <strong
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.88rem',
          }}
        >
          <KeyRound size={16} /> Cấu hình Gemini AI
        </strong>
        <span style={{ fontSize: '0.78rem', color: '#4f685d' }}>
          {apiKey
            ? 'Đang dùng API Key cá nhân (lưu cục bộ)'
            : 'Để trống để dùng proxy Worker (nếu đã cấu hình AI_API_KEY)'}
        </span>
      </div>

      <div className="admin-form-grid">
        <label className="admin-field">
          Gemini API Key (tùy chọn)
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIzaSy... (Google AI Studio)"
            autoComplete="off"
          />
        </label>

        <label className="admin-field">
          Model ưu tiên
          <select value={model} onChange={(e) => setModel(e.target.value)}>
            {GEMINI_MODELS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginTop: '0.6rem' }}>
        <button type="button" className="admin-btn admin-btn-secondary" onClick={handleSave}>
          <Save size={14} /> Lưu cấu hình AI
        </button>
        {savedMsg && (
          <span style={{ fontSize: '0.8rem', color: '#047857', fontWeight: 600 }}>{savedMsg}</span>
        )}
      </div>
    </div>
  );
}
