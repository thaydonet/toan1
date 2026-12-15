import { useCallback, useEffect, useState } from 'react';
import type {
  CommunityCommentItem,
  CommunityContextType,
  CommunityPostDetail,
  CommunityPostSummary,
  CommunityPostType,
  CommunitySortMode,
  UserRole,
} from '@toan1/shared';
import {
  ArrowBigUp,
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  Lightbulb,
  Lock,
  MessageSquare,
  Pin,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { ApiError } from '../../lib/api-client';
import { useAuth } from '../../lib/auth';
import {
  COMMUNITY_GRADES,
  DIFFICULTY_META,
  POST_TYPE_META,
  ROLE_META,
  formatRelativeTimeVi,
  getCommunityPost,
  listCommunityPosts,
  togglePostVote,
} from '../../lib/community/api';
import CommunityMathContent from './CommunityMathContent';
import { PostComposerModal, type ComposerContextInfo } from './PostComposerModal';
import { PostDetailView } from './PostDetailView';
import './community.css';

type FilterPostType = 'all' | CommunityPostType;
type FilterRole = 'all' | 'staff' | UserRole;
type FilterSolved = 'all' | 'solved' | 'unsolved';

interface HubUrlState {
  postSlug: string | null;
  postType: FilterPostType;
  grade: string;
  authorRole: FilterRole;
  solved: FilterSolved;
  tag: string;
  search: string;
  sort: CommunitySortMode;
  context: ComposerContextInfo | null;
  openCompose: boolean;
}

const VALID_TYPES = new Set<string>(['exercise', 'question', 'discussion', 'article']);
const VALID_ROLES = new Set<string>(['staff', 'student', 'teacher', 'admin']);
const VALID_SORTS = new Set<string>(['newest', 'top', 'discussed']);

function readUrlState(): HubUrlState {
  if (typeof window === 'undefined') {
    return {
      postSlug: null,
      postType: 'all',
      grade: 'all',
      authorRole: 'all',
      solved: 'all',
      tag: '',
      search: '',
      sort: 'newest',
      context: null,
      openCompose: false,
    };
  }

  const sp = new URLSearchParams(window.location.search);
  const rawType = sp.get('type') ?? '';
  const rawRole = sp.get('role') ?? '';
  const rawSolved = sp.get('solved') ?? '';
  const rawSort = sp.get('sort') ?? '';
  const rawCtxType = sp.get('contextType') ?? '';
  const rawCtxRef = sp.get('contextRef') ?? '';
  const rawCtxTitle = sp.get('contextTitle') ?? '';

  const context: ComposerContextInfo | null =
    (rawCtxType === 'lesson' || rawCtxType === 'exam') && rawCtxRef
      ? {
          contextType: rawCtxType as CommunityContextType,
          contextRef: rawCtxRef,
          contextTitle: rawCtxTitle || rawCtxRef,
        }
      : null;

  return {
    postSlug: sp.get('post')?.trim() || null,
    postType: VALID_TYPES.has(rawType) ? (rawType as CommunityPostType) : 'all',
    grade: sp.get('grade')?.trim() || 'all',
    authorRole: VALID_ROLES.has(rawRole) ? (rawRole as FilterRole) : 'all',
    solved: rawSolved === 'true' ? 'solved' : rawSolved === 'false' ? 'unsolved' : 'all',
    tag: sp.get('tag')?.trim() || '',
    search: sp.get('q')?.trim() || '',
    sort: VALID_SORTS.has(rawSort) ? (rawSort as CommunitySortMode) : 'newest',
    context,
    openCompose: sp.get('compose') === '1',
  };
}

function buildUrlFromState(state: Omit<HubUrlState, 'openCompose'>): string {
  const sp = new URLSearchParams();
  if (state.postSlug) sp.set('post', state.postSlug);
  if (state.postType !== 'all') sp.set('type', state.postType);
  if (state.grade !== 'all') sp.set('grade', state.grade);
  if (state.authorRole !== 'all') sp.set('role', state.authorRole);
  if (state.solved === 'solved') sp.set('solved', 'true');
  if (state.solved === 'unsolved') sp.set('solved', 'false');
  if (state.tag) sp.set('tag', state.tag);
  if (state.search) sp.set('q', state.search);
  if (state.sort !== 'newest') sp.set('sort', state.sort);
  if (state.context) {
    sp.set('contextType', state.context.contextType);
    sp.set('contextRef', state.context.contextRef);
    sp.set('contextTitle', state.context.contextTitle);
  }
  const qs = sp.toString();
  return `/thao-luan/${qs ? `?${qs}` : ''}`;
}

export function CommunityHub() {
  const { user } = useAuth();
  const [hydrated, setHydrated] = useState(false);
  const [pendingAutoCompose, setPendingAutoCompose] = useState(false);

  const [postSlug, setPostSlug] = useState<string | null>(null);
  const [postType, setPostType] = useState<FilterPostType>('all');
  const [grade, setGrade] = useState<string>('all');
  const [authorRole, setAuthorRole] = useState<FilterRole>('all');
  const [solved, setSolved] = useState<FilterSolved>('all');
  const [tag, setTag] = useState<string>('');
  const [searchInput, setSearchInput] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sort, setSort] = useState<CommunitySortMode>('newest');
  const [context, setContext] = useState<ComposerContextInfo | null>(null);

  const [posts, setPosts] = useState<CommunityPostSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [feedLoading, setFeedLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [feedError, setFeedError] = useState('');

  const [activePost, setActivePost] = useState<CommunityPostDetail | null>(null);
  const [activeComments, setActiveComments] = useState<CommunityCommentItem[]>([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<CommunityPostDetail | null>(null);

  // Hydrate URL query state on client mount to avoid React hydration mismatch (#418)
  useEffect(() => {
    const initial = readUrlState();
    setPostSlug(initial.postSlug);
    setPostType(initial.postType);
    setGrade(initial.grade);
    setAuthorRole(initial.authorRole);
    setSolved(initial.solved);
    setTag(initial.tag);
    setSearchInput(initial.search);
    setSearchQuery(initial.search);
    setSort(initial.sort);
    setContext(initial.context);
    setPendingAutoCompose(initial.openCompose);
    setHydrated(true);
  }, []);

  const syncUrl = useCallback(
    (
      overrides: Partial<Omit<HubUrlState, 'openCompose'>> = {},
      mode: 'push' | 'replace' = 'replace',
    ) => {
      if (typeof window === 'undefined') return;
      const nextUrl = buildUrlFromState({
        postSlug: overrides.postSlug !== undefined ? overrides.postSlug : postSlug,
        postType: overrides.postType !== undefined ? overrides.postType : postType,
        grade: overrides.grade !== undefined ? overrides.grade : grade,
        authorRole: overrides.authorRole !== undefined ? overrides.authorRole : authorRole,
        solved: overrides.solved !== undefined ? overrides.solved : solved,
        tag: overrides.tag !== undefined ? overrides.tag : tag,
        search: overrides.search !== undefined ? overrides.search : searchQuery,
        sort: overrides.sort !== undefined ? overrides.sort : sort,
        context: overrides.context !== undefined ? overrides.context : context,
      });
      if (mode === 'push') {
        window.history.pushState({}, '', nextUrl);
      } else {
        window.history.replaceState({}, '', nextUrl);
      }
    },
    [postSlug, postType, grade, authorRole, solved, tag, searchQuery, sort, context],
  );

  // Open composer automatically if ?compose=1 and user is logged in
  useEffect(() => {
    if (hydrated && pendingAutoCompose && user) {
      setPendingAutoCompose(false);
      setEditingPost(null);
      setComposerOpen(true);
      syncUrl({}, 'replace');
    }
  }, [hydrated, pendingAutoCompose, user, syncUrl]);

  // Handle browser Back/Forward
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      const next = readUrlState();
      setPostSlug(next.postSlug);
      setPostType(next.postType);
      setGrade(next.grade);
      setAuthorRole(next.authorRole);
      setSolved(next.solved);
      setTag(next.tag);
      setSearchInput(next.search);
      setSearchQuery(next.search);
      setSort(next.sort);
      setContext(next.context);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch feed
  const fetchFeed = useCallback(
    async (targetPage: number, append: boolean, signal?: AbortSignal) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setFeedLoading(true);
      }
      setFeedError('');
      try {
        const res = await listCommunityPosts(
          {
            type: postType === 'all' ? undefined : postType,
            grade: grade === 'all' ? undefined : grade,
            role: authorRole === 'all' ? undefined : authorRole,
            solved: solved === 'solved' ? true : solved === 'unsolved' ? false : undefined,
            tag: tag || undefined,
            q: searchQuery || undefined,
            contextType: context?.contextType,
            contextRef: context?.contextRef,
            sort,
            page: targetPage,
            pageSize: 20,
          },
          signal,
        );
        setPosts((prev) => (append ? [...prev, ...res.items] : res.items));
        setTotal(res.total);
        setPage(res.page);
        setHasMore(res.hasMore);
      } catch (err) {
        if (signal?.aborted) return;
        if (err instanceof ApiError && err.status === 404) {
          setFeedError(
            'API Cộng đồng (/api/v1/community/posts) chưa được cập nhật trên máy chủ API (404). Vui lòng chạy migration 0014_community_forum.sql và deploy lại Worker API (pnpm deploy:api).',
          );
        } else {
          setFeedError(err instanceof Error ? err.message : 'Không tải được danh sách thảo luận.');
        }
      } finally {
        if (!signal?.aborted) {
          setFeedLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [postType, grade, authorRole, solved, tag, searchQuery, context, sort],
  );

  useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    void fetchFeed(1, false, controller.signal);
    return () => controller.abort();
  }, [hydrated, fetchFeed]);

  // Fetch post detail when postSlug is active
  useEffect(() => {
    if (!hydrated) return;
    if (!postSlug) {
      setActivePost(null);
      setActiveComments([]);
      setDetailError('');
      return;
    }
    const controller = new AbortController();
    setDetailLoading(true);
    setDetailError('');
    void getCommunityPost(postSlug, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        setActivePost(res.post);
        setActiveComments(res.comments);
        setPosts((prev) =>
          prev.map((p) => (p.id === res.post.id ? { ...p, viewCount: res.post.viewCount } : p)),
        );
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        if (err instanceof ApiError && err.status === 404 && err.message === 'Not Found') {
          setDetailError(
            'API Cộng đồng chưa được deploy trên máy chủ API (404). Vui lòng chạy migration 0014_community_forum.sql và deploy lại Worker API (pnpm deploy:api).',
          );
        } else {
          setDetailError(err instanceof Error ? err.message : 'Không tìm thấy bài viết.');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false);
      });
    return () => controller.abort();
  }, [hydrated, postSlug]);

  const handleOpenCompose = () => {
    if (!user) {
      if (typeof window !== 'undefined') {
        const nextUrl = buildUrlFromState({
          postSlug: null,
          postType,
          grade,
          authorRole,
          solved,
          tag,
          search: searchQuery,
          sort,
          context,
        });
        const sep = nextUrl.includes('?') ? '&' : '?';
        window.location.href = `/tai-khoan/?next=${encodeURIComponent(`${nextUrl}${sep}compose=1`)}`;
      }
      return;
    }
    setEditingPost(null);
    setComposerOpen(true);
  };

  const handleOpenPost = (slug: string) => {
    setPostSlug(slug);
    syncUrl({ postSlug: slug }, 'push');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleBackToList = () => {
    setPostSlug(null);
    setActivePost(null);
    setActiveComments([]);
    syncUrl({ postSlug: null }, 'push');
  };

  const handleVoteFeedPost = async (postId: string) => {
    if (!user) {
      setFeedError('Vui lòng đăng nhập để bình chọn bài viết hữu ích.');
      return;
    }
    setFeedError('');
    try {
      const res = await togglePostVote(postId);
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, viewerUpvoted: res.upvoted, upvoteCount: res.upvoteCount } : p,
        ),
      );
    } catch (err) {
      setFeedError(err instanceof Error ? err.message : 'Không thể bình chọn.');
    }
  };

  const handleSavedPost = (saved: CommunityPostDetail, isEdit: boolean) => {
    setComposerOpen(false);
    setEditingPost(null);
    if (isEdit) {
      setActivePost(saved);
      setPosts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
    } else {
      setPosts((prev) => [saved, ...prev]);
      setTotal((t) => t + 1);
      setPostSlug(saved.slug);
      setActivePost(saved);
      setActiveComments([]);
      syncUrl({ postSlug: saved.slug }, 'push');
    }
  };

  const applyFilter = (patch: Partial<Omit<HubUrlState, 'openCompose'>>) => {
    if (patch.postType !== undefined) setPostType(patch.postType);
    if (patch.grade !== undefined) setGrade(patch.grade);
    if (patch.authorRole !== undefined) setAuthorRole(patch.authorRole);
    if (patch.solved !== undefined) setSolved(patch.solved);
    if (patch.tag !== undefined) setTag(patch.tag);
    if (patch.sort !== undefined) setSort(patch.sort);
    if (patch.context !== undefined) setContext(patch.context);
    syncUrl(patch, 'replace');
  };

  const renderDetailMode = () => {
    if (detailLoading && !activePost) {
      return <div className="cm-card cm-state-box">Đang tải nội dung bài viết...</div>;
    }
    if (detailError || !activePost) {
      return (
        <div className="cm-card cm-state-box">
          <p>{detailError || 'Bài viết không tồn tại hoặc đã bị xóa.'}</p>
          <button type="button" className="cm-btn cm-btn-primary" onClick={handleBackToList}>
            Quay lại bảng tin
          </button>
        </div>
      );
    }
    return (
      <PostDetailView
        post={activePost}
        comments={activeComments}
        user={user}
        onBack={handleBackToList}
        onEditPost={() => {
          setEditingPost(activePost);
          setComposerOpen(true);
        }}
        onPostUpdated={(next) => {
          setActivePost(next);
          setPosts((prev) => prev.map((p) => (p.id === next.id ? next : p)));
        }}
        onPostDeleted={(deletedId) => {
          setPosts((prev) => prev.filter((p) => p.id !== deletedId));
          setTotal((t) => Math.max(0, t - 1));
          handleBackToList();
        }}
        onCommentsChange={setActiveComments}
        onSelectTag={(selectedTag) => {
          setPostSlug(null);
          setActivePost(null);
          applyFilter({ postSlug: null, tag: selectedTag });
        }}
      />
    );
  };

  return (
    <div className="cm-shell">
      <section className="cm-hero">
        <div className="cm-hero__content">
          <span className="cm-hero__badge">
            💬 CỘNG ĐỒNG TOÁN HỌC · ADMIN · GIÁO VIÊN · HỌC SINH
          </span>
          <h1 className="cm-hero__title">Bài tập mới &amp; Thảo luận Toán</h1>
          <p className="cm-hero__sub">
            Nơi Thầy Cô, Admin và Học sinh cùng đăng bài tập hay, hỏi bài khó, chia sẻ chuyên đề và
            thảo luận lời giải với công thức KaTeX &amp; thẻ ẩn đáp án Spoiler.
          </p>
        </div>

        <div className="cm-hero__actions">
          <button type="button" className="cm-btn cm-btn-accent" onClick={handleOpenCompose}>
            <Plus size={17} /> Đăng bài tập / Thảo luận
          </button>
          {hydrated && !user && (
            <a className="cm-hero__login-hint" href="/tai-khoan/?next=%2Fthao-luan%2F">
              Đăng nhập để đăng bài &amp; bình luận →
            </a>
          )}
        </div>
      </section>

      {postSlug ? (
        renderDetailMode()
      ) : (
        <>
          {context && (
            <div className="cm-context-banner">
              <div>
                <strong>
                  📌 Đang lọc thảo luận của {context.contextType === 'exam' ? 'Đề thi' : 'Bài học'}:{' '}
                  {context.contextTitle}
                </strong>
                <span>Bạn có thể đặt câu hỏi hoặc chia sẻ lời giải ngay cho mục này.</span>
              </div>
              <div className="cm-context-banner__btns">
                <button type="button" className="cm-btn cm-btn-primary" onClick={handleOpenCompose}>
                  <Plus size={15} /> Hỏi / Đăng bài về mục này
                </button>
                <button
                  type="button"
                  className="cm-btn cm-btn-secondary"
                  onClick={() => applyFilter({ context: null })}
                >
                  Xem toàn bộ cộng đồng
                </button>
              </div>
            </div>
          )}

          <div className="cm-toolbar-card">
            <div className="cm-type-tabs" role="tablist" aria-label="Phân loại bài đăng">
              <button
                type="button"
                role="tab"
                aria-selected={postType === 'all'}
                className={postType === 'all' ? 'is-active' : ''}
                onClick={() => applyFilter({ postType: 'all' })}
              >
                Tất cả ({total})
              </button>
              {(['exercise', 'question', 'discussion', 'article'] as const).map((key) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={postType === key}
                  className={postType === key ? 'is-active' : ''}
                  onClick={() => applyFilter({ postType: key })}
                >
                  {POST_TYPE_META[key].emoji} {POST_TYPE_META[key].label}
                </button>
              ))}
            </div>

            <div className="cm-filters-row">
              <div className="cm-search-box">
                <Search size={16} />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Tìm bài tập, câu hỏi, chuyên đề..."
                  aria-label="Tìm kiếm thảo luận"
                />
              </div>

              <select
                aria-label="Lọc theo lớp"
                value={grade}
                onChange={(e) => applyFilter({ grade: e.target.value })}
              >
                <option value="all">Tất cả lớp</option>
                {COMMUNITY_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>

              <select
                aria-label="Lọc theo người đăng"
                value={authorRole}
                onChange={(e) => applyFilter({ authorRole: e.target.value as FilterRole })}
              >
                <option value="all">Mọi tác giả</option>
                <option value="staff">👑 Giáo viên &amp; Admin</option>
                <option value="student">🎒 Học sinh</option>
              </select>

              <select
                aria-label="Lọc theo trạng thái giải"
                value={solved}
                onChange={(e) => applyFilter({ solved: e.target.value as FilterSolved })}
              >
                <option value="all">Mọi trạng thái</option>
                <option value="solved">✅ Đã có lời giải</option>
                <option value="unsolved">⏳ Chưa chốt lời giải</option>
              </select>

              <select
                aria-label="Sắp xếp"
                value={sort}
                onChange={(e) => applyFilter({ sort: e.target.value as CommunitySortMode })}
              >
                <option value="newest">Mới nhất</option>
                <option value="top">Hữu ích nhất</option>
                <option value="discussed">Sôi nổi nhất</option>
              </select>

              <button
                type="button"
                className="cm-btn cm-btn-secondary"
                title="Làm mới"
                onClick={() => void fetchFeed(1, false)}
              >
                <RefreshCw size={15} />
              </button>
            </div>

            {tag && (
              <div className="cm-active-tag">
                <span>
                  Đang lọc thẻ: <strong>#{tag}</strong>
                </span>
                <button
                  type="button"
                  className="cm-link-btn"
                  onClick={() => applyFilter({ tag: '' })}
                >
                  <X size={13} /> Bỏ lọc thẻ
                </button>
              </div>
            )}
          </div>

          {feedError && (
            <div className="cm-alert cm-alert--error" role="alert">
              {feedError}
            </div>
          )}

          {feedLoading ? (
            <div className="cm-card cm-state-box">Đang tải bảng tin cộng đồng...</div>
          ) : posts.length === 0 ? (
            <div className="cm-card cm-state-box">
              <p>Chưa có bài viết nào khớp bộ lọc hiện tại.</p>
              <button type="button" className="cm-btn cm-btn-primary" onClick={handleOpenCompose}>
                <Plus size={16} /> Đăng bài đầu tiên ngay
              </button>
            </div>
          ) : (
            <>
              <div className="cm-feed">
                {posts.map((post) => {
                  const typeMeta = POST_TYPE_META[post.postType];
                  const roleMeta = ROLE_META[post.authorRole];
                  const diffMeta = DIFFICULTY_META[post.difficulty];
                  return (
                    <article
                      key={post.id}
                      className={`cm-feed-card ${post.isPinned ? 'cm-feed-card--pinned' : ''}`}
                    >
                      <button
                        type="button"
                        className={`cm-feed-vote ${post.viewerUpvoted ? 'is-voted' : ''}`}
                        aria-label={`Bình chọn hữu ích (${post.upvoteCount})`}
                        onClick={() => void handleVoteFeedPost(post.id)}
                      >
                        <ArrowBigUp size={20} />
                        <strong>{post.upvoteCount}</strong>
                      </button>

                      <div className="cm-feed-card__main">
                        <div className="cm-feed-card__badges">
                          {post.isPinned && (
                            <span className="cm-pill cm-pill--pin">
                              <Pin size={12} /> Ghim
                            </span>
                          )}
                          <span className={`cm-pill cm-pill--type-${post.postType}`}>
                            {typeMeta.emoji} {typeMeta.label}
                          </span>
                          <span className="cm-pill cm-pill--grade">{post.grade}</span>
                          {(post.postType === 'exercise' || post.postType === 'question') && (
                            <span className={`cm-pill cm-pill--diff-${diffMeta.tone}`}>
                              {diffMeta.label}
                            </span>
                          )}
                          {post.isSolved && (
                            <span className="cm-pill cm-pill--accepted">
                              <CheckCircle2 size={12} /> Đã giải
                            </span>
                          )}
                          {post.isLocked && (
                            <span className="cm-pill cm-pill--locked">
                              <Lock size={12} /> Khóa
                            </span>
                          )}
                        </div>

                        <h2 className="cm-feed-card__title">
                          <a
                            href={`/thao-luan/?post=${encodeURIComponent(post.slug)}`}
                            onClick={(e) => {
                              e.preventDefault();
                              handleOpenPost(post.slug);
                            }}
                          >
                            {post.title}
                          </a>
                        </h2>

                        <div className="cm-feed-card__excerpt">
                          <CommunityMathContent content={post.bodyExcerpt} />
                        </div>

                        {(post.hasHint ||
                          post.hasSolution ||
                          post.hasImage ||
                          post.tags.length > 0) && (
                          <div className="cm-feed-card__chips">
                            {post.hasHint && (
                              <span className="cm-chip">
                                <Lightbulb size={12} /> Có gợi ý
                              </span>
                            )}
                            {post.hasSolution && (
                              <span className="cm-chip">
                                <CheckCircle2 size={12} /> Có lời giải mẫu
                              </span>
                            )}
                            {post.hasImage && (
                              <span className="cm-chip">
                                <ImageIcon size={12} /> Ảnh đề bài
                              </span>
                            )}
                            {post.tags.map((t) => (
                              <button
                                key={t}
                                type="button"
                                className="cm-tag-btn"
                                onClick={() => applyFilter({ tag: t })}
                              >
                                #{t}
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="cm-feed-card__foot">
                          <div className="cm-author-meta">
                            <span className={`cm-role-badge cm-role-badge--${post.authorRole}`}>
                              {roleMeta.emoji} {post.authorName}
                              {post.authorClass ? ` (${post.authorClass})` : ''}
                            </span>
                            <span className="cm-dot">·</span>
                            <span className="cm-muted">{formatRelativeTimeVi(post.createdAt)}</span>
                          </div>

                          <div className="cm-feed-card__stats">
                            <span>
                              <MessageSquare size={14} /> {post.commentCount}
                            </span>
                            <span>
                              <Eye size={14} /> {post.viewCount}
                            </span>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {hasMore && (
                <div className="cm-load-more">
                  <button
                    type="button"
                    className="cm-btn cm-btn-secondary"
                    disabled={loadingMore}
                    onClick={() => void fetchFeed(page + 1, true)}
                  >
                    {loadingMore
                      ? 'Đang tải thêm...'
                      : `Xem thêm bài viết (${posts.length}/${total})`}
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {hydrated && user && (
        <PostComposerModal
          open={composerOpen}
          user={user}
          initialPost={editingPost}
          defaultType={postType === 'all' ? 'exercise' : postType}
          defaultGrade={grade === 'all' ? 'Chung' : grade}
          defaultContext={context}
          onClose={() => {
            setComposerOpen(false);
            setEditingPost(null);
          }}
          onSaved={handleSavedPost}
        />
      )}
    </div>
  );
}
