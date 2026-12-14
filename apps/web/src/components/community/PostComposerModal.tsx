import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type ChangeEvent,
  type SyntheticEvent,
} from 'react';
import type {
  CommunityContextType,
  CommunityDifficulty,
  CommunityPostDetail,
  CommunityPostType,
  PublicUser,
} from '@toan1/shared';
import { ImagePlus, Link2Off, Pin, Sparkles, Trash2, X } from 'lucide-react';
import {
  COMMUNITY_GRADES,
  DIFFICULTY_META,
  POST_TYPE_META,
  compressImageToDataUrl,
  createCommunityPost,
  updateCommunityPost,
} from '../../lib/community/api';
import CommunityMathContent from './CommunityMathContent';
import { MathQuickToolbar } from './MathQuickToolbar';

export interface ComposerContextInfo {
  contextType: CommunityContextType;
  contextRef: string;
  contextTitle: string;
}

interface PostComposerModalProps {
  open: boolean;
  user: PublicUser;
  initialPost?: CommunityPostDetail | null;
  defaultType?: CommunityPostType;
  defaultGrade?: string;
  defaultContext?: ComposerContextInfo | null;
  onClose: () => void;
  onSaved: (post: CommunityPostDetail, isEdit: boolean) => void;
}

const POST_TYPES: readonly CommunityPostType[] = ['exercise', 'question', 'discussion', 'article'];
const DIFFICULTIES: readonly CommunityDifficulty[] = ['easy', 'medium', 'hard'];

