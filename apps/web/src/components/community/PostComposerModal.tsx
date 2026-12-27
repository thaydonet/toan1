import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type SyntheticEvent,
} from 'react';
import type {
  CommunityContextType,
  CommunityDifficulty,
  CommunityPostDetail,
  CommunityPostType,
  PublicUser,
} from '@toan1/shared';
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  ImagePlus,
  Link2Off,
  MoreHorizontal,
  Pin,
  Trash2,
  X,
} from 'lucide-react';
import {
  COMMUNITY_GRADES,
  DIFFICULTY_META,
  POST_TYPE_META,
  createCommunityPost,
  updateCommunityPost,
  uploadCommunityImageToCloudinary,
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
  defaultTitle?: string;
  defaultBodyMd?: string;
  defaultContext?: ComposerContextInfo | null;
  onClose: () => void;
  onSaved: (post: CommunityPostDetail, isEdit: boolean) => void;
}

const POST_TYPES: readonly CommunityPostType[] = ['exercise', 'question', 'discussion', 'article'];
const DIFFICULTIES: readonly CommunityDifficulty[] = ['easy', 'medium', 'hard'];

function getClipboardImageFile(e: ClipboardEvent<HTMLTextAreaElement>): File | undefined {
  const items = e.clipboardData?.items;
  if (items) {
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) return file;
      }
    }
  }
  const files = e.clipboardData?.files;
  if (files) {
    for (const file of Array.from(files)) {
      if (file.type.startsWith('image/')) return file;
    }
  }
  return undefined;
}

function insertTextAtCursor(
  el: HTMLTextAreaElement | null,
  snippet: string,
  maxLength: number,
  setter: (updater: (prev: string) => string) => void,
) {
  const start = el?.selectionStart ?? null;
  const end = el?.selectionEnd ?? null;
  setter((prev) => {
    const next =
      start !== null && end !== null
        ? `${prev.slice(0, start)}${snippet}${prev.slice(end)}`
        : `${prev}${snippet}`;
    return next.length > maxLength ? prev : next;
  });
}

