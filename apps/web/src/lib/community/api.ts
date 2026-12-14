import type {
  CommunityCommentItem,
  CommunityCommentType,
  CommunityContextType,
  CommunityDifficulty,
  CommunityListResponse,
  CommunityPostDetail,
  CommunityPostDetailResponse,
  CommunityPostType,
  CommunitySortMode,
  UserRole,
} from '@toan1/shared';
import { apiRequest } from '../api-client';

export const COMMUNITY_GRADES: readonly string[] = [
  'Chung',
  'Lớp 1',
  'Lớp 2',
  'Lớp 3',
  'Lớp 4',
  'Lớp 5',
  'Lớp 6',
  'Lớp 7',
  'Lớp 8',
  'Lớp 9',
  'Lớp 10',
  'Lớp 11',
  'Lớp 12',
];

export const POST_TYPE_META: Record<
  CommunityPostType,
  { label: string; emoji: string; description: string }
> = {
  exercise: {
    label: 'Bài tập mới',
    emoji: '📝',
    description: 'Đưa đề bài tập kèm gợi ý hoặc lời giải mẫu để cùng luyện.',
  },
  question: {
    label: 'Hỏi bài',
    emoji: '❓',
    description: 'Đăng câu hỏi hoặc bài tập đang bí để thầy cô và bạn bè hỗ trợ.',
  },
  discussion: {
    label: 'Thảo luận',
    emoji: '💬',
    description: 'Trao đổi phương pháp giải, mẹo làm bài, kinh nghiệm ôn thi.',
  },
  article: {
    label: 'Bài viết / Chuyên đề',
    emoji: '📰',
    description: 'Chia sẻ chuyên đề kiến thức, tổng hợp công thức hoặc bài giảng hay.',
  },
};

export const DIFFICULTY_META: Record<CommunityDifficulty, { label: string; tone: string }> = {
  easy: { label: 'Cơ bản', tone: 'easy' },
  medium: { label: 'Vận dụng', tone: 'medium' },
  hard: { label: 'Nâng cao', tone: 'hard' },
};

export const ROLE_META: Record<UserRole, { label: string; emoji: string }> = {
  admin: { label: 'Admin', emoji: '👑' },
  teacher: { label: 'Giáo viên', emoji: '🎓' },
  student: { label: 'Học sinh', emoji: '🎒' },
};

export interface ListCommunityPostsParams {
  type?: CommunityPostType;
  grade?: string;
  role?: 'staff' | UserRole;
  solved?: boolean;
  tag?: string;
  q?: string;
  contextType?: CommunityContextType;
  contextRef?: string;
  sort?: CommunitySortMode;
  page?: number;
  pageSize?: number;
}

export async function listCommunityPosts(
  params: ListCommunityPostsParams = {},
  signal?: AbortSignal,
): Promise<CommunityListResponse> {
  const qs = new URLSearchParams();
  if (params.type) qs.set('type', params.type);
  if (params.grade) qs.set('grade', params.grade);
  if (params.role) qs.set('role', params.role);
  if (params.solved !== undefined) qs.set('solved', String(params.solved));
  if (params.tag) qs.set('tag', params.tag);
  if (params.q) qs.set('q', params.q);
  if (params.contextType) qs.set('contextType', params.contextType);
  if (params.contextRef) qs.set('contextRef', params.contextRef);
  if (params.sort) qs.set('sort', params.sort);
  if (params.page && params.page > 1) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('pageSize', String(params.pageSize));
  const query = qs.toString();
  return apiRequest<CommunityListResponse>(`/api/v1/community/posts${query ? `?${query}` : ''}`, {
    signal,
  });
}

export async function getCommunityPost(
  slugOrId: string,
  options: { skipView?: boolean; signal?: AbortSignal } = {},
): Promise<CommunityPostDetailResponse> {
  const qs = options.skipView ? '?skipView=1' : '';
  return apiRequest<CommunityPostDetailResponse>(
    `/api/v1/community/posts/${encodeURIComponent(slugOrId)}${qs}`,
    { signal: options.signal },
  );
}

export interface CreateCommunityPostInput {
  postType: CommunityPostType;
  title: string;
  bodyMd: string;
  hintMd?: string;
  solutionMd?: string;
  grade?: string;
  topic?: string;
  difficulty?: CommunityDifficulty;
  tags?: string[];
  imageUrl?: string | null;
  contextType?: CommunityContextType;
  contextRef?: string | null;
  contextTitle?: string | null;
  isPinned?: boolean;
}

