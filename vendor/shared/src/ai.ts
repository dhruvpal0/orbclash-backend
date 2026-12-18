import {
  applyAction,
  findShortestPath,
  getLegalMoves,
  getPlayerShortestDistance,
  isAtGoal,
  validateWallPlacement,
} from './engine.js';
import {
  BotDifficulty,
  GameAction,
  GameState,
  PlayerIndex,
  UNLIMITED_WALLS,
  WALL_GRID_SIZE,
  WallPlacement,
} from './types.js';

function hasWallsAvailable(wallsRemaining: number): boolean {
  return wallsRemaining === UNLIMITED_WALLS || wallsRemaining > 0;
}

export function evaluateState(state: GameState, perspective: PlayerIndex): number {
  if (state.winner === perspective) return 10_000;
  if (state.winner !== null) return -10_000;

  const myPlayer = state.players[perspective];
  if (!myPlayer) return 0;

  const myDist = getPlayerShortestDistance(state, perspective);

  // Closest opponent distance (works seamlessly for 2P, 3P, 4P!)
  let bestOppDist = Number.POSITIVE_INFINITY;
  let oppWallsAvg = 0;
  let oppCount = 0;
  const myWalls = myPlayer.wallsRemaining === UNLIMITED_WALLS ? 10 : myPlayer.wallsRemaining;
  for (const p of state.players) {
    if (p.index === perspective) continue;
    const d = getPlayerShortestDistance(state, p.index);
    if (d < bestOppDist) bestOppDist = d;
    oppWallsAvg += p.wallsRemaining === UNLIMITED_WALLS ? 10 : p.wallsRemaining;
    oppCount += 1;
  }
  if (oppCount > 0) oppWallsAvg /= oppCount;

  const pathScore = (bestOppDist - myDist) * 14;
  const wallScore = (myWalls - oppWallsAvg) * 2.2;
  const centerBonus = (4 - Math.abs(myPlayer.position.col - 4)) * 0.25;
  const progressBonus = (8 - myDist) * 0.6;
  const tempoBonus = state.currentTurn === perspective ? 1.5 : -1.5;

  return pathScore + wallScore + centerBonus + progressBonus + tempoBonus;
}

function getCandidateWalls(state: GameState, player: PlayerIndex): WallPlacement[] {
  const me = state.players[player];
  if (!me || !hasWallsAvailable(me.wallsRemaining)) return [];

  // Target the opponent closest to victory
  let leadOpp = state.players.find((p) => p.index !== player);
  let leadDist = Number.POSITIVE_INFINITY;
  for (const p of state.players) {
    if (p.index === player) continue;
    const d = getPlayerShortestDistance(state, p.index);
    if (d < leadDist) {
      leadDist = d;
      leadOpp = p;
    }
  }
  if (!leadOpp) return [];

  const oppPath = findShortestPath(
    state.walls,
    leadOpp.position,
    leadOpp.goalTarget ?? { type: 'row', row: leadOpp.goalRow }
  );

  const seen = new Set<string>();
  const candidates: WallPlacement[] = [];

  const tryAdd = (row: number, col: number, orientation: 'H' | 'V') => {
    if (row < 0 || row >= WALL_GRID_SIZE || col < 0 || col >= WALL_GRID_SIZE) return;
    const key = `${row},${col},${orientation}`;
    if (seen.has(key)) return;
    seen.add(key);

    const wall: WallPlacement = { row, col, orientation };
    if (validateWallPlacement(state, wall, player).valid) {
      candidates.push(wall);
    }
  };

  if (oppPath && oppPath.length > 1) {
    const maxSegments = Math.min(oppPath.length - 1, 7);
    for (let i = 0; i < maxSegments; i++) {
      const a = oppPath[i];
      const b = oppPath[i + 1];
      if (a.row !== b.row) {
        const minR = Math.min(a.row, b.row);
        tryAdd(minR, a.col, 'H');
        tryAdd(minR, a.col - 1, 'H');
      } else {
        const minC = Math.min(a.col, b.col);
        tryAdd(a.row, minC, 'V');
        tryAdd(a.row - 1, minC, 'V');
      }
    }
  }

  const op = leadOpp.position;
  for (let dr = -1; dr <= 0; dr++) {
    for (let dc = -1; dc <= 0; dc++) {
      tryAdd(op.row + dr, op.col + dc, 'H');
      tryAdd(op.row + dr, op.col + dc, 'V');
    }
  }

  return candidates;
}

