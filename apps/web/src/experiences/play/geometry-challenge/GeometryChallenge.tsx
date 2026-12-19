import { useCallback, useEffect, useRef, useState } from 'react';
import {
  advanceRound,
  computeAccuracy,
  createGameSession,
  mountPhaserGame,
  readGameProgress,
  recordRoundAnswer,
  resetGameSession,
  saveGameRun,
  startGameSession,
  type GameScoreRecord,
} from '@toan1/game-engine';
import type { ExperienceComponentProps } from '../../types';
import {
  GEOMETRY_LEVELS,
  GRID_X_MAX,
  GRID_X_MIN,
  GRID_Y_MAX,
  GRID_Y_MIN,
  clampGridPoint,
  evaluateGeometryAttempt,
  type GeometryLevel,
  type GridPoint,
} from './geometry-challenge-data';

const GAME_ID = 'geometry-challenge';
const CANVAS_W = 640;
const CANVAS_H = 420;
const PAD_X = 48;
const PAD_Y = 34;

function gridToPx(pt: GridPoint): { px: number; py: number } {
  const stepX = (CANVAS_W - PAD_X * 2) / (GRID_X_MAX - GRID_X_MIN);
  const stepY = (CANVAS_H - PAD_Y * 2) / (GRID_Y_MAX - GRID_Y_MIN);
  return {
    px: PAD_X + (pt.x - GRID_X_MIN) * stepX,
    py: CANVAS_H - PAD_Y - (pt.y - GRID_Y_MIN) * stepY,
  };
}

function pxToGrid(px: number, py: number): GridPoint {
  const stepX = (CANVAS_W - PAD_X * 2) / (GRID_X_MAX - GRID_X_MIN);
  const stepY = (CANVAS_H - PAD_Y * 2) / (GRID_Y_MAX - GRID_Y_MIN);
  return clampGridPoint({
    x: GRID_X_MIN + (px - PAD_X) / stepX,
    y: GRID_Y_MIN + (CANVAS_H - PAD_Y - py) / stepY,
  });
}

interface SceneBridge {
  level: GeometryLevel;
  cursor: GridPoint;
  submitted: boolean;
  isCorrect: boolean;
  onSelectPoint: (pt: GridPoint) => void;
  redraw?: () => void;
}

