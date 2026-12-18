import {
  ApplyActionResult,
  BOARD_SIZE,
  DEFAULT_WALLS_PER_PLAYER,
  GameAction,
  GameModeId,
  GameState,
  GoalTarget,
  MoveHistoryEntry,
  PlayerIndex,
  PlayerState,
  Position,
  UNLIMITED_WALLS,
  ValidationResult,
  WALL_GRID_SIZE,
  Wall,
  WallPlacement,
} from './types.js';

const FILES = 'abcdefghi';
const CENTER_CELL: Position = { row: 4, col: 4 };

export function isInBounds(pos: Position): boolean {
  return pos.row >= 0 && pos.row < BOARD_SIZE && pos.col >= 0 && pos.col < BOARD_SIZE;
}

export function isWallInBounds(wall: WallPlacement): boolean {
  return (
    Number.isInteger(wall.row) &&
    Number.isInteger(wall.col) &&
    wall.row >= 0 &&
    wall.row < WALL_GRID_SIZE &&
    wall.col >= 0 &&
    wall.col < WALL_GRID_SIZE &&
    (wall.orientation === 'H' || wall.orientation === 'V')
  );
}

export function positionsEqual(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}

export function isAtGoal(pos: Position, target: GoalTarget): boolean {
  if (target.type === 'row') return pos.row === target.row;
  return pos.row === target.pos.row && pos.col === target.pos.col;
}

export function positionToCoord(pos: Position): string {
  const file = FILES[pos.col] ?? '?';
  const rank = BOARD_SIZE - pos.row;
  return `${file}${rank}`;
}

export function formatNotation(action: GameAction): string {
  if (action.type === 'move') {
    return positionToCoord(action.to);
  }
  const file = FILES[action.wall.col] ?? '?';
  const rank = BOARD_SIZE - action.wall.row - 1;
  return `${file}${rank}${action.wall.orientation.toLowerCase()}`;
}

export function parseNotation(notation: string): GameAction | null {
  const s = notation.trim().toLowerCase();
  if (/^[a-i][1-9]$/.test(s)) {
    const col = FILES.indexOf(s[0]);
    const rank = Number(s[1]);
    return { type: 'move', to: { row: BOARD_SIZE - rank, col } };
  }
  if (/^[a-h][1-8][hv]$/.test(s)) {
    const col = FILES.indexOf(s[0]);
    const rank = Number(s[1]);
    const orientation = s[2] === 'h' ? 'H' : 'V';
    return { type: 'wall', wall: { row: BOARD_SIZE - rank - 1, col, orientation } };
  }
  return null;
}

export function createInitialGameState(
  wallsPerPlayer: number = DEFAULT_WALLS_PER_PLAYER,
  gameMode: GameModeId = 'classic_1v1',
  playerCount: number = 2
): GameState {
  const count = gameMode === 'classic_1v1' ? 2 : Math.max(2, Math.min(4, Math.floor(playerCount)));
  const clampedWalls =
    wallsPerPlayer === UNLIMITED_WALLS
      ? UNLIMITED_WALLS
      : Math.max(1, Math.min(25, Math.floor(wallsPerPlayer)));

  let players: PlayerState[] = [];

  if (gameMode === 'center_rush') {
    const starts: Position[] = [
      { row: 8, col: 4 },
      { row: 0, col: 4 },
      { row: 4, col: 0 },
      { row: 4, col: 8 },
    ];
    players = Array.from({ length: count }).map((_, i) => ({
      index: i as PlayerIndex,
      position: { ...starts[i] },
      goalRow: -1,
      goalTarget: { type: 'cell', pos: { ...CENTER_CELL } },
      wallsRemaining: clampedWalls,
    }));
  } else if (gameMode === 'race_mode') {
    const startColsByCount: Record<number, number[]> = {
      2: [2, 6],
      3: [1, 4, 7],
      4: [1, 3, 5, 7],
    };
    const cols = startColsByCount[count] ?? [2, 6];
    players = cols.map((col, i) => ({
      index: i as PlayerIndex,
      position: { row: BOARD_SIZE - 1, col },
      goalRow: 0,
      goalTarget: { type: 'row', row: 0 },
      wallsRemaining: clampedWalls,
    }));
  } else {
    players = [
      {
        index: 0,
        position: { row: BOARD_SIZE - 1, col: 4 },
        goalRow: 0,
        goalTarget: { type: 'row', row: 0 },
        wallsRemaining: clampedWalls,
      },
      {
        index: 1,
        position: { row: 0, col: 4 },
        goalRow: BOARD_SIZE - 1,
        goalTarget: { type: 'row', row: BOARD_SIZE - 1 },
        wallsRemaining: clampedWalls,
      },
    ];
  }

  return {
    boardSize: BOARD_SIZE,
    gameMode,
    playerCount: players.length,
    players,
    walls: [],
    currentTurn: 0,
    winner: null,
    winReason: null,
    history: [],
    wallsPerPlayer: clampedWalls,
  };
}

