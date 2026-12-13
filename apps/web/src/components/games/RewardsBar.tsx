import { useState } from 'react';
import {
  GAME_BADGES,
  REWARD_SHOP_ITEMS,
  claimDailyChest,
  equipCosmeticFrame,
  getNextRank,
  getRankForPoints,
  isDailyChestReady,
  purchaseShopItem,
  type GamesRewardState,
} from '../../lib/games/rewards';

interface RewardsBarProps {
  rewards: GamesRewardState;
  toastMessage: string | null;
  onClearToast: () => void;
  onRewardsChange: (next: GamesRewardState, message?: string) => void;
}

export function RewardsBar({
  rewards,
  toastMessage,
  onClearToast,
  onRewardsChange,
}: RewardsBarProps) {
  const [drawer, setDrawer] = useState<'none' | 'badges' | 'shop'>('none');
  const [shopError, setShopError] = useState<string | null>(null);

  const rank = getRankForPoints(rewards.points);
  const nextRank = getNextRank(rewards.points);
  const chestReady = isDailyChestReady(rewards);

  const xpPercent = nextRank
    ? Math.min(
        100,
        Math.max(
          8,
          Math.round(
            ((rewards.points - rank.minPoints) / (nextRank.minPoints - rank.minPoints)) * 100,
          ),
        ),
      )
    : 100;

  const handleClaimChest = () => {
    const res = claimDailyChest();
    if (!res.ok) return;
    onRewardsChange(
      res.state,
      `🎁 Mở Rương Ngày: +${res.rewardPoints} điểm, +${res.rewardCoins} xu, +${res.rewardStars} ⭐!`,
    );
  };

  const handleBuyItem = (itemId: string) => {
    setShopError(null);
    const res = purchaseShopItem(itemId);
    if (!res.ok) {
      setShopError(res.reason ?? 'Không thể đổi vật phẩm.');
      return;
    }
    const bought = REWARD_SHOP_ITEMS.find((i) => i.id === itemId);
    onRewardsChange(res.state, `🛍️ Đã đổi thành công: ${bought?.title ?? 'Vật phẩm'}!`);
  };

  const handleEquipFrame = (frameId: string) => {
    const next = equipCosmeticFrame(frameId);
    onRewardsChange(next, '✨ Đã trang bị khung hiển thị mới!');
  };

  const frameClass =
    rewards.equippedFrame === 'gold'
      ? 'frame-gold'
      : rewards.equippedFrame === 'emerald'
        ? 'frame-emerald'
        : '';

  return (
    <div className={`rewards-hud ${frameClass}`}>
      <div className="rewards-hud__top">
        <div className="rewards-rank">
          <span className="rewards-rank__icon" aria-hidden="true">
            {rank.icon}
          </span>
          <div>
            <div className="rewards-rank__name">
              {rank.label}
              {rewards.equippedFrame === 'gold' ? ' 👑' : ''}
            </div>
            <div className="rewards-rank__xp">
              {nextRank
                ? `${rewards.points} / ${nextRank.minPoints} điểm tới ${nextRank.label}`
                : `${rewards.points} điểm · Hạng tối đa`}
            </div>
            <div className="rewards-xp-track" aria-hidden="true">
              <span className="rewards-xp-fill" style={{ width: `${xpPercent}%` }} />
            </div>
          </div>
        </div>

        <div className="rewards-stats" aria-label="Điểm và phần thưởng">
          <span className="rewards-pill" title="Tổng điểm">
            🏅 {rewards.points} điểm
          </span>
          <span className="rewards-pill" title="Xu đổi thưởng">
            🪙 {rewards.coins} xu
          </span>
          <span className="rewards-pill" title="Sao tích lũy">
            ⭐ {rewards.stars} sao
          </span>
        </div>

        <div className="rewards-actions">
          <button
            type="button"
            className={`rewards-btn ${chestReady ? 'rewards-btn--chest' : ''}`}
            disabled={!chestReady}
            onClick={handleClaimChest}
            title="Chơi 1 game Giải trí + 1 game Học tập trong ngày để mở rương"
          >
            {rewards.dailyChestClaimed
              ? '🎁 Đã mở rương hôm nay'
              : chestReady
                ? '🎁 Nhận Rương Ngày (+50 xu)'
                : `🎁 Rương (${Math.min(1, rewards.dailyEntertainmentPlayed)}/1 giải trí · ${Math.min(1, rewards.dailyEduPlayed)}/1 học)`}
          </button>

          <button
            type="button"
            className="rewards-btn"
            aria-expanded={drawer === 'badges'}
            onClick={() => setDrawer((prev) => (prev === 'badges' ? 'none' : 'badges'))}
          >
            🏆 Huy hiệu ({rewards.unlockedBadges.length}/{GAME_BADGES.length})
          </button>

          <button
            type="button"
            className="rewards-btn"
            aria-expanded={drawer === 'shop'}
            onClick={() => {
              setShopError(null);
              setDrawer((prev) => (prev === 'shop' ? 'none' : 'shop'));
            }}
          >
            🛍️ Đổi thưởng
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="rewards-toast" role="status" aria-live="polite">
          <span>{toastMessage}</span>
          <button
            type="button"
            className="game-chip-btn"
            onClick={onClearToast}
            aria-label="Đóng thông báo thưởng"
          >
            ✕
          </button>
        </div>
      )}

      {drawer === 'badges' && (
        <div className="rewards-drawer">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="m-0 text-base font-extrabold">
              🏆 Bộ sưu tập Huy hiệu ({rewards.unlockedBadges.length}/{GAME_BADGES.length})
            </h3>
            <button type="button" className="game-chip-btn" onClick={() => setDrawer('none')}>
              Đóng
            </button>
          </div>
          <div className="rewards-shop-grid">
            {GAME_BADGES.map((badge) => {
              const unlocked = rewards.unlockedBadges.includes(badge.id);
              return (
                <div
                  key={badge.id}
                  className="rewards-shop-card"
                  style={{ opacity: unlocked ? 1 : 0.55 }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-2xl">{badge.icon}</span>
                      <span className={`badge ${unlocked ? 'badge--success' : ''}`}>
                        {unlocked ? 'Đã mở' : 'Chưa mở'}
                      </span>
                    </div>
                    <h4 className="mt-2 mb-1 text-sm font-extrabold">{badge.title}</h4>
                    <p className="m-0 text-xs text-muted">{badge.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {drawer === 'shop' && (
        <div className="rewards-drawer">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="m-0 text-base font-extrabold">🛍️ Cửa hàng Đổi thưởng</h3>
              <p className="m-0 text-xs text-muted">
                Dùng xu (🪙 {rewards.coins}) đổi vật phẩm trợ giúp khi chơi hoặc khung vinh danh.
              </p>
            </div>
            <button type="button" className="game-chip-btn" onClick={() => setDrawer('none')}>
              Đóng
            </button>
          </div>

          {shopError && (
            <div className="game-status-banner is-warn mb-3" role="alert">
              {shopError}
            </div>
          )}

          <div className="mb-3 flex flex-wrap gap-2 text-xs font-bold">
            <span className="badge">⏱️ +15s: {rewards.boosters.extraTime}</span>
            <span className="badge">✂️ 50/50: {rewards.boosters.fiftyFifty}</span>
            <span className="badge">⚡ x2 Điểm: {rewards.boosters.doubleScore}</span>
            <span className="badge">🔄 Đổi câu: {rewards.boosters.skipQuestion}</span>
            <span className="badge">🦉 Cú Toán 1: {rewards.boosters.owlHint}</span>
            <span className="badge">💡 Gợi ý Sudoku: {rewards.boosters.sudokuHint}</span>
          </div>

          <div className="rewards-shop-grid">
            {REWARD_SHOP_ITEMS.map((item) => {
              const ownedFrame =
                item.kind === 'cosmetic' &&
                item.frameId &&
                rewards.ownedCosmetics.includes(item.frameId);
              const isEquipped = item.kind === 'cosmetic' && item.frameId === rewards.equippedFrame;

              return (
                <div key={item.id} className="rewards-shop-card">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-2xl">{item.icon}</span>
                      <span className="badge badge--secondary">🪙 {item.costCoins} xu</span>
                    </div>
                    <h4 className="mt-2 mb-1 text-sm font-extrabold">{item.title}</h4>
                    <p className="m-0 text-xs text-muted">{item.description}</p>
                  </div>

                  {ownedFrame && item.frameId ? (
                    <button
                      type="button"
                      className="game-chip-btn is-active"
                      disabled={isEquipped}
                      onClick={() => handleEquipFrame(item.frameId!)}
                    >
                      {isEquipped ? 'Đang trang bị' : 'Trang bị khung'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={rewards.coins < item.costCoins}
                      onClick={() => handleBuyItem(item.id)}
                    >
                      Đổi ngay ({item.costCoins} xu)
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
