import { describe, expect, it } from 'vitest';
import type { ArenaBankQuestion } from '../../data/dau-truong-toan/arena-bank.js';
import { createSeededRng } from '../games/edu-games-engine.js';
import {
  MILLIONAIRE_LADDER,
  answerClassroomBuzzer,
  answerClassroomTurn,
  answerGoldenBell,
  answerMillionaire,
  answerOlympiaFinish,
  answerOlympiaSpeed,
  answerOlympiaWarmup,
  answerSpeed60,
  applyMillionaireAudiencePoll,
  applyMillionaireFiftyFifty,
  applyMillionaireOwlHint,
  applyMillionaireSkip,
  applySpeed60Double,
  applySpeed60ExtraTime,
  applySpeed60FiftyFifty,
  buzzClassroomTeam,
  createClassroomShow,
  createGoldenBellState,
  createMillionaireState,
  createOlympiaState,
  createSpeed60State,
  getComboMultiplier,
  getGoldenBellTimeLimit,
  matchOlympiaPair,
  rankClassroomTeams,
  scoreOlympiaSpeed,
  selectClassroomPack,
  selectOlympiaFinishPack,
  stopMillionaire,
  useGoldenBellRescue,
} from './game-show-engine.js';

function makeQuestions(count: number): ArenaBankQuestion[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `q-${idx + 1}`,
    prompt: `${idx + 1} + 1 = ?`,
    options: [String(idx + 1), String(idx + 2), String(idx + 3), String(idx + 4)],
    answerIndex: 1,
    explanation: `Vì ${idx + 1} + 1 = ${idx + 2}.`,
    topic: 'Phép cộng',
    difficulty: idx < 5 ? 'co-ban' : idx < 10 ? 'trung-binh' : 'nang-cao',
  }));
}

