import { evaluateState } from './ai.js';
import { applyAction, createInitialGameState, formatNotation, getLegalMoves } from './engine.js';
import {
  AnalyzedMove,
  GameAction,
  GameState,
  MatchAnalysisReport,
  MoveGrade,
} from './types.js';

function scoreToWinProb(score: number): number {
  // Smooth logistic mapping from heuristic score to [0.02, 0.98] (or 0/1 on terminal)
  if (score >= 5000) return 1;
  if (score <= -5000) return 0;
  return 1 / (1 + Math.exp(-score / 22));
}

function gradeEquityLoss(loss: number, onlyOption: boolean): MoveGrade {
  if (onlyOption) return 'forced';
  if (loss <= 0.03) return 'best';
  if (loss <= 0.07) return 'excellent';
  if (loss <= 0.14) return 'good';
  if (loss <= 0.24) return 'inaccuracy';
  if (loss <= 0.38) return 'mistake';
  return 'blunder';
}

function emptyGradeCounts(): Record<MoveGrade, number> {
  return {
    best: 0,
    excellent: 0,
    good: 0,
    forced: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
  };
}

/**
 * Replays a completed (or in-progress) 1v1 match turn-by-turn and computes
 * win-equity curves, move grades (Best / Excellent / Good / Inaccuracy / Mistake / Blunder),
 * and overall tactical accuracy for both players — inspired by DuoOrb's Game Review.
 */
export function analyzeMatch(finalState: GameState): MatchAnalysisReport {
  let cursor = createInitialGameState(
    finalState.wallsPerPlayer,
    finalState.gameMode,
    finalState.playerCount
  );

  const analyzed: AnalyzedMove[] = [];
  const counts: [Record<MoveGrade, number>, Record<MoveGrade, number>] = [
    emptyGradeCounts(),
    emptyGradeCounts(),
  ];
  const lossSum = [0, 0];
  const moveCount = [0, 0];

  for (const entry of finalState.history) {
    const mover = entry.player;
    const evalBeforeP0 = scoreToWinProb(evaluateState(cursor, 0));

    // Find best reference action among legal moves (fast 1-ply benchmark)
    const legalMoves: GameAction[] = getLegalMoves(cursor, mover).map((to) => ({
      type: 'move',
      to,
    }));

    let bestMoverProb = -1;
    let bestAction: GameAction | null = null;
    for (const candidate of legalMoves) {
      const sim = applyAction(cursor, mover, candidate);
      if (!sim.ok) continue;
      const p0Prob = scoreToWinProb(evaluateState(sim.state, 0));
      const moverProb = mover === 0 ? p0Prob : 1 - p0Prob;
      if (moverProb > bestMoverProb) {
        bestMoverProb = moverProb;
        bestAction = candidate;
      }
    }

    const applied = applyAction(cursor, mover, entry.action, entry.timestamp);
    if (!applied.ok) break;

    const evalAfterP0 = scoreToWinProb(evaluateState(applied.state, 0));
    const actualMoverProb = mover === 0 ? evalAfterP0 : 1 - evalAfterP0;
    const benchmarkProb = Math.max(bestMoverProb, actualMoverProb);
    const equityLoss = Math.max(0, benchmarkProb - actualMoverProb);
    const onlyOption = legalMoves.length <= 1 && cursor.players[mover]?.wallsRemaining === 0;
    const grade = gradeEquityLoss(equityLoss, onlyOption);

    analyzed.push({
      ply: entry.ply,
      player: mover,
      notation: entry.notation,
      actionType: entry.action.type,
      evalBefore: Number(evalBeforeP0.toFixed(3)),
      evalAfter: Number(evalAfterP0.toFixed(3)),
      equityLoss: Number(equityLoss.toFixed(3)),
      grade,
      bestAlternativeNotation:
        grade === 'mistake' || grade === 'blunder' || grade === 'inaccuracy'
          ? bestAction
            ? formatNotation(bestAction)
            : undefined
          : undefined,
    });

    if (mover === 0 || mover === 1) {
      counts[mover][grade] += 1;
      lossSum[mover] += equityLoss;
      moveCount[mover] += 1;
    }

    cursor = applied.state;
  }

  const calcAcc = (idx: 0 | 1) => {
    if (moveCount[idx] === 0) return 100;
    const avgLoss = lossSum[idx] / moveCount[idx];
    return Math.max(15, Math.min(100, Math.round((1 - avgLoss * 2.1) * 100)));
  };

  return {
    moves: analyzed,
    accuracy: [calcAcc(0), calcAcc(1)],
    counts,
  };
}