export default function GeometryChallenge(_props: ExperienceComponentProps) {
  const [session, setSession] = useState(() => createGameSession(GEOMETRY_LEVELS.length));
  const [cursor, setCursor] = useState<GridPoint>({ x: 0, y: 0 });
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [progress, setProgress] = useState<GameScoreRecord | null>(null);
  const [engineError, setEngineError] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const currentLevel = GEOMETRY_LEVELS[session.currentRound]!;

  const bridgeRef = useRef<SceneBridge>({
    level: currentLevel,
    cursor,
    submitted,
    isCorrect,
    onSelectPoint: (pt) => {
      setCursor(pt);
    },
  });

  bridgeRef.current.level = currentLevel;
  bridgeRef.current.cursor = cursor;
  bridgeRef.current.submitted = submitted;
  bridgeRef.current.isCorrect = isCorrect;
  bridgeRef.current.onSelectPoint = (pt) => {
    if (submitted) return;
    setCursor(pt);
  };

  useEffect(() => {
    setProgress(readGameProgress(GAME_ID));
  }, []);

  useEffect(() => {
    if (session.status !== 'playing' || !stageRef.current) return;

    let cancelled = false;
    let instance: { destroy: () => void } | null = null;
    setEngineError(null);

    const mount = async () => {
      if (!stageRef.current) return;
      try {
        instance = await mountPhaserGame({
          parent: stageRef.current,
          width: CANVAS_W,
          height: CANVAS_H,
          backgroundColor: '#062c47',
          createScene: (PhaserLib) => {
            return class CoordinateScene extends PhaserLib.Scene {
              private graphics!: InstanceType<typeof PhaserLib.GameObjects.Graphics>;
              private labels: InstanceType<typeof PhaserLib.GameObjects.Text>[] = [];

              create() {
                this.graphics = this.add.graphics();
                const draw = () => {
                  const state = bridgeRef.current;
                  this.graphics.clear();
                  for (const lbl of this.labels) lbl.destroy();
                  this.labels = [];

                  for (let gx = GRID_X_MIN; gx <= GRID_X_MAX; gx += 1) {
                    const { px } = gridToPx({ x: gx, y: 0 });
                    const isAxis = gx === 0;
                    this.graphics.lineStyle(isAxis ? 2 : 1, 0x9ec5f0, isAxis ? 0.42 : 0.14);
                    this.graphics.lineBetween(px, PAD_Y, px, CANVAS_H - PAD_Y);
                    if (gx % 2 === 0 || gx === 0) {
                      const t = this.add.text(px - 5, CANVAS_H - PAD_Y + 6, String(gx), {
                        fontSize: '12px',
                        color: '#a8b8cc',
                        fontFamily: 'monospace',
                      });
                      this.labels.push(t);
                    }
                  }

                  for (let gy = GRID_Y_MIN; gy <= GRID_Y_MAX; gy += 1) {
                    const { py } = gridToPx({ x: 0, y: gy });
                    const isAxis = gy === 0;
                    this.graphics.lineStyle(isAxis ? 2 : 1, 0x9ec5f0, isAxis ? 0.42 : 0.14);
                    this.graphics.lineBetween(PAD_X, py, CANVAS_W - PAD_X, py);
                    if (gy % 2 === 0 && gy !== 0) {
                      const t = this.add.text(PAD_X - 24, py - 7, String(gy), {
                        fontSize: '12px',
                        color: '#a8b8cc',
                        fontFamily: 'monospace',
                      });
                      this.labels.push(t);
                    }
                  }

                  const anchors = state.level.anchors;
                  if (state.level.connectAnchors && anchors.length >= 2) {
                    this.graphics.lineStyle(2.5, 0x56c8ff, 0.75);
                    for (let i = 0; i < anchors.length - 1; i += 1) {
                      const p1 = gridToPx(anchors[i]!);
                      const p2 = gridToPx(anchors[i + 1]!);
                      this.graphics.lineBetween(p1.px, p1.py, p2.px, p2.py);
                    }
                  }

                  for (const anchor of anchors) {
                    const pos = gridToPx(anchor);
                    this.graphics.fillStyle(0x56c8ff, 1);
                    this.graphics.fillCircle(pos.px, pos.py, 7);
                    const lbl = this.add.text(
                      pos.px + 9,
                      pos.py - 16,
                      `${anchor.label}(${anchor.x},${anchor.y})`,
                      {
                        fontSize: '13px',
                        color: '#f4f7fb',
                        fontFamily: 'monospace',
                        backgroundColor: '#003a61',
                      },
                    );
                    this.labels.push(lbl);
                  }

                  if (state.submitted) {
                    const targetPos = gridToPx(state.level.target);
                    this.graphics.lineStyle(2.5, 0x54d6a0, 1);
                    this.graphics.strokeCircle(targetPos.px, targetPos.py, 13);
                  }

                  const curPos = gridToPx(state.cursor);
                  const curColor = state.submitted
                    ? state.isCorrect
                      ? 0x54d6a0
                      : 0xff7185
                    : 0xffc46b;
                  this.graphics.fillStyle(curColor, 0.9);
                  this.graphics.fillCircle(curPos.px, curPos.py, 9);
                  this.graphics.lineStyle(2, 0x07111f, 1);
                  this.graphics.strokeCircle(curPos.px, curPos.py, 9);
                };

                bridgeRef.current.redraw = draw;
                draw();

                this.input.on('pointerdown', (pointer: { x: number; y: number }) => {
                  const pt = pxToGrid(pointer.x, pointer.y);
                  bridgeRef.current.onSelectPoint(pt);
                });
              }
            };
          },
        });

        if (cancelled) {
          instance.destroy();
        }
      } catch {
        if (!cancelled) {
          setEngineError('Không thể khởi tạo canvas Phaser trên trình duyệt này.');
        }
      }
    };

    void mount();

    return () => {
      cancelled = true;
      bridgeRef.current.redraw = undefined;
      instance?.destroy();
    };
  }, [session.status]);

  useEffect(() => {
    bridgeRef.current.redraw?.();
  }, [cursor, submitted, isCorrect, currentLevel]);

  const handleSubmit = useCallback(() => {
    if (session.status !== 'playing' || submitted) return;
    const correct = evaluateGeometryAttempt(currentLevel, cursor);
    const { next } = recordRoundAnswer(session, { correct, usedHint: showHint });
    setSubmitted(true);
    setIsCorrect(correct);
    setSession(next);
  }, [session, submitted, currentLevel, cursor, showHint]);

  const handleNext = useCallback(() => {
    if (session.status !== 'playing' || !submitted) return;
    const nextSession = advanceRound(session);
    setSubmitted(false);
    setIsCorrect(false);
    setShowHint(false);
    setCursor({ x: 0, y: 0 });
    setSession(nextSession);

    if (nextSession.status === 'completed') {
      const saved = saveGameRun(GAME_ID, {
        score: nextSession.score,
        accuracy: computeAccuracy(nextSession),
      });
      setProgress(saved);
    }
  }, [session, submitted]);

  const nudgeCursor = useCallback(
    (dx: number, dy: number) => {
      if (submitted) return;
      setCursor((prev) => clampGridPoint({ x: prev.x + dx, y: prev.y + dy }));
    },
    [submitted],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (session.status !== 'playing') return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        nudgeCursor(-1, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nudgeCursor(1, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        nudgeCursor(0, 1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        nudgeCursor(0, -1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (!submitted) handleSubmit();
        else handleNext();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session.status, submitted, nudgeCursor, handleSubmit, handleNext]);

  const handleStart = () => {
    setCursor({ x: 0, y: 0 });
    setSubmitted(false);
    setIsCorrect(false);
    setShowHint(false);
    setSession(startGameSession(GEOMETRY_LEVELS.length));
  };

  const handleRestart = () => {
    setCursor({ x: 0, y: 0 });
    setSubmitted(false);
    setIsCorrect(false);
    setShowHint(false);
    setSession(resetGameSession(GEOMETRY_LEVELS.length));
  };

  return (
    <div>
      <div className="game-hud">
        <div className="game-hud__stats">
          <span>
            Màn: {Math.min(session.currentRound + 1, session.totalRounds)}/{session.totalRounds}
          </span>
          <span>Điểm: {session.score}</span>
          {progress && <span>Kỷ lục: {progress.bestScore}</span>}
        </div>

        {session.status === 'playing' && (
          <button type="button" className="btn btn-ghost" onClick={handleRestart}>
            Chơi lại
          </button>
        )}
      </div>

      {session.status === 'idle' && (
        <div className="game-intro-box">
          <span className="badge badge--secondary">Phaser 2D · Hướng dẫn 15 giây</span>
          <h2 style={{ marginTop: '0.75rem', marginBottom: '0.5rem', fontSize: '1.25rem' }}>
            5 thử thách hình học tọa độ tương tác
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Chạm trực tiếp vào lưới tọa độ Phaser (hoặc di chuyển bằng phím mũi tên / nút điều
            hướng) để đặt điểm vàng vào vị trí đáp án, rồi nhấn <strong>Xác nhận</strong>.
          </p>
          <button type="button" className="btn btn-primary" onClick={handleStart}>
            Khởi chạy màn chơi
          </button>
        </div>
      )}

      {session.status === 'playing' && (
        <div>
          <div
            style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}
          >
            <span className="badge badge--accent">Màn {currentLevel.level}</span>
            <span className="badge">{currentLevel.title}</span>
            <span className="badge mono">
              Con trỏ: ({cursor.x}, {cursor.y})
            </span>
          </div>

          <p className="challenge-prompt">{currentLevel.prompt}</p>

          {engineError ? (
            <div className="exp-state-box exp-state-box--error" role="alert">
              {engineError}
            </div>
          ) : (
            <div className="phaser-stage-wrap" ref={stageRef} />
          )}

          <div className="touch-dpad" aria-label="Điều hướng điểm chọn">
            <span />
            <button
              type="button"
              className="touch-dpad__btn"
              aria-label="Lên trên"
              onClick={() => nudgeCursor(0, 1)}
            >
              ↑
            </button>
            <span />
            <button
              type="button"
              className="touch-dpad__btn"
              aria-label="Sang trái"
              onClick={() => nudgeCursor(-1, 0)}
            >
              ←
            </button>
            <button
              type="button"
              className="touch-dpad__btn"
              aria-label="Xuống dưới"
              onClick={() => nudgeCursor(0, -1)}
            >
              ↓
            </button>
            <button
              type="button"
              className="touch-dpad__btn"
              aria-label="Sang phải"
              onClick={() => nudgeCursor(1, 0)}
            >
              →
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.65rem',
              marginTop: '1rem',
              justifyContent: 'center',
            }}
          >
            {!submitted ? (
              <>
                <button type="button" className="btn btn-primary" onClick={handleSubmit}>
                  Xác nhận tọa độ ({cursor.x}, {cursor.y})
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowHint((prev) => !prev)}
                >
                  {showHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}
                </button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={handleNext}>
                {session.currentRound + 1 >= session.totalRounds
                  ? 'Xem tổng kết (Enter)'
                  : 'Màn tiếp theo (Enter) →'}
              </button>
            )}
          </div>

          {showHint && !submitted && (
            <div className="challenge-feedback">
              <strong>Gợi ý:</strong> {currentLevel.hint}
            </div>
          )}

          <div aria-live="polite">
            {submitted && (
              <div
                className={`challenge-feedback ${
                  isCorrect ? 'challenge-feedback--correct' : 'challenge-feedback--wrong'
                }`}
              >
                <strong>
                  {isCorrect
                    ? 'Chuẩn xác!'
                    : `Chưa đúng (đáp án là (${currentLevel.target.x}, ${currentLevel.target.y})) — giải thích:`}
                </strong>{' '}
                {currentLevel.explanation}
              </div>
            )}
          </div>

          <p className="kbd-hint">
            Điều khiển: Chạm trực tiếp trên lưới Phaser, dùng phím <code>Mũi tên</code> +{' '}
            <code>Enter</code>, hoặc D-pad trên điện thoại.
          </p>
        </div>
      )}

      {session.status === 'completed' && (
        <div className="game-summary-box" aria-live="polite">
          <span className="badge badge--success">Hoàn thành Geometry Challenge 2D!</span>
          <h2 style={{ marginTop: '0.75rem', marginBottom: '0.5rem', fontSize: '1.35rem' }}>
            Tổng điểm: {session.score} / {GEOMETRY_LEVELS.length * 100}
          </h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Độ chính xác: {computeAccuracy(session)}% ({session.correctCount}/{session.totalRounds}{' '}
            màn).
            {progress && ` Kỷ lục cục bộ: ${progress.bestScore} điểm.`}
          </p>
          <div className="explorer-card__actions">
            <button type="button" className="btn btn-primary" onClick={handleRestart}>
              Chơi lại
            </button>
            <a className="btn btn-secondary" href="/games/logic-puzzle/">
              Chơi Câu đố Tư duy Logic →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
