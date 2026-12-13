import { lazy, Suspense, useEffect, useState } from 'react';
import type { LessonManipulativeSpec, ManipulativeId } from '../../../lib/hoc-toan/catalog-helpers';

const components: Record<
  ManipulativeId,
  React.LazyExoticComponent<React.ComponentType<{ spec: LessonManipulativeSpec }>>
> = {
  'counting-board': lazy(() => import('./CountingBoard')),
  'number-line': lazy(() => import('./NumberLineLab')),
  'base-ten-blocks': lazy(() => import('./BaseTenBlocks')),
  'vertical-arithmetic': lazy(() => import('./VerticalArithmeticLab')),
  'clock-calendar': lazy(() => import('./ClockAndCalendarLab')),
  'measurement-scale': lazy(() => import('./MeasurementScaleLab')),
  'multiplication-array': lazy(() => import('./MultiplicationArrayLab')),
  'fraction-visualizer': lazy(() => import('./FractionVisualizer')),
  'angle-lines': lazy(() => import('./AngleAndLinesLab')),
  'geometry-area': lazy(() => import('./GeometryAreaLab')),
  'solid-3d-net': lazy(() => import('./Solid3DNetLab')),
  'motion-chart': lazy(() => import('./MotionAndChartLab')),
  'roman-numeral': lazy(() => import('./RomanNumeralLab')),
};

export default function ManipulativeHost({ spec }: { spec: LessonManipulativeSpec }) {
  const Component = components[spec.id];
  const [checkedTasks, setCheckedTasks] = useState<boolean[]>(() =>
    (spec.tasks ?? []).map(() => false),
  );

  useEffect(() => {
    setCheckedTasks((spec.tasks ?? []).map(() => false));
  }, [spec]);

  if (!Component) return null;

  return (
    <div className="learn-manipulative-wrapper">
      <Suspense fallback={<section className="learn-panel">Đang tải học cụ…</section>}>
        <Component spec={spec} />
      </Suspense>
      {spec.tasks?.length ? (
        <div className="learn-manipulative-tasks" aria-label="Nhiệm vụ khám phá">
          <strong>Nhiệm vụ khám phá:</strong>
          <ul>
            {spec.tasks.map((task, idx) => (
              <li key={idx}>
                <label>
                  <input
                    type="checkbox"
                    checked={Boolean(checkedTasks[idx])}
                    onChange={() =>
                      setCheckedTasks((prev) =>
                        prev.map((val, i) => (i === idx ? !val : val)),
                      )
                    }
                  />
                  <span>{task}</span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
