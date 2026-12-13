import { useEffect } from 'react';
import { hocToanPeriodicUrl } from '../../lib/hoc-toan/periodic-exams';
import { OnlineExamList } from './OnlineExamList';
import './thi-toan.css';

export function ThiToanHub() {
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('tab') === 'periodic') {
      const gradeParam = Number(params.get('grade'));
      const validGrade =
        Number.isInteger(gradeParam) && gradeParam >= 1 && gradeParam <= 5 ? gradeParam : undefined;
      window.location.replace(hocToanPeriodicUrl(validGrade));
    }
  }, []);

  return (
    <div className="thi-hub">
      <OnlineExamList />
    </div>
  );
}
