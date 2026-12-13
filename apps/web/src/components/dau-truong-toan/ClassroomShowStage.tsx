import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Volume2, VolumeX } from 'lucide-react';
import type { ArenaBankQuestion } from '../../data/dau-truong-toan/arena-bank';
import {
  answerClassroomBuzzer,
  answerClassroomTurn,
  buzzClassroomTeam,
  createClassroomShow,
  rankClassroomTeams,
  selectClassroomPack,
  skipClassroomBuzzerQuestion,
  type ClassroomPackValue,
  type ClassroomRuleMode,
  type ClassroomShowState,
} from '../../lib/dau-truong/game-show-engine';
import {
  isSoundEnabled,
  playBuzzer,
  playCorrect,
  playMilestone,
  playTick,
  playWrong,
  setSoundEnabled,
} from '../../lib/dau-truong/sound-fx';
import {
  TEAM_AVATARS,
  TEAM_PRESETS,
  computeEduRewards,
  type GroupPlayerConfig,
} from '../../lib/games/edu-games-engine';
import { awardGameReward, type GamesRewardState } from '../../lib/games/rewards';
import type { ArenaGradeInfo } from '../../lib/math-arena';
import ExamMathContent from '../exam/ExamMathContent';
import { ScorePodium } from './ScorePodium';

interface ClassroomShowStageProps {
  grade: ArenaGradeInfo;
  questions: readonly ArenaBankQuestion[];
  seed: string;
  shareUrl: string;
  onSeedChange: (nextSeed: string) => void;
  onRewardsUpdated: (next: GamesRewardState, toast?: string) => void;
  onBackToLobby: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'] as const;

export function ClassroomShowStage({
  grade,
  questions,
  seed,
  shareUrl,
  onSeedChange,
  onRewardsUpdated,
  onBackToLobby,
}: ClassroomShowStageProps) {
  const gradeNum = Number(grade.id.replace('lop-', '')) || 1;
  const [teams, setTeams] = useState<GroupPlayerConfig[]>(() => [...TEAM_PRESETS[0]!.players]);
  const [ruleMode, setRuleMode] = useState<ClassroomRuleMode>('turn');
  const [roundsPerTeam, setRoundsPerTeam] = useState<number>(3);
  const [turnSeconds, setTurnSeconds] = useState<number>(20);
  const [copiedLink, setCopiedLink] = useState(false);

  const [show, setShow] = useState<ClassroomShowState | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(20);
  const [turnFeedback, setTurnFeedback] = useState<{
    message: string;
    isCorrect: boolean;
    explanation?: string;
  } | null>(null);
  const [packSelect, setPackSelect] = useState<ClassroomPackValue>(20);
  const [hopeStarChoice, setHopeStarChoice] = useState(false);

  const [fullscreen, setFullscreen] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [rewardSummary, setRewardSummary] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const rewardedRef = useRef(false);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
  };

  const toggleFullscreen = async () => {
    const next = !fullscreen;
    setFullscreen(next);
    if (typeof document === 'undefined') return;
    try {
      if (next && stageRef.current && document.fullscreenEnabled && !document.fullscreenElement) {
        await stageRef.current.requestFullscreen();
      } else if (!next && document.fullscreenElement) {
        await document.exitFullscreen();
      }
    } catch {
      /* fallback CSS fullscreen still applies */
    }
  };

  const applyPreset = (presetId: string) => {
    const preset = TEAM_PRESETS.find((p) => p.id === presetId);
    if (preset) setTeams(preset.players.map((p) => ({ ...p })));
  };

  const addTeam = () => {
    if (teams.length >= 6) return;
    const idx = teams.length + 1;
    const avatar = TEAM_AVATARS[(idx - 1) % TEAM_AVATARS.length] ?? '🌟';
    setTeams((prev) => [...prev, { id: `team-${Date.now()}-${idx}`, name: `Đội ${idx}`, avatar }]);
  };

  const removeTeam = (id: string) => {
    if (teams.length <= 2) return;
    setTeams((prev) => prev.filter((t) => t.id !== id));
  };

