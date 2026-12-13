import { useState } from 'react';
import type { RankedClassroomTeam } from '../../lib/dau-truong/game-show-engine';
import { ConfettiBurst } from './ConfettiBurst';

interface SoloSummaryProps {
  kind: 'solo';
  icon: string;
  title: string;
  subtitle: string;
  score: number;
  correct: number;
  total: number;
  bestCombo: number;
  rewardSummary?: string | null;
  isNewBest?: boolean;
  shareUrl?: string;
  celebrate?: boolean;
  onReplay: () => void;
  onNewSet?: () => void;
  onBackToLobby: () => void;
}

interface ClassroomSummaryProps {
  kind: 'classroom';
  gradeLabel: string;
  rankedTeams: readonly RankedClassroomTeam[];
  rewardSummary?: string | null;
  shareUrl?: string;
  onReplay: () => void;
  onBackToLobby: () => void;
}

type ScorePodiumProps = SoloSummaryProps | ClassroomSummaryProps;

export function ScorePodium(props: ScorePodiumProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyShare = async () => {
    if (!props.shareUrl || typeof navigator === 'undefined') return;
    try {
      await navigator.clipboard.writeText(props.shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore clipboard refusal */
    }
  };

  if (props.kind === 'classroom') {
    const topThree = props.rankedTeams.slice(0, 3);
    const others = props.rankedTeams.slice(3);

    return (
      <div className="dt-podium-wrap">
        <ConfettiBurst active />
        <div className="dt-podium-head">
          <span className="dt-stage-pill is-gold">🏆 BỤC VINH QUANG · {props.gradeLabel}</span>
          <h3>Tổng kết Sân khấu Lớp học</h3>
          <p>Chúc mừng các đội đã hoàn thành phần thi đấu kịch tính!</p>
        </div>

        <div className="dt-podium-grid">
          {topThree.map((team) => (
            <div key={team.id} className={`dt-podium-card rank-${team.rank}`}>
              <div className="dt-podium-medal">
                {team.rank === 1 ? '🥇' : team.rank === 2 ? '🥈' : '🥉'}
              </div>
              <div className="dt-podium-avatar">{team.avatar}</div>
              <h4>{team.name}</h4>
              <div className="dt-podium-score">{team.score} điểm</div>
              <p className="dt-podium-meta">
                Đúng {team.correct}/{team.answered} · Combo max {team.bestCombo}
              </p>
            </div>
          ))}
        </div>

        {others.length > 0 && (
          <div className="dt-podium-others">
            {others.map((team) => (
              <div key={team.id} className="dt-podium-other-row">
                <span>
                  #{team.rank} {team.avatar} <strong>{team.name}</strong>
                </span>
                <span>
                  {team.score} điểm · Đúng {team.correct}/{team.answered}
                </span>
              </div>
            ))}
          </div>
        )}

        {props.rewardSummary && <div className="dt-reward-banner">{props.rewardSummary}</div>}

        <div className="dt-podium-actions">
          <button type="button" className="dt-cta-btn" onClick={props.onReplay}>
            🔄 Đấu lại trận mới
          </button>
          {props.shareUrl && (
            <button type="button" className="dt-close-btn" onClick={() => void handleCopyShare()}>
              {copied ? '✓ Đã sao chép link thách đấu' : '🔗 Chia sẻ bộ đề Seed'}
            </button>
          )}
          <button type="button" className="dt-close-btn" onClick={props.onBackToLobby}>
            ⚙️ Đổi cài đặt / Chọn format khác
          </button>
        </div>
      </div>
    );
  }

  const accuracy = props.total > 0 ? Math.round((props.correct / props.total) * 100) : 0;

  return (
    <div className="dt-podium-wrap">
      <ConfettiBurst active={Boolean(props.celebrate)} />
      <div className="dt-podium-head">
        <div className="dt-podium-hero-icon">{props.icon}</div>
        {props.isNewBest && (
          <span className="dt-stage-pill is-gold">✨ Kỷ lục cá nhân mới!</span>
        )}
        <h3>{props.title}</h3>
        <p>{props.subtitle}</p>
      </div>

      <div className="dt-stat-cards">
        <div className="dt-stat-card">
          <span>Tổng điểm</span>
          <strong>{props.score}</strong>
        </div>
        <div className="dt-stat-card">
          <span>Số câu đúng</span>
          <strong>
            {props.correct}/{props.total} ({accuracy}%)
          </strong>
        </div>
        <div className="dt-stat-card">
          <span>Combo cao nhất</span>
          <strong>🔥 {props.bestCombo}</strong>
        </div>
      </div>

      {props.rewardSummary && <div className="dt-reward-banner">{props.rewardSummary}</div>}

      <div className="dt-podium-actions">
        <button type="button" className="dt-cta-btn" onClick={props.onReplay}>
          🔄 Chơi lại lượt này
        </button>
        {props.onNewSet && (
          <button type="button" className="dt-close-btn" onClick={props.onNewSet}>
            🎲 Đổi bộ câu hỏi mới
          </button>
        )}
        {props.shareUrl && (
          <button type="button" className="dt-close-btn" onClick={() => void handleCopyShare()}>
            {copied ? '✓ Đã chép link thách đấu' : '🔗 Thách đấu bạn bè'}
          </button>
        )}
        <button type="button" className="dt-close-btn" onClick={props.onBackToLobby}>
          ← Chọn chế độ khác
        </button>
      </div>
    </div>
  );
}
