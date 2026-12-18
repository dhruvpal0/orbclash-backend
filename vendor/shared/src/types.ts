export const BOARD_SIZE = 9;
export const WALL_GRID_SIZE = BOARD_SIZE - 1; // 8x8 interior wall intersections
export const DEFAULT_WALLS_PER_PLAYER = 10;
export const UNLIMITED_WALLS = -1;

export type PlayerIndex = 0 | 1 | 2 | 3;

export type GameModeId = 'classic_1v1' | 'center_rush' | 'race_mode';

export interface Position {
  row: number; // 0 (top baseline, rank 9) .. 8 (bottom baseline, rank 1)
  col: number; // 0 (left, file 'a') .. 8 (right, file 'i')
}

export type GoalTarget =
  | { type: 'row'; row: number }
  | { type: 'cell'; pos: Position };

export type WallOrientation = 'H' | 'V';

export interface WallPlacement {
  row: number; // 0..7
  col: number; // 0..7
  orientation: WallOrientation;
}

export interface Wall extends WallPlacement {
  placedBy: PlayerIndex;
}

export interface PlayerState {
  index: PlayerIndex;
  position: Position;
  goalRow: number; // kept for classic compatibility (-1 if cell target)
  goalTarget: GoalTarget;
  wallsRemaining: number;
  finished?: boolean;
}

export type GameAction =
  | { type: 'move'; to: Position }
  | { type: 'wall'; wall: WallPlacement };

export interface MoveHistoryEntry {
  ply: number;
  player: PlayerIndex;
  action: GameAction;
  notation: string;
  timestamp: number;
}

export type WinReason = 'goal_reached' | 'timeout' | 'resign' | 'disconnect';

export interface GameState {
  boardSize: number;
  gameMode: GameModeId;
  playerCount: number;
  players: PlayerState[];
  walls: Wall[];
  currentTurn: PlayerIndex;
  winner: PlayerIndex | null;
  winReason: WinReason | null;
  history: MoveHistoryEntry[];
  wallsPerPlayer: number;
}

export type ValidationErrorCode =
  | 'GAME_OVER'
  | 'NOT_YOUR_TURN'
  | 'OUT_OF_BOUNDS'
  | 'ILLEGAL_MOVE'
  | 'NO_WALLS_LEFT'
  | 'WALL_OVERLAP'
  | 'WALL_CROSSING'
  | 'BLOCKS_ALL_PATHS';

export type ValidationResult =
  | { valid: true }
  | { valid: false; code: ValidationErrorCode; reason: string };

export type ApplyActionResult =
  | { ok: true; state: GameState; entry: MoveHistoryEntry }
  | { ok: false; code: ValidationErrorCode; reason: string };

export type TimeControlId =
  | 'bullet_1_0'
  | 'bullet_1_1'
  | 'bullet_2_0'
  | 'blitz_3_0'
  | 'blitz_3_2'
  | 'blitz_5_0'
  | 'rapid_10_0'
  | 'untimed';

export interface TimeControl {
  id: TimeControlId;
  label: string;
  shortLabel: string;
  initialMs: number;
  incrementMs: number;
}

export const TIME_CONTROLS: Record<TimeControlId, TimeControl> = {
  bullet_1_0: {
    id: 'bullet_1_0',
    label: '1 min',
    shortLabel: '1+0',
    initialMs: 1 * 60 * 1000,
    incrementMs: 0,
  },
  bullet_1_1: {
    id: 'bullet_1_1',
    label: '1 + 1',
    shortLabel: '1+1',
    initialMs: 1 * 60 * 1000,
    incrementMs: 1 * 1000,
  },
  bullet_2_0: {
    id: 'bullet_2_0',
    label: 'Bullet 2+0',
    shortLabel: '2+0',
    initialMs: 2 * 60 * 1000,
    incrementMs: 0,
  },
  blitz_3_0: {
    id: 'blitz_3_0',
    label: '3 min',
    shortLabel: '3+0',
    initialMs: 3 * 60 * 1000,
    incrementMs: 0,
  },
  blitz_3_2: {
    id: 'blitz_3_2',
    label: 'Blitz 3+2',
    shortLabel: '3+2',
    initialMs: 3 * 60 * 1000,
    incrementMs: 2 * 1000,
  },
  blitz_5_0: {
    id: 'blitz_5_0',
    label: '5 min',
    shortLabel: '5+0',
    initialMs: 5 * 60 * 1000,
    incrementMs: 0,
  },
  rapid_10_0: {
    id: 'rapid_10_0',
    label: '10 min',
    shortLabel: '10+0',
    initialMs: 10 * 60 * 1000,
    incrementMs: 0,
  },
  untimed: {
    id: 'untimed',
    label: 'No Timer',
    shortLabel: '∞',
    initialMs: 0,
    incrementMs: 0,
  },
};

