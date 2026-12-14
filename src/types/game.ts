export type RoomStatus = "lobby" | "playing" | "finished";

export type PlayerRole = "civilian" | "spy" | "white_hat";

export type WinnerFaction = "civilian" | "hidden" | "white_hat";

export type WordSource = "preset" | "custom";

export type WordDifficulty = "easy" | "medium" | "hard";

export interface WordCategory {
  id: string;
  label: string;
  description: string;
  difficulty: WordDifficulty;
  tags: string[];
}

export interface WordPair {
  id: string;
  categoryId: string;
  category: string;
  difficulty: WordDifficulty;
  wordA: string;
  wordB: string;
  note?: string;
}

export interface RoomSettings {
  spyCount: number;
  whiteHatCount: number;
  randomizeWordAB: boolean;
  wordSource: WordSource;
  /** Empty array = all difficulties */
  selectedDifficulties: WordDifficulty[];
  /** Empty array = all categories matching selectedDifficulties */
  selectedCategoryIds: string[];
  customWordA: string;
  customWordB: string;
}

export interface ServerPlayer {
  id: string;
  name: string;
  avatarColor: string;
  isHost: boolean;
  isOnline: boolean;
  joinedAt: number;
  lastSeenAt: number;
  role?: PlayerRole;
  word?: string;
  isEliminated: boolean;
  eliminatedRound?: number;
}

export interface RoundResolution {
  round: number;
  eliminatedPlayerId: string | null;
  eliminatedPlayerName: string | null;
  eliminatedWasWhiteHat: boolean;
  isTie: boolean;
  votes: Record<string, string>;
  tally: Record<string, number>;
}

export interface PendingWhiteHatGuess {
  playerId: string;
  playerName: string;
  avatarColor: string;
  round: number;
}

export interface WhiteHatGuessOutcome {
  playerId: string;
  playerName: string;
  guess: string;
  correct: boolean;
  skipped?: boolean;
  round: number;
}

export interface ServerPendingRejoin {
  requestId: string;
  publicId: string;
  targetPlayerId: string;
  targetPlayerName: string;
  avatarColor: string;
  status: "pending" | "approved" | "rejected";
  requestedAt: number;
}

export interface ClientPendingRejoin {
  publicId: string;
  targetPlayerId: string;
  targetPlayerName: string;
  avatarColor: string;
  requestedAt: number;
}

export interface WordChangeInfo {
  revision: number;
  changedAt: number;
  keptRoles: boolean;
}

export interface GameResult {
  winner: WinnerFaction;
  winnerPlayerIds?: string[];
  reason: string;
  civilianWord: string;
  spyWord: string;
  wordPairId?: string;
  categoryLabel?: string;
  swappedAB: boolean;
  whiteHatGuess?: WhiteHatGuessOutcome;
  spies: Array<{ id: string; name: string; avatarColor: string }>;
  whiteHats: Array<{ id: string; name: string; avatarColor: string }>;
  civilians: Array<{ id: string; name: string; avatarColor: string }>;
}

export interface ServerRoom {
  code: string;
  status: RoomStatus;
  createdAt: number;
  updatedAt: number;
  settings: RoomSettings;
  players: ServerPlayer[];
  round: number;
  gameNumber: number;
  turnOrder: string[];
  votes: Record<string, string>;
  pendingWhiteHatGuess: PendingWhiteHatGuess | null;
  lastWhiteHatGuess: WhiteHatGuessOutcome | null;
  lastRoundResult: RoundResolution | null;
  roundHistory: RoundResolution[];
  usedWordPairIds: string[];
  currentWordPairId?: string;
  currentCategoryLabel?: string;
  currentCivilianWord?: string;
  currentSpyWord?: string;
  currentSwappedAB?: boolean;
  result: GameResult | null;
  pendingRejoins: ServerPendingRejoin[];
  wordRevision: number;
  lastWordChange: WordChangeInfo | null;
}

export interface ClientPlayer {
  id: string;
  name: string;
  avatarColor: string;
  isHost: boolean;
  isOnline: boolean;
  isEliminated: boolean;
  eliminatedRound?: number;
  /** Only populated once the game status is "finished" */
  role?: PlayerRole;
}

export interface ClientViewerState {
  id: string;
  name: string;
  isHost: boolean;
  isEliminated: boolean;
  /** True only if the viewer is Mũ Trắng (never leaked to others while playing) */
  isWhiteHat: boolean;
  word?: string;
  hasVoted: boolean;
  votedFor?: string;
}

export interface ClientRoomState {
  code: string;
  status: RoomStatus;
  settings: RoomSettings;
  players: ClientPlayer[];
  me: ClientViewerState | null;
  round: number;
  gameNumber: number;
  turnOrder: string[];
  votedPlayerIds: string[];
  voteTally: Record<string, number>;
  pendingWhiteHatGuess: PendingWhiteHatGuess | null;
  lastWhiteHatGuess: WhiteHatGuessOutcome | null;
  lastRoundResult: RoundResolution | null;
  roundHistory: RoundResolution[];
  usedWordPairIds: string[];
  remainingPresetPairs: number;
  totalFilteredPresetPairs: number;
  totalPresetPairs: number;
  result: GameResult | null;
  pendingRejoins: ClientPendingRejoin[];
  wordRevision: number;
  lastWordChange: WordChangeInfo | null;
}
