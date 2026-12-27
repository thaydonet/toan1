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
  CheckCircle2,
  Eye,
  Image as ImageIcon,
  Lightbulb,
  Lock,
  MessageSquare,
  MoreHorizontal,
  PenSquare,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Share2,
  SlidersHorizontal,
  ThumbsUp,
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
  prefillTitle: string;
  prefillBody: string;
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
      prefillTitle: '',
      prefillBody: '',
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
    prefillTitle: (sp.get('prefillTitle') ?? '').trim().slice(0, 160),
    prefillBody: (sp.get('prefillBody') ?? '').trim().slice(0, 2000),
  };
}

function buildUrlFromState(
  state: Omit<HubUrlState, 'openCompose' | 'prefillTitle' | 'prefillBody'>,
): string {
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
  const [prefillTitle, setPrefillTitle] = useState('');
  const [prefillBody, setPrefillBody] = useState('');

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
  const [composeDefaultType, setComposeDefaultType] = useState<CommunityPostType>('exercise');
  const [editingPost, setEditingPost] = useState<CommunityPostDetail | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);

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
    setPrefillTitle(initial.prefillTitle);
    setPrefillBody(initial.prefillBody);
    if (initial.search) setSearchOpen(true);
    setHydrated(true);
  }, []);

  const syncUrl = useCallback(
    (
      overrides: Partial<Omit<HubUrlState, 'openCompose' | 'prefillTitle' | 'prefillBody'>> = {},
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
      setComposeDefaultType(postType === 'all' ? 'exercise' : postType);
      setEditingPost(null);
      setComposerOpen(true);
      syncUrl({}, 'replace');
    }
  }, [hydrated, pendingAutoCompose, user, postType, syncUrl]);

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

  const handleOpenCompose = (preferredType?: CommunityPostType) => {
    const resolvedType = preferredType ?? (postType === 'all' ? 'exercise' : postType);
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
    setComposeDefaultType(resolvedType);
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

  const handleCopyPostLink = async (post: CommunityPostSummary) => {
    if (typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}/thao-luan/?post=${encodeURIComponent(post.slug)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedPostId(post.id);
      setTimeout(() => setCopiedPostId((prev) => (prev === post.id ? null : prev)), 2000);
    } catch {
      setCopiedPostId(null);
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

  const applyFilter = (
    patch: Partial<Omit<HubUrlState, 'openCompose' | 'prefillTitle' | 'prefillBody'>>,
  ) => {
    if (patch.postType !== undefined) setPostType(patch.postType);
    if (patch.grade !== undefined) setGrade(patch.grade);
    if (patch.authorRole !== undefined) setAuthorRole(patch.authorRole);
    if (patch.solved !== undefined) setSolved(patch.solved);
    if (patch.tag !== undefined) setTag(patch.tag);
    if (patch.sort !== undefined) setSort(patch.sort);
    if (patch.context !== undefined) setContext(patch.context);
    syncUrl(patch, 'replace');
  };

  const activeExtraFilterCount =
    (grade !== 'all' ? 1 : 0) +
    (authorRole !== 'all' ? 1 : 0) +
    (solved !== 'all' ? 1 : 0) +
    (sort !== 'newest' ? 1 : 0);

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

  const userInitial = hydrated && user ? user.fullName.trim().charAt(0).toUpperCase() || 'U' : '✍️';

  return (
    <div className="cm-shell">
      {!postSlug && (
        <header className="cm-topbar">
          <div className="cm-topbar__title-wrap">
            <h1 className="cm-topbar__title">💬 Thảo luận &amp; Bài tập</h1>
            <span className="cm-topbar__count">{total} bài</span>
          </div>

          <div className="cm-topbar__actions">
            <button
              type="button"
              className={`cm-icon-pill ${searchOpen ? 'is-active' : ''}`}
              aria-label="Tìm kiếm bài viết"
              aria-expanded={searchOpen}
              onClick={() => setSearchOpen((v) => !v)}
            >
              <Search size={16} />
            </button>
            <button
              type="button"
              className={`cm-icon-pill ${filtersOpen || activeExtraFilterCount > 0 ? 'is-active' : ''}`}
              aria-label="Mở bộ lọc & sắp xếp"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((v) => !v)}
            >
              <MoreHorizontal size={16} />
              <span className="cm-hide-xs">Lọc</span>
              {activeExtraFilterCount > 0 && (
                <span className="cm-filter-dot">{activeExtraFilterCount}</span>
              )}
            </button>
          </div>
        </header>
      )}

      {postSlug ? (
        renderDetailMode()
      ) : (
        <>
          {/* Facebook-style Quick Post Composer Box — always first at the top on mobile & desktop */}
          <section className="cm-composer-card" aria-label="Đăng bài mới">
            <div className="cm-composer-card__row">
              <span className="cm-avatar cm-avatar--lg" aria-hidden="true">
                {userInitial}
              </span>
              <button
                type="button"
                className="cm-composer-card__trigger"
                onClick={() => handleOpenCompose()}
              >
                Bạn muốn đăng bài tập mới hay hỏi câu Toán nào?
              </button>
              <button
                type="button"
                className="cm-btn cm-btn-primary cm-composer-card__cta"
                onClick={() => handleOpenCompose()}
              >
                <Plus size={16} /> Đăng bài
              </button>
            </div>

            <div className="cm-composer-card__shortcuts">
              <button type="button" onClick={() => handleOpenCompose('exercise')}>
                📝 Bài tập mới
              </button>
              <button type="button" onClick={() => handleOpenCompose('question')}>
                ❓ Hỏi bài
              </button>
              <button type="button" onClick={() => handleOpenCompose('discussion')}>
                💬 Thảo luận
              </button>
              {hydrated && !user && (
                <a className="cm-composer-card__login" href="/tai-khoan/?next=%2Fthao-luan%2F">
                  Đăng nhập →
                </a>
              )}
            </div>
          </section>

          {context && (
            <div className="cm-context-banner">
              <span className="cm-context-banner__text">
                📌 Đang xem:{' '}
                <strong>
                  {context.contextType === 'exam' ? 'Đề thi' : 'Bài học'} · {context.contextTitle}
                </strong>
              </span>
              <div className="cm-context-banner__btns">
                <button
                  type="button"
                  className="cm-link-btn"
                  onClick={() => handleOpenCompose('question')}
                >
                  <PenSquare size={13} /> Hỏi về mục này
                </button>
                <button
                  type="button"
                  className="cm-icon-btn"
                  aria-label="Bỏ lọc ngữ cảnh"
                  onClick={() => applyFilter({ context: null })}
                >
                  <X size={14} />
                </button>
              </div>
            </div>
          )}

          {/* Compact horizontal type nav */}
          <nav className="cm-type-strip" aria-label="Phân loại bài đăng">
            <button
              type="button"
              className={postType === 'all' ? 'is-active' : ''}
              onClick={() => applyFilter({ postType: 'all' })}
            >
              Tất cả
            </button>
            {(['exercise', 'question', 'discussion', 'article'] as const).map((key) => (
              <button
                key={key}
                type="button"
                className={postType === key ? 'is-active' : ''}
                onClick={() => applyFilter({ postType: key })}
              >
                {POST_TYPE_META[key].emoji} {POST_TYPE_META[key].label}
              </button>
            ))}
          </nav>

          {/* Compact collapsible Search + Filter Drawer (toggled via icon / ··· button) */}
          {(searchOpen || filtersOpen || tag) && (
            <div className="cm-filter-drawer">
              {searchOpen && (
                <div className="cm-search-box">
                  <Search size={15} />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="Tìm đề bài, câu hỏi, chuyên đề..."
                    aria-label="Tìm kiếm thảo luận"
                  />
                  {searchInput && (
                    <button
                      type="button"
                      className="cm-link-btn"
                      aria-label="Xóa từ khóa"
                      onClick={() => setSearchInput('')}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              )}

              {filtersOpen && (
                <div className="cm-filters-grid">
                  <label className="cm-mini-filter">
                    <span>
                      <SlidersHorizontal size={12} /> Lớp
                    </span>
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
                  </label>

                  <label className="cm-mini-filter">
                    <span>Tác giả</span>
                    <select
                      aria-label="Lọc theo người đăng"
                      value={authorRole}
                      onChange={(e) => applyFilter({ authorRole: e.target.value as FilterRole })}
                    >
                      <option value="all">Mọi tác giả</option>
                      <option value="staff">👑 GV &amp; Admin</option>
                      <option value="student">🎒 Học sinh</option>
                    </select>
                  </label>

                  <label className="cm-mini-filter">
                    <span>Trạng thái</span>
                    <select
                      aria-label="Lọc theo trạng thái giải"
                      value={solved}
                      onChange={(e) => applyFilter({ solved: e.target.value as FilterSolved })}
                    >
                      <option value="all">Tất cả</option>
                      <option value="solved">✅ Đã giải</option>
                      <option value="unsolved">⏳ Chưa chốt</option>
                    </select>
                  </label>

                  <label className="cm-mini-filter">
                    <span>Sắp xếp</span>
                    <select
                      aria-label="Sắp xếp"
                      value={sort}
                      onChange={(e) => applyFilter({ sort: e.target.value as CommunitySortMode })}
                    >
                      <option value="newest">Mới nhất</option>
                      <option value="top">Hữu ích nhất</option>
                      <option value="discussed">Sôi nổi nhất</option>
                    </select>
                  </label>

                  <div className="cm-filters-grid__actions">
                    <button
                      type="button"
                      className="cm-btn cm-btn-secondary"
                      onClick={() => void fetchFeed(1, false)}
                    >
                      <RefreshCw size={14} /> Làm mới
                    </button>
                    {activeExtraFilterCount > 0 && (
                      <button
                        type="button"
                        className="cm-link-btn"
                        onClick={() =>
                          applyFilter({
                            grade: 'all',
                            authorRole: 'all',
                            solved: 'all',
                            sort: 'newest',
                          })
                        }
                      >
                        Đặt lại bộ lọc
                      </button>
                    )}
                  </div>
                </div>
              )}

              {tag && (
                <div className="cm-active-tag">
                  <span>
                    Thẻ: <strong>#{tag}</strong>
                  </span>
                  <button
                    type="button"
                    className="cm-link-btn"
                    onClick={() => applyFilter({ tag: '' })}
                  >
                    <X size={13} /> Bỏ lọc
                  </button>
                </div>
              )}
            </div>
          )}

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
              <button
                type="button"
                className="cm-btn cm-btn-primary"
                onClick={() => handleOpenCompose()}
              >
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
                  const initial = post.authorName.trim().charAt(0).toUpperCase() || 'U';
                  return (
                    <article
                      key={post.id}
                      className={`cm-fb-card ${post.isPinned ? 'cm-fb-card--pinned' : ''}`}
                    >
                      {/* Facebook-style Author Header */}
                      <header className="cm-fb-card__header">
                        <span
                          className={`cm-avatar cm-avatar--${post.authorRole}`}
                          aria-hidden="true"
                        >
                          {initial}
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
                          </div>
                        </div>

                        <div className="cm-fb-card__status-icons">
                          {post.isPinned && (
                            <span className="cm-mini-badge cm-mini-badge--pin" title="Đã ghim">
                              <Pin size={12} />
                            </span>
                          )}
                          {post.isSolved && (
                            <span
                              className="cm-mini-badge cm-mini-badge--solved"
                              title="Đã có lời giải chuẩn"
                            >
                              <CheckCircle2 size={13} /> Đã giải
                            </span>
                          )}
                          {post.isLocked && (
                            <span className="cm-mini-badge cm-mini-badge--locked" title="Đã khóa">
                              <Lock size={12} />
                            </span>
                          )}
                        </div>
                      </header>

                      {/* Prominent Content Body */}
                      <div className="cm-fb-card__body">
                        <h2 className="cm-fb-card__title">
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

                        <div
                          className="cm-fb-card__excerpt"
                          onClick={(e) => {
                            if (
                              e.target instanceof Element &&
                              e.target.closest('a, iframe, .cm-yt-embed, .cm-inline-spoiler')
                            ) {
                              return;
                            }
                            handleOpenPost(post.slug);
                          }}
                        >
                          <CommunityMathContent content={post.bodyExcerpt} />
                        </div>

                        {(post.hasHint ||
                          post.hasSolution ||
                          post.hasImage ||
                          post.tags.length > 0) && (
                          <div className="cm-fb-card__extras">
                            {post.hasHint && (
                              <span className="cm-meta-tag">
                                <Lightbulb size={12} /> Có gợi ý
                              </span>
                            )}
                            {post.hasSolution && (
                              <span className="cm-meta-tag cm-meta-tag--ok">
                                <CheckCircle2 size={12} /> Có lời giải
                              </span>
                            )}
                            {post.hasImage && (
                              <span className="cm-meta-tag">
                                <ImageIcon size={12} /> Có ảnh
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
                      </div>

                      {/* Subtle Engagement Counts + 3-Action Bar */}
                      <div className="cm-fb-card__counts">
                        <span>👍 {post.upvoteCount} hữu ích</span>
                        <div className="cm-fb-card__counts-right">
                          <span>
                            <MessageSquare size={13} /> {post.commentCount} bình luận
                          </span>
                          <span>
                            <Eye size={13} /> {post.viewCount}
                          </span>
                        </div>
                      </div>

                      <footer className="cm-fb-actions">
                        <button
                          type="button"
                          className={`cm-fb-action ${post.viewerUpvoted ? 'is-voted' : ''}`}
                          onClick={() => void handleVoteFeedPost(post.id)}
                        >
                          <ThumbsUp size={16} />
                          <span>Hữu ích</span>
                        </button>
                        <button
                          type="button"
                          className="cm-fb-action"
                          onClick={() => handleOpenPost(post.slug)}
                        >
                          <MessageSquare size={16} />
                          <span>Bình luận</span>
                        </button>
                        <button
                          type="button"
                          className="cm-fb-action"
                          onClick={() => void handleCopyPostLink(post)}
                        >
                          <Share2 size={16} />
                          <span>{copiedPostId === post.id ? 'Đã chép link' : 'Chia sẻ'}</span>
                        </button>
                      </footer>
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
          defaultType={composeDefaultType}
          defaultGrade={grade === 'all' ? 'Chung' : grade}
          defaultTitle={prefillTitle}
          defaultBodyMd={prefillBody}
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
