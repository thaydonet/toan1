import { useCallback, useEffect, useState } from 'react';
import { getEduLevelForGrade } from '../../lib/games/edu-games-engine';
import {
  GAMES_REWARDS_EVENT,
  awardGameReward,
  createDefaultRewardsState,
  readGamesRewards,
  type GamesRewardState,
  type RewardAwardInput,
} from '../../lib/games/rewards';
import type { EducationLevelId } from '../../lib/hoc-toan/service';
import { CaroGame } from './CaroGame';
import { ChessGame } from './ChessGame';
import { EduGamesSection } from './EduGamesSection';
import { Game2048 } from './Game2048';
import { RewardsBar } from './RewardsBar';
import { SudokuGame } from './SudokuGame';
import './games.css';

type CategoryTab = 'giai-tri' | 'hoc-tap';
type EntertainmentGameId = 'caro' | 'chess' | 'xiangqi' | 'sudoku' | '2048';

interface EntertainmentGameMeta {
  id: EntertainmentGameId;
  title: string;
  icon: string;
  badge: string;
  subtitle: string;
  href?: string;
}

const ENTERTAINMENT_GAMES: readonly EntertainmentGameMeta[] = [
  {
    id: 'caro',
    title: 'Cờ Caro',
    icon: '⭕',
    badge: '10×10 & 15×15',
    subtitle: '5 quân thẳng hàng · Đấu AI 3 cấp hoặc 2 người',
  },
  {
    id: 'chess',
    title: 'Cờ Vua',
    icon: '♟️',
    badge: 'Chuẩn 8×8',
    subtitle: 'Nhập thành, bắt tốt qua đường, phong cấp & AI',
  },
  {
    id: 'xiangqi',
    title: 'Cờ Tướng',
    icon: '🏮',
    badge: '9×10 Chuẩn luật',
    subtitle: 'Sở Hà – Hán Giới, cản Mã/Tượng, Pháo, Lộ mặt Tướng',
    href: '/games/co-tuong/',
  },
  {
    id: 'sudoku',
    title: 'Sudoku 9×9',
    icon: '🔢',
    badge: '3 Độ khó',
    subtitle: 'Ghi chú nháp, kiểm tra trùng lặp & gợi ý thông minh',
  },
  {
    id: '2048',
    title: '2048',
    icon: '🧩',
    badge: 'Tư duy số',
    subtitle: 'Trượt và gộp các lũy thừa của 2 tới ô 2048',
  },
];

