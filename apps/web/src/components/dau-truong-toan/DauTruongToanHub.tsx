import { RankedArena } from './RankedArena';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ExamDifficulty, ExamQuestion } from '@toan1/shared';
import {
  ArrowLeft,
  CheckCircle2,
  Link2,
  Radio,
  RefreshCw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  ARENA_LEVEL_SECTIONS,
  getArenaGradeById,
  getArenaLevelSections,
  type ArenaBankQuestion,
  type ArenaLevelFilter,
} from '../../data/dau-truong-toan/arena-bank';
import {
  fetchQuizBankChapters,
  fetchQuizBankQuestionsByGrade,
  fetchQuizBankStats,
  fetchQuizBankSubjects,
  type QuizBankChapter,
  type QuizBankStats,
} from '../../lib/exam/quizbankApi';
import {
  readArenaRecords,
  type ArenaRecordsMap,
  type ArenaShowFormat,
} from '../../lib/dau-truong/arena-storage';
import {
  loadArenaQuestionSet,
  loadArenaTopicsForGrade,
  type ArenaDifficultyFilter,
  type ArenaTopicOption,
} from '../../lib/dau-truong/question-provider';
import { buildArenaChallengeUrl, parseArenaRouteState } from '../../lib/dau-truong/route-state';
import { type ArenaClassGrade } from '../../lib/math-arena';
import {
  GAMES_REWARDS_EVENT,
  createDefaultRewardsState,
  readGamesRewards,
  type GamesRewardState,
} from '../../lib/games/rewards';
import { RewardsBar } from '../games/RewardsBar';
import '../games/games.css';
import './dau-truong-toan.css';
import { ClassroomShowStage } from './ClassroomShowStage';
import { GameShowRunner, type SoloGameShowFormat } from './GameShowRunner';

const FILTER_OPTIONS: readonly { id: ArenaLevelFilter; label: string }[] = [
  { id: 'all', label: 'Tất cả (12 lớp)' },
  { id: 'tieu-hoc', label: '🌱 Tiểu học (Lớp 1–5)' },
  { id: 'thcs', label: '📐 THCS (Lớp 6–9)' },
  { id: 'thpt', label: '🎓 THPT (Lớp 10–12)' },
];

type PlayChannel = 'ranked' | 'don' | 'nhom' | 'challenge';

interface FormatCardMeta {
  id: SoloGameShowFormat | 'classroom';
  icon: string;
  title: string;
  badge: string;
  summary: string;
}

const FORMAT_CARDS: readonly FormatCardMeta[] = [
  {
    id: 'millionaire',
    icon: '💎',
    title: 'Ai là Triệu phú Toán',
    badge: '15 mốc · 4 trợ giúp',
    summary: 'Leo thang 3 chặng, mốc an toàn #5 & #10, 50:50, Hỏi Cú Toán 1 & Khảo sát khán giả.',
  },
  {
    id: 'golden-bell',
    icon: '🔔',
    title: 'Rung Chuông Vàng',
    badge: '20 câu sinh tồn',
    summary: 'Chọn 3 tim hoặc 1 mạng khắc nghiệt, đồng hồ rút ngắn dần & nhân Combo tối đa ×3.',
  },
  {
    id: 'speed60',
    icon: '⚡',
    title: 'Tăng tốc 60 Giây',
    badge: 'Combo Fever ×2',
    summary: 'Fast Turn không delay, đúng 5 câu liên tiếp bùng nổ ×2 điểm cùng thẻ +15s.',
  },
  {
    id: 'olympia',
    icon: '🏔️',
    title: 'Đường lên Đỉnh Toán Học',
    badge: '4 Vòng Olympia',
    summary: 'Khởi động · Vượt chướng ngại vật (Matching) · Tăng tốc theo giây · Về đích ⭐.',
  },
  {
    id: 'classroom',
    icon: '🎙️',
    title: 'Sân khấu Lớp học',
    badge: '2–6 Đội · Buzzer',
    summary: 'Chế độ Máy chiếu toàn màn hình, bấm chuông phím 1–6 giành quyền & Bục vinh quang.',
  },
];