export function isEdgeBlocked(
  walls: readonly WallPlacement[],
  from: Position,
  to: Position
): boolean {
  const dr = to.row - from.row;
  const dc = to.col - from.col;

  if (Math.abs(dr) + Math.abs(dc) !== 1) return true;

  if (dr !== 0) {
    const minRow = Math.min(from.row, to.row);
    const col = from.col;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (w.orientation === 'H' && w.row === minRow && (w.col === col || w.col === col - 1)) {
        return true;
      }
    }
    return false;
  }

  const minCol = Math.min(from.col, to.col);
  const row = from.row;
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (w.orientation === 'V' && w.col === minCol && (w.row === row || w.row === row - 1)) {
      return true;
    }
  }
  return false;
}

const ORTHOGONAL_DIRS: readonly Position[] = [
  { row: -1, col: 0 },
  { row: 1, col: 0 },
  { row: 0, col: -1 },
  { row: 0, col: 1 },
];

export function getLegalMoves(state: GameState, player: PlayerIndex = state.currentTurn): Position[] {
  if (state.winner !== null) return [];

  const me = state.players[player];
  if (!me) return [];

  const occupiedByOthers = (pos: Position) =>
    state.players.some((p) => p.index !== player && !p.finished && positionsEqual(p.position, pos));

  const moves: Position[] = [];
  const seen = new Set<string>();
  const addMove = (pos: Position) => {
    const k = `${pos.row},${pos.col}`;
    if (!seen.has(k)) {
      seen.add(k);
      moves.push(pos);
    }
  };

  for (const dir of ORTHOGONAL_DIRS) {
    const adj: Position = {
      row: me.position.row + dir.row,
      col: me.position.col + dir.col,
    };

    if (!isInBounds(adj)) continue;
    if (isEdgeBlocked(state.walls, me.position, adj)) continue;

    if (!occupiedByOthers(adj)) {
      addMove(adj);
      continue;
    }

    // Face-to-face jump over adjacent orb
    const straightJump: Position = {
      row: adj.row + dir.row,
      col: adj.col + dir.col,
    };

    if (
      isInBounds(straightJump) &&
      !isEdgeBlocked(state.walls, adj, straightJump) &&
      !occupiedByOthers(straightJump)
    ) {
      addMove(straightJump);
    } else {
      // Blocked by wall, board edge, or third orb -> allow perpendicular diagonal jumps
      const perpDirs: Position[] =
        dir.row !== 0
          ? [
              { row: 0, col: -1 },
              { row: 0, col: 1 },
            ]
          : [
              { row: -1, col: 0 },
              { row: 1, col: 0 },
            ];

      for (const pDir of perpDirs) {
        const diag: Position = {
          row: adj.row + pDir.row,
          col: adj.col + pDir.col,
        };
        if (isInBounds(diag) && !isEdgeBlocked(state.walls, adj, diag) && !occupiedByOthers(diag)) {
          addMove(diag);
        }
      }
    }
  }

  return moves;
}

function normalizeTarget(goal: number | GoalTarget): GoalTarget {
  return typeof goal === 'number' ? { type: 'row', row: goal } : goal;
}

export function findShortestPath(
  walls: readonly WallPlacement[],
  start: Position,
  goal: number | GoalTarget
): Position[] | null {
  const target = normalizeTarget(goal);
  if (isAtGoal(start, target)) return [start];

  const totalCells = BOARD_SIZE * BOARD_SIZE;
  const visited = new Uint8Array(totalCells);
  const parent = new Int16Array(totalCells).fill(-1);
  const queue = new Int16Array(totalCells);

  let head = 0;
  let tail = 0;

  const startIdx = start.row * BOARD_SIZE + start.col;
  visited[startIdx] = 1;
  queue[tail++] = startIdx;

  while (head < tail) {
    const currIdx = queue[head++];
    const r = Math.floor(currIdx / BOARD_SIZE);
    const c = currIdx % BOARD_SIZE;
    const currPos = { row: r, col: c };

    if (isAtGoal(currPos, target)) {
      const path: Position[] = [];
      let cur = currIdx;
      while (cur !== -1) {
        path.push({ row: Math.floor(cur / BOARD_SIZE), col: cur % BOARD_SIZE });
        cur = parent[cur];
      }
      path.reverse();
      return path;
    }

    for (let d = 0; d < 4; d++) {
      const nr = r + ORTHOGONAL_DIRS[d].row;
      const nc = c + ORTHOGONAL_DIRS[d].col;
      if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) continue;
      const nextIdx = nr * BOARD_SIZE + nc;
      if (visited[nextIdx]) continue;
      if (isEdgeBlocked(walls, currPos, { row: nr, col: nc })) continue;

      visited[nextIdx] = 1;
      parent[nextIdx] = currIdx;
      queue[tail++] = nextIdx;
    }
  }

  return null;
}

