import { parseEssayAnswer } from '../../lib/exam/essayAnswer';
import ExamMathContent from './ExamMathContent';

interface EssayAnswerViewProps {
  content: string;
}

export default function EssayAnswerView({ content }: EssayAnswerViewProps) {
  const { text, images } = parseEssayAnswer(content || '');
  const hasText = text.trim().length > 0;

  if (!hasText && images.length === 0) {
    return <em style={{ color: '#64748b' }}>(Bỏ trống)</em>;
  }

  return (
    <div className="essay-answer-view">
      {hasText && <ExamMathContent content={text} />}
      {images.length > 0 && (
        <div className="essay-answer-gallery">
          {images.map((url, idx) => (
            <a
              key={`${url}-${idx}`}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="essay-answer-gallery-item"
            >
              <img src={url} alt={`Ảnh bài làm ${idx + 1}`} loading="lazy" />
              <span className="essay-answer-gallery-caption">
                Ảnh bài làm {idx + 1} (bấm để phóng to)
              </span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
