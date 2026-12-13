import { useCallback, useEffect, useState } from 'react';
import { buildArenaRedirectUrl } from '../../lib/dau-truong/route-state';
import {
  GAMES_REWARDS_EVENT,
  awardGameReward,
  createDefaultRewardsState,
  readGamesRewards,
  type GamesRewardState,
  type RewardAwardInput,
} from '../../lib/games/rewards';
import { CaroGame } from './CaroGame';
import { ChessGame } from './ChessGame';
import { Game2048 } from './Game2048';
import { RewardsBar } from './RewardsBar';
import { SudokuGame } from './SudokuGame';
import './games.css';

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
  const [gameId, setGameId] = useState<EntertainmentGameId>('caro');
  const [redirecting, setRedirecting] = useState(false);

  // Hydrate client-side rewards and URL params in useEffect to match Astro SSR output.
  const [rewards, setRewards] = useState<GamesRewardState>(() => createDefaultRewardsState());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    const redirectTarget = buildArenaRedirectUrl(window.location.search);
    if (redirectTarget) {
      setRedirecting(true);
      window.location.replace(redirectTarget);
      return;
    }

    setRewards(readGamesRewards());

    const params = new URLSearchParams(window.location.search);
    const gameParam = params.get('game');

    if (
      gameParam === 'caro' ||
      gameParam === 'chess' ||
      gameParam === 'xiangqi' ||
      gameParam === 'sudoku' ||
      gameParam === '2048'
    ) {
      setGameId(gameParam);
    }

    const syncRewards = () => setRewards(readGamesRewards());
    window.addEventListener(GAMES_REWARDS_EVENT, syncRewards);
    window.addEventListener('storage', syncRewards);
    return () => {
      window.removeEventListener(GAMES_REWARDS_EVENT, syncRewards);
      window.removeEventListener('storage', syncRewards);
    };
  }, []);

  const syncUrlParams = useCallback((nextGameId: EntertainmentGameId) => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    params.set('tab', 'giai-tri');
    params.set('game', nextGameId);
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
  }, []);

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

  if (redirecting) {
    return (
      <div className="games-hub">
        <section className="section">
          <div className="container">
            <div className="game-stage-panel p-6 text-center">
              <p className="m-0 font-bold">
                🏆 Đang chuyển hướng sang Đấu trường Toán Game Show...
              </p>
              <p className="mt-2 mb-0 text-sm text-muted">
                Nếu trình duyệt chưa tự chuyển, bấm{' '}
                <a className="font-bold text-brand underline" href="/dau-truong-toan/">
                  vào đây để mở Đấu trường Toán
                </a>
                .
              </p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="games-hub">
      <section className="pillar-hero">
        <div className="container">
          <div className="pillar-panel">
            <span className="badge badge--secondary">Kho Trò chơi Trí tuệ · /games/</span>
            <h1 className="section-title" style={{ marginTop: '0.75rem' }}>
              Kho Trò chơi Trí tuệ &amp; Giải trí
            </h1>
            <p className="section-subtitle">
              Thư giãn và rèn tư duy với Cờ Caro, Cờ Vua, Cờ Tướng, Sudoku 9×9, 2048 cùng 3 thử
              thách logic. Tích điểm, mở huy hiệu và dùng chung ví Xu / Sao với{' '}
              <a className="font-bold text-brand underline" href="/dau-truong-toan/">
                Đấu trường Toán Game Show
              </a>
              !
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

          <div className="game-external-callout">
            <div>
              <strong>🏆 Vào Đấu trường Toán Game Show (Lớp 1–12)</strong>
              <span>
                5 Format thi đấu kịch tính: Ai là Triệu phú, Rung Chuông Vàng, Tăng tốc 60s, Olympia
                4 vòng &amp; Đấu lớp Máy chiếu 2–6 đội.
              </span>
            </div>
            <a className="btn btn-primary" href="/dau-truong-toan/">
              Vào Đấu trường Toán Game Show →
            </a>
          </div>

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
                  {item.href && <span className="game-picker-card__launch">Mở tab mới ↗</span>}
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
                    syncUrlParams(item.id);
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
                  Bàn cờ màu kiểu Trung Hoa, vết nước đi trực quan, gợi ý thông minh và máy đánh 4
                  cấp độ từ Dễ đến Cao thủ.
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

          <div className="game-stage-panel p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 text-base font-extrabold">🌟 Thử thách Toán học chuyên sâu</h3>
              <a className="text-sm font-bold text-brand hover:underline" href="/dau-truong-toan/">
                Mở Đấu trường Toán 1–12 →
              </a>
            </div>
            <div className="discoveries-grid">
              <a className="discovery-card" href="/games/daily-challenge/">
                <div>
                  <div className="discovery-card__top">
                    <span className="badge badge--secondary">3 câu / ngày</span>
                    <span className="badge badge--success">Đang hoạt động</span>
                  </div>
                  <h4 className="discovery-card__title">🔥 Thử thách Toán mỗi ngày</h4>
                  <p className="discovery-card__summary">
                    Chuỗi 3 câu hỏi chọn lọc theo lịch UTC có gợi ý từng bước và giải thích chi
                    tiết.
                  </p>
                </div>
                <span className="portal-card__cta">Chơi ngay →</span>
              </a>

              <a className="discovery-card" href="/games/logic-puzzle/">
                <div>
                  <div className="discovery-card__top">
                    <span className="badge badge--secondary">5 vòng suy luận</span>
                    <span className="badge badge--success">Đang hoạt động</span>
                  </div>
                  <h4 className="discovery-card__title">🧩 Câu đố Tư duy Logic</h4>
                  <p className="discovery-card__summary">
                    Rèn quy luật dãy số, chẵn lẻ, mệnh đề và tổ hợp với giải thích tức thì.
                  </p>
                </div>
                <span className="portal-card__cta">Chơi ngay →</span>
              </a>

              <a className="discovery-card" href="/games/geometry-challenge/">
                <div>
                  <div className="discovery-card__top">
                    <span className="badge badge--secondary">Game Phaser 2D</span>
                    <span className="badge badge--success">Đang hoạt động</span>
                  </div>
                  <h4 className="discovery-card__title">📐 Thử thách Hình học 2D</h4>
                  <p className="discovery-card__summary">
                    Đặt điểm trên lưới tọa độ 2D để chinh phục 5 màn trung điểm, đối xứng và Pytago.
                  </p>
                </div>
                <span className="portal-card__cta">Chơi ngay →</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