function examQuestionToArenaQuestion(q: ExamQuestion): ArenaBankQuestion {
  const letters = ['A', 'B', 'C', 'D'] as const;
  const options = [q.option_a ?? '', q.option_b ?? '', q.option_c ?? '', q.option_d ?? ''];
  const correctLetter = (q.correct_option ?? 'A').trim().toUpperCase();
  const idx = letters.indexOf(correctLetter as (typeof letters)[number]);
  const difficulty =
    q.difficulty === 'easy' ? 'co-ban' : q.difficulty === 'hard' ? 'nang-cao' : 'trung-binh';
  return {
    id: q.id,
    prompt: q.question,
    options,
    answerIndex: idx >= 0 ? idx : 0,
    difficulty,
    ...(q.explanation ? { explanation: q.explanation } : {}),
  };
}

function getNeededQuestionCount(format: SoloGameShowFormat | 'classroom'): number {
  switch (format) {
    case 'speed60':
      return 40;
    case 'golden-bell':
      return 20;
    case 'millionaire':
      return 20; // 15 main + 5 reserve for Skip Question lifeline
    case 'olympia':
      return 15;
    case 'classroom':
      return 24;
  }
}

export function DauTruongToanHub({ initialGrade }: { initialGrade?: ArenaClassGrade } = {}) {
  const [levelFilter, setLevelFilter] = useState<ArenaLevelFilter>('all');
  const [selectedGradeId, setSelectedGradeId] = useState<ArenaClassGrade | null>(
    initialGrade ?? null,
  );
  const [playChannel, setPlayChannel] = useState<PlayChannel>('don');
  const [activeFormat, setActiveFormat] = useState<SoloGameShowFormat>('millionaire');

  const [bankStats, setBankStats] = useState<QuizBankStats | null>(null);
  const [thptChapters, setThptChapters] = useState<QuizBankChapter[]>([]);
  const [localTopics, setLocalTopics] = useState<ArenaTopicOption[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedChapterId, setSelectedChapterId] = useState<number>(0);
  const [selectedDifficulty, setSelectedDifficulty] = useState<ArenaDifficultyFilter>('all');

  const [roomQuestions, setRoomQuestions] = useState<ArenaBankQuestion[]>([]);
  const [roomSourceLabel, setRoomSourceLabel] = useState('');
  const [roomLoading, setRoomLoading] = useState(false);
  const [roomNonce, setRoomNonce] = useState(0);
  const [seedInput, setSeedInput] = useState<string>('toan1-show');
  const [copiedChallenge, setCopiedChallenge] = useState(false);

  const [rewards, setRewards] = useState<GamesRewardState>(() => createDefaultRewardsState());
  const [records, setRecords] = useState<ArenaRecordsMap>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const roomRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const route = parseArenaRouteState(window.location.search, initialGrade);
    if (route.grade) setSelectedGradeId(route.grade);
    if (route.level) setLevelFilter(route.level);
    if (route.mode === 'nhom') {
      setPlayChannel('nhom');
    } else if (route.challenge) {
      setPlayChannel('challenge');
    }
    if (
      route.format === 'millionaire' ||
      route.format === 'golden-bell' ||
      route.format === 'speed60' ||
      route.format === 'olympia'
    ) {
      setActiveFormat(route.format);
    }
    if (route.challenge) {
      setSeedInput(route.challenge);
    } else if (route.grade) {
      setSeedInput(`${route.grade}-${Math.floor(1000 + Math.random() * 9000)}`);
    }
    if (route.topic) {
      setSelectedTopic(route.topic);
    }
    setRecords(readArenaRecords());
  }, [initialGrade]);

  useEffect(() => {
    let active = true;
    void fetchQuizBankStats()
      .then((data) => {
        if (active) setBankStats(data);
      })
      .catch(() => {
        /* ignore offline */
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setRewards(readGamesRewards());
    const syncRewards = () => {
      setRewards(readGamesRewards());
      setRecords(readArenaRecords());
    };
    window.addEventListener(GAMES_REWARDS_EVENT, syncRewards);
    window.addEventListener('storage', syncRewards);
    return () => {
      window.removeEventListener(GAMES_REWARDS_EVENT, syncRewards);
      window.removeEventListener('storage', syncRewards);
    };
  }, []);

  const visibleSections = useMemo(() => getArenaLevelSections(levelFilter), [levelFilter]);
  const selectedGrade = useMemo(() => getArenaGradeById(selectedGradeId), [selectedGradeId]);

  const gradeNumber = useMemo(() => {
    if (!selectedGrade) return 0;
    const match = /(\d+)/.exec(selectedGrade.id);
    return match?.[1] ? Number.parseInt(match[1], 10) : 0;
  }, [selectedGrade]);

  // Load topics for any selected grade (1-12) lazily
  useEffect(() => {
    if (!selectedGrade) {
      setLocalTopics([]);
      setThptChapters([]);
      return;
    }
    setSelectedTopic('all');
    setSelectedChapterId(0);
    setSelectedDifficulty('all');

    let active = true;
    void loadArenaTopicsForGrade(selectedGrade.id).then((topics) => {
      if (active) setLocalTopics(topics);
    });

    if (gradeNumber >= 10 && gradeNumber <= 12) {
      void fetchQuizBankSubjects()
        .then((subjects) => {
          const match = subjects.find(
            (s) =>
              s.grade === gradeNumber || new RegExp(`toán\\s*${gradeNumber}\\b`, 'i').test(s.name),
          );
          if (!match) return [];
          return fetchQuizBankChapters(match.id);
        })
        .then((list) => {
          if (active) setThptChapters(list);
        })
        .catch(() => {
          if (active) setThptChapters([]);
        });
    } else {
      setThptChapters([]);
    }

    return () => {
      active = false;
    };
  }, [selectedGrade, gradeNumber]);

  const effectiveSeed = useMemo(() => {
    if (playChannel === 'challenge' || playChannel === 'nhom') {
      return seedInput.trim() || `${selectedGradeId ?? 'lop-1'}-seed`;
    }
    return `${selectedGradeId ?? 'lop-1'}:${activeFormat}:${roomNonce}`;
  }, [playChannel, seedInput, selectedGradeId, activeFormat, roomNonce]);

  const loadRoomQuestions = useCallback(async () => {
    if (!selectedGrade || playChannel === 'ranked') {
      setRoomQuestions([]);
      return;
    }

    const neededCount = getNeededQuestionCount(playChannel === 'nhom' ? 'classroom' : activeFormat);

    setRoomLoading(true);
    try {
      if (gradeNumber >= 10 && gradeNumber <= 12) {
        try {
          const apiDiff: ExamDifficulty | undefined =
            selectedDifficulty === 'co-ban'
              ? 'easy'
              : selectedDifficulty === 'trung-binh'
                ? 'medium'
                : selectedDifficulty === 'nang-cao'
                  ? 'hard'
                  : undefined;

          const res = await fetchQuizBankQuestionsByGrade(gradeNumber as 10 | 11 | 12, {
            chapterId: selectedChapterId || undefined,
            difficulty: apiDiff,
            onlyMcq: true,
            count: neededCount,
          });
          if (res.questions.length > 0) {
            const converted = res.questions.map(examQuestionToArenaQuestion);
            if (converted.length >= neededCount) {
              setRoomQuestions(converted);
              setRoomSourceLabel('Ngân hàng Toán THPT (D1)');
              return;
            }
            const padRes = await loadArenaQuestionSet({
              grade: selectedGrade.id,
              count: neededCount - converted.length,
              seed: `${effectiveSeed}:pad`,
              difficulty: selectedDifficulty,
              topic: selectedTopic,
            });
            setRoomQuestions([...converted, ...padRes.questions]);
            setRoomSourceLabel('Ngân hàng Toán THPT + Luyện tập');
            return;
          }
        } catch {
          /* fall back to deterministic offline provider */
        }
      }

      const result = await loadArenaQuestionSet({
        grade: selectedGrade.id,
        count: neededCount,
        seed: effectiveSeed,
        topic: selectedTopic,
        difficulty: selectedDifficulty,
      });
      setRoomQuestions(result.questions);
      setRoomSourceLabel(result.sourceLabel);
    } finally {
      setRoomLoading(false);
    }
  }, [
    selectedGrade,
    playChannel,
    activeFormat,
    gradeNumber,
    selectedDifficulty,
    selectedChapterId,
    selectedTopic,
    effectiveSeed,
  ]);

  useEffect(() => {
    void loadRoomQuestions();
  }, [loadRoomQuestions]);

  const selectGrade = (gradeId: ArenaClassGrade) => {
    setSelectedGradeId(gradeId);
    setSeedInput(`${gradeId}-${Math.floor(1000 + Math.random() * 9000)}`);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('lop', gradeId);
      url.searchParams.set('cap', getArenaGradeById(gradeId)?.level ?? 'tieu-hoc');
      url.searchParams.set('format', activeFormat);
      window.history.replaceState({}, '', url.toString());
      window.requestAnimationFrame(() => {
        roomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    }
  };

  const clearSelectedGrade = () => {
    setSelectedGradeId(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('lop');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const shareUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://toan1.com';
    const gradeId = selectedGrade?.id ?? 'lop-1';
    return buildArenaChallengeUrl(origin, {
      grade: gradeId,
      format: activeFormat,
      mode: playChannel === 'nhom' ? 'nhom' : 'don',
      seed: seedInput.trim() || `${gradeId}-seed`,
      ...(selectedTopic !== 'all' ? { topic: selectedTopic } : {}),
    });
  }, [selectedGrade, activeFormat, playChannel, seedInput, selectedTopic]);

  const handleCopyChallenge = async () => {
    if (typeof navigator === 'undefined') return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedChallenge(true);
      window.setTimeout(() => setCopiedChallenge(false), 2000);
    } catch {
      /* ignore clipboard refusal */
    }
  };

  const handleRewardsUpdated = useCallback((next: GamesRewardState, toast?: string) => {
    setRewards(next);
    setRecords(readArenaRecords());
    if (toast) setToastMessage(toast);
  }, []);

  const getThptLiveCount = (gradeNum: number): number | null => {
    if (!bankStats || gradeNum < 10 || gradeNum > 12) return null;
    const match = bankStats.by_subject.find((s) =>
      new RegExp(`toán\\s*${gradeNum}\\b`, 'i').test(s.name),
    );
    return match ? match.count : null;
  };

  const currentRecordKey = selectedGrade
    ? `${selectedGrade.id}:${playChannel === 'nhom' ? 'classroom' : activeFormat}`
    : '';
  const currentRecord = currentRecordKey ? records[currentRecordKey] : undefined;

  return (
    <div className="dt-shell">
      <section className="dt-hero">
        <nav className="dt-breadcrumb" aria-label="Breadcrumb">
          <a href="/">Trang chủ</a>
          <span aria-hidden="true">/</span>
          <a href="/thi-toan/">Thi Toán</a>
          <span aria-hidden="true">/</span>
          <span>Đấu trường Toán Game Show</span>
        </nav>

        <div className="dt-hero__row">
          <div>
            <span className="dt-badge">🏆 TRUNG TÂM GAME SHOW TOÁN HỌC (LỚP 1–12)</span>
            <h1 className="dt-title">Đấu Trường Toán Lớp 1 – 12</h1>
            <p className="dt-sub">
              5 Format Game Show truyền hình: Ai là Triệu phú (15 mốc), Rung Chuông Vàng (20 câu),
              Tăng tốc 60s, Olympia 4 vòng và Đấu lớp Máy chiếu 2–6 đội.
            </p>
          </div>

          <div className="dt-hero__actions">
            <a href="/dau-truong-toan/phong/" className="dt-pin-link">
              <Radio size={16} /> Phòng PIN 6 số
            </a>
            <a href="/thi-toan/" className="dt-back-link">
              <ArrowLeft size={16} /> Kho đề /thi-toan/
            </a>
          </div>
        </div>
      </section>

      <RewardsBar
        rewards={rewards}
        toastMessage={toastMessage}
        onClearToast={() => setToastMessage(null)}
        onRewardsChange={(next, message) => {
          setRewards(next);
          if (message) setToastMessage(message);
        }}
      />

      <div className="dt-filter-bar" role="tablist" aria-label="Lọc theo cấp học">
        {FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.id}
            type="button"
            role="tab"
            aria-selected={levelFilter === opt.id}
            className={`dt-filter-btn ${levelFilter === opt.id ? 'is-active' : ''}`}
            onClick={() => setLevelFilter(opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {selectedGrade && (
        <section
          ref={roomRef}
          className="dt-room"
          aria-label={`Sân khấu Đấu trường ${selectedGrade.label}`}
        >
          <div className="dt-room__head">
            <div>
              <span className="arena-badge">
                {ARENA_LEVEL_SECTIONS.find((s) => s.id === selectedGrade.level)?.emoji}{' '}
                {ARENA_LEVEL_SECTIONS.find((s) => s.id === selectedGrade.level)?.title}
              </span>
              <h2 className="dt-room__title">Đấu trường Toán {selectedGrade.label}</h2>
              <p className="dt-room__sub">
                Trọng tâm: {selectedGrade.sub}
                {playChannel !== 'ranked' && roomSourceLabel ? ` · Nguồn: ${roomSourceLabel}` : ''}
                {playChannel !== 'ranked' && currentRecord
                  ? ` · Kỷ lục: ${currentRecord.bestScore}đ`
                  : ''}
              </p>
            </div>

            <button type="button" className="dt-close-btn" onClick={clearSelectedGrade}>
              <X size={15} /> Chọn lớp khác
            </button>
          </div>

          {/* Play channels */}
          <div className="dt-channel-tabs" role="tablist" aria-label="Hình thức thi đấu">
            <button
              type="button"
              role="tab"
              aria-selected={playChannel === 'don'}
              className={`dt-mode-chip ${playChannel === 'don' ? 'is-active' : ''}`}
              onClick={() => setPlayChannel('don')}
            >
              👤 Chơi đơn (luyện tập)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={playChannel === 'nhom'}
              className={`dt-mode-chip ${playChannel === 'nhom' ? 'is-active' : ''}`}
              onClick={() => setPlayChannel('nhom')}
            >
              🎙️ Đấu lớp / Máy chiếu (2–6 đội)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={playChannel === 'challenge'}
              className={`dt-mode-chip ${playChannel === 'challenge' ? 'is-active' : ''}`}
              onClick={() => setPlayChannel('challenge')}
            >
              🔗 Thách đấu bạn bè (Seed)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={playChannel === 'ranked'}
              className={`dt-mode-chip ${playChannel === 'ranked' ? 'is-active' : ''}`}
              onClick={() => setPlayChannel('ranked')}
            >
              🏆 Thi xếp hạng
            </button>
          </div>
          {playChannel === 'ranked' ? (
            <RankedArena key={selectedGrade.id} grade={selectedGrade.id} />
          ) : (
            <>
              {/* 5 Game Show Formats */}
              <div className="dt-format-grid" role="tablist" aria-label="Chọn 5 Format Game Show">
                {FORMAT_CARDS.map((card) => {
                  const isSelected =
                    card.id === 'classroom'
                      ? playChannel === 'nhom'
                      : playChannel !== 'nhom' && activeFormat === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      className={`dt-format-card ${isSelected ? 'is-active' : ''}`}
                      onClick={() => {
                        if (card.id === 'classroom') {
                          setPlayChannel('nhom');
                        } else {
                          if (playChannel === 'nhom') setPlayChannel('don');
                          setActiveFormat(card.id);
                        }
                      }}
                    >
                      <div className="dt-format-card__head">
                        <span>{card.icon}</span>
                        <span className="dt-format-badge">{card.badge}</span>
                      </div>
                      <strong>{card.title}</strong>
                      <p>{card.summary}</p>
                    </button>
                  );
                })}
              </div>

              {/* Topic + Difficulty + Seed Filter Row (All 12 Grades) */}
              <div className="dt-controls-row">
                {gradeNumber >= 10 && gradeNumber <= 12 && thptChapters.length > 0 ? (
                  <select
                    aria-label="Lọc theo chuyên đề / chương"
                    className="dt-select"
                    value={selectedChapterId}
                    onChange={(e) => setSelectedChapterId(Number(e.target.value))}
                  >
                    <option value={0}>🎯 Theo chuyên đề: Tất cả chương</option>
                    {thptChapters.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    aria-label="Lọc theo chuyên đề"
                    className="dt-select"
                    value={selectedTopic}
                    onChange={(e) => setSelectedTopic(e.target.value)}
                  >
                    <option value="all">🎯 Theo chuyên đề: Tất cả</option>
                    {localTopics.map((topic) => (
                      <option key={topic.id} value={topic.id}>
                        {topic.label}
                        {topic.count > 0 ? ` (${topic.count})` : ''}
                      </option>
                    ))}
                  </select>
                )}

                <select
                  aria-label="Mức độ câu hỏi"
                  className="dt-select"
                  value={selectedDifficulty}
                  onChange={(e) => setSelectedDifficulty(e.target.value as ArenaDifficultyFilter)}
                >
                  <option value="all">Mức độ: Tổng hợp</option>
                  <option value="co-ban">Cơ bản</option>
                  <option value="trung-binh">Thông hiểu</option>
                  <option value="nang-cao">Vận dụng / Nâng cao</option>
                </select>

                <button
                  type="button"
                  className="dt-mode-chip"
                  onClick={() => setRoomNonce((n) => n + 1)}
                >
                  <RefreshCw size={14} /> Đổi bộ đề mới
                </button>
              </div>

              {/* Seed Sharing Bar for Challenge Mode */}
              {playChannel === 'challenge' && (
                <div className="dt-seed-bar">
                  <label className="dt-seed-label" htmlFor="arena-challenge-seed">
                    Mã Seed thách đấu:
                  </label>
                  <input
                    id="arena-challenge-seed"
                    type="text"
                    className="dt-input"
                    value={seedInput}
                    onChange={(e) => setSeedInput(e.target.value)}
                  />
                  <button
                    type="button"
                    className="dt-cta-btn"
                    onClick={() => void handleCopyChallenge()}
                  >
                    <Link2 size={14} />
                    {copiedChallenge ? ' ✓ Đã chép link thách đấu' : ' Sao chép link thách đấu'}
                  </button>
                </div>
              )}

              {/* Stage Area */}
              {roomLoading ? (
                <div className="dt-empty-box">
                  <Sparkles size={24} color="#009e63" />
                  <h3>Đang chuẩn bị sân khấu {selectedGrade.label}...</h3>
                </div>
              ) : roomQuestions.length === 0 ? (
                <div className="dt-empty-box">
                  <Sparkles size={26} color="#009e63" />
                  <h3>Không tìm thấy câu hỏi cho bộ lọc hiện tại</h3>
                  <button
                    type="button"
                    className="dt-cta-btn"
                    onClick={() => {
                      setSelectedTopic('all');
                      setSelectedDifficulty('all');
                      setSelectedChapterId(0);
                    }}
                  >
                    Khôi phục tất cả chuyên đề
                  </button>
                </div>
              ) : playChannel === 'nhom' ? (
                <ClassroomShowStage
                  grade={selectedGrade}
                  questions={roomQuestions}
                  seed={effectiveSeed}
                  shareUrl={shareUrl}
                  onSeedChange={setSeedInput}
                  onRewardsUpdated={handleRewardsUpdated}
                  onBackToLobby={() => setPlayChannel('don')}
                />
              ) : (
                <GameShowRunner
                  key={`${selectedGrade.id}-${activeFormat}-${effectiveSeed}-${selectedTopic}-${selectedDifficulty}-${selectedChapterId}`}
                  format={activeFormat}
                  grade={selectedGrade}
                  questions={roomQuestions}
                  seed={effectiveSeed}
                  shareUrl={shareUrl}
                  rewards={rewards}
                  onRewardsUpdated={handleRewardsUpdated}
                  onNewSet={() => setRoomNonce((n) => n + 1)}
                  onBackToLobby={clearSelectedGrade}
                />
              )}
            </>
          )}
        </section>
      )}

      {/* 12 Grade Cards */}
      <div className="dt-sections">
        {visibleSections.map((section) => (
          <section key={section.id} className="dt-section" aria-label={section.title}>
            <div className="dt-section__head">
              <div>
                <h2 className="dt-section__title">
                  {section.emoji} {section.title}
                </h2>
                <p className="dt-section__sub">{section.subtitle}</p>
              </div>
              <span className="dt-section__count">{section.grades.length} lớp</span>
            </div>

            <div className="dt-grade-grid">
              {section.grades.map((item) => {
                const match = /(\d+)/.exec(item.id);
                const gNum = match?.[1] ? Number.parseInt(match[1], 10) : 0;
                const liveCount = getThptLiveCount(gNum);
                const isSelected = selectedGradeId === item.id;
                const formatsPlayed = (
                  [
                    'millionaire',
                    'golden-bell',
                    'speed60',
                    'olympia',
                    'classroom',
                  ] as ArenaShowFormat[]
                ).reduce((best, fmt) => {
                  const rec = records[`${item.id}:${fmt}`];
                  return rec ? Math.max(best, rec.bestScore) : best;
                }, 0);

                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`dt-grade-card ${isSelected ? 'is-selected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => selectGrade(item.id)}
                  >
                    <div className="dt-grade-card__top">
                      <span className="dt-grade-card__title">{item.label}</span>
                      <Trophy size={16} opacity={isSelected ? 1 : 0.45} />
                    </div>
                    <p className="dt-grade-card__sub">{item.sub}</p>
                    <span className="dt-status-pill is-ready">
                      <CheckCircle2 size={13} />{' '}
                      {formatsPlayed > 0
                        ? `Kỷ lục ${formatsPlayed}đ`
                        : liveCount !== null && liveCount > 0
                          ? `${liveCount.toLocaleString('vi-VN')} câu THPT`
                          : gNum <= 5
                            ? `Kho Toán ${gNum} + Game Show`
                            : gNum <= 9
                              ? 'Kho THCS + Game Show'
                              : '5 Format Game Show'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
