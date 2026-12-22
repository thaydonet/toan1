import {
  useEffect,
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
  ArrowLeft,
  CheckCircle2,
  Eye,
  ImagePlus,
  Lock,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Pin,
  Reply,
  Send,
  Share2,
  ThumbsUp,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  DIFFICULTY_META,
  POST_TYPE_META,
  ROLE_META,
  createCommunityComment,
  deleteCommunityComment,
  deleteCommunityPost,
  formatRelativeTimeVi,
  toggleAcceptComment,
  toggleCommentVote,
  togglePostVote,
  updateCommunityComment,
  updateCommunityPost,
  uploadCommunityImageToCloudinary,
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
  const [postMenuOpen, setPostMenuOpen] = useState(false);
  const [openCommentMenuId, setOpenCommentMenuId] = useState<string | null>(null);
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
  const postMenuRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onDocClick = (e: MouseEvent) => {
      if (
        postMenuRef.current &&
        e.target instanceof Node &&
        !postMenuRef.current.contains(e.target)
      ) {
        setPostMenuOpen(false);
      }
      if (!(e.target instanceof Element) || !e.target.closest('.cm-comment-menu-wrap')) {
        setOpenCommentMenuId(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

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
    setPostMenuOpen(false);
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
    setPostMenuOpen(false);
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
      const uploadedUrl = await uploadCommunityImageToCloudinary(file);
      setCommentImage(uploadedUrl);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không tải ảnh lên Cloudinary được.');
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
    setActionError('');
    try {
      const uploadedUrl = await uploadCommunityImageToCloudinary(file);
      insertTextAtCursor(target, `\n![Ảnh minh họa](${uploadedUrl})\n`, maxLength, setter);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Không tải ảnh lên Cloudinary được.');
    } finally {
      setImageBusy(false);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const file = getClipboardImageFile(e);
    if (!file) return;
    e.preventDefault();
    if (!commentImage) {
      void handleImageFile(file);
    } else {
      void handlePasteInlineImage(file, e.currentTarget, 12000, setCommentBody);
    }
  };

  const handleEditCommentPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const file = getClipboardImageFile(e);
    if (!file) return;
    e.preventDefault();
    void handlePasteInlineImage(file, e.currentTarget, 12000, setEditingBody);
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
    setOpenCommentMenuId(null);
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
    setOpenCommentMenuId(null);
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
    const hasMenuActions = Boolean(
      (canAcceptAny && !comment.parentId) || canEditThis || canDeleteThis,
    );
    const spoilerHidden = comment.isSpoiler && !revealedSpoilers[comment.id];
    const isEditing = editingCommentId === comment.id;
    const menuOpen = openCommentMenuId === comment.id;

    return (
      <article
        key={comment.id}
        className={`cm-comment-row ${isReply ? 'cm-comment-row--reply' : ''}`}
      >
        <span
          className={`cm-avatar cm-avatar--sm cm-avatar--${comment.authorRole}`}
          aria-hidden="true"
        >
          {comment.authorName.trim().charAt(0).toUpperCase() || 'U'}
        </span>

        <div className="cm-comment-col">
          <div className={`cm-comment-bubble ${comment.isAccepted ? 'is-accepted' : ''}`}>
            <div className="cm-comment-bubble__top">
              <div className="cm-comment-bubble__author">
                <strong>{comment.authorName}</strong>
                <span className={`cm-role-badge cm-role-badge--${comment.authorRole}`}>
                  {roleMeta.emoji} {roleMeta.label}
                  {comment.authorClass ? ` · ${comment.authorClass}` : ''}
                </span>
                {comment.commentType === 'solution' && (
                  <span className="cm-pill cm-pill--solution">✍️ Lời giải</span>
                )}
                {comment.isAccepted && (
                  <span className="cm-pill cm-pill--accepted">
                    <CheckCircle2 size={12} /> Hay nhất
                  </span>
                )}
              </div>

              {hasMenuActions && (
                <div className="cm-comment-menu-wrap">
                  <button
                    type="button"
                    className="cm-dots-btn"
                    aria-label="Tùy chọn bình luận"
                    aria-expanded={menuOpen}
                    onClick={() =>
                      setOpenCommentMenuId((prev) => (prev === comment.id ? null : comment.id))
                    }
                  >
                    <MoreHorizontal size={15} />
                  </button>

                  {menuOpen && (
                    <div className="cm-more-menu" role="menu">
                      {canAcceptAny && !comment.parentId && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => void handleAcceptComment(comment.id)}
                        >
                          <CheckCircle2 size={14} />{' '}
                          {comment.isAccepted ? 'Bỏ chọn hay nhất' : 'Chọn lời giải hay nhất'}
                        </button>
                      )}
                      {canEditThis && !isEditing && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setEditingCommentId(comment.id);
                            setEditingBody(comment.bodyMd);
                            setEditingType(comment.commentType);
                            setEditingSpoiler(comment.isSpoiler);
                            setOpenCommentMenuId(null);
                          }}
                        >
                          <Pencil size={14} /> Sửa bình luận
                        </button>
                      )}
                      {canDeleteThis && (
                        <button
                          type="button"
                          role="menuitem"
                          className="is-danger"
                          onClick={() => {
                            setConfirmDeleteCommentId(comment.id);
                            setOpenCommentMenuId(null);
                          }}
                        >
                          <Trash2 size={14} /> Xóa bình luận
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {isEditing ? (
              <div className="cm-comment__edit">
                <textarea
                  rows={3}
                  maxLength={12000}
                  value={editingBody}
                  onChange={(e) => setEditingBody(e.target.value)}
                  onPaste={handleEditCommentPaste}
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
                    <span>Ẩn Spoiler</span>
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
          </div>

          {confirmDeleteCommentId === comment.id ? (
            <div className="cm-confirm-inline cm-comment-subactions">
              <span className="cm-muted">Xóa bình luận này?</span>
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
            </div>
          ) : (
            <div className="cm-comment-subactions">
              <span className="cm-muted">{formatRelativeTimeVi(comment.createdAt)}</span>
              <button
                type="button"
                className={`cm-inline-act ${comment.viewerUpvoted ? 'is-voted' : ''}`}
                onClick={() => void handleVoteComment(comment.id)}
              >
                Hữu ích{comment.upvoteCount > 0 ? ` (${comment.upvoteCount})` : ''}
              </button>
              {canComment && (
                <button
                  type="button"
                  className="cm-inline-act"
                  onClick={() => {
                    setReplyTo(comment);
                    commentRef.current?.focus();
                  }}
                >
                  <Reply size={12} /> Trả lời
                </button>
              )}
            </div>
          )}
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
  const hasPostMenu = isStaff || canEditPost || canDeletePost;

  return (
    <div className="cm-detail">
      <div className="cm-detail__topbar">
        <button type="button" className="cm-btn cm-btn-secondary" onClick={onBack}>
          <ArrowLeft size={16} /> Quay lại
        </button>

        <div className="cm-detail__top-actions">
          <button
            type="button"
            className="cm-btn cm-btn-secondary"
            onClick={() => void handleCopyLink()}
          >
            <Share2 size={14} /> {copiedLink ? 'Đã chép' : 'Chia sẻ'}
          </button>

          {hasPostMenu && (
            <div className="cm-post-menu-wrap" ref={postMenuRef}>
              <button
                type="button"
                className="cm-icon-pill"
                aria-label="Tùy chọn bài viết"
                aria-expanded={postMenuOpen}
                onClick={() => setPostMenuOpen((v) => !v)}
              >
                <MoreHorizontal size={17} />
              </button>

              {postMenuOpen && (
                <div className="cm-more-menu" role="menu">
                  {isStaff && (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={actionBusy}
                        onClick={() => void handleTogglePin()}
                      >
                        <Pin size={14} /> {post.isPinned ? 'Bỏ ghim bài' : 'Ghim lên đầu'}
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={actionBusy}
                        onClick={() => void handleToggleLock()}
                      >
                        {post.isLocked ? <Unlock size={14} /> : <Lock size={14} />}
                        {post.isLocked ? 'Mở khóa bình luận' : 'Khóa bình luận'}
                      </button>
                    </>
                  )}
                  {canEditPost && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setPostMenuOpen(false);
                        onEditPost();
                      }}
                    >
                      <Pencil size={14} /> Chỉnh sửa bài viết
                    </button>
                  )}
                  {canDeletePost && (
                    <button
                      type="button"
                      role="menuitem"
                      className="is-danger"
                      onClick={() => {
                        setPostMenuOpen(false);
                        setConfirmDeletePost(true);
                      }}
                    >
                      <Trash2 size={14} /> Xóa bài viết
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {confirmDeletePost && (
        <div className="cm-confirm-bar" role="alert">
          <span>Bạn chắc chắn muốn xóa bài viết này?</span>
          <div className="cm-confirm-inline">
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
          </div>
        </div>
      )}

      {actionError && (
        <div className="cm-alert cm-alert--error" role="alert">
          {actionError}
        </div>
      )}

      <article className="cm-fb-card cm-fb-card--full">
        <header className="cm-fb-card__header">
          <span
            className={`cm-avatar cm-avatar--lg cm-avatar--${post.authorRole}`}
            aria-hidden="true"
          >
            {post.authorName.trim().charAt(0).toUpperCase() || 'U'}
          </span>
          <div className="cm-fb-card__author-col">
            <div className="cm-fb-card__author-line">
              <strong className="cm-fb-card__author">{post.authorName}</strong>
              <span className={`cm-role-badge cm-role-badge--${post.authorRole}`}>
                {roleMeta.emoji} {roleMeta.label}
                {post.authorClass ? ` · ${post.authorClass}` : ''}
              </span>
            </div>
            <div className="cm-fb-card__sub-line">
              <span>{formatRelativeTimeVi(post.createdAt)}</span>
              <span>·</span>
              <span>{post.grade}</span>
              <span>·</span>
              <span>
                {typeMeta.emoji} {typeMeta.label}
              </span>
              {(post.postType === 'exercise' || post.postType === 'question') && (
                <>
                  <span>·</span>
                  <span className={`cm-diff-text cm-diff-text--${diffMeta.tone}`}>
                    {diffMeta.label}
                  </span>
                </>
              )}
              {post.topic && (
                <>
                  <span>·</span>
                  <span>{post.topic}</span>
                </>
              )}
            </div>
          </div>

          <div className="cm-fb-card__status-icons">
            {post.isPinned && (
              <span className="cm-mini-badge cm-mini-badge--pin">
                <Pin size={12} /> Ghim
              </span>
            )}
            {post.isSolved && (
              <span className="cm-mini-badge cm-mini-badge--solved">
                <CheckCircle2 size={13} /> Đã giải
              </span>
            )}
            {post.isLocked && (
              <span className="cm-mini-badge cm-mini-badge--locked">
                <Lock size={12} /> Khóa
              </span>
            )}
          </div>
        </header>

        <h1 className="cm-post-full__title">{post.title}</h1>

        {contextHref && (
          <div className="cm-context-link-box">
            🔗 Gắn với{' '}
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

        <div className="cm-fb-card__counts">
          <span>👍 {post.upvoteCount} hữu ích</span>
          <div className="cm-fb-card__counts-right">
            <span>
              <MessageSquare size={13} /> {post.commentCount} thảo luận
            </span>
            <span>
              <Eye size={13} /> {post.viewCount} lượt xem
            </span>
          </div>
        </div>

        <footer className="cm-fb-actions">
          <button
            type="button"
            className={`cm-fb-action ${post.viewerUpvoted ? 'is-voted' : ''}`}
            onClick={() => void handleVotePost()}
          >
            <ThumbsUp size={16} />
            <span>Hữu ích</span>
          </button>
          <button
            type="button"
            className="cm-fb-action"
            onClick={() => commentRef.current?.focus()}
          >
            <MessageSquare size={16} />
            <span>Bình luận</span>
          </button>
          <button type="button" className="cm-fb-action" onClick={() => void handleCopyLink()}>
            <Share2 size={16} />
            <span>{copiedLink ? 'Đã chép link' : 'Chia sẻ'}</span>
          </button>
        </footer>
      </article>

      <section className="cm-comments-section" aria-label="Thảo luận và lời giải">
        <div className="cm-comments-head">
          <h2>Bình luận &amp; Lời giải ({comments.length})</h2>
          <div className="cm-filter-pills" role="tablist" aria-label="Lọc bình luận">
            <button
              type="button"
              role="tab"
              aria-selected={commentFilter === 'all'}
              className={commentFilter === 'all' ? 'is-active' : ''}
              onClick={() => setCommentFilter('all')}
            >
              Tất cả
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
            <span>Đăng nhập để gửi lời giải và bình luận.</span>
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
                {replyTo ? `↩️ Trả lời ${replyTo.authorName}` : '✍️ Gửi bình luận / lời giải'}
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
                rows={3}
                required
                maxLength={12000}
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                onPaste={handlePaste}
                placeholder="Viết bình luận hoặc lời giải ($...$, ||spoiler||, dán ảnh Ctrl+V)..."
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
                  accept="image/*"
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
                  <ImagePlus size={14} /> {imageBusy ? 'Đang tải ảnh...' : 'Ảnh'}
                </button>

                <label className="cm-checkbox">
                  <input
                    type="checkbox"
                    checked={isSpoiler}
                    onChange={(e) => setIsSpoiler(e.target.checked)}
                  />
                  <span>Ẩn Spoiler</span>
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
