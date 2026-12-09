import { PRESET_WORD_PAIRS, WORD_CATEGORIES } from "@/data/wordPairs";
import type {
  GameResult,
  RoomSettings,
  RoundResolution,
  ServerPlayer,
  ServerRoom,
  WhiteHatGuessOutcome,
  WordCategory,
  WordDifficulty,
  WordPair,
} from "@/types/game";

/**
 * Luật chơi chuẩn từ trochoinhom.com/huong-dan/ai-la-gian-diep/
 */
export const GAME_RULES = {
  minPlayers: 3,
  maxPlayers: 20,
  minRoomCodeLength: 4,
  maxRoomCodeLength: 6,
  maxSpiesCap: 7,
  maxWhiteHatsCap: 2,
} as const;

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Giới hạn Gián điệp theo quy mô nhóm:
 * 3–4: 1 | 5–6: 2 | 7–9: 3 | 10–12: 4 | 13–15: 5 | 16–18: 6 | 19–20: 7
 */
export function getMaxSpiesForPlayers(playerCount: number): number {
  if (playerCount <= 4) return 1;
  if (playerCount <= 6) return 2;
  if (playerCount <= 9) return 3;
  if (playerCount <= 12) return 4;
  if (playerCount <= 15) return 5;
  if (playerCount <= 18) return 6;
  return 7;
}

/**
 * Giới hạn Mũ Trắng theo quy mô và số Gián điệp:
 * - Tối đa 0 với 3–5 người, 1 với 6 người, 2 với 7–20 người
 * - Luôn còn ít nhất 2 Dân thường
 * - Tổng Gián điệp + Mũ Trắng <= ceil(số người / 3)
 */
export function getMaxWhiteHats(playerCount: number, spyCount: number): number {
  if (playerCount < 6) return 0;
  const baseCap = playerCount === 6 ? 1 : GAME_RULES.maxWhiteHatsCap;
  const maxByCivilians = playerCount - spyCount - 2;
  const maxByOneThird = Math.ceil(playerCount / 3) - spyCount;
  return Math.max(0, Math.min(baseCap, maxByCivilians, maxByOneThird));
}

export function getMinPlayersForSetup(
  spyCount: number,
  whiteHatCount: number
): number {
  for (let n = GAME_RULES.minPlayers; n <= GAME_RULES.maxPlayers; n++) {
    if (
      spyCount <= getMaxSpiesForPlayers(n) &&
      whiteHatCount <= getMaxWhiteHats(n, spyCount)
    ) {
      return n;
    }
  }
  return GAME_RULES.maxPlayers + 1;
}

export function getCategoriesMatchingDifficulties(
  selectedDifficulties: WordDifficulty[]
): WordCategory[] {
  if (!selectedDifficulties || selectedDifficulties.length === 0) {
    return WORD_CATEGORIES;
  }
  const diffSet = new Set(selectedDifficulties);
  return WORD_CATEGORIES.filter((c) => diffSet.has(c.difficulty));
}

export function getFilteredPresetPairs(settings: RoomSettings): WordPair[] {
  const diffSet = new Set(settings.selectedDifficulties ?? []);
  const catSet = new Set(settings.selectedCategoryIds ?? []);

  return PRESET_WORD_PAIRS.filter((pair) => {
    if (diffSet.size > 0 && !diffSet.has(pair.difficulty)) {
      return false;
    }
    if (catSet.size > 0 && !catSet.has(pair.categoryId)) {
      return false;
    }
    return true;
  });
}

export function getAvailablePresetPairs(
  settings: RoomSettings,
  usedWordPairIds: string[]
): WordPair[] {
  const usedSet = new Set(usedWordPairIds);
  return getFilteredPresetPairs(settings).filter(
    (pair) => !usedSet.has(pair.id)
  );
}

