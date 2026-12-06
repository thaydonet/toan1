import type { LearningLesson } from '../../lib/hoc-toan/service';
import MathContent from './MathContent';

interface LearningTheoryProps {
  lesson: LearningLesson;
  read: boolean;
  disabled: boolean;
  onRead?: () => void;
}

export default function LearningTheory({ lesson, read, disabled, onRead }: LearningTheoryProps) {
  return (
    <>
      <section className="learn-panel">
        <h2>Lý thuyết</h2>
        <p>{lesson.prerequisites}</p>
        <nav className="learn-theory-index" aria-label="Mục lục lý thuyết">
          {lesson.theorySections?.map((section) => (
            <a key={section.id} href={`#theory-${section.id}`}>
              {section.title}
            </a>
          ))}
        </nav>
      </section>

      {lesson.theorySections?.map((section) => (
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
      ))}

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
    </>
  );
}
