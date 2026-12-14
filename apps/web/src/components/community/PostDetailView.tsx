import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type SyntheticEvent,
} from 'react';
import type {
  CommunityCommentItem,
  CommunityCommentType,
  CommunityPostDetail,
  PublicUser,
} from '@toan1/shared';
import {
  ArrowBigUp,
  ArrowLeft,
  CheckCircle2,
  Eye,
  ImagePlus,
  Lock,
  MessageSquare,
  Pencil,
  Pin,
  Reply,
  Send,
  Share2,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  DIFFICULTY_META,
  POST_TYPE_META,
  ROLE_META,
  compressImageToDataUrl,
  createCommunityComment,
  deleteCommunityComment,
  deleteCommunityPost,
  formatRelativeTimeVi,
  toggleAcceptComment,
  toggleCommentVote,
  togglePostVote,
  updateCommunityComment,
  updateCommunityPost,
} from '../../lib/community/api';
import CommunityMathContent from './CommunityMathContent';
import { MathQuickToolbar } from './MathQuickToolbar';

interface PostDetailViewProps {
  post: CommunityPostDetail;
  comments: CommunityCommentItem[];
  user: PublicUser | null;
  onBack: () => void;
  onEditPost: () => void;
  onPostUpdated: (next: CommunityPostDetail) => void;
  onPostDeleted: (postId: string) => void;
  onCommentsChange: (next: CommunityCommentItem[]) => void;
  onSelectTag: (tag: string) => void;
}

function isSafeDisplayImageUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  return /^https:\/\//i.test(url) || /^data:image\/(png|jpeg|jpg|webp);base64,/i.test(url);
}

