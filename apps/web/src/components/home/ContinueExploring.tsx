import { useEffect, useState } from 'react';
import type { CommunityListResponse, CommunityPostSummary, PublicExamSummary } from '@toan1/shared';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Eye,
  ListChecks,
  MessageSquare,
  ThumbsUp,
  UserRound,
} from 'lucide-react';
import { apiRequest } from '../../lib/api-client';
import { POST_TYPE_META, formatRelativeTimeVi } from '../../lib/community/api';
import { getAuthorToneKey, getCardThemeKey, getGradeToneKey } from '../../lib/exam/exam-card-theme';
import { selectRecentExams } from '../../lib/exam/recent-exams';
import {
  HISTORY_UPDATED_EVENT,
  clearHistory,
  readHistory,
  type ExplorationEntry,
} from '../../lib/local-history';
import './continue-exploring.css';

export function ContinueExploring() {
  const [entries, setEntries] = useState<ExplorationEntry[]>([]);
  const [recentExams, setRecentExams] = useState<PublicExamSummary[]>([]);
  const [recentPosts, setRecentPosts] = useState<CommunityPostSummary[]>([]);

  useEffect(() => {
    const sync = () => {
      setEntries(readHistory());
    };
    sync();

    window.addEventListener(HISTORY_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(HISTORY_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadRecentExams = () => {
      void apiRequest<{ items: PublicExamSummary[] }>('/api/v1/exams', { token: null })
        .then((res) => {
          if (!active) return;
          const { items } = selectRecentExams(res.items ?? [], { limit: 4 });
          setRecentExams(items);
        })
        .catch(() => {
          if (active) setRecentExams([]);
        });
    };
    loadRecentExams();
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) loadRecentExams();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => {
      active = false;
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  useEffect(() => {
    let active = true;
    void apiRequest<CommunityListResponse>('/api/v1/community/posts?sort=newest&pageSize=5', {
      token: null,
    })
      .then((res) => {
        if (!active) return;
        setRecentPosts((res.items ?? []).slice(0, 5));
      })
      .catch(() => {
        if (active) setRecentPosts([]);
      });
    return () => {
      active = false;
    };
  }, []);

  if (entries.length === 0 && recentExams.length === 0 && recentPosts.length === 0) {
    return null;
  }

  return (
    <section className="continue-strip" aria-label="Tiếp tục khám phá">
      <div className="continue-panel">
        {entries.length > 0 && (
          <div className="continue-history-row">
            <div className="continue-card__meta">
              <span className="badge badge--success">Tiếp tục khám phá</span>
              <span style={{ fontSize: '0.92rem', color: 'var(--text-muted)' }}>
                Hoạt động gần đây được lưu cục bộ trên thiết bị này:
              </span>
            </div>

            <div className="continue-card__links">
              {entries.map((entry) => (
                <a key={entry.id} className="btn btn-secondary" href={entry.href}>
                  {entry.title}
                </a>
              ))}
              <button type="button" className="btn btn-ghost" onClick={() => clearHistory()}>
                Xóa lịch sử
              </button>
            </div>
          </div>
        )}

        {recentExams.length > 0 && (
          <div className="continue-exams-block">
            <div className="continue-exams-head">
              <div className="continue-exams-head-left">
                <span className="badge badge--success">
                  {entries.length === 0 ? '✨ Tiếp tục khám phá' : '🔥 4 Đề thi mới nhất'}
                </span>
                <span className="continue-exams-sub">4 đề thi trực tuyến mới nhất</span>
              </div>
              <a className="continue-exams-all" href="/thi-toan/">
                Xem tất cả đề thi <ArrowRight size={14} />
              </a>
            </div>

            <div className="continue-exams-grid">
              {recentExams.map((exam, index) => (
                <a
                  key={exam.id}
                  href={`/thi-toan/lam-bai/?slug=${encodeURIComponent(exam.slug)}`}
                  className="continue-exam-card"
                  data-card-theme={getCardThemeKey(index)}
                >
                  <div className="continue-exam-card__top">
                    <span
                      className="continue-grade-badge"
                      data-grade-tone={getGradeToneKey(exam.grade)}
                    >
                      {exam.grade}
                    </span>
                    <span
                      className={`continue-mode-pill ${exam.isOfficialExam ? 'is-official' : 'is-practice'}`}
                    >
                      {exam.isOfficialExam ? 'Chính thức' : 'Thực hành'}
                    </span>
                  </div>

                  <h3>{exam.title}</h3>

                  <div className="continue-exam-meta">
                    {exam.createdByName && (
                      <span
                        className="continue-author-badge"
                        data-author-tone={getAuthorToneKey(exam.createdByName)}
                      >
                        <UserRound size={12} /> {exam.createdByName}
                      </span>
                    )}
                    <span>
                      <ListChecks size={13} /> {exam.questionCount} câu
                    </span>
                    <span>
                      <Clock3 size={13} />{' '}
                      {exam.timeLimitMinutes > 0 ? `${exam.timeLimitMinutes} phút` : 'Tự do'}
                    </span>
                    <span>
                      <Eye size={13} /> {exam.viewCount} lượt
                    </span>
                  </div>

                  <span className="continue-exam-cta">
                    {exam.isOfficialExam ? 'Vào thi ngay' : 'Thực hành ngay'}{' '}
                    <ArrowRight size={14} />
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}

        {recentPosts.length > 0 && (
          <div className="continue-community-block">
            <div className="continue-exams-head">
              <div className="continue-exams-head-left">
                <span className="badge badge--success">
                  {entries.length === 0 && recentExams.length === 0
                    ? '✨ Tiếp tục khám phá'
                    : '💬 Thảo luận mới'}
                </span>
                <span className="continue-exams-sub">5 thảo luận &amp; bài tập mới nhất</span>
              </div>
              <a className="continue-exams-all" href="/thao-luan/">
                Xem tất cả thảo luận <ArrowRight size={14} />
              </a>
            </div>

            <div className="continue-community-list">
              {recentPosts.map((post) => {
                const typeMeta = POST_TYPE_META[post.postType];
                return (
                  <a
                    key={post.id}
                    href={`/thao-luan/?post=${encodeURIComponent(post.slug)}`}
                    className="continue-community-item"
                  >
                    <div className="continue-community-item__main">
                      <span className="continue-community-emoji" aria-hidden="true">
                        {typeMeta.emoji}
                      </span>
                      <span className="continue-community-grade">{post.grade}</span>
                      <strong className="continue-community-title">{post.title}</strong>
                      {post.isSolved && (
                        <span className="continue-community-solved" title="Đã có lời giải">
                          <CheckCircle2 size={13} />
                        </span>
                      )}
                    </div>
                    <div className="continue-community-item__meta">
                      <span>{post.authorName}</span>
                      <span>
                        <MessageSquare size={12} /> {post.commentCount}
                      </span>
                      <span>
                        <ThumbsUp size={12} /> {post.upvoteCount}
                      </span>
                      <span>{formatRelativeTimeVi(post.createdAt)}</span>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
