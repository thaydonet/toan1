import { useCallback, useEffect, useState } from 'react';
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
import { MathMatchGame } from './MathMatchGame';
import { NumberMatchGame } from './NumberMatchGame';
import { RewardsBar } from './RewardsBar';
import { SnakeGame } from './SnakeGame';
import { SudokuGame } from './SudokuGame';
import './games.css';

export type PlayableGameId =
  | 'caro'
  | 'chess'
  | 'sudoku'
  | '2048'
  | 'math-match'
  | 'number-match'
  | 'snake';

interface GamePlayerProps {
  gameId: PlayableGameId;
}

/**
 * Renders one entertainment game on its own dedicated route (/games/caro/, ...)
 * together with the shared rewards wallet (points, coins, stars, badges, shop).
 */
export function GamePlayer({ gameId }: GamePlayerProps) {
  const [rewards, setRewards] = useState<GamesRewardState>(() => createDefaultRewardsState());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setRewards(readGamesRewards());

    const syncRewards = () => setRewards(readGamesRewards());
    window.addEventListener(GAMES_REWARDS_EVENT, syncRewards);
    window.addEventListener('storage', syncRewards);
    return () => {
      window.removeEventListener(GAMES_REWARDS_EVENT, syncRewards);
      window.removeEventListener('storage', syncRewards);
    };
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

  return (
    <div className="games-hub flex flex-col gap-5">
      <RewardsBar
        rewards={rewards}
        toastMessage={toastMessage}
        onClearToast={() => setToastMessage(null)}
        onRewardsChange={handleRewardsChange}
      />

      {gameId === 'caro' && <CaroGame onReward={handleReward} />}
      {gameId === 'chess' && <ChessGame onReward={handleReward} />}
      {gameId === 'sudoku' && (
        <SudokuGame
          hintBoosterCount={rewards.boosters.sudokuHint}
          onReward={handleReward}
          onBoosterUsed={handleBoosterUsed}
        />
      )}
      {gameId === '2048' && <Game2048 onReward={handleReward} />}
      {gameId === 'math-match' && <MathMatchGame onReward={handleReward} />}
      {gameId === 'number-match' && <NumberMatchGame onReward={handleReward} />}
      {gameId === 'snake' && <SnakeGame onReward={handleReward} />}
    </div>
  );
}