export function getShortestPathLength(
  walls: readonly WallPlacement[],
  start: Position,
  goal: number | GoalTarget
): number {
  const target = normalizeTarget(goal);
  if (isAtGoal(start, target)) return 0;

  const totalCells = BOARD_SIZE * BOARD_SIZE;
  const dist = new Int16Array(totalCells).fill(-1);
  const queue = new Int16Array(totalCells);

  let head = 0;
  let tail = 0;

  const startIdx = start.row * BOARD_SIZE + start.col;
  dist[startIdx] = 0;
  queue[tail++] = startIdx;

  while (head < tail) {
    const currIdx = queue[head++];
    const currDist = dist[currIdx];
    const r = Math.floor(currIdx / BOARD_SIZE);
    const c = currIdx % BOARD_SIZE;
    const currPos = { row: r, col: c };

    for (let d = 0; d < 4; d++) {
      const nr = r + ORTHOGONAL_DIRS[d].row;
      const nc = c + ORTHOGONAL_DIRS[d].col;
      if (nr < 0 || nr >= BOARD_SIZE || nc < 0 || nc >= BOARD_SIZE) continue;
      const nextIdx = nr * BOARD_SIZE + nc;
      if (dist[nextIdx] !== -1) continue;
      const nextPos = { row: nr, col: nc };
      if (isEdgeBlocked(walls, currPos, nextPos)) continue;

      if (isAtGoal(nextPos, target)) {
        return currDist + 1;
      }

      dist[nextIdx] = currDist + 1;
      queue[tail++] = nextIdx;
    }
  }

  return Number.POSITIVE_INFINITY;
}

export function getPlayerShortestPath(state: GameState, player: PlayerIndex): Position[] | null {
  const p = state.players[player];
  if (!p) return null;
  return findShortestPath(state.walls, p.position, p.goalTarget ?? { type: 'row', row: p.goalRow });
}

export function getPlayerShortestDistance(state: GameState, player: PlayerIndex): number {
  const p = state.players[player];
  if (!p) return Number.POSITIVE_INFINITY;
  return getShortestPathLength(
    state.walls,
    p.position,
    p.goalTarget ?? { type: 'row', row: p.goalRow }
  );
}

/**
 * Checks wall geometry:
 * - Bounds within 8x8 interior intersections
 * - No exact duplicate (r, c, same orientation)
 * - No center-post crossing (r, c, opposite orientation)
 *   NOTE: A vertical wall at (r, c) BETWEEN two end-to-end horizontal walls (r, c-1, H) and (r, c+1, H)
 *   is VALID (DuoOrb "+" junction crossing)!
 * - No partial half-overlap along same line
 */
export function checkWallGeometry(
  walls: readonly WallPlacement[],
  candidate: WallPlacement
): ValidationResult {
  if (!isWallInBounds(candidate)) {
    return {
      valid: false,
      code: 'OUT_OF_BOUNDS',
      reason: 'Wall must be placed within the 8×8 interior groove grid.',
    };
  }

  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (w.row === candidate.row && w.col === candidate.col) {
      if (w.orientation === candidate.orientation) {
        return {
          valid: false,
          code: 'WALL_OVERLAP',
          reason: 'A wall already occupies that slot.',
        };
      }
      return {
        valid: false,
        code: 'WALL_CROSSING',
        reason: 'Walls cannot slice through the center of another wall.',
      };
    }

    if (
      candidate.orientation === 'H' &&
      w.orientation === 'H' &&
      w.row === candidate.row &&
      Math.abs(w.col - candidate.col) === 1
    ) {
      return {
        valid: false,
        code: 'WALL_OVERLAP',
        reason: 'Horizontal wall overlaps an adjacent horizontal wall.',
      };
    }

    if (
      candidate.orientation === 'V' &&
      w.orientation === 'V' &&
      w.col === candidate.col &&
      Math.abs(w.row - candidate.row) === 1
    ) {
      return {
        valid: false,
        code: 'WALL_OVERLAP',
        reason: 'Vertical wall overlaps an adjacent vertical wall.',
      };
    }
  }

  return { valid: true };
}

