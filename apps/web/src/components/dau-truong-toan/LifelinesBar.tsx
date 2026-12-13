import type { MillionaireLifelinesUsed } from '../../lib/dau-truong/game-show-engine';
import type { GamesRewardState } from '../../lib/games/rewards';

interface MillionaireLifelinesProps {
  mode: 'millionaire';
  used: MillionaireLifelinesUsed;
  canSkip: boolean;
  disabled?: boolean;
  onFiftyFifty: () => void;
  onOwlHint: () => void;
  onAudiencePoll: () => void;
  onSkip: () => void;
}

interface BoosterLifelinesProps {
  mode: 'boosters';
  rewards: GamesRewardState;
  showExtraTime?: boolean;
  fiftyFiftyDisabled?: boolean;
  doubleDisabled?: boolean;
  owlHintDisabled?: boolean;
  skipDisabled?: boolean;
  onUseExtraTime?: () => void;
  onUseFiftyFifty?: () => void;
  onUseDouble?: () => void;
  onUseOwlHint?: () => void;
  onUseSkip?: () => void;
}

type LifelinesBarProps = MillionaireLifelinesProps | BoosterLifelinesProps;

export function LifelinesBar(props: LifelinesBarProps) {
  if (props.mode === 'millionaire') {
    const { used, canSkip, disabled } = props;
    return (
      <div className="dt-lifelines" aria-label="4 quyền trợ giúp Triệu phú">
        <button
          type="button"
          className="dt-lifeline-btn"
          disabled={disabled || used.fiftyFifty}
          onClick={props.onFiftyFifty}
          title="Loại bỏ 2 phương án sai"
        >
          ✂️ 50:50
        </button>
        <button
          type="button"
          className="dt-lifeline-btn"
          disabled={disabled || used.owlHint}
          onClick={props.onOwlHint}
          title="Nhận gợi ý công thức hoặc bước đầu tiên"
        >
          🦉 Hỏi Cú Toán 1
        </button>
        <button
          type="button"
          className="dt-lifeline-btn"
          disabled={disabled || used.audiencePoll}
          onClick={props.onAudiencePoll}
          title="Xem % bình chọn mô phỏng từ khán giả"
        >
          📊 Khảo sát khán giả
        </button>
        <button
          type="button"
          className="dt-lifeline-btn"
          disabled={disabled || used.skipQuestion || !canSkip}
          onClick={props.onSkip}
          title="Đổi sang câu hỏi khác cùng mức độ"
        >
          🔄 Đổi câu hỏi
        </button>
      </div>
    );
  }

  const { rewards } = props;
  return (
    <div className="dt-lifelines" aria-label="Vật phẩm trợ giúp từ kho phần thưởng">
      {props.showExtraTime && props.onUseExtraTime && (
        <button
          type="button"
          className="dt-lifeline-btn"
          disabled={rewards.boosters.extraTime <= 0}
          onClick={props.onUseExtraTime}
        >
          ⏱️ +15s ({rewards.boosters.extraTime})
        </button>
      )}
      {props.onUseFiftyFifty && (
        <button
          type="button"
          className="dt-lifeline-btn"
          disabled={rewards.boosters.fiftyFifty <= 0 || props.fiftyFiftyDisabled}
          onClick={props.onUseFiftyFifty}
        >
          ✂️ 50:50 ({rewards.boosters.fiftyFifty})
        </button>
      )}
      {props.onUseDouble && (
        <button
          type="button"
          className="dt-lifeline-btn"
          disabled={rewards.boosters.doubleScore <= 0 || props.doubleDisabled}
          onClick={props.onUseDouble}
        >
          ⚡ ×2 Điểm ({rewards.boosters.doubleScore})
        </button>
      )}
      {props.onUseOwlHint && (
        <button
          type="button"
          className="dt-lifeline-btn"
          disabled={rewards.boosters.owlHint <= 0 || props.owlHintDisabled}
          onClick={props.onUseOwlHint}
        >
          🦉 Gợi ý ({rewards.boosters.owlHint})
        </button>
      )}
      {props.onUseSkip && (
        <button
          type="button"
          className="dt-lifeline-btn"
          disabled={rewards.boosters.skipQuestion <= 0 || props.skipDisabled}
          onClick={props.onUseSkip}
        >
          🔄 Đổi câu ({rewards.boosters.skipQuestion})
        </button>
      )}
    </div>
  );
}
