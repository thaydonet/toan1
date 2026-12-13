import { useCallback, useEffect, useState } from 'react';
import type { AgeBand } from './catalog-helpers';

export function mathTextToVietnamese(text: string): string {
  if (!text) return '';
  let out = text
    .replace(/\$\$|\\\[|\\\]|\\\(|\\\)|\$/g, ' ')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1 phần $2')
    .replace(/\\times/g, ' nhân ')
    .replace(/\\div/g, ' chia ')
    .replace(/\\cdot/g, ' nhân ')
    .replace(/\\approx/g, ' xấp xỉ ')
    .replace(/\\pi/g, ' pi ')
    .replace(/\\text\{([^{}]+)\}/g, '$1')
    .replace(/`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*/g, '$1$2$3')
    .replace(/cm²|cm\^2/gi, ' xăng-ti-mét vuông ')
    .replace(/dm²|dm\^2/gi, ' đề-xi-mét vuông ')
    .replace(/m²|m\^2/gi, ' mét vuông ')
    .replace(/mm²|mm\^2/gi, ' mi-li-mét vuông ')
    .replace(/km²|km\^2/gi, ' ki-lô-mét vuông ')
    .replace(/cm³|cm\^3/gi, ' xăng-ti-mét khối ')
    .replace(/dm³|dm\^3/gi, ' đề-xi-mét khối ')
    .replace(/m³|m\^3/gi, ' mét khối ')
    .replace(/\bcm\b/gi, ' xăng-ti-mét ')
    .replace(/\bdm\b/gi, ' đề-xi-mét ')
    .replace(/\bmm\b/gi, ' mi-li-mét ')
    .replace(/\bkm\b/gi, ' ki-lô-mét ')
    .replace(/\bkg\b/gi, ' ki-lô-gam ')
    .replace(/\bml\b/gi, ' mi-li-lít ')
    .replace(/°C/g, ' độ C ')
    .replace(/\s*\+\s*/g, ' cộng ')
    .replace(/\s*-\s*/g, ' trừ ')
    .replace(/\s*[×x]\s*/g, ' nhân ')
    .replace(/\s*[:÷]\s*/g, ' chia ')
    .replace(/\s*=\s*\?/g, ' bằng bao nhiêu?')
    .replace(/\s*=\s*/g, ' bằng ')
    .replace(/\s*>\s*/g, ' lớn hơn ')
    .replace(/\s*<\s*/g, ' bé hơn ')
    .replace(/%/g, ' phần trăm ')
    .replace(/\s+/g, ' ')
    .trim();

  out = out.replace(/(\d+)\/(\d+)/g, '$1 phần $2');
  return out;
}

export function useVietnameseSpeech(ageBand: AgeBand = 'early') {
  const [supported, setSupported] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    setSupported(typeof window !== 'undefined' && 'speechSynthesis' in window);
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, []);

  const speak = useCallback(
    (text: string, id = 'default') => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const synth = window.speechSynthesis;
      if (speakingId === id && synth.speaking) {
        synth.cancel();
        setSpeakingId(null);
        return;
      }

      synth.cancel();
      const spoken = mathTextToVietnamese(text);
      if (!spoken) return;

      const utterance = new SpeechSynthesisUtterance(spoken);
      const voices = synth.getVoices();
      const viVoice =
        voices.find((v) => v.lang.toLowerCase() === 'vi-vn') ??
        voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
      if (viVoice) utterance.voice = viVoice;
      utterance.lang = 'vi-VN';
      utterance.rate = ageBand === 'early' ? 0.85 : 1.0;

      utterance.onend = () => setSpeakingId((curr) => (curr === id ? null : curr));
      utterance.onerror = () => setSpeakingId((curr) => (curr === id ? null : curr));

      setSpeakingId(id);
      synth.speak(utterance);
    },
    [ageBand, speakingId],
  );

  return { supported, speakingId, speak, stop };
}