export function validateStartGame(
  players: ServerPlayer[],
  settings: RoomSettings,
  usedWordPairIds: string[]
): string | null {
  if (players.length < GAME_RULES.minPlayers) {
    return `Cần ít nhất ${GAME_RULES.minPlayers} người chơi để bắt đầu.`;
  }
  if (players.length > GAME_RULES.maxPlayers) {
    return `Phòng hỗ trợ tối đa ${GAME_RULES.maxPlayers} người chơi.`;
  }

  const maxSpies = getMaxSpiesForPlayers(players.length);
  if (settings.spyCount < 1 || settings.spyCount > maxSpies) {
    return `Với ${players.length} người chơi, số Gián điệp hợp lệ là từ 1 đến ${maxSpies}.`;
  }

  const maxWhiteHats = getMaxWhiteHats(players.length, settings.spyCount);
  if (settings.whiteHatCount < 0 || settings.whiteHatCount > maxWhiteHats) {
    return maxWhiteHats === 0
      ? `Không thể dùng Mũ Trắng với ${players.length} người chơi và ${settings.spyCount} Gián điệp (cần >= 6 người, tổng vai ẩn <= 1/3 và còn ít nhất 2 Dân thường).`
      : `Với ${players.length} người chơi và ${settings.spyCount} Gián điệp, chỉ có thể chọn tối đa ${maxWhiteHats} Mũ Trắng.`;
  }

  if (settings.wordSource === "custom") {
    const wordA = settings.customWordA.trim();
    const wordB = settings.customWordB.trim();
    if (!wordA || !wordB) {
      return "Vui lòng nhập đầy đủ cả Từ A và Từ B trước khi bắt đầu.";
    }
    if (wordA.toLowerCase() === wordB.toLowerCase()) {
      return "Từ A và Từ B phải khác nhau.";
    }
  } else {
    const filtered = getFilteredPresetPairs(settings);
    if (filtered.length === 0) {
      return "Bộ lọc chủ đề/độ khó hiện tại không có cặp từ nào. Hãy chọn lại chủ đề.";
    }
    const available = getAvailablePresetPairs(settings, usedWordPairIds);
    if (available.length === 0) {
      return "Đã chơi hết cặp từ trong các chủ đề đang chọn. Hãy bấm 'Đặt lại' hoặc chọn thêm chủ đề khác.";
    }
  }

  return null;
}

export interface SelectedWordAssignment {
  civilianWord: string;
  spyWord: string;
  wordPairId?: string;
  categoryLabel?: string;
  swappedAB: boolean;
}

export function selectWordsForMatch(
  settings: RoomSettings,
  usedWordPairIds: string[]
): SelectedWordAssignment {
  let wordA: string;
  let wordB: string;
  let wordPairId: string | undefined;
  let categoryLabel: string | undefined;

  if (settings.wordSource === "custom") {
    wordA = settings.customWordA.trim();
    wordB = settings.customWordB.trim();
  } else {
    const available = getAvailablePresetPairs(settings, usedWordPairIds);
    const chosen = available[Math.floor(Math.random() * available.length)];
    wordA = chosen.wordA;
    wordB = chosen.wordB;
    wordPairId = chosen.id;
    categoryLabel = chosen.category;
  }

  const swappedAB = settings.randomizeWordAB ? Math.random() < 0.5 : false;
  return {
    civilianWord: swappedAB ? wordB : wordA,
    spyWord: swappedAB ? wordA : wordB,
    wordPairId,
    categoryLabel,
    swappedAB,
  };
}

export function assignRolesAndWords(
  players: ServerPlayer[],
  spyCount: number,
  whiteHatCount: number,
  civilianWord: string,
  spyWord: string
): void {
  const shuffledIds = shuffleArray(players.map((p) => p.id));
  const spyIds = new Set(shuffledIds.slice(0, spyCount));
  const whiteHatIds = new Set(
    shuffledIds.slice(spyCount, spyCount + whiteHatCount)
  );

  for (const player of players) {
    if (spyIds.has(player.id)) {
      player.role = "spy";
      player.word = spyWord;
    } else if (whiteHatIds.has(player.id)) {
      player.role = "white_hat";
      player.word = undefined;
    } else {
      player.role = "civilian";
      player.word = civilianWord;
    }
    player.isEliminated = false;
    player.eliminatedRound = undefined;
  }
}

export function buildTurnOrder(players: ServerPlayer[]): string[] {
  const aliveIds = players.filter((p) => !p.isEliminated).map((p) => p.id);
  return shuffleArray(aliveIds);
}