export type RoomStatus = 'waiting' | 'playing' | 'finished';

export interface RoomPlayerInfo {
  index: PlayerIndex;
  id: string;
  username: string;
  rating: number;
  connected: boolean;
  timeRemainingMs: number;
  isGuest: boolean;
  isAiAgent?: boolean;
  isPremium?: boolean;
  countryCode?: string | null;
  equippedOrb?: string;
}

export interface RoomSnapshot {
  code: string;
  name?: string;
  isPublic: boolean;
  mode: 'quickmatch' | 'private' | 'public';
  gameMode: GameModeId;
  maxPlayers: number;
  status: RoomStatus;
  timeControl: TimeControl;
  wallsPerPlayer: number;
  players: Array<RoomPlayerInfo | null>;
  game: GameState;
  rematchOfferedBy: PlayerIndex | null;
  ratingDelta: number[] | null;
  lastTickAt: number;
  createdAt: number;
}

export interface PublicRoomListing {
  code: string;
  name: string;
  hostName: string;
  hostRating: number;
  gameMode: GameModeId;
  timeControlLabel: string;
  timeControlShort: string;
  wallsPerPlayer: number; // -1 = Unlimited
  playerCount: number;
  maxPlayers: number;
  isRanked: boolean;
  createdAt: number;
}

export type BotDifficulty = 'casual' | 'tactical' | 'master';
export type BotTier = 'beginner' | 'intermediate' | 'master';

export interface BotProfile {
  id: string;
  name: string;
  title: string;
  quote: string;
  elo: number;
  tier: BotTier;
  difficulty: BotDifficulty;
  avatarEmoji: string;
  avatarColor: string;
  isPremium: boolean;
  isLockedByDefault: boolean;
  sortOrder: number;
  enabled: boolean;
}

export interface AiAgentProfile {
  id: string;
  username: string;
  rating: number;
  countryCode: string;
  difficulty: BotDifficulty;
  equippedOrb: string;
}

export type ThemeCategory = 'light' | 'dark' | 'wood' | 'coffee' | 'gradient';

export interface BoardThemeSpec {
  id: string;
  name: string;
  subtitle: string;
  category: ThemeCategory;
  isFree: boolean;
  requiredElo: number; // 0 if free
  isPremiumOnly: boolean;
  priceCoins: number;
  animated: boolean;
  frameBg: string;
  frameGradientTo?: string;
  cellBg: string;
  cellAltBg?: string;
  cellStroke: string;
  topGoalBg: string;
  bottomGoalBg: string;
  kingBoxBg: string;
  kingBoxBorder: string;
  wallColor: string;
  accentGlow?: string;
}

export interface CardThemeSpec {
  id: string;
  name: string;
  subtitle: string;
  category: ThemeCategory;
  isFree: boolean;
  requiredElo: number; // 0 if free
  isPremiumOnly: boolean;
  priceCoins: number;
  animated: boolean;
  lightCardBg: string;
  lightBorder: string;
  lightBottomBorder: string;
  lightBg?: string;
  lightPillBg?: string;
  lightTabBg?: string;
  darkCardBg: string;
  darkBorder: string;
  darkBottomBorder: string;
  darkBg?: string;
  darkPillBg?: string;
  darkTabBg?: string;
  primaryBtn?: string;
  primaryBtnDark?: string;
  accentColor: string;
  badgeBg: string;
  badgeText: string;
}

export type ShopCategory = 'orbs' | 'walls' | 'boards' | 'cards' | 'avatars' | 'frames' | 'saves';

export interface ShopItem {
  id: string;
  sku: string;
  name: string;
  category: ShopCategory;
  subGroup: string;
  priceCoins: number;
  isPremiumOnly: boolean;
  previewColor: string;
  previewSecondary?: string;
  previewEmoji?: string;
  countryCode?: string;
  enabled: boolean;
  sortOrder: number;
}

export interface DailyPuzzle {
  id: string;
  title: string;
  description: string;
  difficulty: 'easy' | 'medium' | 'hard';
  rewardCoins: number;
  activeDate: string;
  enabled: boolean;
  initialState: GameState;
  hint: string;
  solutionNotations: string[]; // accepted winning/best move notations for step 1
}

export type MoveGrade =
  | 'best'
  | 'excellent'
  | 'good'
  | 'forced'
  | 'inaccuracy'
  | 'mistake'
  | 'blunder';

export interface AnalyzedMove {
  ply: number;
  player: PlayerIndex;
  notation: string;
  actionType: 'move' | 'wall';
  evalBefore: number; // P0 win probability 0..1
  evalAfter: number; // P0 win probability 0..1
  equityLoss: number; // 0..1 from mover's perspective
  grade: MoveGrade;
  bestAlternativeNotation?: string;
}

export interface MatchAnalysisReport {
  moves: AnalyzedMove[];
  accuracy: [number, number];
  counts: [Record<MoveGrade, number>, Record<MoveGrade, number>];
}

