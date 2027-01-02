import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  FolderInput,
  GitMerge,
  Pencil,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { apiRequest } from '../../../lib/api-client';
import {
  fetchQuizBankHierarchy,
  type QuizBankHierarchyChapter,
  type QuizBankHierarchyLesson,
  type QuizBankHierarchySubject,
  type QuizBankQuestionType,
} from '../../../lib/exam/quizbankApi';

type TaxonomyNodeLevel = 'subject' | 'chapter' | 'lesson' | 'question_type';
type ChildTaxonomyLevel = Exclude<TaxonomyNodeLevel, 'subject'>;

interface D1TaxonomyManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChanged: (message: string) => void;
}

interface ActiveAction {
  kind: 'rename' | 'merge' | 'move';
  level: TaxonomyNodeLevel;
  id: number;
}

interface DuplicateGroup {
  key: string;
  level: ChildTaxonomyLevel;
  parentLabel: string;
  subjectId: number;
  chapterId?: number;
  lessonId?: number;
  name: string;
  nodes: Array<{ id: number; name: string; slug: string; count: number }>;
}

const LEVEL_LABEL: Record<TaxonomyNodeLevel, string> = {
  subject: 'Lớp / Môn',
  chapter: 'Chương',
  lesson: 'Bài',
  question_type: 'Dạng',
};

function normName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function getNodeCount(
  node:
    | QuizBankHierarchySubject
    | QuizBankHierarchyChapter
    | QuizBankHierarchyLesson
    | QuizBankQuestionType,
): number {
  return Number((node as { question_count?: number }).question_count ?? 0);
}