export function tallyVotes(votes: Record<string, string>): Record<string, number> {
  const tally: Record<string, number> = {};
  for (const targetId of Object.values(votes)) {
    tally[targetId] = (tally[targetId] ?? 0) + 1;
  }
  return tally;
}

export function resolveVotingRound(room: ServerRoom): RoundResolution {
  const tally = tallyVotes(room.votes);
  const entries = Object.entries(tally);

  let maxVotes = 0;
  let topTargets: string[] = [];

  for (const [targetId, count] of entries) {
    if (count > maxVotes) {
      maxVotes = count;
      topTargets = [targetId];
    } else if (count === maxVotes) {
      topTargets.push(targetId);
    }
  }

  const isTie = topTargets.length !== 1 || maxVotes === 0;
  let eliminatedPlayerId: string | null = null;
  let eliminatedPlayerName: string | null = null;
  let eliminatedWasWhiteHat = false;

  if (!isTie) {
    const target = room.players.find((p) => p.id === topTargets[0]);
    if (target) {
      target.isEliminated = true;
      target.eliminatedRound = room.round;
      eliminatedPlayerId = target.id;
      eliminatedPlayerName = target.name;
      eliminatedWasWhiteHat = target.role === "white_hat";
    }
  }

  return {
    round: room.round,
    eliminatedPlayerId,
    eliminatedPlayerName,
    eliminatedWasWhiteHat,
    isTie,
    votes: { ...room.votes },
    tally,
  };
}

export function normalizeGuessText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .normalize("NFC")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isWhiteHatGuessCorrect(
  guess: string,
  civilianWord: string
): boolean {
  const normalizedGuess = normalizeGuessText(guess);
  const normalizedAnswer = normalizeGuessText(civilianWord);
  if (!normalizedGuess || !normalizedAnswer) return false;
  return normalizedGuess === normalizedAnswer;
}

export function buildGameResult(
  room: ServerRoom,
  winner: GameResult["winner"],
  reason: string,
  options?: {
    winnerPlayerIds?: string[];
    whiteHatGuess?: WhiteHatGuessOutcome;
  }
): GameResult {
  return {
    winner,
    winnerPlayerIds: options?.winnerPlayerIds,
    reason,
    civilianWord: room.currentCivilianWord ?? "",
    spyWord: room.currentSpyWord ?? "",
    wordPairId: room.currentWordPairId,
    categoryLabel: room.currentCategoryLabel,
    swappedAB: Boolean(room.currentSwappedAB),
    whiteHatGuess: options?.whiteHatGuess,
    spies: room.players
      .filter((p) => p.role === "spy")
      .map((p) => ({ id: p.id, name: p.name, avatarColor: p.avatarColor })),
    whiteHats: room.players
      .filter((p) => p.role === "white_hat")
      .map((p) => ({ id: p.id, name: p.name, avatarColor: p.avatarColor })),
    civilians: room.players
      .filter((p) => p.role === "civilian")
      .map((p) => ({ id: p.id, name: p.name, avatarColor: p.avatarColor })),
  };
}

/**
 * Điều kiện thắng theo hướng dẫn:
 * - Dân thường thắng: toàn bộ Gián điệp và Mũ Trắng bị loại
 * - Đội vai ẩn thắng: chỉ còn 1 Dân thường trên bàn
 */
export function evaluateWinner(room: ServerRoom): GameResult | null {
  const alivePlayers = room.players.filter((p) => !p.isEliminated);
  const aliveSpies = alivePlayers.filter((p) => p.role === "spy");
  const aliveWhiteHats = alivePlayers.filter((p) => p.role === "white_hat");
  const aliveCivilians = alivePlayers.filter((p) => p.role === "civilian");

  if (aliveSpies.length === 0 && aliveWhiteHats.length === 0) {
    return buildGameResult(
      room,
      "civilian",
      "Toàn bộ Gián điệp và Mũ Trắng đã bị loại! Phe Dân thường chiến thắng."
    );
  }

  if (aliveCivilians.length <= 1) {
    return buildGameResult(
      room,
      "hidden",
      "Chỉ còn 1 Dân thường trên bàn! Đội vai ẩn đã chiếm ưu thế và chiến thắng.",
      { whiteHatGuess: room.lastWhiteHatGuess ?? undefined }
    );
  }

  return null;
}
