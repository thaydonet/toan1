import { lazy, Suspense } from 'react';
import type { LessonManipulativeSpec, ManipulativeId } from '../../../lib/hoc-toan/service';

const components: Record<ManipulativeId, React.LazyExoticComponent<React.ComponentType<{ spec: LessonManipulativeSpec }>>> = {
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
  if (!Component) return null;
  return <Suspense fallback={<section className="learn-panel">Đang tải học cụ…</section>}><Component spec={spec} /></Suspense>;
}