function getCandidateActions(
  state: GameState,
  player: PlayerIndex,
  includeWalls: boolean
): GameAction[] {
  const moves: GameAction[] = getLegalMoves(state, player).map((to) => ({
    type: 'move',
    to,
  }));

  if (!includeWalls || !state.players[player] || !hasWallsAvailable(state.players[player].wallsRemaining)) {
    return moves;
  }

  const walls: GameAction[] = getCandidateWalls(state, player).map((wall) => ({
    type: 'wall',
    wall,
  }));

  return [...moves, ...walls];
}

function minimax(
  state: GameState,
  depth: number,
  alpha: number,
  beta: number,
  perspective: PlayerIndex
): number {
  if (depth === 0 || state.winner !== null) {
    return evaluateState(state, perspective);
  }

  const maximizing = state.currentTurn === perspective;
  const actions = getCandidateActions(state, state.currentTurn, depth >= 2);

  if (maximizing) {
    let best = -Infinity;
    for (const action of actions) {
      const res = applyAction(state, state.currentTurn, action);
      if (!res.ok) continue;
      const val = minimax(res.state, depth - 1, alpha, beta, perspective);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const action of actions) {
      const res = applyAction(state, state.currentTurn, action);
      if (!res.ok) continue;
      const val = minimax(res.state, depth - 1, alpha, beta, perspective);
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (beta <= alpha) break;
    }
    return best;
  }
}

export function chooseBotAction(
  state: GameState,
  difficulty: BotDifficulty = 'tactical'
): GameAction | null {
  if (state.winner !== null) return null;

  const player = state.currentTurn;
  const me = state.players[player];
  if (!me) return null;
  const legalMoves = getLegalMoves(state, player);

  // Always take an immediate winning step!
  const target = me.goalTarget ?? { type: 'row', row: me.goalRow };
  for (const to of legalMoves) {
    if (isAtGoal(to, target)) {
      return { type: 'move', to };
    }
  }

  const myDist = getPlayerShortestDistance(state, player);
  let oppDist = Number.POSITIVE_INFINITY;
  for (const p of state.players) {
    if (p.index === player) continue;
    oppDist = Math.min(oppDist, getPlayerShortestDistance(state, p.index));
  }

  if (difficulty === 'casual') {
    const shouldConsiderWall =
      hasWallsAvailable(me.wallsRemaining) &&
      (oppDist <= 3 || (state.history.length >= 4 && Math.random() < 0.25));

    const actions = getCandidateActions(state, player, shouldConsiderWall);
    const scored = actions
      .map((action) => {
        const res = applyAction(state, player, action);
        if (!res.ok) return null;
        const noise = (Math.random() - 0.5) * 9;
        return { action, score: evaluateState(res.state, player) + noise };
      })
      .filter((x): x is { action: GameAction; score: number } => x !== null)
      .sort((a, b) => b.score - a.score);

    return scored[0]?.action ?? (legalMoves[0] ? { type: 'move', to: legalMoves[0] } : null);
  }

  const useWalls =
    hasWallsAvailable(me.wallsRemaining) && (state.history.length >= 2 || oppDist <= myDist);

  const actions = getCandidateActions(state, player, useWalls);
  const searchDepth = difficulty === 'master' ? 1 : 0;

  let bestAction: GameAction | null = null;
  let bestScore = -Infinity;

  for (const action of actions) {
    const res = applyAction(state, player, action);
    if (!res.ok) continue;

    let score =
      searchDepth > 0
        ? minimax(res.state, searchDepth, -Infinity, Infinity, player)
        : evaluateState(res.state, player);

    score += (Math.random() - 0.5) * (difficulty === 'master' ? 0.35 : 1.2);

    if (score > bestScore) {
      bestScore = score;
      bestAction = action;
    }
  }

  return bestAction ?? (legalMoves[0] ? { type: 'move', to: legalMoves[0] } : null);
}