export function GamesHub() {
  const [tab, setTab] = useState<CategoryTab>('giai-tri');
  const [gameId, setGameId] = useState<EntertainmentGameId>('caro');
  const [eduLevel, setEduLevel] = useState<EducationLevelId>('tieu-hoc');
  const [eduGrade, setEduGrade] = useState<number>(1);
  const [eduPlayMode, setEduPlayMode] = useState<'don' | 'nhom'>('don');
  const [challengeSeed, setChallengeSeed] = useState<string | undefined>(undefined);

  // Hydrate client-side rewards and URL params in useEffect to match Astro SSR output.
  const [rewards, setRewards] = useState<GamesRewardState>(() => createDefaultRewardsState());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setRewards(readGamesRewards());

    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    const gameParam = params.get('game');
    const capParam = params.get('cap');
    const lopParam = params.get('lop');
    const modeParam = params.get('mode');
    const challengeParam = params.get('challenge');

    if (tabParam === 'hoc-tap' || tabParam === 'giai-tri') {
      setTab(tabParam);
    }

    if (
      gameParam === 'caro' ||
      gameParam === 'chess' ||
      gameParam === 'xiangqi' ||
      gameParam === 'sudoku' ||
      gameParam === '2048'
    ) {
      setGameId(gameParam);
      if (!tabParam) setTab('giai-tri');
    }

    const parsedGrade = lopParam ? Number.parseInt(lopParam, 10) : Number.NaN;
    if (Number.isInteger(parsedGrade) && parsedGrade >= 1 && parsedGrade <= 12) {
      setEduLevel(getEduLevelForGrade(parsedGrade));
      setEduGrade(parsedGrade);
      if (!tabParam) setTab('hoc-tap');
    } else if (capParam === 'tieu-hoc' || capParam === 'thcs' || capParam === 'thpt') {
      setEduLevel(capParam);
      setEduGrade(capParam === 'tieu-hoc' ? 1 : capParam === 'thcs' ? 6 : 10);
      if (!tabParam) setTab('hoc-tap');
    }

    if (modeParam === 'nhom' || modeParam === 'don') {
      setEduPlayMode(modeParam);
      if (!tabParam) setTab('hoc-tap');
    }

    if (challengeParam) {
      setChallengeSeed(challengeParam);
      setEduPlayMode('nhom');
      setTab('hoc-tap');
    }

    const syncRewards = () => setRewards(readGamesRewards());
    window.addEventListener(GAMES_REWARDS_EVENT, syncRewards);
    window.addEventListener('storage', syncRewards);
    return () => {
      window.removeEventListener(GAMES_REWARDS_EVENT, syncRewards);
      window.removeEventListener('storage', syncRewards);
    };
  }, []);

  const syncUrlParams = useCallback(
    (next: {
      tab: CategoryTab;
      gameId: EntertainmentGameId;
      level: EducationLevelId;
      grade: number;
      mode: 'don' | 'nhom';
    }) => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams();
      params.set('tab', next.tab);
      if (next.tab === 'giai-tri') {
        params.set('game', next.gameId);
      } else {
        params.set('cap', next.level);
        params.set('lop', String(next.grade));
        params.set('mode', next.mode);
      }
      window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
    },
    [],
  );

  const handleReward = useCallback((input: RewardAwardInput) => {
    const res = awardGameReward(input);
    setRewards(res.state);
    const badgeNote =
      res.newlyUnlockedBadges.length > 0
        ? ` · Mở khóa huy hiệu: ${res.newlyUnlockedBadges.map((b) => `${b.icon} ${b.title}`).join(', ')}`
        : '';
    const rankNote = res.rankUp ? ` · Thăng hạng ${res.rankUp.icon} ${res.rankUp.label}!` : '';
    setToastMessage(
      `+${res.addedPoints} điểm, +${res.addedCoins} xu, +${res.addedStars} ⭐${badgeNote}${rankNote}`,
    );
  }, []);

  const handleRewardsChange = useCallback((next: GamesRewardState, msg?: string) => {
    setRewards(next);
    if (msg) setToastMessage(msg);
  }, []);

  const handleBoosterUsed = useCallback(() => {
    setRewards(readGamesRewards());
  }, []);

  return (
    <div className="games-hub">
      <section className="pillar-hero">
        <div className="container">
          <div className="pillar-panel">
            <span className="badge badge--secondary">Kho Trò chơi · /games/</span>
            <h1 className="section-title" style={{ marginTop: '0.75rem' }}>
              Trò chơi Giải trí &amp; Trò chơi Học tập
            </h1>
            <p className="section-subtitle">
              Thư giãn với Cờ Caro, Cờ Vua, Cờ Tướng, Sudoku, 2048 hoặc thi đấu Toán 3 cấp (Lớp
              1–12) theo chế độ Chơi đơn &amp; Chơi nhóm để tích điểm, mở huy hiệu và đổi thưởng!
            </p>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="container flex flex-col gap-5">
          <RewardsBar
            rewards={rewards}
            toastMessage={toastMessage}
            onClearToast={() => setToastMessage(null)}
            onRewardsChange={handleRewardsChange}
          />

          {/* Main Category Tabs */}
          <div className="games-category-tabs" role="tablist" aria-label="Danh mục trò chơi">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'giai-tri'}
              className={`games-category-tab ${tab === 'giai-tri' ? 'is-active' : ''}`}
              onClick={() => {
                setTab('giai-tri');
                syncUrlParams({
                  tab: 'giai-tri',
                  gameId,
                  level: eduLevel,
                  grade: eduGrade,
                  mode: eduPlayMode,
                });
              }}
            >
              <span className="games-category-tab__left">
                <span className="games-category-tab__icon" aria-hidden="true">
                  🎲
                </span>
                <span>
                  <span className="games-category-tab__title">Trò chơi Giải trí</span>
                  <span className="games-category-tab__sub">
                    Cờ Caro, Cờ Vua, Cờ Tướng, Sudoku &amp; 2048
                  </span>
                </span>
              </span>
              <span className="games-category-tab__pill">5 Game</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tab === 'hoc-tap'}
              className={`games-category-tab ${tab === 'hoc-tap' ? 'is-active' : ''}`}
              onClick={() => {
                setTab('hoc-tap');
                syncUrlParams({
                  tab: 'hoc-tap',
                  gameId,
                  level: eduLevel,
                  grade: eduGrade,
                  mode: eduPlayMode,
                });
              }}
            >
              <span className="games-category-tab__left">
                <span className="games-category-tab__icon" aria-hidden="true">
                  🎓
                </span>
                <span>
                  <span className="games-category-tab__title">Trò chơi Học tập</span>
                  <span className="games-category-tab__sub">
                    Chia 3 cấp (Lớp 1–12) · Chơi đơn &amp; Chơi nhóm
                  </span>
                </span>
              </span>
              <span className="games-category-tab__pill">3 Cấp · 12 Lớp</span>
            </button>
          </div>

          {tab === 'giai-tri' ? (
            <div className="flex flex-col gap-5">
              <div className="game-picker-grid" role="tablist" aria-label="Chọn game giải trí">
                {ENTERTAINMENT_GAMES.map((item) => {
                  const active = item.id === gameId;
                  const cardBody = (
                    <>
                      <div className="game-picker-card__head">
                        <span className="game-picker-card__icon" aria-hidden="true">
                          {item.icon}
                        </span>
                        <span className="badge">{item.badge}</span>
                      </div>
                      <h2 className="game-picker-card__title">{item.title}</h2>
                      <p className="game-picker-card__sub">{item.subtitle}</p>
                      {item.href && (
                        <span className="game-picker-card__launch">Mở tab mới ↗</span>
                      )}
                    </>
                  );

                  if (item.href) {
                    return (
                      <a
                        key={item.id}
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`game-picker-card game-picker-card--launch ${
                          active ? 'is-active' : ''
                        }`}
                        aria-label={`Mở ${item.title} trong tab mới`}
                      >
                        {cardBody}
                      </a>
                    );
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`game-picker-card ${active ? 'is-active' : ''}`}
                      onClick={() => {
                        setGameId(item.id);
                        syncUrlParams({
                          tab: 'giai-tri',
                          gameId: item.id,
                          level: eduLevel,
                          grade: eduGrade,
                          mode: eduPlayMode,
                        });
                      }}
                    >
                      {cardBody}
                    </button>
                  );
                })}
              </div>

              {gameId === 'caro' && <CaroGame onReward={handleReward} />}
              {gameId === 'chess' && <ChessGame onReward={handleReward} />}
              {gameId === 'xiangqi' && (
                <div className="game-external-callout">
                  <div>
                    <strong>🏮 Cờ Tướng đã có đấu trường riêng</strong>
                    <span>
                      Bàn cờ màu kiểu Trung Hoa, vết nước đi trực quan, gợi ý thông minh và máy
                      đánh 4 cấp độ từ Dễ đến Cao thủ.
                    </span>
                  </div>
                  <a
                    className="btn btn-primary"
                    href="/games/co-tuong/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Mở Đấu trường Cờ Tướng ↗
                  </a>
                </div>
              )}
              {gameId === 'sudoku' && (
                <SudokuGame
                  hintBoosterCount={rewards.boosters.sudokuHint}
                  onReward={handleReward}
                  onBoosterUsed={handleBoosterUsed}
                />
              )}
              {gameId === '2048' && <Game2048 onReward={handleReward} />}
            </div>
          ) : (
            <EduGamesSection
              level={eduLevel}
              grade={eduGrade}
              playMode={eduPlayMode}
              initialChallengeSeed={challengeSeed}
              rewards={rewards}
              onLevelChange={(nextLevel, nextGrade) => {
                setEduLevel(nextLevel);
                setEduGrade(nextGrade);
                syncUrlParams({
                  tab: 'hoc-tap',
                  gameId,
                  level: nextLevel,
                  grade: nextGrade,
                  mode: eduPlayMode,
                });
              }}
              onGradeChange={(nextGrade) => {
                const nextLevel = getEduLevelForGrade(nextGrade);
                setEduLevel(nextLevel);
                setEduGrade(nextGrade);
                syncUrlParams({
                  tab: 'hoc-tap',
                  gameId,
                  level: nextLevel,
                  grade: nextGrade,
                  mode: eduPlayMode,
                });
              }}
              onPlayModeChange={(nextMode) => {
                setEduPlayMode(nextMode);
                syncUrlParams({
                  tab: 'hoc-tap',
                  gameId,
                  level: eduLevel,
                  grade: eduGrade,
                  mode: nextMode,
                });
              }}
              onReward={handleReward}
              onBoosterUsed={handleBoosterUsed}
            />
          )}
        </div>
      </section>
    </div>
  );
}