export interface AppConfig {
  appName: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  announcementBanner: string;
  announcementActive: boolean;
  enabledModes: {
    classic_1v1: boolean;
    center_rush: boolean;
    race_mode: boolean;
    daily_puzzles: boolean;
    pass_and_play: boolean;
    bots: boolean;
  };
  economy: {
    startingCoins: number;
    startingFlameSaves: number;
    winRewardCoins: number;
    lossRewardCoins: number;
    puzzleRewardCoins: number;
    premiumMonthlyPriceInr: number;
    premiumYearlyPriceInr: number;
    premiumMonthlyOrbsGrant: number;
    premiumMonthlyFlameSaves: number;
  };
  rules: {
    defaultWalls: number;
    defaultTimeControl: TimeControlId;
    allowEmojiReactions: boolean;
    maxPublicRooms: number;
    aiAgentsEnabled?: boolean;
    aiFallbackDelayMs?: number;
    aiAgentCount?: number;
  };
  leaderboard: {
    weeklyPrizePoolOrbs: number;
    monthlyPrizePoolOrbs: number;
    seasonName: string;
    seasonEndsAt: string;
  };
  updatedAt: string;
}

export const QUICK_EMOJIS = ['👋', '👏', '🔥', '🧠', '😅', '🤝'] as const;
export type QuickEmoji = (typeof QUICK_EMOJIS)[number];

export type LeaderboardPeriod = 'weekly' | 'monthly' | 'alltime';

export interface PlayerIdentityPayload {
  username: string;
  token?: string | null;
}

export interface CreateRoomPayload {
  identity: PlayerIdentityPayload;
  timeControlId: TimeControlId;
  wallsPerPlayer?: number;
  gameMode?: GameModeId;
  maxPlayers?: number;
  isPublic?: boolean;
  roomName?: string;
}

export interface JoinRoomPayload {
  code: string;
  identity: PlayerIdentityPayload;
  sessionToken?: string | null;
}

export interface QuickMatchPayload {
  identity: PlayerIdentityPayload;
  timeControlId: TimeControlId;
  gameMode?: GameModeId;
  maxPlayers?: number;
  wallsPerPlayer?: number;
}

export interface RoomJoinedAck {
  ok: true;
  room: RoomSnapshot;
  playerIndex: PlayerIndex;
  sessionToken: string;
}

export interface ErrorAck {
  ok: false;
  error: string;
  code?: string;
}

export type RoomActionAck = RoomJoinedAck | ErrorAck;

export interface SimpleAck {
  ok: boolean;
  error?: string;
  code?: string;
}

export interface ClientToServerEvents {
  'room:create': (payload: CreateRoomPayload, cb: (res: RoomActionAck) => void) => void;
  'room:join': (payload: JoinRoomPayload, cb: (res: RoomActionAck) => void) => void;
  'room:leave': (payload: { code: string }, cb?: (res: SimpleAck) => void) => void;
  'matchmaking:join': (
    payload: QuickMatchPayload,
    cb: (res: SimpleAck & { queueSize?: number }) => void
  ) => void;
  'matchmaking:cancel': (cb?: (res: SimpleAck) => void) => void;
  'game:action': (
    payload: { code: string; action: GameAction },
    cb: (res: SimpleAck) => void
  ) => void;
  'game:emoji': (payload: { code: string; emoji: string }, cb?: (res: SimpleAck) => void) => void;
  'game:resign': (payload: { code: string }, cb?: (res: SimpleAck) => void) => void;
  'game:rematch_offer': (payload: { code: string }, cb?: (res: SimpleAck) => void) => void;
  'game:rematch_accept': (payload: { code: string }, cb?: (res: SimpleAck) => void) => void;
}

export interface ServerToClientEvents {
  'room:state': (room: RoomSnapshot) => void;
  'matchmaking:matched': (payload: {
    room: RoomSnapshot;
    playerIndex: PlayerIndex;
    sessionToken: string;
  }) => void;
  'matchmaking:status': (payload: {
    queued: boolean;
    queueSize: number;
    neededPlayers?: number;
    timeControlId?: TimeControlId;
    gameMode?: GameModeId;
  }) => void;
  'game:emoji': (payload: {
    code: string;
    playerIndex: PlayerIndex;
    username: string;
    emoji: string;
    timestamp: number;
  }) => void;
  'room:notice': (payload: { message: string; tone?: 'info' | 'warn' | 'success' }) => void;
  'room:force_closed': (payload: { code: string; reason: string }) => void;
  'rooms:public_updated': (rooms: PublicRoomListing[]) => void;
  'system:announcement': (payload: { message: string; active: boolean }) => void;
  'system:config_updated': (config: AppConfig) => void;
  'stats:online': (payload: { onlinePlayers: number; activeRooms: number }) => void;
}