export async function createCommunityPost(
  input: CreateCommunityPostInput,
): Promise<CommunityPostDetail> {
  const res = await apiRequest<{ post: CommunityPostDetail }>('/api/v1/community/posts', {
    method: 'POST',
    body: input,
  });
  return res.post;
}

export interface UpdateCommunityPostInput {
  postType?: CommunityPostType;
  title?: string;
  bodyMd?: string;
  hintMd?: string;
  solutionMd?: string;
  grade?: string;
  topic?: string;
  difficulty?: CommunityDifficulty;
  tags?: string[];
  imageUrl?: string | null;
  isPinned?: boolean;
  isLocked?: boolean;
}

export async function updateCommunityPost(
  id: string,
  patch: UpdateCommunityPostInput,
): Promise<CommunityPostDetail> {
  const res = await apiRequest<{ post: CommunityPostDetail }>(
    `/api/v1/community/posts/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: patch,
    },
  );
  return res.post;
}

export async function deleteCommunityPost(id: string): Promise<void> {
  await apiRequest<{ deleted: boolean }>(`/api/v1/community/posts/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function togglePostVote(
  id: string,
): Promise<{ upvoted: boolean; upvoteCount: number }> {
  return apiRequest<{ upvoted: boolean; upvoteCount: number }>(
    `/api/v1/community/posts/${encodeURIComponent(id)}/vote`,
    { method: 'POST' },
  );
}

export async function createCommunityComment(
  postId: string,
  input: {
    bodyMd: string;
    commentType?: CommunityCommentType;
    isSpoiler?: boolean;
    parentId?: string | null;
    imageUrl?: string | null;
  },
): Promise<CommunityCommentItem> {
  const res = await apiRequest<{ comment: CommunityCommentItem }>(
    `/api/v1/community/posts/${encodeURIComponent(postId)}/comments`,
    {
      method: 'POST',
      body: input,
    },
  );
  return res.comment;
}

export async function updateCommunityComment(
  commentId: string,
  patch: {
    bodyMd?: string;
    commentType?: CommunityCommentType;
    isSpoiler?: boolean;
    imageUrl?: string | null;
  },
): Promise<CommunityCommentItem> {
  const res = await apiRequest<{ comment: CommunityCommentItem }>(
    `/api/v1/community/comments/${encodeURIComponent(commentId)}`,
    {
      method: 'PATCH',
      body: patch,
    },
  );
  return res.comment;
}

export async function deleteCommunityComment(commentId: string): Promise<void> {
  await apiRequest<{ deleted: boolean }>(
    `/api/v1/community/comments/${encodeURIComponent(commentId)}`,
    { method: 'DELETE' },
  );
}

export async function toggleCommentVote(
  commentId: string,
): Promise<{ upvoted: boolean; upvoteCount: number }> {
  return apiRequest<{ upvoted: boolean; upvoteCount: number }>(
    `/api/v1/community/comments/${encodeURIComponent(commentId)}/vote`,
    { method: 'POST' },
  );
}

export async function toggleAcceptComment(
  commentId: string,
): Promise<{ post: CommunityPostDetail; comment: CommunityCommentItem }> {
  return apiRequest<{ post: CommunityPostDetail; comment: CommunityCommentItem }>(
    `/api/v1/community/comments/${encodeURIComponent(commentId)}/accept`,
    { method: 'POST' },
  );
}

export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn tệp hình ảnh (PNG, JPEG, WebP).');
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể đọc hình ảnh đã chọn.'));
      el.src = objectUrl;
    });

    const maxWidth = 1200;
    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Trình duyệt không hỗ trợ nén ảnh.');
    }
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL('image/jpeg', 0.78);
    if (dataUrl.length > 320_000) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.62);
    }
    if (dataUrl.length > 350_000) {
      throw new Error('Ảnh quá lớn sau khi nén. Vui lòng chọn ảnh nhỏ hơn.');
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function formatRelativeTimeVi(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (diffSec < 60) return 'Vừa xong';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} giờ trước`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} ngày trước`;
  return new Intl.DateTimeFormat('vi-VN').format(new Date(ms));
}

export function buildCommunityContextUrl(params: {
  contextType: 'lesson' | 'exam';
  contextRef: string;
  contextTitle: string;
  grade?: string;
  compose?: boolean;
}): string {
  const qs = new URLSearchParams({
    contextType: params.contextType,
    contextRef: params.contextRef,
    contextTitle: params.contextTitle,
  });
  if (params.grade) qs.set('grade', params.grade);
  if (params.compose) qs.set('compose', '1');
  return `/thao-luan/?${qs.toString()}`;
}
