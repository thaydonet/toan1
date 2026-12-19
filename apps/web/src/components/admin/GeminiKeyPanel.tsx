import { useEffect, useState } from 'react';
import { ExternalLink, KeyRound, RefreshCw, Save } from 'lucide-react';
import {
  GEMINI_MODEL_OPTIONS,
  fetchAvailableGeminiModels,
  getGeminiUserConfig,
  saveGeminiUserConfig,
} from '../../lib/exam/geminiService';

export function GeminiKeyPanel() {
  const initial = getGeminiUserConfig();
  const [apiKey, setApiKey] = useState(initial.apiKey);
  const [model, setModel] = useState(initial.model);
  const [liveModels, setLiveModels] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [checkError, setCheckError] = useState('');

  useEffect(() => {
    const syncFromStorage = () => {
      const latest = getGeminiUserConfig();
      setApiKey((prev) => (prev === latest.apiKey ? prev : latest.apiKey));
      setModel((prev) => (prev === latest.model ? prev : latest.model));
    };
    window.addEventListener('toan1:gemini-config-updated', syncFromStorage);
    return () => window.removeEventListener('toan1:gemini-config-updated', syncFromStorage);
  }, []);

  const curatedIds = new Set(GEMINI_MODEL_OPTIONS.map((item) => item.id));
  const extraModels = liveModels.filter((id) => !curatedIds.has(id));
  if (model && !curatedIds.has(model) && !extraModels.includes(model)) {
    extraModels.unshift(model);
  }

  const selectedOption = GEMINI_MODEL_OPTIONS.find((item) => item.id === model);

  const handleApiKeyChange = (value: string) => {
    setApiKey(value);
    setCheckError('');
    saveGeminiUserConfig({ apiKey: value, model });
  };

  const handleModelChange = (value: string) => {
    setModel(value);
    saveGeminiUserConfig({ apiKey, model: value });
  };

  const handleSave = () => {
    saveGeminiUserConfig({ apiKey, model });
    setCheckError('');
    setSavedMsg('Đã lưu cấu hình Gemini trên trình duyệt.');
    window.setTimeout(() => setSavedMsg(''), 2500);
  };

  const handleCheckModels = async () => {
    if (!apiKey.trim() || checking) return;
    setChecking(true);
    setCheckError('');
    setSavedMsg('');
    try {
      const models = await fetchAvailableGeminiModels(apiKey);
      setLiveModels(models);
      if (models.length === 0) {
        setCheckError('Key hợp lệ nhưng chưa thấy model phù hợp khả dụng.');
        return;
      }
      const nextModel = models.includes(model) ? model : models[0]!;
      if (nextModel !== model) {
        setModel(nextModel);
        saveGeminiUserConfig({ apiKey, model: nextModel });
      }
      setSavedMsg(`Key hợp lệ · Tìm thấy ${models.length} model khả dụng.`);
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : 'Không kiểm tra được API Key.');
    } finally {
      setChecking(false);
    }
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
          <KeyRound size={16} /> Cấu hình Gemini AI (Google AI Studio Free Tier)
        </strong>
        <span style={{ fontSize: '0.78rem', color: '#4f685d' }}>
          {apiKey.trim()
            ? 'Đang dùng API Key cá nhân (tự lưu cục bộ)'
            : 'Để trống để dùng proxy Worker (nếu đã cấu hình AI_API_KEY)'}
        </span>
      </div>

      <div className="admin-form-grid">
        <label className="admin-field">
          <span
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
            }}
          >
            <span>Gemini API Key (tùy chọn)</span>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.2rem',
                fontSize: '0.74rem',
                color: '#087f6c',
                fontWeight: 600,
              }}
            >
              Lấy key miễn phí <ExternalLink size={12} />
            </a>
          </span>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => handleApiKeyChange(e.target.value)}
            placeholder="AIzaSy... (Google AI Studio)"
            autoComplete="off"
          />
        </label>

        <label className="admin-field">
          Model ưu tiên (Free Tier)
          <select value={model} onChange={(e) => handleModelChange(e.target.value)}>
            <optgroup label="Model Free Tier khuyên dùng (AI Studio)">
              {GEMINI_MODEL_OPTIONS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </optgroup>
            {extraModels.length > 0 && (
              <optgroup label="Model khác từ API Key của bạn">
                {extraModels.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </label>
      </div>

      <p style={{ margin: '0.45rem 0 0', fontSize: '0.76rem', color: '#4f685d', lineHeight: 1.45 }}>
        {selectedOption
          ? selectedOption.note
          : `Model tùy chọn (${model}). Nếu model này hết hạn mức, hệ thống sẽ tự chuyển sang các model Free Tier dự phòng.`}{' '}
        Khi gặp lỗi quota (429) ở model ưu tiên, hệ thống tự động thử lần lượt các model Free Tier
        còn lại.
      </p>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.55rem',
          marginTop: '0.6rem',
          flexWrap: 'wrap',
        }}
      >
        <button type="button" className="admin-btn admin-btn-secondary" onClick={handleSave}>
          <Save size={14} /> Lưu cấu hình AI
        </button>
        <button
          type="button"
          className="admin-btn admin-btn-secondary"
          disabled={!apiKey.trim() || checking}
          onClick={() => void handleCheckModels()}
        >
          <RefreshCw size={14} /> {checking ? 'Đang kiểm tra...' : 'Kiểm tra Key & Tải model'}
        </button>
        {savedMsg && (
          <span style={{ fontSize: '0.8rem', color: '#047857', fontWeight: 600 }}>{savedMsg}</span>
        )}
        {checkError && (
          <span style={{ fontSize: '0.8rem', color: '#b91c1c', fontWeight: 600 }}>
            {checkError}
          </span>
        )}
      </div>
    </div>
  );
}