export function PostComposerModal({
  open,
  user,
  initialPost,
  defaultType = 'exercise',
  defaultGrade = 'Chung',
  defaultContext = null,
  onClose,
  onSaved,
}: PostComposerModalProps) {
  const isEdit = Boolean(initialPost);
  const canPin = user.role === 'admin' || user.role === 'teacher';

  const [postType, setPostType] = useState<CommunityPostType>(defaultType);
  const [title, setTitle] = useState('');
  const [grade, setGrade] = useState(defaultGrade);
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<CommunityDifficulty>('medium');
  const [tagsText, setTagsText] = useState('');
  const [bodyMd, setBodyMd] = useState('');
  const [hintMd, setHintMd] = useState('');
  const [solutionMd, setSolutionMd] = useState('');
  const [showExtras, setShowExtras] = useState(false);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isPinned, setIsPinned] = useState(false);
  const [activeContext, setActiveContext] = useState<ComposerContextInfo | null>(defaultContext);

  const [previewBody, setPreviewBody] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (initialPost) {
      setPostType(initialPost.postType);
      setTitle(initialPost.title);
      setGrade(initialPost.grade || 'Chung');
      setTopic(initialPost.topic || '');
      setDifficulty(initialPost.difficulty);
      setTagsText(initialPost.tags.join(', '));
      setBodyMd(initialPost.bodyMd);
      setHintMd(initialPost.hintMd || '');
      setSolutionMd(initialPost.solutionMd || '');
      setShowExtras(Boolean(initialPost.hintMd || initialPost.solutionMd));
      setImageUrl(initialPost.imageUrl);
      setIsPinned(initialPost.isPinned);
      setActiveContext(
        initialPost.contextRef
          ? {
              contextType: initialPost.contextType,
              contextRef: initialPost.contextRef,
              contextTitle: initialPost.contextTitle || initialPost.contextRef,
            }
          : null,
      );
    } else {
      setPostType(defaultType);
      setTitle('');
      setGrade(COMMUNITY_GRADES.includes(defaultGrade) ? defaultGrade : 'Chung');
      setTopic('');
      setDifficulty('medium');
      setTagsText('');
      setBodyMd('');
      setHintMd('');
      setSolutionMd('');
      setShowExtras(defaultType === 'exercise');
      setImageUrl(null);
      setIsPinned(false);
      setActiveContext(defaultContext);
    }
    setPreviewBody(false);
    setError('');
  }, [open, initialPost, defaultType, defaultGrade, defaultContext]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    setImageBusy(true);
    setError('');
    try {
      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không xử lý được ảnh tải lên.');
    } finally {
      setImageBusy(false);
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    void handleImageFile(file);
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void handleImageFile(file);
          break;
        }
      }
    }
  };

  const handleSubmit = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    const trimmedTitle = title.trim();
    const trimmedBody = bodyMd.trim();
    if (trimmedTitle.length < 3) {
      setError('Tiêu đề cần ít nhất 3 ký tự.');
      return;
    }
    if (trimmedBody.length < 5) {
      setError('Nội dung cần ít nhất 5 ký tự.');
      return;
    }

    const tags = tagsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 6);

    setBusy(true);
    try {
      if (initialPost) {
        const updated = await updateCommunityPost(initialPost.id, {
          postType,
          title: trimmedTitle,
          bodyMd: trimmedBody,
          hintMd: hintMd.trim(),
          solutionMd: solutionMd.trim(),
          grade,
          topic: topic.trim(),
          difficulty,
          tags,
          imageUrl,
          ...(canPin ? { isPinned } : {}),
        });
        onSaved(updated, true);
      } else {
        const created = await createCommunityPost({
          postType,
          title: trimmedTitle,
          bodyMd: trimmedBody,
          hintMd: hintMd.trim(),
          solutionMd: solutionMd.trim(),
          grade,
          topic: topic.trim(),
          difficulty,
          tags,
          imageUrl,
          contextType: activeContext?.contextType ?? 'general',
          contextRef: activeContext?.contextRef ?? null,
          contextTitle: activeContext?.contextTitle ?? null,
          ...(canPin ? { isPinned } : {}),
        });
        onSaved(created, false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể lưu bài viết. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  const showDifficulty = postType === 'exercise' || postType === 'question';

  return (
    <div
      className="cm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cm-composer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <form className="cm-modal" onSubmit={handleSubmit}>
        <div className="cm-modal__head">
          <div>
            <h2 id="cm-composer-title" className="cm-modal__title">
              {isEdit ? '✏️ Chỉnh sửa bài viết' : '✨ Đăng bài tập mới / Tạo thảo luận'}
            </h2>
            <p className="cm-modal__sub">
              Hỗ trợ công thức LaTeX (<code>$...$</code>, <code>$$...$$</code>), dán ảnh trực tiếp
              (Ctrl+V) và thẻ ẩn đáp án <code>||...||</code>.
            </p>
          </div>
          <button
            type="button"
            className="cm-icon-btn"
            aria-label="Đóng hộp thoại"
            disabled={busy}
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="cm-modal__body">
          {activeContext && (
            <div className="cm-context-chip">
              <span>
                🔗 Gắn với{' '}
                <strong>
                  {activeContext.contextType === 'exam' ? 'Đề thi' : 'Bài học'}:{' '}
                  {activeContext.contextTitle}
                </strong>
              </span>
              {!isEdit && (
                <button
                  type="button"
                  className="cm-link-btn"
                  onClick={() => setActiveContext(null)}
                  title="Bỏ liên kết"
                >
                  <Link2Off size={13} /> Gỡ liên kết
                </button>
              )}
            </div>
          )}

          <div className="cm-type-grid" role="radiogroup" aria-label="Loại bài đăng">
            {POST_TYPES.map((typeKey) => {
              const meta = POST_TYPE_META[typeKey];
              const active = postType === typeKey;
              return (
                <button
                  key={typeKey}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={`cm-type-option ${active ? 'is-active' : ''}`}
                  onClick={() => {
                    setPostType(typeKey);
                    if (typeKey === 'exercise') setShowExtras(true);
                  }}
                >
                  <span className="cm-type-option__title">
                    {meta.emoji} {meta.label}
                  </span>
                  <span className="cm-type-option__desc">{meta.description}</span>
                </button>
              );
            })}
          </div>

          <label className="cm-field">
            <span>Tiêu đề *</span>
            <input
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                postType === 'exercise'
                  ? 'VD: Bài tập tìm giá trị lớn nhất lớp 9 (kèm gợi ý)'
                  : postType === 'question'
                    ? 'VD: Giúp em giải phương trình chứa căn thức...'
                    : 'Nhập tiêu đề ngắn gọn, dễ hiểu...'
              }
            />
          </label>

          <div className="cm-grid-3">
            <label className="cm-field">
              <span>Cấp / Lớp</span>
              <select value={grade} onChange={(e) => setGrade(e.target.value)}>
                {COMMUNITY_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </label>

            <label className="cm-field">
              <span>Chuyên đề / Chủ đề</span>
              <input
                type="text"
                maxLength={100}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="VD: Hình học, Hàm số, Phân số..."
              />
            </label>

            {showDifficulty ? (
              <label className="cm-field">
                <span>Độ khó</span>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as CommunityDifficulty)}
                >
                  {DIFFICULTIES.map((d) => (
                    <option key={d} value={d}>
                      {DIFFICULTY_META[d].label}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="cm-field">
                <span>Thẻ (tối đa 6, cách nhau dấu phẩy)</span>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="VD: ôn thi, mẹo hay"
                />
              </label>
            )}
          </div>

          {showDifficulty && (
            <label className="cm-field">
              <span>Thẻ (tối đa 6, cách nhau bởi dấu phẩy)</span>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="VD: bất đẳng thức, lớp 9, luyện tập"
              />
            </label>
          )}

          <div className="cm-field">
            <span>Nội dung chính *</span>
            <MathQuickToolbar
              textareaRef={bodyRef}
              value={bodyMd}
              onChange={setBodyMd}
              preview={previewBody}
              onTogglePreview={() => setPreviewBody((v) => !v)}
            />
            {previewBody ? (
              <div className="cm-preview-box">
                {bodyMd.trim() ? (
                  <CommunityMathContent content={bodyMd} />
                ) : (
                  <p className="cm-muted">Chưa có nội dung để xem trước.</p>
                )}
              </div>
            ) : (
              <textarea
                ref={bodyRef}
                required
                rows={6}
                maxLength={20000}
                value={bodyMd}
                onChange={(e) => setBodyMd(e.target.value)}
                onPaste={handlePaste}
                placeholder="Nhập đề bài, câu hỏi hoặc nội dung thảo luận. Có thể dán ảnh chụp đề bài (Ctrl+V) hoặc chèn công thức LaTeX..."
              />
            )}
          </div>

          <div className="cm-upload-row">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={handleFileChange}
            />
            <button
              type="button"
              className="cm-btn cm-btn-secondary"
              disabled={imageBusy}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus size={15} />{' '}
              {imageBusy
                ? 'Đang nén ảnh...'
                : imageUrl
                  ? 'Đổi ảnh đính kèm'
                  : 'Đính kèm ảnh đề bài'}
            </button>
            {imageUrl && (
              <button
                type="button"
                className="cm-btn cm-btn-danger-ghost"
                onClick={() => setImageUrl(null)}
              >
                <Trash2 size={14} /> Xóa ảnh
              </button>
            )}
          </div>

          {imageUrl && (
            <div className="cm-image-preview">
              <img src={imageUrl} alt="Ảnh đính kèm xem trước" />
            </div>
          )}

          <div className="cm-extras-toggle">
            <button type="button" className="cm-link-btn" onClick={() => setShowExtras((v) => !v)}>
              <Sparkles size={14} />{' '}
              {showExtras
                ? 'Ẩn phần Gợi ý & Lời giải mẫu'
                : '+ Thêm Gợi ý / Lời giải mẫu (ẩn dạng Spoiler)'}
            </button>
          </div>

          {showExtras && (
            <div className="cm-extras-box">
              <label className="cm-field">
                <span>💡 Gợi ý làm bài (ẩn mặc định để người học tự suy nghĩ)</span>
                <textarea
                  rows={2}
                  maxLength={5000}
                  value={hintMd}
                  onChange={(e) => setHintMd(e.target.value)}
                  placeholder="VD: Hãy thử biến đổi về hằng đẳng thức $(a - b)^2$..."
                />
              </label>

              <label className="cm-field">
                <span>✅ Đáp án / Lời giải chuẩn của tác giả (ẩn dạng Spoiler)</span>
                <textarea
                  rows={4}
                  maxLength={15000}
                  value={solutionMd}
                  onChange={(e) => setSolutionMd(e.target.value)}
                  placeholder="Nhập các bước giải chi tiết hoặc đáp số cuối cùng..."
                />
              </label>
            </div>
          )}

          {canPin && (
            <label className="cm-checkbox">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
              />
              <Pin size={14} />
              <span>Ghim bài viết này lên đầu bảng tin (Admin / Giáo viên)</span>
            </label>
          )}

          {error && (
            <div className="cm-alert cm-alert--error" role="alert">
              {error}
            </div>
          )}
        </div>

        <div className="cm-modal__foot">
          <button
            type="button"
            className="cm-btn cm-btn-secondary"
            disabled={busy}
            onClick={onClose}
          >
            Hủy
          </button>
          <button type="submit" className="cm-btn cm-btn-primary" disabled={busy || imageBusy}>
            {busy ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Đăng bài ngay'}
          </button>
        </div>
      </form>
    </div>
  );
}
