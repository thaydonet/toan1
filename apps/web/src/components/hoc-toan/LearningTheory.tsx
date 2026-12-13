import type { LearningLesson } from '../../lib/hoc-toan/catalog-helpers';
import { useVietnameseSpeech } from '../../lib/hoc-toan/useVietnameseSpeech';
import MathContent from './MathContent';
import MathVisualSvg from './MathVisualSvg';
import ManipulativeHost from './manipulatives/ManipulativeHost';

interface LearningTheoryProps {
  lesson: LearningLesson;
  read: boolean;
  disabled: boolean;
  onRead?: () => void;
}

export default function LearningTheory({ lesson, read, disabled, onRead }: LearningTheoryProps) {
  const speech = useVietnameseSpeech(lesson.ageBand ?? 'early');
  const fullSummaryText = [
    lesson.title,
    lesson.ttsSummary ?? lesson.theory.join(' '),
    ...(lesson.summaryCard ?? []),
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <>
      <section className="learn-panel">
        <div className="learn-row">
          <div>
            <h2>Kiến thức trọng tâm</h2>
            <p>{lesson.prerequisites}</p>
          </div>
          {speech.supported && (
            <button
              type="button"
              className="learn-speech-button"
              onClick={() => speech.speak(fullSummaryText, `theory-${lesson.slug}`)}
            >
              {speech.speakingId === `theory-${lesson.slug}` ? '⏹️ Dừng đọc' : '🔊 Nghe đọc bài'}
            </button>
          )}
        </div>

        {lesson.theorySections?.length ? (
          <nav className="learn-theory-index" aria-label="Mục lục lý thuyết">
            {lesson.theorySections.map((section) => (
              <a key={section.id} href={`#theory-${section.id}`}>
                {section.title}
              </a>
            ))}
          </nav>
        ) : null}
      </section>

      {lesson.visual && <MathVisualSvg visual={lesson.visual} />}
      {lesson.manipulative && <ManipulativeHost spec={lesson.manipulative} />}

      {lesson.theorySections?.length
        ? lesson.theorySections.map((section) => (
            <section
              className="learn-panel learn-theory-section"
              id={`theory-${section.id}`}
              key={section.id}
            >
              <h2>{section.title}</h2>
              {section.paragraphs.map((text, index) => (
                <MathContent key={index} content={text} className="learn-paragraph" />
              ))}
            </section>
          ))
        : lesson.theory.length > 0 && (
            <section className="learn-panel">
              <h2>Ghi nhớ kiến thức</h2>
              {lesson.theory.map((text, index) => (
                <MathContent key={index} content={text} className="learn-paragraph" />
              ))}
            </section>
          )}

      {lesson.summaryCard?.length ? (
        <section className="learn-panel learn-summary">
          <h2>Thẻ ghi nhớ nhanh</h2>
          <ul>
            {lesson.summaryCard.map((item, index) => (
              <li key={index}>
                <MathContent content={item} inline />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {lesson.commonMistakes?.length ? (
        <section className="learn-panel">
          <h2>Lỗi hay gặp</h2>
          {lesson.commonMistakes.map((mistake, index) => (
            <div className="learn-mistake" key={index}>
              <p>
                <strong>Dễ sai:</strong> <MathContent content={mistake.wrong} inline />
              </p>
              <p>
                <strong>Vì sao:</strong> <MathContent content={mistake.why} inline />
              </p>
              <p>
                <strong>Cách sửa:</strong> <MathContent content={mistake.fix} inline />
              </p>
            </div>
          ))}
        </section>
      ) : null}

      {lesson.skills.map((skill) => (
        <section className="learn-panel" key={skill.id}>
          <h2>{skill.title}</h2>
          <div className="learn-method">
            <strong>Phương pháp</strong>
            <MathContent content={skill.method} />
          </div>
          {skill.examples.map((example, i) => (
            <div className="learn-example" key={i}>
              <h3>Ví dụ {i + 1}</h3>
              <MathContent content={example.question} />
              <details>
                <summary>Xem lời giải từng bước</summary>
                <MathContent content={example.solution} />
              </details>
            </div>
          ))}
        </section>
      ))}

      {(lesson.theorySource || onRead) && (
        <section className="learn-panel">
          {lesson.theorySource && (
            <p className="learn-reference">
              Nội dung lý thuyết được diễn giải theo{' '}
              <a href={lesson.theorySource.url} target="_blank" rel="noopener noreferrer">
                {lesson.theorySource.title}
              </a>
              .
            </p>
          )}
          {onRead && (
            <button
              type="button"
              className="learn-button"
              disabled={disabled || read}
              onClick={onRead}
            >
              {read ? 'Đã đọc lý thuyết' : 'Xác nhận đã đọc lý thuyết'}
            </button>
          )}
        </section>
      )}
    </>
  );
}