  const updateTeam = (id: string, patch: Partial<GroupPlayerConfig>) => {
    setTeams((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  };

  const handleCopyLink = async () => {
    if (typeof navigator === 'undefined') return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      /* ignore clipboard refusal */
    }
  };

  const startShow = () => {
    rewardedRef.current = false;
    setRewardSummary(null);
    setTurnFeedback(null);
    setPackSelect(20);
    setHopeStarChoice(false);
    const created = createClassroomShow({
      grade: gradeNum,
      teams,
      roundsPerTeam,
      ruleMode,
      turnSeconds,
      questions,
    });
    setShow(created);
    setTimeLeft(turnSeconds);
  };

  // Reward once when match finishes
  useEffect(() => {
    if (!show?.finished || rewardedRef.current) return;
    rewardedRef.current = true;
    playMilestone();

    const totalCorrect = show.teams.reduce((s, t) => s + t.correct, 0);
    const totalAnswered = Math.max(
      1,
      show.teams.reduce((s, t) => s + t.answered, 0),
    );
    const topCombo = Math.max(...show.teams.map((t) => t.bestCombo), 0);
    const computed = computeEduRewards({
      correct: totalCorrect,
      total: totalAnswered,
      bestCombo: topCombo,
      isGroup: true,
    });

    const awarded = awardGameReward({
      category: 'edu',
      gameId: 'classroom-show',
      points: computed.points,
      coins: computed.coins,
      stars: computed.stars,
      isGroup: true,
      combo: topCombo,
      badgeTriggers: ['classroom-champion'],
    });
    const note = `+${awarded.addedPoints} điểm · +${awarded.addedCoins} xu · +${awarded.addedStars} ⭐`;
    setRewardSummary(note);
    onRewardsUpdated(awarded.state, note);
  }, [show, onRewardsUpdated]);

  // Countdown timer for active turn or active buzzer claim (10s)
  const isWaitingForAnswer =
    Boolean(show) &&
    !show!.finished &&
    !turnFeedback &&
    (show!.ruleMode === 'turn' || show!.buzzedTeamIndex !== null);

  useEffect(() => {
    if (!isWaitingForAnswer) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        if (prev <= 5) playTick();
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isWaitingForAnswer]);

  const handleSubmitOption = useCallback(
    (optionIndex: number | null) => {
      if (!show || show.finished || turnFeedback) return;
      const currentQ = show.questions[show.questionIndex];

      if (show.ruleMode === 'turn') {
        const activeTeam = show.teams[show.currentTeamIndex];
        const staged = selectClassroomPack(show, packSelect, hopeStarChoice);
        const res = answerClassroomTurn(staged, optionIndex, timeLeft);
        if (res.isCorrect) playCorrect(1);
        else playWrong();

        setShow(res.nextState);
        setTurnFeedback({
          isCorrect: res.isCorrect,
          message: res.isCorrect
            ? `${activeTeam?.avatar ?? ''} ${activeTeam?.name ?? 'Đội'}: Chính xác! +${res.pointsDelta} điểm`
            : `${activeTeam?.avatar ?? ''} ${activeTeam?.name ?? 'Đội'}: ${
                optionIndex === null ? 'Hết giờ!' : 'Chưa đúng!'
              } (${res.pointsDelta < 0 ? `${res.pointsDelta}đ` : '0đ'})`,
          explanation: currentQ?.explanation,
        });
        setHopeStarChoice(false);
        return;
      }

      if (show.ruleMode === 'buzzer' && show.buzzedTeamIndex !== null) {
        const buzzedTeam = show.teams[show.buzzedTeamIndex];
        const res = answerClassroomBuzzer(show, optionIndex);
        if (res.isCorrect) {
          playCorrect(2);
          setShow(res.nextState);
          setTurnFeedback({
            isCorrect: true,
            message: `${buzzedTeam?.avatar ?? ''} ${buzzedTeam?.name ?? 'Đội'} giành điểm! +${res.pointsDelta} điểm`,
            explanation: currentQ?.explanation,
          });
        } else {
          playWrong();
          setShow(res.nextState);
          if (res.questionResolved) {
            setTurnFeedback({
              isCorrect: false,
              message: 'Chưa đội nào trả lời đúng câu hỏi này!',
              explanation: currentQ?.explanation,
            });
          } else {
            setTimeLeft(10);
          }
        }
      }
    },
    [show, turnFeedback, packSelect, hopeStarChoice, timeLeft],
  );

  // Timeout trigger
  useEffect(() => {
    if (isWaitingForAnswer && timeLeft === 0) {
      handleSubmitOption(null);
    }
  }, [isWaitingForAnswer, timeLeft, handleSubmitOption]);

  // Buzzer keyboard hotkeys 1-6
  useEffect(() => {
    if (!show || show.finished || show.ruleMode !== 'buzzer' || turnFeedback) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;
      if (show.buzzedTeamIndex === null && /^[1-6]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < show.teams.length && !show.triedTeamIndices.includes(idx)) {
          playBuzzer(idx);
          setShow((prev) => (prev ? buzzClassroomTeam(prev, idx) : prev));
          setTimeLeft(10);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [show, turnFeedback]);

  // Lobby Configuration Screen
  if (!show) {
    return (
      <div className="dt-classroom-lobby">
        <div className="dt-stage__bar">
          <div>
            <span className="dt-stage-pill">
              🎙️ Sân khấu Lớp học &amp; Máy chiếu · {grade.label}
            </span>
            <h3 className="mt-2 mb-0 text-lg font-extrabold">
              Thiết lập 2–6 Đội &amp; Luật Game Show
            </h3>
          </div>
          <div className="dt-stage__controls">
            {TEAM_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className="dt-mini-btn"
                onClick={() => applyPreset(preset.id)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="dt-classroom-grid">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <strong className="text-sm">Danh sách đội ({teams.length}/6)</strong>
              <button
                type="button"
                className="dt-mini-btn"
                disabled={teams.length >= 6}
                onClick={addTeam}
              >
                + Thêm đội
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {teams.map((t, idx) => (
                <div key={t.id} className="dt-team-row">
                  <button
                    type="button"
                    className="dt-mini-btn"
                    title="Đổi biểu tượng"
                    onClick={() => {
                      const curIdx = TEAM_AVATARS.indexOf(
                        t.avatar as (typeof TEAM_AVATARS)[number],
                      );
                      const nextAvatar = TEAM_AVATARS[(curIdx + 1) % TEAM_AVATARS.length] ?? '🌟';
                      updateTeam(t.id, { avatar: nextAvatar });
                    }}
                  >
                    {t.avatar}
                  </button>
                  <input
                    type="text"
                    className="dt-input"
                    value={t.name}
                    maxLength={24}
                    aria-label={`Tên đội ${idx + 1}`}
                    onChange={(e) => updateTeam(t.id, { name: e.target.value })}
                  />
                  <button
                    type="button"
                    className="dt-mini-btn"
                    disabled={teams.length <= 2}
                    onClick={() => removeTeam(t.id)}
                    aria-label={`Xóa ${t.name}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="dt-classroom-settings">
            <div>
              <span className="dt-field-label">Luật thi đấu</span>
              <div className="dt-variant-grid">
                <button
                  type="button"
                  className={`dt-variant-card ${ruleMode === 'turn' ? 'is-active' : ''}`}
                  onClick={() => setRuleMode('turn')}
                >
                  <strong>🔄 Luân phiên theo lượt</strong>
                  <span>Chọn gói 10/20/30 điểm &amp; ⭐ Ngôi sao Hy vọng. Vòng cuối ×2!</span>
                </button>
                <button
                  type="button"
                  className={`dt-variant-card ${ruleMode === 'buzzer' ? 'is-active' : ''}`}
                  onClick={() => setRuleMode('buzzer')}
                >
                  <strong>🔔 Buzzer Giành quyền (Phím 1–6)</strong>
                  <span>Các đội bấm chuông giành quyền trong 10s; sai thì đội khác cướp điểm!</span>
                </button>
              </div>
            </div>

            <div className="dt-inline-fields">
              <label className="dt-field">
                Số vòng / đội
                <select
                  className="dt-select"
                  value={roundsPerTeam}
                  onChange={(e) => setRoundsPerTeam(Number(e.target.value))}
                >
                  <option value={2}>2 vòng</option>
                  <option value={3}>3 vòng</option>
                  <option value={5}>5 vòng</option>
                </select>
              </label>

              <label className="dt-field">
                Thời gian lượt
                <select
                  className="dt-select"
                  value={turnSeconds}
                  onChange={(e) => setTurnSeconds(Number(e.target.value))}
                >
                  <option value={15}>15 giây</option>
                  <option value={20}>20 giây</option>
                  <option value={30}>30 giây</option>
                </select>
              </label>
            </div>

            <label className="dt-field">
              Mã thách đấu (Seed chung)
              <div className="flex gap-2">
                <input
                  type="text"
                  className="dt-input"
                  value={seed}
                  onChange={(e) => onSeedChange(e.target.value)}
                />
                <button type="button" className="dt-mini-btn" onClick={() => void handleCopyLink()}>
                  {copiedLink ? '✓ Đã chép' : '🔗 Chia sẻ'}
                </button>
              </div>
            </label>

            <button type="button" className="dt-cta-btn" onClick={startShow}>
              🚀 Khai mạc Game Show Lớp học ({teams.length} đội)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Podium Finish Screen
  if (show.finished) {
    const ranked = rankClassroomTeams(show.teams);
    return (
      <div
        ref={stageRef}
        className={`dt-stage dt-stage--studio ${fullscreen ? 'is-fullscreen' : ''}`}
      >
        <ScorePodium
          kind="classroom"
          gradeLabel={grade.label}
          rankedTeams={ranked}
          rewardSummary={rewardSummary}
          shareUrl={shareUrl}
          onReplay={startShow}
          onBackToLobby={() => {
            setShow(null);
            onBackToLobby();
          }}
        />
      </div>
    );
  }

  const currentQ = show.questions[show.questionIndex];
  const activeTeam =
    show.ruleMode === 'turn'
      ? show.teams[show.currentTeamIndex]
      : show.buzzedTeamIndex !== null
        ? show.teams[show.buzzedTeamIndex]
        : null;

  return (
    <div
      ref={stageRef}
      className={`dt-stage dt-stage--studio dt-stage--classroom ${fullscreen ? 'is-fullscreen' : ''}`}
    >
      {/* Top Projector Bar */}
      <div className="dt-stage__bar">
        <div className="dt-stage__meta">
          <span className="dt-stage-pill">
            🎙️ {grade.label} ·{' '}
            {show.ruleMode === 'buzzer'
              ? 'Buzzer'
              : `Vòng ${show.currentRound}/${show.roundsPerTeam}`}
          </span>
          <span className="dt-stage-pill">
            Câu {show.questionIndex + 1}/{show.questions.length}
          </span>
        </div>
        <div className="dt-stage__controls">
          <button type="button" className="dt-mini-btn" onClick={toggleSound}>
            {soundOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
          </button>
          <button type="button" className="dt-mini-btn" onClick={() => void toggleFullscreen()}>
            {fullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            {fullscreen ? ' Thu gọn' : ' Toàn màn hình Máy chiếu'}
          </button>
          <button type="button" className="dt-mini-btn" onClick={() => setShow(null)}>
            ← Thoát trận
          </button>
        </div>
      </div>

      {/* Pinned Scoreboard */}
      <div className="dt-scoreboard">
        {show.teams.map((team, idx) => {
          const isTurn =
            (show.ruleMode === 'turn' && idx === show.currentTeamIndex) ||
            (show.ruleMode === 'buzzer' && idx === show.buzzedTeamIndex);
          const isLockedOut = show.ruleMode === 'buzzer' && show.triedTeamIndices.includes(idx);

          return (
            <div
              key={team.id}
              className={`dt-score-tile ${isTurn ? 'is-active' : ''} ${isLockedOut ? 'is-muted' : ''}`}
            >
              <div className="dt-score-tile__name">
                <span>
                  {team.avatar} {team.name}
                </span>
                <strong>{team.score}đ</strong>
              </div>
              <div className="dt-score-tile__meta">
                Đúng {team.correct}/{team.answered} {team.combo >= 2 ? `· 🔥${team.combo}` : ''}
              </div>
            </div>
          );
        })}
      </div>

      {/* Turn Mode Pack + Hope Star Controls */}
      {show.ruleMode === 'turn' && !turnFeedback && activeTeam && (
        <div className="dt-classroom-turnbar">
          <div>
            🎯 Lượt của:{' '}
            <strong>
              {activeTeam.avatar} {activeTeam.name}
            </strong>
          </div>
          <div className="dt-pack-row">
            {([10, 20, 30] as const).map((p) => (
              <button
                key={p}
                type="button"
                className={`dt-mini-btn ${packSelect === p ? 'is-active' : ''}`}
                onClick={() => setPackSelect(p)}
              >
                Gói {p}đ
              </button>
            ))}
            {!activeTeam.hopeStarUsed && (
              <button
                type="button"
                className={`dt-mini-btn ${hopeStarChoice ? 'is-active' : ''}`}
                onClick={() => setHopeStarChoice((v) => !v)}
              >
                ⭐ Ngôi sao Hy vọng {hopeStarChoice ? '(Đã bật)' : ''}
              </button>
            )}
          </div>
          <span className={`dt-timer-pill ${timeLeft <= 5 ? 'is-danger' : 'is-safe'}`}>
            ⏱️ {timeLeft}s
          </span>
        </div>
      )}

      {/* Buzzer Mode Claim Strip */}
      {show.ruleMode === 'buzzer' && !turnFeedback && (
        <div className="dt-buzzer-panel">
          {show.buzzedTeamIndex === null ? (
            <>
              <div className="dt-buzzer-hint">
                🔔 Bấm phím <strong>1–{show.teams.length}</strong> hoặc chạm nút chuông đội để giành
                quyền trả lời (10s)!
              </div>
              <div className="dt-buzzer-pads">
                {show.teams.map((team, idx) => {
                  const tried = show.triedTeamIndices.includes(idx);
                  return (
                    <button
                      key={team.id}
                      type="button"
                      disabled={tried}
                      className="dt-buzzer-pad"
                      onClick={() => {
                        playBuzzer(idx);
                        setShow((prev) => (prev ? buzzClassroomTeam(prev, idx) : prev));
                        setTimeLeft(10);
                      }}
                    >
                      <span className="dt-buzzer-hotkey">{idx + 1}</span>
                      <span>
                        {team.avatar} {team.name}
                      </span>
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                className="dt-mini-btn"
                onClick={() => setShow((prev) => (prev ? skipClassroomBuzzerQuestion(prev) : prev))}
              >
                ⏭️ Bỏ qua câu này
              </button>
            </>
          ) : (
            <div className="dt-classroom-turnbar">
              <span>
                🔔 Quyền trả lời:{' '}
                <strong>
                  {activeTeam?.avatar} {activeTeam?.name}
                </strong>
              </span>
              <span className={`dt-timer-pill ${timeLeft <= 4 ? 'is-danger' : 'is-warn'}`}>
                ⏱️ {timeLeft}s
              </span>
            </div>
          )}
        </div>
      )}

      {/* Question Display */}
      {currentQ && (
        <>
          <div className="dt-quiz__prompt dt-quiz__prompt--projector">
            <ExamMathContent content={currentQ.prompt} />
          </div>

          {turnFeedback ? (
            <div className={`dt-feedback-box ${turnFeedback.isCorrect ? 'is-ok' : 'is-bad'}`}>
              <h4>{turnFeedback.message}</h4>
              {turnFeedback.explanation && (
                <div className="dt-explanation-box">
                  <ExamMathContent content={turnFeedback.explanation} />
                </div>
              )}
              <button
                type="button"
                className="dt-cta-btn"
                onClick={() => {
                  setTurnFeedback(null);
                  setTimeLeft(show.turnSeconds);
                }}
              >
                Câu tiếp theo →
              </button>
            </div>
          ) : (
            <div className="dt-quiz__options">
              {currentQ.options.map((opt, idx) => (
                <button
                  key={`${currentQ.id}-${idx}`}
                  type="button"
                  disabled={show.ruleMode === 'buzzer' && show.buzzedTeamIndex === null}
                  className="dt-quiz__opt dt-quiz__opt--projector"
                  onClick={() => handleSubmitOption(idx)}
                >
                  <span className="dt-opt-letter">{LETTERS[idx]}.</span>
                  <ExamMathContent content={opt} inline />
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