export function PostDetailView({
  post,
  comments,
  user,
  onBack,
  onEditPost,
  onPostUpdated,
  onPostDeleted,
  onCommentsChange,
  onSelectTag,
}: PostDetailViewProps) {
  const [commentFilter, setCommentFilter] = useState<'all' | 'solution' | 'comment'>('all');
  const [showHint, setShowHint] = useState(false);
  const [showAuthorSolution, setShowAuthorSolution] = useState(false);
  const [revealedSpoilers, setRevealedSpoilers] = useState<Record<string, boolean>>({});
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmDeletePost, setConfirmDeletePost] = useState(false);
  const [confirmDeleteCommentId, setConfirmDeleteCommentId] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  // Main comment composer state
  const [replyTo, setReplyTo] = useState<CommunityCommentItem | null>(null);
  const [commentType, setCommentType] = useState<CommunityCommentType>('comment');
  const [commentBody, setCommentBody] = useState('');
  const [isSpoiler, setIsSpoiler] = useState(false);
  const [commentImage, setCommentImage] = useState<string | null>(null);
  const [previewComment, setPreviewComment] = useState(false);
  const [commentBusy, setCommentBusy] = useState(false);
  const [imageBusy, setImageBusy] = useState(false);

  // Inline comment editing state
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState('');
  const [editingType, setEditingType] = useState<CommunityCommentType>('comment');
  const [editingSpoiler, setEditingSpoiler] = useState(false);

  const commentRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const isStaff = user?.role === 'admin' || user?.role === 'teacher';
  const canEditPost = Boolean(user && (user.id === post.authorId || user.role === 'admin'));
  const canDeletePost = Boolean(
    user &&
    (user.id === post.authorId ||
      user.role === 'admin' ||
      (user.role === 'teacher' && post.authorRole === 'student')),
  );
  const canAcceptAny = Boolean(user && (user.id === post.authorId || isStaff));
  const canComment = Boolean(user && (!post.isLocked || isStaff));

  const rootThreads = useMemo(() => {
    const childrenByParent = new Map<string, CommunityCommentItem[]>();
    const roots: CommunityCommentItem[] = [];

    for (const c of comments) {
      if (c.parentId) {
        const list = childrenByParent.get(c.parentId) ?? [];
        list.push(c);
        childrenByParent.set(c.parentId, list);
      } else {
        roots.push(c);
      }
    }

    const filteredRoots = roots.filter((r) => {
      if (commentFilter === 'all') return true;
      if (r.commentType === commentFilter) return true;
      const kids = childrenByParent.get(r.id) ?? [];
      return kids.some((k) => k.commentType === commentFilter);
    });

    filteredRoots.sort((a, b) => {
      if (a.isAccepted !== b.isAccepted) return a.isAccepted ? -1 : 1;
      return a.createdAt.localeCompare(b.createdAt);
    });

    return filteredRoots.map((root) => ({
      root,
      replies: childrenByParent.get(root.id) ?? [],
    }));
  }, [comments, commentFilter]);

  const solutionCount = useMemo(
    () => comments.filter((c) => c.commentType === 'solution').length,
    [comments],
  );

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/thao-luan/?post=${encodeURIComponent(post.slug)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleVotePost = async () => {
    if (!user) {
      setActionError('Vui lòng đăng nhập để bình chọn hữu ích.');
      return;
    }
    setActionError('');
    try {
      const res = await togglePostVote(post.id);
      onPostUpdated({ ...post, viewerUpvoted: res.upvoted, upvoteCount: res.upvoteCount });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể bình chọn.');
    }
  };

  const handleTogglePin = async () => {
    setActionBusy(true);
    setActionError('');
    try {
      const updated = await updateCommunityPost(post.id, { isPinned: !post.isPinned });
      onPostUpdated(updated);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể ghim/bỏ ghim bài.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleLock = async () => {
    setActionBusy(true);
    setActionError('');
    try {
      const updated = await updateCommunityPost(post.id, { isLocked: !post.isLocked });
      onPostUpdated(updated);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể khóa/mở khóa chủ đề.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeletePost = async () => {
    setActionBusy(true);
    setActionError('');
    try {
      await deleteCommunityPost(post.id);
      onPostDeleted(post.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể xóa bài viết.');
      setActionBusy(false);
    }
  };

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    setImageBusy(true);
    setActionError('');
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setCommentImage(dataUrl);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể nén ảnh.');
    } finally {
      setImageBusy(false);
    }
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

  const handleSubmitComment = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    const trimmed = commentBody.trim();
    if (trimmed.length < 2) {
      setActionError('Nội dung bình luận cần ít nhất 2 ký tự.');
      return;
    }

    setCommentBusy(true);
    setActionError('');
    try {
      const created = await createCommunityComment(post.id, {
        bodyMd: trimmed,
        commentType: replyTo ? 'comment' : commentType,
        isSpoiler,
        parentId: replyTo ? (replyTo.parentId ?? replyTo.id) : null,
        imageUrl: commentImage,
      });
      const nextComments = [...comments, created];
      onCommentsChange(nextComments);
      onPostUpdated({ ...post, commentCount: nextComments.length });
      setCommentBody('');
      setCommentImage(null);
      setIsSpoiler(false);
      setReplyTo(null);
      setPreviewComment(false);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể gửi bình luận.');
    } finally {
      setCommentBusy(false);
    }
  };

  const handleVoteComment = async (commentId: string) => {
    if (!user) {
      setActionError('Vui lòng đăng nhập để bình chọn bình luận.');
      return;
    }
    setActionError('');
    try {
      const res = await toggleCommentVote(commentId);
      onCommentsChange(
        comments.map((c) =>
          c.id === commentId
            ? { ...c, viewerUpvoted: res.upvoted, upvoteCount: res.upvoteCount }
            : c,
        ),
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể bình chọn.');
    }
  };

  const handleAcceptComment = async (commentId: string) => {
    setActionError('');
    try {
      const res = await toggleAcceptComment(commentId);
      onPostUpdated(res.post);
      onCommentsChange(
        comments.map((c) => ({
          ...c,
          isAccepted: res.post.acceptedCommentId === c.id,
        })),
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể đánh dấu lời giải.');
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    setActionError('');
    try {
      await deleteCommunityComment(commentId);
      const nextComments = comments.filter((c) => c.id !== commentId && c.parentId !== commentId);
      onCommentsChange(nextComments);
      const acceptedRemoved =
        post.acceptedCommentId !== null &&
        !nextComments.some((c) => c.id === post.acceptedCommentId);
      onPostUpdated({
        ...post,
        commentCount: nextComments.length,
        isSolved: acceptedRemoved ? false : post.isSolved,
        acceptedCommentId: acceptedRemoved ? null : post.acceptedCommentId,
      });
      setConfirmDeleteCommentId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể xóa bình luận.');
    }
  };

  const handleSaveCommentEdit = async (commentId: string) => {
    const trimmed = editingBody.trim();
    if (trimmed.length < 2) {
      setActionError('Nội dung bình luận cần ít nhất 2 ký tự.');
      return;
    }
    setActionError('');
    try {
      const updated = await updateCommunityComment(commentId, {
        bodyMd: trimmed,
        commentType: editingType,
        isSpoiler: editingSpoiler,
      });
      onCommentsChange(comments.map((c) => (c.id === commentId ? { ...c, ...updated } : c)));
      setEditingCommentId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không thể cập nhật bình luận.');
    }
  };

  const renderCommentCard = (comment: CommunityCommentItem, isReply: boolean) => {
    const roleMeta = ROLE_META[comment.authorRole];
    const canEditThis = Boolean(user && (user.id === comment.authorId || user.role === 'admin'));
    const canDeleteThis = Boolean(
      user &&
      (user.id === comment.authorId ||
        user.role === 'admin' ||
        (user.role === 'teacher' && comment.authorRole === 'student')),
    );
    const spoilerHidden = comment.isSpoiler && !revealedSpoilers[comment.id];
    const isEditing = editingCommentId === comment.id;

    return (
      <article
        key={comment.id}
        className={`cm-comment ${isReply ? 'cm-comment--reply' : ''} ${
          comment.isAccepted ? 'cm-comment--accepted' : ''
        }`}
      >
        <div className="cm-comment__head">
          <div className="cm-author-meta">
            <span className="cm-avatar" aria-hidden="true">
              {comment.authorName.trim().charAt(0).toUpperCase() || 'U'}
            </span>
            <strong>{comment.authorName}</strong>
            <span className={`cm-role-badge cm-role-badge--${comment.authorRole}`}>
              {roleMeta.emoji} {roleMeta.label}
              {comment.authorClass ? ` · ${comment.authorClass}` : ''}
            </span>
            <span className="cm-dot">·</span>
            <span className="cm-muted">{formatRelativeTimeVi(comment.createdAt)}</span>
          </div>

          <div className="cm-comment__badges">
            {comment.commentType === 'solution' && (
              <span className="cm-pill cm-pill--solution">✍️ Lời giải</span>
            )}
            {comment.isAccepted && (
              <span className="cm-pill cm-pill--accepted">
                <CheckCircle2 size={13} /> Lời giải hay nhất
              </span>
            )}
          </div>
        </div>

        {isEditing ? (
          <div className="cm-comment__edit">
            <textarea
              rows={3}
              value={editingBody}
              onChange={(e) => setEditingBody(e.target.value)}
            />
            <div className="cm-comment__edit-row">
              {!comment.parentId && (
                <select
                  value={editingType}
                  onChange={(e) => setEditingType(e.target.value as CommunityCommentType)}
                >
                  <option value="comment">💬 Thảo luận</option>
                  <option value="solution">✍️ Lời giải</option>
                </select>
              )}
              <label className="cm-checkbox">
                <input
                  type="checkbox"
                  checked={editingSpoiler}
                  onChange={(e) => setEditingSpoiler(e.target.checked)}
                />
                <span>Ẩn dạng Spoiler</span>
              </label>
              <div className="cm-spacer" />
              <button
                type="button"
                className="cm-btn cm-btn-secondary"
                onClick={() => setEditingCommentId(null)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="cm-btn cm-btn-primary"
                onClick={() => void handleSaveCommentEdit(comment.id)}
              >
                Lưu
              </button>
            </div>
          </div>
        ) : spoilerHidden ? (
          <button
            type="button"
            className="cm-spoiler-cover"
            onClick={() => setRevealedSpoilers((prev) => ({ ...prev, [comment.id]: true }))}
          >
            👁️ Nội dung được ẩn (Spoiler) — Bấm để xem
          </button>
        ) : (
          <>
            <CommunityMathContent content={comment.bodyMd} className="cm-comment__body" />
            {isSafeDisplayImageUrl(comment.imageUrl) && (
              <div className="cm-comment__img">
                <img src={comment.imageUrl} alt="Ảnh minh họa bình luận" loading="lazy" />
              </div>
            )}
          </>
        )}

        <div className="cm-comment__actions">
          <button
            type="button"
            className={`cm-action-btn ${comment.viewerUpvoted ? 'is-voted' : ''}`}
            onClick={() => void handleVoteComment(comment.id)}
          >
            <ArrowBigUp size={15} /> {comment.upvoteCount}
          </button>

          {canComment && (
            <button
              type="button"
              className="cm-action-btn"
              onClick={() => {
                setReplyTo(comment);
                commentRef.current?.focus();
              }}
            >
              <Reply size={14} /> Trả lời
            </button>
          )}

          {canAcceptAny && !comment.parentId && (
            <button
              type="button"
              className={`cm-action-btn ${comment.isAccepted ? 'is-accepted' : ''}`}
              onClick={() => void handleAcceptComment(comment.id)}
            >
              <CheckCircle2 size={14} />{' '}
              {comment.isAccepted ? 'Bỏ chọn hay nhất' : 'Chọn lời giải hay nhất'}
            </button>
          )}

          {canEditThis && !isEditing && (
            <button
              type="button"
              className="cm-action-btn"
              onClick={() => {
                setEditingCommentId(comment.id);
                setEditingBody(comment.bodyMd);
                setEditingType(comment.commentType);
                setEditingSpoiler(comment.isSpoiler);
              }}
            >
              <Pencil size={13} /> Sửa
            </button>
          )}

          {canDeleteThis &&
            (confirmDeleteCommentId === comment.id ? (
              <span className="cm-confirm-inline">
                <button
                  type="button"
                  className="cm-action-btn cm-action-btn--danger"
                  onClick={() => void handleDeleteComment(comment.id)}
                >
                  Xác nhận xóa
                </button>
                <button
                  type="button"
                  className="cm-action-btn"
                  onClick={() => setConfirmDeleteCommentId(null)}
                >
                  Hủy
                </button>
              </span>
            ) : (
              <button
                type="button"
                className="cm-action-btn cm-action-btn--danger"
                onClick={() => setConfirmDeleteCommentId(comment.id)}
              >
                <Trash2 size={13} /> Xóa
              </button>
            ))}
        </div>
      </article>
    );
  };

  const typeMeta = POST_TYPE_META[post.postType];
  const roleMeta = ROLE_META[post.authorRole];
  const diffMeta = DIFFICULTY_META[post.difficulty];
  const contextHref =
    post.contextType === 'lesson' && post.contextRef
      ? post.contextRef
      : post.contextType === 'exam' && post.contextRef
        ? `/thi-toan/lam-bai/?slug=${encodeURIComponent(post.contextRef)}`
        : null;

  return (
    <div className="cm-detail">
      <div className="cm-detail__topbar">
        <button type="button" className="cm-btn cm-btn-secondary" onClick={onBack}>
          <ArrowLeft size={16} /> Quay lại danh sách
        </button>

        <div className="cm-detail__top-actions">
          <button
            type="button"
            className="cm-btn cm-btn-secondary"
            onClick={() => void handleCopyLink()}
          >
            <Share2 size={14} /> {copiedLink ? 'Đã sao chép link!' : 'Chia sẻ'}
          </button>

          {isStaff && (
            <>
              <button
                type="button"
                className="cm-btn cm-btn-secondary"
                disabled={actionBusy}
                onClick={() => void handleTogglePin()}
              >
                <Pin size={14} /> {post.isPinned ? 'Bỏ ghim' : 'Ghim'}
              </button>
              <button
                type="button"
                className="cm-btn cm-btn-secondary"
                disabled={actionBusy}
                onClick={() => void handleToggleLock()}
              >
                {post.isLocked ? <Unlock size={14} /> : <Lock size={14} />}
                {post.isLocked ? 'Mở khóa' : 'Khóa'}
              </button>
            </>
          )}

          {canEditPost && (
            <button type="button" className="cm-btn cm-btn-secondary" onClick={onEditPost}>
              <Pencil size={14} /> Sửa
            </button>
          )}

          {canDeletePost &&
            (confirmDeletePost ? (
              <span className="cm-confirm-inline">
                <button
                  type="button"
                  className="cm-btn cm-btn-danger"
                  disabled={actionBusy}
                  onClick={() => void handleDeletePost()}
                >
                  Xóa ngay
                </button>
                <button
                  type="button"
                  className="cm-btn cm-btn-secondary"
                  disabled={actionBusy}
                  onClick={() => setConfirmDeletePost(false)}
                >
                  Hủy
                </button>
              </span>
            ) : (
              <button
                type="button"
                className="cm-btn cm-btn-danger-ghost"
                onClick={() => setConfirmDeletePost(true)}
              >
                <Trash2 size={14} /> Xóa bài
              </button>
            ))}
        </div>
      </div>

      {actionError && (
        <div className="cm-alert cm-alert--error" role="alert">
          {actionError}
        </div>
      )}

      <article className="cm-post-full">
        <div className="cm-post-full__badges">
          {post.isPinned && <span className="cm-pill cm-pill--pin">📌 Đã ghim</span>}
          <span className={`cm-pill cm-pill--type-${post.postType}`}>
            {typeMeta.emoji} {typeMeta.label}
          </span>
          <span className="cm-pill cm-pill--grade">{post.grade}</span>
          {(post.postType === 'exercise' || post.postType === 'question') && (
            <span className={`cm-pill cm-pill--diff-${diffMeta.tone}`}>{diffMeta.label}</span>
          )}
          {post.isSolved && (
            <span className="cm-pill cm-pill--accepted">
              <CheckCircle2 size={13} /> Đã có lời giải chuẩn
            </span>
          )}
          {post.isLocked && (
            <span className="cm-pill cm-pill--locked">
              <Lock size={13} /> Đã khóa bình luận
            </span>
          )}
        </div>

        <h1 className="cm-post-full__title">{post.title}</h1>

        <div className="cm-author-meta cm-post-full__author">
          <span className="cm-avatar" aria-hidden="true">
            {post.authorName.trim().charAt(0).toUpperCase() || 'U'}
          </span>
          <strong>{post.authorName}</strong>
          <span className={`cm-role-badge cm-role-badge--${post.authorRole}`}>
            {roleMeta.emoji} {roleMeta.label}
            {post.authorClass ? ` · ${post.authorClass}` : ''}
          </span>
          <span className="cm-dot">·</span>
          <span className="cm-muted">{formatRelativeTimeVi(post.createdAt)}</span>
          {post.topic && (
            <>
              <span className="cm-dot">·</span>
              <span className="cm-muted">Chủ đề: {post.topic}</span>
            </>
          )}
        </div>

        {contextHref && (
          <div className="cm-context-link-box">
            🔗 Thảo luận gắn với{' '}
            <a href={contextHref}>
              {post.contextType === 'exam' ? 'Đề thi' : 'Bài học'}:{' '}
              {post.contextTitle || post.contextRef} →
            </a>
          </div>
        )}

        <CommunityMathContent content={post.bodyMd} className="cm-post-full__body" />

        {isSafeDisplayImageUrl(post.imageUrl) && (
          <div className="cm-post-full__image">
            <img src={post.imageUrl} alt={`Hình minh họa cho ${post.title}`} />
          </div>
        )}

        {post.tags.length > 0 && (
          <div className="cm-tags">
            {post.tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className="cm-tag-btn"
                onClick={() => onSelectTag(tag)}
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {post.hintMd && (
          <div className="cm-spoiler-box">
            <button
              type="button"
              className="cm-spoiler-box__toggle"
              aria-expanded={showHint}
              onClick={() => setShowHint((v) => !v)}
            >
              <span>💡 Gợi ý hướng giải</span>
              <span>{showHint ? 'Thu gọn ▲' : 'Bấm để xem ▼'}</span>
            </button>
            {showHint && (
              <div className="cm-spoiler-box__content">
                <CommunityMathContent content={post.hintMd} />
              </div>
            )}
          </div>
        )}

        {post.solutionMd && (
          <div className="cm-spoiler-box cm-spoiler-box--solution">
            <button
              type="button"
              className="cm-spoiler-box__toggle"
              aria-expanded={showAuthorSolution}
              onClick={() => setShowAuthorSolution((v) => !v)}
            >
              <span>✅ Lời giải mẫu của tác giả</span>
              <span>{showAuthorSolution ? 'Thu gọn ▲' : 'Bấm để xem ▼'}</span>
            </button>
            {showAuthorSolution && (
              <div className="cm-spoiler-box__content">
                <CommunityMathContent content={post.solutionMd} />
              </div>
            )}
          </div>
        )}

        <div className="cm-post-full__stats">
          <button
            type="button"
            className={`cm-vote-btn ${post.viewerUpvoted ? 'is-voted' : ''}`}
            onClick={() => void handleVotePost()}
          >
            <ArrowBigUp size={18} />
            <span>Hữu ích · {post.upvoteCount}</span>
          </button>
          <span className="cm-stat-pill">
            <MessageSquare size={15} /> {post.commentCount} thảo luận
          </span>
          <span className="cm-stat-pill">
            <Eye size={15} /> {post.viewCount} lượt xem
          </span>
        </div>
      </article>

      <section className="cm-comments-section" aria-label="Thảo luận và lời giải">
        <div className="cm-comments-head">
          <h2>💬 Thảo luận &amp; Lời giải ({comments.length})</h2>
          <div className="cm-filter-pills" role="tablist" aria-label="Lọc bình luận">
            <button
              type="button"
              role="tab"
              aria-selected={commentFilter === 'all'}
              className={commentFilter === 'all' ? 'is-active' : ''}
              onClick={() => setCommentFilter('all')}
            >
              Tất cả ({comments.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={commentFilter === 'solution'}
              className={commentFilter === 'solution' ? 'is-active' : ''}
              onClick={() => setCommentFilter('solution')}
            >
              ✍️ Lời giải ({solutionCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={commentFilter === 'comment'}
              className={commentFilter === 'comment' ? 'is-active' : ''}
              onClick={() => setCommentFilter('comment')}
            >
              💬 Thảo luận ({comments.length - solutionCount})
            </button>
          </div>
        </div>

        {rootThreads.length === 0 ? (
          <div className="cm-empty-comments">
            Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ lời giải hoặc góp ý!
          </div>
        ) : (
          <div className="cm-thread-list">
            {rootThreads.map(({ root, replies }) => (
              <div key={root.id} className="cm-thread-item">
                {renderCommentCard(root, false)}
                {replies.length > 0 && (
                  <div className="cm-thread-replies">
                    {replies.map((reply) => renderCommentCard(reply, true))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {!user ? (
          <div className="cm-auth-prompt">
            <span>
              Đăng nhập bằng tài khoản Học sinh, Giáo viên hoặc Admin để gửi lời giải và bình luận.
            </span>
            <a
              className="cm-btn cm-btn-primary"
              href={`/tai-khoan/?next=${encodeURIComponent(`/thao-luan/?post=${post.slug}`)}`}
            >
              Đăng nhập ngay
            </a>
          </div>
        ) : !canComment ? (
          <div className="cm-locked-notice">
            <Lock size={16} /> Chủ đề này đã được Giáo viên/Admin khóa bình luận.
          </div>
        ) : (
          <form className="cm-comment-composer" onSubmit={handleSubmitComment}>
            <div className="cm-comment-composer__head">
              <strong>
                {replyTo
                  ? `↩️ Trả lời ${replyTo.authorName}`
                  : '✍️ Gửi bình luận / lời giải của bạn'}
              </strong>
              {replyTo && (
                <button type="button" className="cm-link-btn" onClick={() => setReplyTo(null)}>
                  Hủy trả lời
                </button>
              )}
            </div>

            {!replyTo && (
              <div className="cm-comment-composer__mode">
                <button
                  type="button"
                  className={commentType === 'comment' ? 'is-active' : ''}
                  onClick={() => setCommentType('comment')}
                >
                  💬 Thảo luận
                </button>
                <button
                  type="button"
                  className={commentType === 'solution' ? 'is-active' : ''}
                  onClick={() => setCommentType('solution')}
                >
                  ✍️ Gửi lời giải
                </button>
              </div>
            )}

            <MathQuickToolbar
              textareaRef={commentRef}
              value={commentBody}
              onChange={setCommentBody}
              preview={previewComment}
              onTogglePreview={() => setPreviewComment((v) => !v)}
            />

            {previewComment ? (
              <div className="cm-preview-box">
                {commentBody.trim() ? (
                  <CommunityMathContent content={commentBody} />
                ) : (
                  <p className="cm-muted">Chưa có nội dung xem trước.</p>
                )}
              </div>
            ) : (
              <textarea
                ref={commentRef}
                rows={4}
                required
                maxLength={12000}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                onPaste={handlePaste}
                placeholder="Nhập lời giải hoặc nhận xét của bạn (hỗ trợ $...$, $$...$$, ||spoiler||, dán ảnh Ctrl+V)..."
              />
            )}

            {commentImage && (
              <div className="cm-image-preview cm-image-preview--small">
                <img src={commentImage} alt="Ảnh bình luận" />
                <button
                  type="button"
                  className="cm-btn cm-btn-danger-ghost"
                  onClick={() => setCommentImage(null)}
                >
                  <Trash2 size={13} /> Xóa ảnh
                </button>
              </div>
            )}

            <div className="cm-comment-composer__foot">
              <div className="cm-comment-composer__opts">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  hidden
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    void handleImageFile(file);
                  }}
                />
                <button
                  type="button"
                  className="cm-btn cm-btn-secondary"
                  disabled={imageBusy}
                  onClick={() => fileRef.current?.click()}
                >
                  <ImagePlus size={14} /> {imageBusy ? 'Đang nén...' : 'Ảnh'}
                </button>

                <label className="cm-checkbox">
                  <input
                    type="checkbox"
                    checked={isSpoiler}
                    onChange={(e) => setIsSpoiler(e.target.checked)}
                  />
                  <span>Ẩn đáp án (Spoiler)</span>
                </label>
              </div>

              <button
                type="submit"
                className="cm-btn cm-btn-primary"
                disabled={commentBusy || imageBusy}
              >
                <Send size={14} /> {commentBusy ? 'Đang gửi...' : 'Gửi'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
