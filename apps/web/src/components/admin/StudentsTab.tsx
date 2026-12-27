import { useCallback, useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import type {
  AdminExamSummary,
  AssignmentType,
  TeacherAssignment,
  TeacherStudentRecord,
} from '@toan1/shared';
import {
  Bell,
  BookOpen,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  Plus,
  RefreshCw,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import { formatVietnamDateTime } from '../../lib/exam/formatters';
import {
  externalGradeCatalogs,
  learningTitle,
  lessonPath,
  primaryLearningCatalogs,
} from '../../lib/hoc-toan/service';
import { ADMIN_PAGE_SIZE, AdminPagination, paginateItems } from './AdminPagination';

interface LessonChoice {
  key: string;
  gradeLabel: string;
  label: string;
  url: string;
}

type ActivePanel = null | 'add-student' | 'assign-lesson' | 'assign-exam' | 'send-notice';

export function StudentsTab() {
  const [students, setStudents] = useState<TeacherStudentRecord[]>([]);
  const [exams, setExams] = useState<AdminExamSummary[]>([]);
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Filters & selection
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [activePanel, setActivePanel] = useState<ActivePanel>(null);
  const [expandedAssignmentId, setExpandedAssignmentId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Add student state
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newClass, setNewClass] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newSendEmail, setNewSendEmail] = useState(true);

  // Assignment state
  const [targetMode, setTargetMode] = useState<'selected' | 'class'>('selected');
  const [targetClass, setTargetClass] = useState('');
  const [lessonGrade, setLessonGrade] = useState('1');
  const [selectedLessonKey, setSelectedLessonKey] = useState('');
  const [assignType, setAssignType] = useState<AssignmentType>('lesson');
  const [assignTitle, setAssignTitle] = useState('');
  const [assignDesc, setAssignDesc] = useState('');
  const [assignUrl, setAssignUrl] = useState('/hoc-toan/');
  const [assignExamId, setAssignExamId] = useState('');
  const [assignDueAt, setAssignDueAt] = useState('');
  const [assignSendEmail, setAssignSendEmail] = useState(true);

  // Notification state
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifLink, setNotifLink] = useState('');
  const [notifSendEmail, setNotifSendEmail] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [stuRes, exRes, assignRes] = await Promise.all([
        apiRequest<{ items: TeacherStudentRecord[] }>('/api/v1/admin/students'),
        apiRequest<{ items: AdminExamSummary[] }>('/api/v1/admin/exams'),
        apiRequest<{ items: TeacherAssignment[] }>('/api/v1/admin/assignments'),
      ]);
      setStudents(stuRes.items ?? []);
      setExams(exRes.items ?? []);
      setAssignments(assignRes.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được dữ liệu học sinh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of students) {
      if (s.studentClass.trim()) set.add(s.studentClass.trim());
    }
    return [...set].sort((a, b) => a.localeCompare(b, 'vi'));
  }, [students]);

  const lessonChoices = useMemo<LessonChoice[]>(() => {
    const out: LessonChoice[] = [];
    for (const cat of primaryLearningCatalogs) {
      for (const ch of cat.chapters) {
        for (const lesson of ch.lessons) {
          out.push({
            key: `local:${cat.grade}:${lesson.slug}`,
            gradeLabel: String(cat.grade),
            label: `${ch.title} — ${learningTitle(lesson)}`,
            url: lessonPath(lesson.slug),
          });
        }
      }
    }
    for (const ext of externalGradeCatalogs) {
      for (const ch of ext.chapters) {
        for (const lesson of ch.lessons) {
          out.push({
            key: `ext:${ext.grade}:${ch.slug}:${lesson.number}`,
            gradeLabel: String(ext.grade),
            label: `${ch.title} — Bài ${lesson.number}. ${lesson.title}`,
            url: lesson.url,
          });
        }
      }
    }
    return out;
  }, []);

  const gradeLessonChoices = useMemo(
    () => lessonChoices.filter((l) => l.gradeLabel === lessonGrade),
    [lessonChoices, lessonGrade],
  );

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (classFilter !== 'all' && s.studentClass.trim() !== classFilter) return false;
      if (!q) return true;
      return (
        s.studentCode.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.studentClass.toLowerCase().includes(q)
      );
    });
  }, [students, search, classFilter]);

  useEffect(() => {
    setPage(1);
  }, [search, classFilter]);

  const pagination = useMemo(
    () => paginateItems(filteredStudents, page, ADMIN_PAGE_SIZE),
    [filteredStudents, page],
  );

  const selectableStudents = useMemo(
    () => pagination.items.filter((s) => !s.id.startsWith('guest:')),
    [pagination.items],
  );

  const allSelected =
    selectableStudents.length > 0 && selectableStudents.every((s) => selectedIds.includes(s.id));

  const toggleStudent = (id: string) => {
    if (id.startsWith('guest:')) return;
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      const visibleSet = new Set(selectableStudents.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...selectableStudents.map((s) => s.id)]);
      setSelectedIds([...merged]);
    }
  };

  const openPanelForStudent = (panel: ActivePanel, student?: TeacherStudentRecord) => {
    setError('');
    setNotice('');
    if (student && !student.id.startsWith('guest:')) {
      setSelectedIds([student.id]);
      setTargetMode('selected');
    } else if (selectedIds.length === 0 && classOptions.length > 0 && !targetClass) {
      setTargetClass(classOptions[0]!);
    }
    if (panel === 'assign-lesson') {
      setAssignType('lesson');
      if (!assignTitle && gradeLessonChoices[0]) {
        setSelectedLessonKey(gradeLessonChoices[0].key);
        setAssignTitle(gradeLessonChoices[0].label);
        setAssignUrl(gradeLessonChoices[0].url);
      }
    } else if (panel === 'assign-exam') {
      setAssignType('exam');
      if (!assignExamId && exams[0]) {
        setAssignExamId(exams[0].id);
        setAssignTitle(exams[0].title);
      }
    }
    setActivePanel((prev) => (prev === panel && !student ? null : panel));
  };

  const handleAddStudent = async (e: SyntheticEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{
        createdNewUser: boolean;
        generatedPassword?: string;
        student?: TeacherStudentRecord;
      }>('/api/v1/admin/students', {
        method: 'POST',
        body: {
          email: newEmail.trim(),
          fullName: newName.trim(),
          studentClass: newClass.trim(),
          studentCode: newCode.trim(),
          notes: newNotes.trim(),
          ...(newPassword ? { password: newPassword } : {}),
          sendEmail: newSendEmail,
        },
      });
      setNewEmail('');
      setNewName('');
      setNewClass('');
      setNewCode('');
      setNewPassword('');
      setNewNotes('');
      setActivePanel(null);
      await loadAll();
      if (res.createdNewUser) {
        setNotice(
          `Đã tạo tài khoản và thêm học sinh ${res.student?.fullName ?? ''}.${
            res.generatedPassword ? ` Mật khẩu tạm: ${res.generatedPassword}` : ''
          }`,
        );
      } else {
        setNotice(`Đã thêm học sinh ${res.student?.fullName ?? ''} vào danh sách lớp.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thêm được học sinh.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveStudent = async (student: TeacherStudentRecord) => {
    if (!window.confirm(`Xóa học sinh "${student.fullName}" khỏi danh sách quản lý của bạn?`)) {
      return;
    }
    try {
      await apiRequest(`/api/v1/admin/students/${student.id}`, { method: 'DELETE' });
      setStudents((prev) => prev.filter((s) => s.id !== student.id || s.source === 'exam'));
      setSelectedIds((prev) => prev.filter((id) => id !== student.id));
      await loadAll();
      setNotice(`Đã xóa ${student.fullName} khỏi danh sách lớp.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không xóa được học sinh.');
    }
  };

  const handleLessonGradeChange = (grade: string) => {
    setLessonGrade(grade);
    const first = lessonChoices.find((l) => l.gradeLabel === grade);
    if (first) {
      setSelectedLessonKey(first.key);
      setAssignTitle(first.label);
      setAssignUrl(first.url);
    } else {
      setSelectedLessonKey('');
    }
  };

  const handleLessonPick = (key: string) => {
    setSelectedLessonKey(key);
    const found = lessonChoices.find((l) => l.key === key);
    if (found) {
      setAssignTitle(found.label);
      setAssignUrl(found.url);
    }
  };

  const handleExamPick = (examId: string) => {
    setAssignExamId(examId);
    const found = exams.find((ex) => ex.id === examId);
    if (found && !assignTitle) {
      setAssignTitle(found.title);
    } else if (found) {
      setAssignTitle(found.title);
    }
  };

  const handleAssignSubmit = async (e: SyntheticEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        assignmentType: activePanel === 'assign-exam' ? 'exam' : assignType,
        title: assignTitle.trim(),
        description: assignDesc.trim(),
        examId: activePanel === 'assign-exam' ? assignExamId : null,
        lessonUrl: activePanel === 'assign-exam' ? null : assignUrl.trim() || null,
        studentIds: targetMode === 'selected' ? selectedIds : [],
        targetClass: targetMode === 'class' ? targetClass.trim() : '',
        dueAt: assignDueAt ? new Date(assignDueAt).toISOString() : null,
        sendEmail: assignSendEmail,
      };
      const res = await apiRequest<{
        notifiedCount: number;
        emailSentCount: number;
        emailFailedCount: number;
        emailConfigured: boolean;
      }>('/api/v1/admin/assignments', { method: 'POST', body: payload });

      setAssignDesc('');
      setAssignDueAt('');
      setActivePanel(null);
      await loadAll();
      setNotice(
        `Đã giao bài cho ${res.notifiedCount} học sinh (hiện trên chuông & /tai-khoan/). Email Resend: ${
          res.emailConfigured ? `đã gửi ${res.emailSentCount}/${res.notifiedCount}` : 'chưa bật'
        }.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không giao được bài cho học sinh.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!window.confirm('Xóa bài đã giao này?')) return;
    try {
      await apiRequest(`/api/v1/admin/assignments/${id}`, { method: 'DELETE' });
      setAssignments((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không xóa được bài đã giao.');
    }
  };

  const handleSendNoticeSubmit = async (e: SyntheticEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await apiRequest<{
        notifiedCount: number;
        emailSentCount: number;
        emailConfigured: boolean;
      }>('/api/v1/admin/notifications', {
        method: 'POST',
        body: {
          title: notifTitle.trim(),
          message: notifMessage.trim(),
          linkUrl: notifLink.trim() || null,
          studentIds: targetMode === 'selected' ? selectedIds : [],
          targetClass: targetMode === 'class' ? targetClass.trim() : '',
          sendEmail: notifSendEmail,
        },
      });
      setNotifTitle('');
      setNotifMessage('');
      setNotifLink('');
      setActivePanel(null);
      setNotice(
        `Đã gửi thông báo đến ${res.notifiedCount} học sinh (chuông 🔔 + /tai-khoan/). Email Resend: ${
          res.emailConfigured ? `đã gửi ${res.emailSentCount}/${res.notifiedCount}` : 'chưa bật'
        }.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không gửi được thông báo.');
    } finally {
      setBusy(false);
    }
  };

  const renderTargetSelector = () => (
    <div
      style={{
        padding: '0.75rem',
        borderRadius: '0.75rem',
        background: '#f4faf6',
        border: '1px solid #c4dfcf',
      }}
    >
      <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
        <label
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}
        >
          <input
            type="radio"
            name="targetMode"
            checked={targetMode === 'selected'}
            onChange={() => setTargetMode('selected')}
          />
          Học sinh đã chọn ({selectedIds.length} em)
        </label>
        <label
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 600 }}
        >
          <input
            type="radio"
            name="targetMode"
            checked={targetMode === 'class'}
            onChange={() => setTargetMode('class')}
          />
          Giao cả Lớp
        </label>
      </div>
      {targetMode === 'class' ? (
        <label className="admin-field">
          Chọn hoặc nhập tên Lớp
          <input
            list="teacher-class-options"
            value={targetClass}
            onChange={(e) => setTargetClass(e.target.value)}
            placeholder="Ví dụ: 5A1 hoặc 12A1"
            required
          />
          <datalist id="teacher-class-options">
            {classOptions.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
      ) : (
        <p style={{ margin: 0, fontSize: '0.8rem', color: '#4f685d' }}>
          {selectedIds.length > 0
            ? `Sẽ gửi cho ${selectedIds.length} học sinh đã tick chọn ở bảng bên dưới.`
            : 'Hãy tick chọn ít nhất 1 học sinh ở bảng bên dưới hoặc chuyển sang "Giao cả Lớp".'}
        </p>
      )}
    </div>
  );

  return (
    <div style={{ display: 'grid', gap: '1rem' }}>
      <div className="admin-card">
        <div
          style={{
            display: 'flex',
            gap: '0.5rem',
            flexWrap: 'wrap',
            alignItems: 'center',
            marginBottom: '0.85rem',
          }}
        >
          <h2 style={{ margin: 0, fontSize: '1.15rem', flex: '1 1 200px' }}>
            🧑‍🎓 Học sinh ({filteredStudents.length})
          </h2>
          <input
            type="search"
            placeholder="Tìm SBD, tên, email, lớp..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ padding: '0.45rem 0.7rem', borderRadius: 8, border: '1.5px solid #c4dfcf' }}
          />
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            style={{ padding: '0.45rem 0.7rem', borderRadius: 8, border: '1.5px solid #c4dfcf' }}
          >
            <option value="all">Tất cả lớp</option>
            {classOptions.map((c) => (
              <option key={c} value={c}>
                Lớp {c}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            onClick={() => void loadAll()}
          >
            <RefreshCw size={14} /> Tải lại
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
          <button
            type="button"
            className={`admin-btn ${activePanel === 'add-student' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => openPanelForStudent('add-student')}
          >
            <UserPlus size={15} /> Thêm học sinh
          </button>
          <button
            type="button"
            className={`admin-btn ${activePanel === 'assign-lesson' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => openPanelForStudent('assign-lesson')}
          >
            <BookOpen size={15} /> Giao bài học
          </button>
          <button
            type="button"
            className={`admin-btn ${activePanel === 'assign-exam' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => openPanelForStudent('assign-exam')}
          >
            <FileCheck2 size={15} /> Giao đề thi đã tạo
          </button>
          <button
            type="button"
            className={`admin-btn ${activePanel === 'send-notice' ? 'admin-btn-primary' : 'admin-btn-secondary'}`}
            onClick={() => openPanelForStudent('send-notice')}
          >
            <Bell size={15} /> Thông báo học sinh
          </button>
        </div>

        {error && <div className="admin-alert is-error">{error}</div>}
        {notice && <div className="admin-alert is-success">{notice}</div>}

        {activePanel === 'add-student' && (
          <form
            onSubmit={(e) => void handleAddStudent(e)}
            style={{
              padding: '1rem',
              marginBottom: '1rem',
              borderRadius: '0.9rem',
              border: '2px solid #00b06f',
              background: '#f8fdf9',
              display: 'grid',
              gap: '0.75rem',
            }}
          >
            <div className="admin-q-head">
              <strong>➕ Thêm học sinh vào danh sách quản lý</strong>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setActivePanel(null)}
              >
                Đóng ×
              </button>
            </div>
            <p style={{ margin: 0, fontSize: '0.82rem', color: '#4f685d' }}>
              Nhập email học sinh đã đăng ký trên TOAN1.COM để liên kết ngay, hoặc nhập email mới
              kèm Họ tên để hệ thống tạo tài khoản học sinh tự động.
            </p>
            <div className="admin-form-grid">
              <label className="admin-field">
                Email học sinh *
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="hocsinh@example.com"
                />
              </label>
              <label className="admin-field">
                Họ và tên (bắt buộc nếu tạo mới)
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Nguyễn Văn An"
                />
              </label>
              <label className="admin-field">
                Lớp
                <input
                  value={newClass}
                  onChange={(e) => setNewClass(e.target.value)}
                  placeholder="Ví dụ: 5A1 hoặc 12A1"
                />
              </label>
              <label className="admin-field">
                Số báo danh (STT)
                <input
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="Ví dụ: 001"
                />
              </label>
              <label className="admin-field">
                Mật khẩu (tùy chọn nếu tạo mới)
                <input
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Bỏ trống = tự tạo ngẫu nhiên"
                />
              </label>
              <label className="admin-field">
                Ghi chú của giáo viên
                <input
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Ví dụ: Nhóm bồi dưỡng..."
                />
              </label>
            </div>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.84rem',
              }}
            >
              <input
                type="checkbox"
                checked={newSendEmail}
                onChange={(e) => setNewSendEmail(e.target.checked)}
              />
              Gửi email thông báo tài khoản qua Resend (nếu tạo tài khoản mới)
            </label>
            <div>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
                <Plus size={15} /> {busy ? 'Đang lưu...' : 'Lưu học sinh'}
              </button>
            </div>
          </form>
        )}

        {activePanel === 'assign-lesson' && (
          <form
            onSubmit={(e) => void handleAssignSubmit(e)}
            style={{
              padding: '1rem',
              marginBottom: '1rem',
              borderRadius: '0.9rem',
              border: '2px solid #00b06f',
              background: '#f8fdf9',
              display: 'grid',
              gap: '0.75rem',
            }}
          >
            <div className="admin-q-head">
              <strong>📚 Giao bài học / Bài tập về nhà cho học sinh</strong>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setActivePanel(null)}
              >
                Đóng ×
              </button>
            </div>
            {renderTargetSelector()}
            <div className="admin-form-grid">
              <label className="admin-field">
                Loại bài giao
                <select
                  value={assignType}
                  onChange={(e) => setAssignType(e.target.value as AssignmentType)}
                >
                  <option value="lesson">📚 Bài học Toán trên TOAN1.COM</option>
                  <option value="homework">✏️ Bài tập tự luyện / Link ngoài</option>
                </select>
              </label>
              <label className="admin-field">
                Chọn lớp sách giáo khoa
                <select
                  value={lessonGrade}
                  onChange={(e) => handleLessonGradeChange(e.target.value)}
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((g) => (
                    <option key={g} value={String(g)}>
                      Toán Lớp {g} {g <= 5 ? '(KNTT)' : '(Booktoan)'}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                Chọn bài học mẫu
                <select
                  value={selectedLessonKey}
                  onChange={(e) => handleLessonPick(e.target.value)}
                >
                  <option value="">— Tự nhập bên dưới —</option>
                  {gradeLessonChoices.map((l) => (
                    <option key={l.key} value={l.key}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                Tiêu đề bài giao *
                <input
                  required
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="Ví dụ: Ôn tập Bài 5 Toán lớp 5"
                />
              </label>
              <label className="admin-field">
                Đường dẫn bài học / tài liệu
                <input
                  value={assignUrl}
                  onChange={(e) => setAssignUrl(e.target.value)}
                  placeholder="/hoc-toan/lop-5/..."
                />
              </label>
              <label className="admin-field">
                Hạn hoàn thành (tùy chọn)
                <input
                  type="datetime-local"
                  value={assignDueAt}
                  onChange={(e) => setAssignDueAt(e.target.value)}
                />
              </label>
            </div>
            <label className="admin-field">
              Hướng dẫn / Ghi chú của giáo viên
              <textarea
                rows={2}
                value={assignDesc}
                onChange={(e) => setAssignDesc(e.target.value)}
                placeholder="Nhắc học sinh đọc kỹ lý thuyết và hoàn thành phần luyện tập..."
              />
            </label>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.84rem',
              }}
            >
              <input
                type="checkbox"
                checked={assignSendEmail}
                onChange={(e) => setAssignSendEmail(e.target.checked)}
              />
              Gửi email qua Resend + hiện thông báo trong /tai-khoan/ &amp; chuông 🔔 toan1.com
            </label>
            <div>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
                <BookOpen size={15} /> {busy ? 'Đang giao bài...' : 'Xác nhận giao bài học'}
              </button>
            </div>
          </form>
        )}

        {activePanel === 'assign-exam' && (
          <form
            onSubmit={(e) => void handleAssignSubmit(e)}
            style={{
              padding: '1rem',
              marginBottom: '1rem',
              borderRadius: '0.9rem',
              border: '2px solid #00b06f',
              background: '#f8fdf9',
              display: 'grid',
              gap: '0.75rem',
            }}
          >
            <div className="admin-q-head">
              <strong>📝 Giao đề thi đã tạo cho học sinh</strong>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setActivePanel(null)}
              >
                Đóng ×
              </button>
            </div>
            {renderTargetSelector()}
            <div className="admin-form-grid">
              <label className="admin-field">
                Chọn đề thi đã tạo *
                <select
                  required
                  value={assignExamId}
                  onChange={(e) => handleExamPick(e.target.value)}
                >
                  <option value="">— Chọn đề thi —</option>
                  {exams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title} ({ex.grade} · {ex.questionCount} câu)
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                Tiêu đề hiển thị cho học sinh *
                <input
                  required
                  value={assignTitle}
                  onChange={(e) => setAssignTitle(e.target.value)}
                  placeholder="Kiểm tra giữa kỳ..."
                />
              </label>
              <label className="admin-field">
                Hạn nộp bài (tùy chọn)
                <input
                  type="datetime-local"
                  value={assignDueAt}
                  onChange={(e) => setAssignDueAt(e.target.value)}
                />
              </label>
            </div>
            <label className="admin-field">
              Dặn dò trước khi thi
              <textarea
                rows={2}
                value={assignDesc}
                onChange={(e) => setAssignDesc(e.target.value)}
                placeholder="Nhập đúng SBD và hoàn thành bài thi trước hạn..."
              />
            </label>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.84rem',
              }}
            >
              <input
                type="checkbox"
                checked={assignSendEmail}
                onChange={(e) => setAssignSendEmail(e.target.checked)}
              />
              Gửi email qua Resend + hiện thông báo trong /tai-khoan/ &amp; chuông 🔔 toan1.com
            </label>
            <div>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
                <FileCheck2 size={15} /> {busy ? 'Đang giao đề...' : 'Xác nhận giao đề thi'}
              </button>
            </div>
          </form>
        )}

        {activePanel === 'send-notice' && (
          <form
            onSubmit={(e) => void handleSendNoticeSubmit(e)}
            style={{
              padding: '1rem',
              marginBottom: '1rem',
              borderRadius: '0.9rem',
              border: '2px solid #00b06f',
              background: '#f8fdf9',
              display: 'grid',
              gap: '0.75rem',
            }}
          >
            <div className="admin-q-head">
              <strong>🔔 Gửi thông báo đến học sinh (Email + Chuông + /tai-khoan/)</strong>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setActivePanel(null)}
              >
                Đóng ×
              </button>
            </div>
            {renderTargetSelector()}
            <div className="admin-form-grid">
              <label className="admin-field">
                Tiêu đề thông báo *
                <input
                  required
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="Ví dụ: Lịch kiểm tra Toán tuần này"
                />
              </label>
              <label className="admin-field">
                Đường dẫn đính kèm (tùy chọn)
                <input
                  value={notifLink}
                  onChange={(e) => setNotifLink(e.target.value)}
                  placeholder="/thi-toan/ hoặc /hoc-toan/..."
                />
              </label>
            </div>
            <label className="admin-field">
              Nội dung thông báo *
              <textarea
                rows={3}
                required
                value={notifMessage}
                onChange={(e) => setNotifMessage(e.target.value)}
                placeholder="Nhập lời nhắn gửi tới học sinh..."
              />
            </label>
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontSize: '0.84rem',
              }}
            >
              <input
                type="checkbox"
                checked={notifSendEmail}
                onChange={(e) => setNotifSendEmail(e.target.checked)}
              />
              Gửi đồng thời qua email Resend tới học sinh
            </label>
            <div>
              <button type="submit" className="admin-btn admin-btn-primary" disabled={busy}>
                <Bell size={15} /> {busy ? 'Đang gửi...' : 'Gửi thông báo ngay'}
              </button>
            </div>
          </form>
        )}

        {loading && <p>Đang tải danh sách học sinh...</p>}
        {!loading && filteredStudents.length === 0 && (
          <p style={{ color: '#4f685d' }}>
            Chưa có học sinh nào. Bấm <strong>"➕ Thêm học sinh"</strong> để thêm học sinh vào lớp!
          </p>
        )}

        {filteredStudents.length > 0 && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ width: '2.2rem' }}>
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả học sinh"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th>SBD</th>
                  <th>Học sinh</th>
                  <th>Lớp</th>
                  <th>Email</th>
                  <th>Nguồn</th>
                  <th>Số bài</th>
                  <th>Điểm TB</th>
                  <th>Cao nhất</th>
                  <th>Gần nhất</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {pagination.items.map((r) => {
                  const isGuest = r.id.startsWith('guest:');
                  const isChecked = selectedIds.includes(r.id);
                  return (
                    <tr key={r.id}>
                      <td>
                        <input
                          type="checkbox"
                          disabled={isGuest}
                          checked={isChecked}
                          onChange={() => toggleStudent(r.id)}
                          title={isGuest ? 'Học sinh thi tự do chưa có tài khoản' : 'Chọn học sinh'}
                        />
                      </td>
                      <td>{r.studentCode || '—'}</td>
                      <td>
                        <strong>{r.fullName}</strong>
                        {r.notes && (
                          <div style={{ fontSize: '0.74rem', color: '#5c756a' }}>{r.notes}</div>
                        )}
                      </td>
                      <td>{r.studentClass || '—'}</td>
                      <td>{r.email || '—'}</td>
                      <td>
                        <span className="admin-badge">
                          {r.source === 'both'
                            ? 'Lớp & Thi'
                            : r.source === 'roster'
                              ? 'Danh sách lớp'
                              : 'Đã làm đề'}
                        </span>
                      </td>
                      <td>{r.attempts}</td>
                      <td>{r.attempts ? `${r.avgPercentage}%` : '—'}</td>
                      <td>{r.attempts ? `${r.bestPercentage}%` : '—'}</td>
                      <td>{r.lastSubmittedAt ? formatVietnamDateTime(r.lastSubmittedAt) : '—'}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                          {!isGuest && (
                            <>
                              <button
                                type="button"
                                className="admin-btn admin-btn-secondary"
                                title="Giao bài cho em này"
                                onClick={() => openPanelForStudent('assign-lesson', r)}
                              >
                                Giao bài
                              </button>
                              <button
                                type="button"
                                className="admin-btn admin-btn-secondary"
                                title="Gửi thông báo cho em này"
                                onClick={() => openPanelForStudent('send-notice', r)}
                              >
                                <Bell size={13} />
                              </button>
                            </>
                          )}
                          {r.rosterId && (
                            <button
                              type="button"
                              className="admin-btn admin-btn-danger"
                              title="Xóa khỏi danh sách lớp"
                              onClick={() => void handleRemoveStudent(r)}
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination
          page={pagination.page}
          totalItems={filteredStudents.length}
          pageSize={ADMIN_PAGE_SIZE}
          itemLabel="học sinh"
          onPageChange={setPage}
        />
      </div>

      <div className="admin-card">
        <h2 style={{ marginTop: 0, fontSize: '1.12rem' }}>
          📋 Bài học &amp; Đề thi đã giao ({assignments.length})
        </h2>
        {assignments.length === 0 ? (
          <p style={{ color: '#4f685d', marginBottom: 0 }}>
            Chưa có bài học hay đề thi nào được giao. Hãy chọn học sinh hoặc lớp phía trên để giao
            bài!
          </p>
        ) : (
          <div style={{ display: 'grid', gap: '0.7rem' }}>
            {assignments.map((a) => {
              const completedCount = a.recipients.filter((r) => r.status === 'completed').length;
              const isExpanded = expandedAssignmentId === a.id;
              return (
                <div
                  key={a.id}
                  style={{
                    border: '1.5px solid #d5e9de',
                    borderRadius: '0.85rem',
                    padding: '0.85rem 1rem',
                    background: '#ffffff',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      gap: '0.5rem',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          display: 'flex',
                          gap: '0.4rem',
                          flexWrap: 'wrap',
                          marginBottom: '0.25rem',
                        }}
                      >
                        <span className="admin-badge">
                          {a.assignmentType === 'exam'
                            ? '📝 Đề thi'
                            : a.assignmentType === 'lesson'
                              ? '📚 Bài học'
                              : '✏️ Bài tập'}
                        </span>
                        <span className="admin-badge">
                          Hoàn thành: {completedCount}/{a.recipients.length}
                        </span>
                        {a.targetClass && <span className="admin-badge">Lớp {a.targetClass}</span>}
                        {a.dueAt && (
                          <span className="admin-badge">Hạn: {formatVietnamDateTime(a.dueAt)}</span>
                        )}
                      </div>
                      <strong style={{ color: '#12201a' }}>{a.title}</strong>
                      <div style={{ fontSize: '0.78rem', color: '#5c756a' }}>
                        Giao lúc {formatVietnamDateTime(a.createdAt)}
                        {a.description ? ` · ${a.description}` : ''}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button
                        type="button"
                        className="admin-btn admin-btn-secondary"
                        onClick={() => setExpandedAssignmentId(isExpanded ? null : a.id)}
                      >
                        {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        Chi tiết ({a.recipients.length})
                      </button>
                      <button
                        type="button"
                        className="admin-btn admin-btn-danger"
                        onClick={() => void handleDeleteAssignment(a.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="admin-table-wrap" style={{ marginTop: '0.75rem' }}>
                      <table className="admin-table">
                        <thead>
                          <tr>
                            <th>SBD</th>
                            <th>Học sinh</th>
                            <th>Lớp</th>
                            <th>Trạng thái</th>
                            <th>Điểm thi</th>
                            <th>Hoàn thành lúc</th>
                          </tr>
                        </thead>
                        <tbody>
                          {a.recipients.map((rec) => (
                            <tr key={rec.studentId}>
                              <td>{rec.studentCode || '—'}</td>
                              <td>{rec.studentName}</td>
                              <td>{rec.studentClass || '—'}</td>
                              <td>
                                {rec.status === 'completed'
                                  ? '✅ Đã hoàn thành'
                                  : rec.status === 'in_progress'
                                    ? '📖 Đang làm'
                                    : '⏳ Chưa làm'}
                              </td>
                              <td>
                                {rec.examBestPercentage !== null
                                  ? `${rec.examBestPercentage}% (${rec.examAttemptCount} lượt)`
                                  : '—'}
                              </td>
                              <td>
                                {rec.completedAt ? formatVietnamDateTime(rec.completedAt) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