export function PostComposerModal({
  open,
  user,
  initialPost,
  defaultType = 'exercise',
  defaultGrade = 'Chung',
  defaultTitle = '',
  defaultBodyMd = '',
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
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showHelpTip, setShowHelpTip] = useState(false);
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
      setShowAdvanced(
        Boolean(
          initialPost.hintMd ||
          initialPost.solutionMd ||
          initialPost.topic ||
          initialPost.tags.length > 0 ||
          initialPost.isPinned,
        ),
      );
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
      setTitle(defaultTitle);
      setGrade(COMMUNITY_GRADES.includes(defaultGrade) ? defaultGrade : 'Chung');
      setTopic('');
      setDifficulty('medium');
      setTagsText('');
      setBodyMd(defaultBodyMd);
      setHintMd('');
      setSolutionMd('');
      setShowAdvanced(false);
      setImageUrl(null);
      setIsPinned(false);
      setActiveContext(defaultContext);
    }
    setShowHelpTip(false);
    setPreviewBody(false);
    setError('');
  }, [open, initialPost, defaultType, defaultGrade, defaultTitle, defaultBodyMd, defaultContext]);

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
      const uploadedUrl = await uploadCommunityImageToCloudinary(file);
      setImageUrl(uploadedUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải ảnh lên Cloudinary được.');
    } finally {
      setImageBusy(false);
    }
  };

  const handlePasteInlineImage = async (
    file: File,
    target: HTMLTextAreaElement | null,
    maxLength: number,
    setter: (updater: (prev: string) => string) => void,
  ) => {
    setImageBusy(true);
    setError('');
    try {
      const uploadedUrl = await uploadCommunityImageToCloudinary(file);
      insertTextAtCursor(target, `\n![Ảnh minh họa](${uploadedUrl})\n`, maxLength, setter);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải ảnh lên Cloudinary được.');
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
    const file = getClipboardImageFile(e);
    if (!file) return;
    e.preventDefault();
    if (!imageUrl) {
      void handleImageFile(file);
    } else {
      void handlePasteInlineImage(file, e.currentTarget, 20000, setBodyMd);
    }
  };

  const handleHintPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const file = getClipboardImageFile(e);
    if (!file) return;
    e.preventDefault();
    void handlePasteInlineImage(file, e.currentTarget, 5000, setHintMd);
  };

  const handleSolutionPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const file = getClipboardImageFile(e);
    if (!file) return;
    e.preventDefault();
    void handlePasteInlineImage(file, e.currentTarget, 15000, setSolutionMd);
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
  const submitLabel = busy ? 'Đang lưu...' : isEdit ? 'Lưu' : 'Đăng bài';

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
        {/* Sticky Top Bar — Primary Đăng bài button placed right at the top for mobile */}
        <div className="cm-modal__head cm-modal__head--sticky">
          <button
            type="button"
            className="cm-icon-btn"
            aria-label="Đóng"
            disabled={busy}
            onClick={onClose}
          >
            <X size={18} />
          </button>

          <div className="cm-modal__head-center">
            <h2 id="cm-composer-title" className="cm-modal__title">
              {isEdit ? 'Chỉnh sửa bài viết' : 'Tạo bài viết mới'}
            </h2>
            <button
              type="button"
              className="cm-help-dot"
              title="Hướng dẫn gõ công thức & Spoiler"
              aria-expanded={showHelpTip}
              onClick={() => setShowHelpTip((v) => !v)}
            >
              <HelpCircle size={15} />
            </button>
          </div>

          <button
            type="submit"
            className="cm-btn cm-btn-primary cm-modal__top-submit"
            disabled={busy || imageBusy}
          >
            {submitLabel}
          </button>
        </div>

        <div className="cm-modal__body">
          {showHelpTip && (
            <div className="cm-help-banner">
              Gõ công thức: <code>$x^2$</code> hoặc <code>$$\frac&#123;1&#125;&#123;2&#125;$$</code>
              , ẩn đáp án: <code>||đáp số||</code>, dán ảnh trực tiếp bằng <kbd>Ctrl+V</kbd>.
            </div>
          )}

          {activeContext && (
            <div className="cm-context-chip">
              <span>
                🔗{' '}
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
                  <Link2Off size={13} /> Gỡ
                </button>
              )}
            </div>
          )}

          {/* Compact single-row post type pills */}
          <div className="cm-type-pills" role="radiogroup" aria-label="Loại bài đăng">
            {POST_TYPES.map((typeKey) => {
              const meta = POST_TYPE_META[typeKey];
              const active = postType === typeKey;
              return (
                <button
                  key={typeKey}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  className={active ? 'is-active' : ''}
                  onClick={() => setPostType(typeKey)}
                >
                  {meta.emoji} {meta.label}
                </button>
              );
            })}
          </div>

          <label className="cm-field">
            <input
              type="text"
              required
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-label="Tiêu đề bài viết"
              placeholder={
                postType === 'exercise'
                  ? 'Tiêu đề bài tập (VD: Tìm GTNN biểu thức lớp 9)...'
                  : postType === 'question'
                    ? 'Câu hỏi của bạn là gì?...'
                    : 'Tiêu đề bài viết...'
              }
            />
          </label>

          <div className="cm-field">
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
                rows={5}
                maxLength={20000}
                value={bodyMd}
                onChange={(e) => setBodyMd(e.target.value)}
                onPaste={handlePaste}
                aria-label="Nội dung bài viết"
                placeholder="Nhập đề bài, câu hỏi hoặc nội dung thảo luận..."
              />
            )}
          </div>

          {/* Compact Grade + Difficulty + Photo row */}
          <div className="cm-compact-row">
            <select
              aria-label="Cấp hoặc lớp"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
            >
              {COMMUNITY_GRADES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>

            {showDifficulty && (
              <select
                aria-label="Độ khó"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as CommunityDifficulty)}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {DIFFICULTY_META[d].label}
                  </option>
                ))}
              </select>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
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
              {imageBusy ? 'Đang tải ảnh...' : imageUrl ? 'Đổi ảnh' : 'Thêm ảnh'}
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

          {/* Collapsible Advanced Options (Topic, Tags, Hint, Solution, Pin) */}
          <button
            type="button"
            className="cm-advanced-toggle"
            aria-expanded={showAdvanced}
            onClick={() => setShowAdvanced((v) => !v)}
          >
            <span>
              <MoreHorizontal size={15} /> Thêm chuyên đề, thẻ, gợi ý &amp; lời giải mẫu
            </span>
            {showAdvanced ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>

          {showAdvanced && (
            <div className="cm-extras-box">
              <div className="cm-grid-2">
                <label className="cm-field">
                  <span>Chuyên đề</span>
                  <input
                    type="text"
                    maxLength={100}
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="VD: Hình học, Hàm số..."
                  />
                </label>

                <label className="cm-field">
                  <span>Thẻ (cách nhau dấu phẩy)</span>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="VD: ôn thi, lớp 9"
                  />
                </label>
              </div>

              <label className="cm-field">
                <span>💡 Gợi ý làm bài (ẩn Spoiler)</span>
                <textarea
                  rows={2}
                  maxLength={5000}
                  value={hintMd}
                  onChange={(e) => setHintMd(e.target.value)}
                  onPaste={handleHintPaste}
                  placeholder="VD: Thử biến đổi về $(a - b)^2$..."
                />
              </label>

              <label className="cm-field">
                <span>✅ Đáp án / Lời giải mẫu (ẩn Spoiler)</span>
                <textarea
                  rows={3}
                  maxLength={15000}
                  value={solutionMd}
                  onChange={(e) => setSolutionMd(e.target.value)}
                  onPaste={handleSolutionPaste}
                  placeholder="Nhập các bước giải chi tiết hoặc đáp số..."
                />
              </label>

              {canPin && (
                <label className="cm-checkbox">
                  <input
                    type="checkbox"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                  />
                  <Pin size={14} />
                  <span>Ghim bài viết này lên đầu bảng tin</span>
                </label>
              )}
            </div>
          )}

          {error && (
            <div className="cm-alert cm-alert--error" role="alert">
              {error}
            </div>
          )}
        </div>

        {/* Desktop-only bottom footer; hidden on mobile since primary button is in sticky top header */}
        <div className="cm-modal__foot cm-modal__foot--desktop">
          <button
            type="button"
            className="cm-btn cm-btn-secondary"
            disabled={busy}
            onClick={onClose}
          >
            Hủy
          </button>
          <button type="submit" className="cm-btn cm-btn-primary" disabled={busy || imageBusy}>
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