describe('game-show-engine', () => {
  it('supports Millionaire 15 milestones, safe levels, 4 lifelines, and voluntary stop', () => {
    const qs = makeQuestions(18);
    let state = createMillionaireState(qs.slice(0, 15), qs.slice(15));
    expect(state.questions).toHaveLength(15);

    // 4 lifelines on Q1
    state = applyMillionaireFiftyFifty(state, createSeededRng('5050'));
    expect(state.lifelinesUsed.fiftyFifty).toBe(true);
    expect(state.eliminatedOptions).toHaveLength(2);
    expect(state.eliminatedOptions).not.toContain(1);

    state = applyMillionaireOwlHint(state);
    expect(state.lifelinesUsed.owlHint).toBe(true);
    expect(state.owlHintText).toContain('Cú Toán 1');

    state = applyMillionaireAudiencePoll(state, createSeededRng('poll'));
    expect(state.lifelinesUsed.audiencePoll).toBe(true);
    expect(state.audiencePoll).toHaveLength(4);
    expect(state.audiencePoll!.reduce((s, n) => s + n, 0)).toBe(100);

    state = applyMillionaireSkip(state);
    expect(state.lifelinesUsed.skipQuestion).toBe(true);
    expect(state.questions[0]?.id).toBe('q-16');

    // Reach safe milestone #5
    for (let i = 0; i < 5; i += 1) {
      const res = answerMillionaire(state, 1);
      state = res.nextState;
      expect(res.isCorrect).toBe(true);
    }
    expect(state.safeScore).toBe(MILLIONAIRE_LADDER[4]);
    expect(state.earnedScore).toBe(100);

    // Answer Q6 right then fail Q7 -> drops back to safe milestone #5 (100)
    state = answerMillionaire(state, 1).nextState;
    expect(state.earnedScore).toBe(150);
    const wrongRes = answerMillionaire(state, 0);
    expect(wrongRes.isCorrect).toBe(false);
    expect(wrongRes.nextState.finished).toBe(true);
    expect(wrongRes.nextState.earnedScore).toBe(100);

    // Voluntary stop after Q5 locks earned score
    let stoppable = createMillionaireState(qs.slice(0, 15));
    for (let i = 0; i < 6; i += 1) {
      stoppable = answerMillionaire(stoppable, 1).nextState;
    }
    stoppable = stopMillionaire(stoppable);
    expect(stoppable.finished).toBe(true);
    expect(stoppable.stoppedVoluntarily).toBe(true);
    expect(stoppable.earnedScore).toBe(150);
  });

  it('supports Golden Bell time scaling, combo multipliers, rescue, and hardcore KO', () => {
    expect(getGoldenBellTimeLimit(0)).toBe(20);
    expect(getGoldenBellTimeLimit(6)).toBe(15);
    expect(getGoldenBellTimeLimit(14)).toBe(12);
    expect(getComboMultiplier(2)).toBe(1);
    expect(getComboMultiplier(3)).toBe(1.5);
    expect(getComboMultiplier(5)).toBe(2);
    expect(getComboMultiplier(10)).toBe(3);

    const qs = makeQuestions(20);
    let std = createGoldenBellState(qs, 'standard');
    expect(std.hearts).toBe(3);

    // 3 wrong answers trigger rescue choice instead of instant KO
    std = answerGoldenBell(std, 0).nextState;
    std = answerGoldenBell(std, 0).nextState;
    const thirdWrong = answerGoldenBell(std, 0);
    expect(thirdWrong.nextState.hearts).toBe(0);
    expect(thirdWrong.nextState.needsRescueChoice).toBe(true);
    expect(thirdWrong.nextState.finished).toBe(false);

    std = useGoldenBellRescue(thirdWrong.nextState);
    expect(std.hearts).toBe(1);
    expect(std.rescueUsed).toBe(true);

    // Hardcore: 1 wrong answer knocks out immediately
    const hc = createGoldenBellState(qs, 'hardcore');
    const hcFail = answerGoldenBell(hc, 0);
    expect(hcFail.knockedOut).toBe(true);
    expect(hcFail.nextState.finished).toBe(true);

    // Win all 20
    let winner = createGoldenBellState(qs, 'hardcore');
    for (let i = 0; i < 20; i += 1) {
      winner = answerGoldenBell(winner, 1).nextState;
    }
    expect(winner.finished).toBe(true);
    expect(winner.wonBell).toBe(true);
  });

  it('supports Speed 60s Combo Fever and boosters', () => {
    let state = createSpeed60State(makeQuestions(10));
    state = applySpeed60ExtraTime(state, 15);
    expect(state.timeLeft).toBe(75);
    state = applySpeed60FiftyFifty(state, createSeededRng('s50'));
    expect(state.eliminatedOptions).toHaveLength(2);
    state = applySpeed60Double(state);
    expect(state.doubleNext).toBe(true);

    // Q1 with doubleNext: 20 * 2 = 40
    const r1 = answerSpeed60(state, 1);
    expect(r1.pointsDelta).toBe(40);
    state = r1.nextState;

    // Build up to 5 combo -> Fever activates (20 * 2 = 40)
    for (let i = 0; i < 3; i += 1) {
      state = answerSpeed60(state, 1).nextState;
    }
    const r5 = answerSpeed60(state, 1);
    expect(r5.nextState.combo).toBe(5);
    expect(r5.nextState.feverActive).toBe(true);
    expect(r5.pointsDelta).toBe(40);
  });

  it('runs all 4 Olympia rounds including matching, speed tiers, and Hope Star', () => {
    expect(scoreOlympiaSpeed(4)).toBe(40);
    expect(scoreOlympiaSpeed(8)).toBe(30);
    expect(scoreOlympiaSpeed(14)).toBe(20);
    expect(scoreOlympiaSpeed(18)).toBe(10);

    let state = createOlympiaState({ grade: 5, questions: makeQuestions(12), seed: 'oly-1' });
    expect(state.round).toBe('khoi-dong');

    // Round 1: 5 warmup Qs
    for (let i = 0; i < 5; i += 1) {
      state = answerOlympiaWarmup(state, 1).nextState;
    }
    expect(state.round).toBe('vuot-chuong-ngai-vat');
    expect(state.score).toBe(50);

    // Round 2: 6 pairs
    for (const pair of state.obstaclePairs) {
      state = matchOlympiaPair(state, pair.id, pair.id).nextState;
    }
    expect(state.round).toBe('tang-toc');
    expect(state.score).toBe(50 + 60 + 20); // 130

    // Round 3: 3 speed Qs
    state = answerOlympiaSpeed(state, 1, 3).nextState; // +40
    state = answerOlympiaSpeed(state, 1, 9).nextState; // +30
    state = answerOlympiaSpeed(state, 1, 12).nextState; // +20
    expect(state.round).toBe('ve-dich');
    expect(state.score).toBe(220);

    // Round 4: Pack 30 + Hope Star correct (+60), then Pack 20 without star, then Pack 20 wrong
    state = selectOlympiaFinishPack(state, 30, true);
    state = answerOlympiaFinish(state, 1).nextState;
    expect(state.score).toBe(280);
    expect(state.hopeStarUsed).toBe(true);

    // Second Hope Star request ignored because already used
    state = selectOlympiaFinishPack(state, 20, true);
    expect(state.hopeStarActiveOnCurrent).toBe(false);
    state = answerOlympiaFinish(state, 1).nextState;
    state = selectOlympiaFinishPack(state, 20, false);
    state = answerOlympiaFinish(state, 0).nextState;
    expect(state.round).toBe('finished');
    expect(state.score).toBe(300);
  });

  it('supports Classroom turn mode and Buzzer steal mode', () => {
    const teams = [
      { id: 't1', name: 'Đội 1', avatar: '🦁' },
      { id: 't2', name: 'Đội 2', avatar: '🐯' },
    ];
    let buzzerShow = createClassroomShow({
      grade: 6,
      teams,
      roundsPerTeam: 1,
      ruleMode: 'buzzer',
      turnSeconds: 15,
      questions: makeQuestions(4),
    });

    // Team 1 buzzes and answers wrong -> -5 (clamped to 0), Team 2 can steal!
    buzzerShow = buzzClassroomTeam(buzzerShow, 0);
    expect(buzzerShow.buzzedTeamIndex).toBe(0);
    const miss = answerClassroomBuzzer(buzzerShow, 0);
    expect(miss.questionResolved).toBe(false);
    buzzerShow = miss.nextState;

    // Team 1 cannot re-buzz on same question; Team 2 buzzes & steals for +25
    expect(buzzClassroomTeam(buzzerShow, 0).buzzedTeamIndex).toBeNull();
    buzzerShow = buzzClassroomTeam(buzzerShow, 1);
    const steal = answerClassroomBuzzer(buzzerShow, 1);
    expect(steal.questionResolved).toBe(true);
    expect(steal.pointsDelta).toBe(25);

    // Turn mode with pack & Hope Star
    let turnShow = createClassroomShow({
      grade: 6,
      teams,
      roundsPerTeam: 1,
      ruleMode: 'turn',
      turnSeconds: 20,
      questions: makeQuestions(4),
    });
    turnShow = selectClassroomPack(turnShow, 30, true);
    const t1 = answerClassroomTurn(turnShow, 1, 20); // (30 + 10) * 2 = 80
    expect(t1.pointsDelta).toBe(80);
    const t2 = answerClassroomTurn(t1.nextState, 0, 10);
    expect(t2.nextState.finished).toBe(true);

    const ranked = rankClassroomTeams(t2.nextState.teams);
    expect(ranked[0]?.id).toBe('t1');
    expect(ranked[0]?.rank).toBe(1);
    expect(ranked[1]?.rank).toBe(2);
  });
});