export function D1TaxonomyManagerModal({
  isOpen,
  onClose,
  onChanged,
}: D1TaxonomyManagerModalProps) {
  const [hierarchy, setHierarchy] = useState<QuizBankHierarchySubject[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [search, setSearch] = useState('');

  const [openSubjects, setOpenSubjects] = useState<number[]>([]);
  const [openChapters, setOpenChapters] = useState<number[]>([]);
  const [openLessons, setOpenLessons] = useState<number[]>([]);

  const [activeAction, setActiveAction] = useState<ActiveAction | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [mergeTargetId, setMergeTargetId] = useState<number>(0);

  // Move target selection state
  const [moveSubjectId, setMoveSubjectId] = useState<number>(0);
  const [moveChapterId, setMoveChapterId] = useState<number>(0);
  const [moveLessonId, setMoveLessonId] = useState<number>(0);

  const loadHierarchy = useCallback(async (expandFirst = false) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchQuizBankHierarchy(true);
      setHierarchy(data);
      if (expandFirst && data[0]) {
        setOpenSubjects((prev) => (prev.length > 0 ? prev : [data[0]!.id]));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được cây chuyên mục D1.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setActiveAction(null);
    setStatusMsg('');
    setError('');
    setSearch('');
    void loadHierarchy(true);
  }, [isOpen, loadHierarchy]);

  const toggleId = (setter: React.Dispatch<React.SetStateAction<number[]>>, id: number) => {
    setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  // Detect duplicate sibling names under the same parent
  const duplicateGroups = useMemo<DuplicateGroup[]>(() => {
    const groups: DuplicateGroup[] = [];

    for (const s of hierarchy) {
      // Duplicate chapters inside subject
      const chMap = new Map<string, DuplicateGroup['nodes']>();
      for (const c of s.chapters) {
        const k = normName(c.name);
        const list = chMap.get(k) ?? [];
        list.push({ id: c.id, name: c.name, slug: c.slug, count: getNodeCount(c) });
        chMap.set(k, list);
      }
      for (const [k, nodes] of chMap.entries()) {
        if (nodes.length > 1) {
          groups.push({
            key: `chapter:${s.id}:${k}`,
            level: 'chapter',
            parentLabel: s.name,
            subjectId: s.id,
            name: nodes[0]!.name,
            nodes,
          });
        }
      }

      // Duplicate lessons inside chapter
      for (const c of s.chapters) {
        const lMap = new Map<string, DuplicateGroup['nodes']>();
        for (const l of c.lessons) {
          const k = normName(l.name);
          const list = lMap.get(k) ?? [];
          list.push({ id: l.id, name: l.name, slug: l.slug, count: getNodeCount(l) });
          lMap.set(k, list);
        }
        for (const [k, nodes] of lMap.entries()) {
          if (nodes.length > 1) {
            groups.push({
              key: `lesson:${c.id}:${k}`,
              level: 'lesson',
              parentLabel: `${s.name} › ${c.name}`,
              subjectId: s.id,
              chapterId: c.id,
              name: nodes[0]!.name,
              nodes,
            });
          }
        }

        // Duplicate question_types inside lesson
        for (const l of c.lessons) {
          const qtMap = new Map<string, DuplicateGroup['nodes']>();
          for (const qt of l.question_types) {
            const k = normName(qt.name);
            const list = qtMap.get(k) ?? [];
            list.push({ id: qt.id, name: qt.name, slug: qt.slug, count: getNodeCount(qt) });
            qtMap.set(k, list);
          }
          for (const [k, nodes] of qtMap.entries()) {
            if (nodes.length > 1) {
              groups.push({
                key: `qt:${l.id}:${k}`,
                level: 'question_type',
                parentLabel: `${s.name} › ${c.name} › ${l.name}`,
                subjectId: s.id,
                chapterId: c.id,
                lessonId: l.id,
                name: nodes[0]!.name,
                nodes,
              });
            }
          }
        }
      }
    }

    return groups;
  }, [hierarchy]);

  // Flat candidate lists for merge targets
  const allByLevel = useMemo(() => {
    const subjects: Array<{
      id: number;
      name: string;
      pathLabel: string;
      count: number;
      parentId: number;
    }> = [];
    const chapters: Array<{
      id: number;
      name: string;
      pathLabel: string;
      count: number;
      parentId: number;
    }> = [];
    const lessons: Array<{
      id: number;
      name: string;
      pathLabel: string;
      count: number;
      parentId: number;
    }> = [];
    const questionTypes: Array<{
      id: number;
      name: string;
      pathLabel: string;
      count: number;
      parentId: number;
    }> = [];

    for (const s of hierarchy) {
      subjects.push({
        id: s.id,
        name: s.name,
        pathLabel: s.name,
        count: getNodeCount(s),
        parentId: 0,
      });
      for (const c of s.chapters) {
        chapters.push({
          id: c.id,
          name: c.name,
          pathLabel: `${s.name} › ${c.name}`,
          count: getNodeCount(c),
          parentId: s.id,
        });
        for (const l of c.lessons) {
          lessons.push({
            id: l.id,
            name: l.name,
            pathLabel: `${s.name} › ${c.name} › ${l.name}`,
            count: getNodeCount(l),
            parentId: c.id,
          });
          for (const qt of l.question_types) {
            questionTypes.push({
              id: qt.id,
              name: qt.name,
              pathLabel: `${s.name} › ${c.name} › ${l.name} › ${qt.name}`,
              count: getNodeCount(qt),
              parentId: l.id,
            });
          }
        }
      }
    }

    return {
      subject: subjects,
      chapter: chapters,
      lesson: lessons,
      question_type: questionTypes,
    };
  }, [hierarchy]);

  const keyword = normName(search);

  const filteredHierarchy = useMemo(() => {
    if (!keyword) return hierarchy;
    const out: QuizBankHierarchySubject[] = [];
    for (const s of hierarchy) {
      const sMatch = normName(s.name).includes(keyword);
      const nextChapters: QuizBankHierarchyChapter[] = [];
      for (const c of s.chapters) {
        const cMatch = sMatch || normName(c.name).includes(keyword);
        const nextLessons: QuizBankHierarchyLesson[] = [];
        for (const l of c.lessons) {
          const lMatch = cMatch || normName(l.name).includes(keyword);
          const nextQts = lMatch
            ? l.question_types
            : l.question_types.filter((qt) => normName(qt.name).includes(keyword));
          if (lMatch || nextQts.length > 0) {
            nextLessons.push({ ...l, question_types: nextQts });
          }
        }
        if (cMatch || nextLessons.length > 0) {
          nextChapters.push({ ...c, lessons: nextLessons });
        }
      }
      if (sMatch || nextChapters.length > 0) {
        out.push({ ...s, chapters: nextChapters });
      }
    }
    return out;
  }, [hierarchy, keyword]);

  if (!isOpen) return null;

  const isActionOpen = (kind: ActiveAction['kind'], level: TaxonomyNodeLevel, id: number) =>
    activeAction?.kind === kind && activeAction.level === level && activeAction.id === id;

  const openRename = (level: TaxonomyNodeLevel, id: number, currentName: string) => {
    if (isActionOpen('rename', level, id)) {
      setActiveAction(null);
      return;
    }
    setActiveAction({ kind: 'rename', level, id });
    setRenameValue(currentName);
    setError('');
  };

  const openMerge = (
    level: TaxonomyNodeLevel,
    id: number,
    currentName: string,
    parentId: number,
    preferredTargetId?: number,
  ) => {
    if (isActionOpen('merge', level, id)) {
      setActiveAction(null);
      return;
    }
    setActiveAction({ kind: 'merge', level, id });
    const candidates = allByLevel[level].filter((item) => item.id !== id);
    const sameNameSibling = candidates.find(
      (item) => item.parentId === parentId && normName(item.name) === normName(currentName),
    );
    const firstSibling = candidates.find((item) => item.parentId === parentId);
    setMergeTargetId(
      preferredTargetId ?? sameNameSibling?.id ?? firstSibling?.id ?? candidates[0]?.id ?? 0,
    );
    setError('');
  };

  const openMove = (
    level: ChildTaxonomyLevel,
    id: number,
    currentSubjectId: number,
    currentChapterId?: number,
    currentLessonId?: number,
  ) => {
    if (isActionOpen('move', level, id)) {
      setActiveAction(null);
      return;
    }
    setActiveAction({ kind: 'move', level, id });
    setError('');

    if (level === 'chapter') {
      const altSub = hierarchy.find((s) => s.id !== currentSubjectId);
      setMoveSubjectId(altSub?.id ?? currentSubjectId);
      setMoveChapterId(0);
      setMoveLessonId(0);
    } else if (level === 'lesson') {
      setMoveSubjectId(currentSubjectId);
      const sub = hierarchy.find((s) => s.id === currentSubjectId);
      const altChap = sub?.chapters.find((c) => c.id !== currentChapterId);
      setMoveChapterId(altChap?.id ?? 0);
      setMoveLessonId(0);
    } else {
      setMoveSubjectId(currentSubjectId);
      setMoveChapterId(currentChapterId ?? 0);
      const sub = hierarchy.find((s) => s.id === currentSubjectId);
      const chap = sub?.chapters.find((c) => c.id === currentChapterId);
      const altLesson = chap?.lessons.find((l) => l.id !== currentLessonId);
      setMoveLessonId(altLesson?.id ?? 0);
    }
  };

  const jumpToDuplicate = (group: DuplicateGroup) => {
    setOpenSubjects((prev) => (prev.includes(group.subjectId) ? prev : [...prev, group.subjectId]));
    if (group.chapterId) {
      setOpenChapters((prev) =>
        prev.includes(group.chapterId!) ? prev : [...prev, group.chapterId!],
      );
    }
    if (group.lessonId) {
      setOpenLessons((prev) =>
        prev.includes(group.lessonId!) ? prev : [...prev, group.lessonId!],
      );
    }
    const targetNode = group.nodes[0]!;
    const sourceNode = group.nodes[1]!;
    const parentId =
      group.level === 'chapter'
        ? group.subjectId
        : group.level === 'lesson'
          ? group.chapterId!
          : group.lessonId!;
    openMerge(group.level, sourceNode.id, sourceNode.name, parentId, targetNode.id);
  };

  const finishMutation = async (message: string) => {
    setActiveAction(null);
    setStatusMsg(message);
    onChanged(message);
    await loadHierarchy(false);
  };

  const handleRenameSubmit = async (level: TaxonomyNodeLevel, id: number) => {
    const nextName = renameValue.trim();
    if (!nextName) {
      setError('Tên chuyên mục không được để trống.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await apiRequest(`/api/v1/admin/bank/taxonomy/${level}/${id}`, {
        method: 'PATCH',
        body: { name: nextName },
      });
      await finishMutation(`✅ Đã đổi tên ${LEVEL_LABEL[level]} thành "${nextName}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đổi tên chuyên mục.');
    } finally {
      setBusy(false);
    }
  };

  const handleReorder = async (
    level: ChildTaxonomyLevel,
    parentId: number,
    siblings: readonly { id: number; name: string }[],
    index: number,
    direction: -1 | 1,
  ) => {
    const swapIdx = index + direction;
    if (swapIdx < 0 || swapIdx >= siblings.length) return;
    const orderedIds = siblings.map((s) => s.id);
    const tmp = orderedIds[index]!;
    orderedIds[index] = orderedIds[swapIdx]!;
    orderedIds[swapIdx] = tmp;

    setBusy(true);
    setError('');
    try {
      await apiRequest('/api/v1/admin/bank/taxonomy/reorder', {
        method: 'POST',
        body: { level, parentId, orderedIds },
      });
      await finishMutation(
        `✅ Đã cập nhật thứ tự ${LEVEL_LABEL[level]} "${siblings[index]!.name}".`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể đổi thứ tự chuyên mục.');
    } finally {
      setBusy(false);
    }
  };

  const handleMergeSubmit = async (
    level: TaxonomyNodeLevel,
    sourceId: number,
    sourceName: string,
  ) => {
    if (!mergeTargetId || mergeTargetId === sourceId) {
      setError('Vui lòng chọn chuyên mục đích khác với chuyên mục nguồn.');
      return;
    }
    const targetInfo = allByLevel[level].find((item) => item.id === mergeTargetId);
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest<{ movedQuestions: number }>(
        '/api/v1/admin/bank/taxonomy/merge',
        {
          method: 'POST',
          body: { level, sourceId, targetId: mergeTargetId },
        },
      );
      await finishMutation(
        `✅ Đã gộp ${LEVEL_LABEL[level]} "${sourceName}" vào "${targetInfo?.name ?? `#${mergeTargetId}`}" (${res.movedQuestions} câu hỏi).`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể gộp chuyên mục.');
    } finally {
      setBusy(false);
    }
  };

  const handleMoveSubmit = async (
    level: ChildTaxonomyLevel,
    id: number,
    name: string,
    targetParentId: number,
  ) => {
    if (!targetParentId) {
      setError('Vui lòng chọn mục cha đích.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await apiRequest('/api/v1/admin/bank/taxonomy/move', {
        method: 'POST',
        body: { level, id, targetParentId },
      });
      await finishMutation(`✅ Đã chuyển ${LEVEL_LABEL[level]} "${name}" sang mục cha mới.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể chuyển chuyên mục.');
    } finally {
      setBusy(false);
    }
  };

  const renderInlinePanel = (
    level: TaxonomyNodeLevel,
    nodeId: number,
    nodeName: string,
    parentId: number,
    currentSubjectId: number,
    currentChapterId?: number,
    currentLessonId?: number,
  ) => {
    if (!activeAction || activeAction.level !== level || activeAction.id !== nodeId) {
      return null;
    }

    if (activeAction.kind === 'rename') {
      return (
        <div className="qb-tax-panel">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
            <input
              type="text"
              className="qb-tax-input"
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              placeholder={`Tên ${LEVEL_LABEL[level]} mới...`}
              autoFocus
            />
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={busy || !renameValue.trim()}
              onClick={() => void handleRenameSubmit(level, nodeId)}
            >
              Lưu tên
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => setActiveAction(null)}
            >
              Hủy
            </button>
          </div>
        </div>
      );
    }

    if (activeAction.kind === 'merge') {
      const candidates = allByLevel[level].filter((item) => item.id !== nodeId);
      const siblings = candidates.filter((item) => item.parentId === parentId);
      const others = candidates.filter((item) => item.parentId !== parentId);
      const sourceInfo = allByLevel[level].find((item) => item.id === nodeId);
      const targetInfo = candidates.find((item) => item.id === mergeTargetId);

      return (
        <div className="qb-tax-panel qb-tax-panel--warn">
          <div style={{ fontSize: '0.8rem', color: '#78350f', marginBottom: '0.4rem' }}>
            Gộp <strong>{nodeName}</strong> (ID #{nodeId}, {sourceInfo?.count ?? 0} câu) vào chuyên
            mục đích. Toàn bộ mục con và câu hỏi sẽ chuyển sang mục đích, mục nguồn sẽ bị xóa.
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
            <select
              className="qb-tax-select"
              value={mergeTargetId || ''}
              onChange={(e) => setMergeTargetId(Number(e.target.value))}
            >
              {siblings.length > 0 && (
                <optgroup label="Cùng mục cha">
                  {siblings.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} (#{item.id} · {item.count} câu)
                    </option>
                  ))}
                </optgroup>
              )}
              {others.length > 0 && (
                <optgroup label="Mục cha khác">
                  {others.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.pathLabel} (#{item.id} · {item.count} câu)
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={busy || !mergeTargetId}
              onClick={() => void handleMergeSubmit(level, nodeId, nodeName)}
            >
              <GitMerge size={14} /> Xác nhận gộp
              {targetInfo ? ` → #${targetInfo.id}` : ''}
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => setActiveAction(null)}
            >
              Hủy
            </button>
          </div>
        </div>
      );
    }

    if (activeAction.kind === 'move' && level !== 'subject') {
      const selectedSub = hierarchy.find((s) => s.id === moveSubjectId);
      const selectedChap = selectedSub?.chapters.find((c) => c.id === moveChapterId);
      const targetParentId =
        level === 'chapter' ? moveSubjectId : level === 'lesson' ? moveChapterId : moveLessonId;
      const isSameParent =
        (level === 'chapter' && targetParentId === currentSubjectId) ||
        (level === 'lesson' && targetParentId === currentChapterId) ||
        (level === 'question_type' && targetParentId === currentLessonId);

      return (
        <div className="qb-tax-panel">
          <div style={{ fontSize: '0.8rem', color: '#334155', marginBottom: '0.4rem' }}>
            Chuyển <strong>{nodeName}</strong> sang mục cha mới (tự đồng bộ toàn bộ câu hỏi bên
            trong):
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
            <select
              className="qb-tax-select"
              value={moveSubjectId || ''}
              onChange={(e) => {
                const nextSubId = Number(e.target.value);
                setMoveSubjectId(nextSubId);
                const nextSub = hierarchy.find((s) => s.id === nextSubId);
                const nextChapId = nextSub?.chapters[0]?.id ?? 0;
                setMoveChapterId(nextChapId);
                setMoveLessonId(nextSub?.chapters[0]?.lessons[0]?.id ?? 0);
              }}
            >
              {hierarchy.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            {(level === 'lesson' || level === 'question_type') && (
              <select
                className="qb-tax-select"
                value={moveChapterId || ''}
                onChange={(e) => {
                  const nextChapId = Number(e.target.value);
                  setMoveChapterId(nextChapId);
                  const nextChap = selectedSub?.chapters.find((c) => c.id === nextChapId);
                  setMoveLessonId(nextChap?.lessons[0]?.id ?? 0);
                }}
              >
                <option value="">— Chọn chương —</option>
                {(selectedSub?.chapters ?? [])
                  .filter((c) => !(level === 'lesson' && c.id === currentChapterId))
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} (#{c.id})
                    </option>
                  ))}
              </select>
            )}

            {level === 'question_type' && (
              <select
                className="qb-tax-select"
                value={moveLessonId || ''}
                onChange={(e) => setMoveLessonId(Number(e.target.value))}
              >
                <option value="">— Chọn bài —</option>
                {(selectedChap?.lessons ?? [])
                  .filter((l) => l.id !== currentLessonId)
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} (#{l.id})
                    </option>
                  ))}
              </select>
            )}

            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={busy || !targetParentId || isSameParent}
              onClick={() => void handleMoveSubmit(level, nodeId, nodeName, targetParentId)}
            >
              <FolderInput size={14} /> Chuyển
            </button>
            <button
              type="button"
              className="admin-btn admin-btn-secondary"
              onClick={() => setActiveAction(null)}
            >
              Hủy
            </button>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Quản lý cây chuyên mục Ngân hàng D1"
    >
      <div className="admin-modal" style={{ maxWidth: 940 }}>
        <div className="admin-modal__head">
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem' }}>
              🗂️ Quản lý cây chuyên mục Ngân hàng D1
            </h3>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: '#4f685d' }}>
              Chỉ dành cho Admin: sắp xếp thứ tự (↑/↓), sửa tên, gộp mục trùng và chuyển mục cha —
              tự đồng bộ bảng <code>questions</code> &amp; xóa cache ngay.
            </p>
          </div>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            aria-label="Đóng"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        {error && <div className="admin-alert is-error">{error}</div>}
        {statusMsg && <div className="admin-alert is-success">{statusMsg}</div>}

        {duplicateGroups.length > 0 && (
          <div className="qb-tax-dup-banner">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700 }}>
              <AlertTriangle size={16} />
              Phát hiện {duplicateGroups.length} nhóm chuyên mục trùng tên trong cùng mục cha:
            </div>
            <div className="qb-tax-dup-list">
              {duplicateGroups.map((group) => (
                <div key={group.key} className="qb-tax-dup-item">
                  <span>
                    <strong>{LEVEL_LABEL[group.level]}</strong> &ldquo;{group.name}&rdquo; trong{' '}
                    <em>{group.parentLabel}</em> ({group.nodes.length} mục:{' '}
                    {group.nodes.map((n) => `#${n.id} (${n.count} câu)`).join(', ')})
                  </span>
                  <button
                    type="button"
                    className="qb-tax-icon-btn"
                    onClick={() => jumpToDuplicate(group)}
                  >
                    <GitMerge size={13} /> Gộp ngay
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.5rem',
            alignItems: 'center',
            marginBottom: '0.75rem',
          }}
        >
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#64748b',
              }}
            />
            <input
              type="search"
              className="qb-tax-input"
              style={{ width: '100%', paddingLeft: '2rem' }}
              placeholder="Lọc nhanh tên lớp, chương, bài hoặc dạng..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="admin-btn admin-btn-secondary"
            disabled={loading || busy}
            onClick={() => void loadHierarchy(false)}
          >
            <RefreshCw size={14} /> Làm mới
          </button>
        </div>

        <div className="qb-tax-tree">
          {loading && hierarchy.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b' }}>
              Đang tải cây chuyên mục từ Cloudflare D1...
            </div>
          ) : filteredHierarchy.length === 0 ? (
            <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b' }}>
              Không tìm thấy chuyên mục phù hợp.
            </div>
          ) : (
            filteredHierarchy.map((subj) => {
              const sOpen = Boolean(keyword) || openSubjects.includes(subj.id);
              return (
                <div key={subj.id} className="qb-tax-node">
                  <div className="qb-tax-row qb-tax-row--subject">
                    <button
                      type="button"
                      className="qb-tax-toggle"
                      onClick={() => toggleId(setOpenSubjects, subj.id)}
                    >
                      <ChevronDown
                        size={14}
                        style={{ transform: sOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                      />
                      <span className="qb-tax-name">{subj.name}</span>
                      <span className="qb-tax-meta">
                        #{subj.id} · {getNodeCount(subj)} câu
                      </span>
                    </button>
                    <div className="qb-tax-actions">
                      <button
                        type="button"
                        className="qb-tax-icon-btn"
                        title="Sửa tên"
                        disabled={busy}
                        onClick={() => openRename('subject', subj.id, subj.name)}
                      >
                        <Pencil size={13} /> Sửa
                      </button>
                      <button
                        type="button"
                        className="qb-tax-icon-btn"
                        title="Gộp lớp/môn"
                        disabled={busy || hierarchy.length < 2}
                        onClick={() => openMerge('subject', subj.id, subj.name, 0)}
                      >
                        <GitMerge size={13} /> Gộp
                      </button>
                    </div>
                  </div>

                  {renderInlinePanel('subject', subj.id, subj.name, 0, subj.id)}

                  {sOpen && (
                    <div className="qb-tax-children">
                      {subj.chapters.map((chap, cIdx) => {
                        const cOpen = Boolean(keyword) || openChapters.includes(chap.id);
                        return (
                          <div key={chap.id} className="qb-tax-node">
                            <div className="qb-tax-row qb-tax-row--chapter">
                              <button
                                type="button"
                                className="qb-tax-toggle"
                                onClick={() => toggleId(setOpenChapters, chap.id)}
                              >
                                <ChevronDown
                                  size={13}
                                  style={{ transform: cOpen ? 'rotate(180deg)' : 'rotate(0deg)' }}
                                />
                                <span className="qb-dot qb-dot--chapter" />
                                <span className="qb-tax-name">{chap.name}</span>
                                <span className="qb-tax-meta">
                                  #{chap.id} · {getNodeCount(chap)} câu
                                </span>
                              </button>
                              <div className="qb-tax-actions">
                                <button
                                  type="button"
                                  className="qb-tax-icon-btn"
                                  title="Di chuyển lên"
                                  disabled={busy || cIdx === 0}
                                  onClick={() =>
                                    void handleReorder('chapter', subj.id, subj.chapters, cIdx, -1)
                                  }
                                >
                                  <ArrowUp size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="qb-tax-icon-btn"
                                  title="Di chuyển xuống"
                                  disabled={busy || cIdx === subj.chapters.length - 1}
                                  onClick={() =>
                                    void handleReorder('chapter', subj.id, subj.chapters, cIdx, 1)
                                  }
                                >
                                  <ArrowDown size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="qb-tax-icon-btn"
                                  title="Sửa tên"
                                  disabled={busy}
                                  onClick={() => openRename('chapter', chap.id, chap.name)}
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="qb-tax-icon-btn"
                                  title="Gộp chương"
                                  disabled={busy || allByLevel.chapter.length < 2}
                                  onClick={() => openMerge('chapter', chap.id, chap.name, subj.id)}
                                >
                                  <GitMerge size={13} />
                                </button>
                                <button
                                  type="button"
                                  className="qb-tax-icon-btn"
                                  title="Chuyển sang lớp khác"
                                  disabled={busy || hierarchy.length < 2}
                                  onClick={() => openMove('chapter', chap.id, subj.id)}
                                >
                                  <FolderInput size={13} />
                                </button>
                              </div>
                            </div>

                            {renderInlinePanel('chapter', chap.id, chap.name, subj.id, subj.id)}

                            {cOpen && (
                              <div className="qb-tax-children">
                                {chap.lessons.map((les, lIdx) => {
                                  const lOpen = Boolean(keyword) || openLessons.includes(les.id);
                                  return (
                                    <div key={les.id} className="qb-tax-node">
                                      <div className="qb-tax-row qb-tax-row--lesson">
                                        <button
                                          type="button"
                                          className="qb-tax-toggle"
                                          onClick={() => toggleId(setOpenLessons, les.id)}
                                        >
                                          <ChevronDown
                                            size={12}
                                            style={{
                                              transform: lOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                                            }}
                                          />
                                          <span className="qb-dot qb-dot--lesson" />
                                          <span className="qb-tax-name">{les.name}</span>
                                          <span className="qb-tax-meta">
                                            #{les.id} · {getNodeCount(les)} câu
                                          </span>
                                        </button>
                                        <div className="qb-tax-actions">
                                          <button
                                            type="button"
                                            className="qb-tax-icon-btn"
                                            title="Di chuyển lên"
                                            disabled={busy || lIdx === 0}
                                            onClick={() =>
                                              void handleReorder(
                                                'lesson',
                                                chap.id,
                                                chap.lessons,
                                                lIdx,
                                                -1,
                                              )
                                            }
                                          >
                                            <ArrowUp size={13} />
                                          </button>
                                          <button
                                            type="button"
                                            className="qb-tax-icon-btn"
                                            title="Di chuyển xuống"
                                            disabled={busy || lIdx === chap.lessons.length - 1}
                                            onClick={() =>
                                              void handleReorder(
                                                'lesson',
                                                chap.id,
                                                chap.lessons,
                                                lIdx,
                                                1,
                                              )
                                            }
                                          >
                                            <ArrowDown size={13} />
                                          </button>
                                          <button
                                            type="button"
                                            className="qb-tax-icon-btn"
                                            title="Sửa tên"
                                            disabled={busy}
                                            onClick={() => openRename('lesson', les.id, les.name)}
                                          >
                                            <Pencil size={13} />
                                          </button>
                                          <button
                                            type="button"
                                            className="qb-tax-icon-btn"
                                            title="Gộp bài"
                                            disabled={busy || allByLevel.lesson.length < 2}
                                            onClick={() =>
                                              openMerge('lesson', les.id, les.name, chap.id)
                                            }
                                          >
                                            <GitMerge size={13} />
                                          </button>
                                          <button
                                            type="button"
                                            className="qb-tax-icon-btn"
                                            title="Chuyển sang chương khác"
                                            disabled={busy || allByLevel.chapter.length < 2}
                                            onClick={() =>
                                              openMove('lesson', les.id, subj.id, chap.id)
                                            }
                                          >
                                            <FolderInput size={13} />
                                          </button>
                                        </div>
                                      </div>

                                      {renderInlinePanel(
                                        'lesson',
                                        les.id,
                                        les.name,
                                        chap.id,
                                        subj.id,
                                        chap.id,
                                      )}

                                      {lOpen && (
                                        <div className="qb-tax-children">
                                          {les.question_types.map((qt, qtIdx) => (
                                            <div key={qt.id} className="qb-tax-node">
                                              <div className="qb-tax-row qb-tax-row--qt">
                                                <div
                                                  className="qb-tax-toggle"
                                                  style={{ cursor: 'default' }}
                                                >
                                                  <span className="qb-dot qb-dot--medium" />
                                                  <span className="qb-tax-name">{qt.name}</span>
                                                  <span className="qb-tax-meta">
                                                    #{qt.id} · {getNodeCount(qt)} câu
                                                  </span>
                                                </div>
                                                <div className="qb-tax-actions">
                                                  <button
                                                    type="button"
                                                    className="qb-tax-icon-btn"
                                                    title="Di chuyển lên"
                                                    disabled={busy || qtIdx === 0}
                                                    onClick={() =>
                                                      void handleReorder(
                                                        'question_type',
                                                        les.id,
                                                        les.question_types,
                                                        qtIdx,
                                                        -1,
                                                      )
                                                    }
                                                  >
                                                    <ArrowUp size={13} />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    className="qb-tax-icon-btn"
                                                    title="Di chuyển xuống"
                                                    disabled={
                                                      busy ||
                                                      qtIdx === les.question_types.length - 1
                                                    }
                                                    onClick={() =>
                                                      void handleReorder(
                                                        'question_type',
                                                        les.id,
                                                        les.question_types,
                                                        qtIdx,
                                                        1,
                                                      )
                                                    }
                                                  >
                                                    <ArrowDown size={13} />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    className="qb-tax-icon-btn"
                                                    title="Sửa tên"
                                                    disabled={busy}
                                                    onClick={() =>
                                                      openRename('question_type', qt.id, qt.name)
                                                    }
                                                  >
                                                    <Pencil size={13} />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    className="qb-tax-icon-btn"
                                                    title="Gộp dạng"
                                                    disabled={
                                                      busy || allByLevel.question_type.length < 2
                                                    }
                                                    onClick={() =>
                                                      openMerge(
                                                        'question_type',
                                                        qt.id,
                                                        qt.name,
                                                        les.id,
                                                      )
                                                    }
                                                  >
                                                    <GitMerge size={13} />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    className="qb-tax-icon-btn"
                                                    title="Chuyển sang bài khác"
                                                    disabled={busy || allByLevel.lesson.length < 2}
                                                    onClick={() =>
                                                      openMove(
                                                        'question_type',
                                                        qt.id,
                                                        subj.id,
                                                        chap.id,
                                                        les.id,
                                                      )
                                                    }
                                                  >
                                                    <FolderInput size={13} />
                                                  </button>
                                                </div>
                                              </div>
                                              {renderInlinePanel(
                                                'question_type',
                                                qt.id,
                                                qt.name,
                                                les.id,
                                                subj.id,
                                                chap.id,
                                                les.id,
                                              )}
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.85rem' }}>
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