export function validateWallPlacement(
  state: GameState,
  candidate: WallPlacement,
  player: PlayerIndex = state.currentTurn
): ValidationResult {
  if (state.winner !== null) {
    return { valid: false, code: 'GAME_OVER', reason: 'The match has already ended.' };
  }
  if (state.currentTurn !== player) {
    return { valid: false, code: 'NOT_YOUR_TURN', reason: 'It is not your turn.' };
  }
  const p = state.players[player];
  if (!p || (p.wallsRemaining !== UNLIMITED_WALLS && p.wallsRemaining <= 0)) {
    return {
      valid: false,
      code: 'NO_WALLS_LEFT',
      reason: 'You have no walls remaining in your reserve.',
    };
  }

  const geo = checkWallGeometry(state.walls, candidate);
  if (!geo.valid) return geo;

  // Golden Rule: verify EVERY active player retains an open path to their goal
  const nextWalls: WallPlacement[] = [...state.walls, candidate];
  for (const pl of state.players) {
    if (pl.finished) continue;
    const target = pl.goalTarget ?? { type: 'row', row: pl.goalRow };
    const dist = getShortestPathLength(nextWalls, pl.position, target);
    if (!Number.isFinite(dist)) {
      return {
        valid: false,
        code: 'BLOCKS_ALL_PATHS',
        reason: `Golden Rule violation: this wall completely seals off Player ${pl.index + 1}.`,
      };
    }
  }

  return { valid: true };
}

export function validateAction(
  state: GameState,
  player: PlayerIndex,
  action: GameAction
): ValidationResult {
  if (state.winner !== null) {
    return { valid: false, code: 'GAME_OVER', reason: 'The match has already ended.' };
  }
  if (state.currentTurn !== player) {
    return { valid: false, code: 'NOT_YOUR_TURN', reason: 'It is not your turn.' };
  }

  if (action.type === 'move') {
    if (!isInBounds(action.to)) {
      return { valid: false, code: 'OUT_OF_BOUNDS', reason: 'Target square is outside the board.' };
    }
    const legal = getLegalMoves(state, player);
    if (!legal.some((pos) => positionsEqual(pos, action.to))) {
      return {
        valid: false,
        code: 'ILLEGAL_MOVE',
        reason: 'That square is not a legal orb move.',
      };
    }
    return { valid: true };
  }

  return validateWallPlacement(state, action.wall, player);
}

export function applyAction(
  state: GameState,
  player: PlayerIndex,
  action: GameAction,
  timestamp: number = Date.now()
): ApplyActionResult {
  const check = validateAction(state, player, action);
  if (!check.valid) {
    return { ok: false, code: check.code, reason: check.reason };
  }

  const nextPlayers = state.players.map((p) => ({
    ...p,
    position: { ...p.position },
    goalTarget: p.goalTarget ? { ...p.goalTarget } : { type: 'row' as const, row: p.goalRow },
  }));

  let nextWalls: Wall[] = state.walls;
  let winner: PlayerIndex | null = null;
  let winReason: GameState['winReason'] = null;

  if (action.type === 'move') {
    nextPlayers[player].position = { row: action.to.row, col: action.to.col };
    if (isAtGoal(action.to, nextPlayers[player].goalTarget)) {
      winner = player;
      winReason = 'goal_reached';
      nextPlayers[player].finished = true;
    }
  } else {
    if (nextPlayers[player].wallsRemaining !== UNLIMITED_WALLS) {
      nextPlayers[player].wallsRemaining -= 1;
    }
    nextWalls = [
      ...state.walls,
      {
        row: action.wall.row,
        col: action.wall.col,
        orientation: action.wall.orientation,
        placedBy: player,
      },
    ];
  }

  const entry: MoveHistoryEntry = {
    ply: state.history.length + 1,
    player,
    action,
    notation: formatNotation(action),
    timestamp,
  };

  const nextTurn =
    winner !== null ? player : (((player + 1) % nextPlayers.length) as PlayerIndex);

  const nextState: GameState = {
    ...state,
    players: nextPlayers,
    walls: nextWalls,
    currentTurn: nextTurn,
    winner,
    winReason,
    history: [...state.history, entry],
  };

  return { ok: true, state: nextState, entry };
}

export function getAllLegalWalls(
  state: GameState,
  player: PlayerIndex = state.currentTurn
): WallPlacement[] {
  const pl = state.players[player];
  if (
    state.winner !== null ||
    !pl ||
    (pl.wallsRemaining !== UNLIMITED_WALLS && pl.wallsRemaining <= 0)
  ) {
    return [];
  }

  const result: WallPlacement[] = [];
  for (let row = 0; row < WALL_GRID_SIZE; row++) {
    for (let col = 0; col < WALL_GRID_SIZE; col++) {
      for (const orientation of ['H', 'V'] as const) {
        const candidate: WallPlacement = { row, col, orientation };
        if (validateWallPlacement(state, candidate, player).valid) {
          result.push(candidate);
        }
      }
    }
  }
  return result;
}
