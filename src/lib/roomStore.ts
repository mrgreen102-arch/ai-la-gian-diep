import crypto from "crypto";
import { PRESET_WORD_PAIRS, WORD_CATEGORIES } from "@/data/wordPairs";
import {
  GAME_RULES,
  assignRolesAndWords,
  buildGameResult,
  buildTurnOrder,
  evaluateWinner,
  getAvailablePresetPairs,
  getFilteredPresetPairs,
  isWhiteHatGuessCorrect,
  resolveVotingRound,
  selectWordsForMatch,
  tallyVotes,
  validateStartGame,
} from "@/lib/gameEngine";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type {
  ClientPendingRejoin,
  ClientRoomState,
  GameResult,
  PendingWhiteHatGuess,
  PlayerRole,
  RoomSettings,
  RoomStatus,
  RoundResolution,
  ServerPendingRejoin,
  ServerPlayer,
  ServerRoom,
  WhiteHatGuessOutcome,
  WordChangeInfo,
  WordDifficulty,
} from "@/types/game";

const ROOM_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const DEFAULT_CODE_LENGTH = 5;
const ROOM_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours
const REJOIN_REQUEST_TTL_MS = 120_000; // 2 minutes

const VALID_DIFFICULTIES = new Set<WordDifficulty>(["easy", "medium", "hard"]);
const VALID_CATEGORY_IDS = new Set(WORD_CATEGORIES.map((c) => c.id));

const AVATAR_COLORS = [
  "#e11d48",
  "#7c3aed",
  "#2563eb",
  "#0891b2",
  "#059669",
  "#d97706",
  "#ea580c",
  "#db2777",
  "#4f46e5",
  "#0d9488",
];

interface ListenerEntry {
  playerId: string | null;
  notify: (state: ClientRoomState) => void;
}

interface GlobalSpyStore {
  rooms: Map<string, ServerRoom>;
  listeners: Map<string, Set<ListenerEntry>>;
  connectionCounts: Map<string, Map<string, number>>;
}

declare global {
  var __spyGameStore: GlobalSpyStore | undefined;
}

function getMemoryStore(): GlobalSpyStore {
  if (!globalThis.__spyGameStore) {
    globalThis.__spyGameStore = {
      rooms: new Map(),
      listeners: new Map(),
      connectionCounts: new Map(),
    };
  }
  return globalThis.__spyGameStore;
}

export class RoomError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "RoomError";
    this.status = status;
  }
}

class ConcurrentConflictError extends Error {
  constructor() {
    super("Phòng vừa được cập nhật đồng thời. Vui lòng thử lại.");
    this.name = "ConcurrentConflictError";
  }
}

const dbVersionMap = new WeakMap<ServerRoom, string>();

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 5): Promise<T> {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (error instanceof ConcurrentConflictError && attempt < maxAttempts) {
        await new Promise((resolve) =>
          setTimeout(resolve, 30 + Math.floor(Math.random() * 60))
        );
        continue;
      }
      throw error;
    }
  }
  throw new RoomError("Xung đột cập nhật đồng thời. Vui lòng thử lại.", 409);
}

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function createDefaultSettings(): RoomSettings {
  return {
    spyCount: 1,
    whiteHatCount: 0,
    randomizeWordAB: true,
    wordSource: "preset",
    selectedDifficulties: [],
    selectedCategoryIds: [],
    customWordA: "",
    customWordB: "",
  };
}

function pickAvatarColor(existingPlayers: ServerPlayer[]): string {
  const used = new Set(existingPlayers.map((p) => p.avatarColor));
  const available = AVATAR_COLORS.find((c) => !used.has(c));
  return available ?? AVATAR_COLORS[existingPlayers.length % AVATAR_COLORS.length];
}

export function normalizePlayerNameKey(raw: string): string {
  return raw
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function sanitizePlayerName(raw: string): string {
  const trimmed = raw
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .replace(/\s+/g, " ");
  if (trimmed.length < 1) {
    throw new RoomError("Vui lòng nhập tên người chơi.");
  }
  if (trimmed.length > 24) {
    throw new RoomError("Tên người chơi tối đa 24 ký tự.");
  }
  return trimmed;
}

interface InternalRoomMeta {
  pendingRejoins?: ServerPendingRejoin[];
  wordRevision?: number;
  lastWordChange?: WordChangeInfo | null;
}

function filterActiveRejoins(
  rejoins: ServerPendingRejoin[] | undefined,
  now = Date.now()
): ServerPendingRejoin[] {
  if (!Array.isArray(rejoins)) return [];
  return rejoins.filter(
    (r) =>
      r &&
      typeof r.requestId === "string" &&
      typeof r.publicId === "string" &&
      typeof r.targetPlayerId === "string" &&
      typeof r.requestedAt === "number" &&
      now - r.requestedAt < REJOIN_REQUEST_TTL_MS
  );
}

function randomRoomCode(): string {
  let code = "";
  for (let i = 0; i < DEFAULT_CODE_LENGTH; i++) {
    code +=
      ROOM_CODE_ALPHABET[
        Math.floor(Math.random() * ROOM_CODE_ALPHABET.length)
      ];
  }
  return code;
}

// ---------- Persistence Helpers (Supabase Postgres + In-Memory Fallback) ----------

interface DbRoomRow {
  code: string;
  status: RoomStatus;
  settings: (Partial<RoomSettings> & { __meta?: InternalRoomMeta }) | null;
  round: number;
  game_number: number;
  turn_order: string[] | null;
  votes: Record<string, string> | null;
  pending_white_hat_guess: PendingWhiteHatGuess | null;
  last_white_hat_guess: WhiteHatGuessOutcome | null;
  last_round_result: RoundResolution | null;
  round_history: RoundResolution[] | null;
  used_word_pair_ids: string[] | null;
  current_word_pair_id: string | null;
  current_category_label: string | null;
  current_civilian_word: string | null;
  current_spy_word: string | null;
  current_swapped_ab: boolean | null;
  result: GameResult | null;
  created_at: string;
  updated_at: string;
}

interface DbPlayerRow {
  id: string;
  room_code: string;
  name: string;
  avatar_color: string;
  is_host: boolean;
  joined_at: number;
  role: PlayerRole | null;
  word: string | null;
  is_eliminated: boolean;
  eliminated_round: number | null;
}

function mapDbToServerRoom(
  roomRow: DbRoomRow,
  playerRows: DbPlayerRow[]
): ServerRoom {
  const defaults = createDefaultSettings();
  const s = roomRow.settings ?? {};
  const meta = s.__meta ?? {};
  const activeRejoins = filterActiveRejoins(meta.pendingRejoins);

  return {
    code: roomRow.code,
    status: roomRow.status,
    createdAt: new Date(roomRow.created_at).getTime() || Date.now(),
    updatedAt: new Date(roomRow.updated_at).getTime() || Date.now(),
    settings: {
      spyCount: s.spyCount ?? defaults.spyCount,
      whiteHatCount: s.whiteHatCount ?? defaults.whiteHatCount,
      randomizeWordAB: s.randomizeWordAB ?? defaults.randomizeWordAB,
      wordSource: s.wordSource ?? defaults.wordSource,
      selectedDifficulties: Array.isArray(s.selectedDifficulties)
        ? s.selectedDifficulties
        : defaults.selectedDifficulties,
      selectedCategoryIds: Array.isArray(s.selectedCategoryIds)
        ? s.selectedCategoryIds
        : defaults.selectedCategoryIds,
      customWordA: s.customWordA ?? "",
      customWordB: s.customWordB ?? "",
    },
    players: playerRows
      .sort((a, b) => Number(a.joined_at) - Number(b.joined_at))
      .map((p) => ({
        id: p.id,
        name: p.name,
        avatarColor: p.avatar_color,
        isHost: Boolean(p.is_host),
        // Trong chế độ Supabase, trạng thái online chính xác lấy qua Realtime Presence ở client
        isOnline: true,
        joinedAt: Number(p.joined_at),
        lastSeenAt: Date.now(),
        role: p.role ?? undefined,
        word: p.word ?? undefined,
        isEliminated: Boolean(p.is_eliminated),
        eliminatedRound: p.eliminated_round ?? undefined,
      })),
    round: roomRow.round,
    gameNumber: roomRow.game_number,
    turnOrder: Array.isArray(roomRow.turn_order) ? roomRow.turn_order : [],
    votes: roomRow.votes ?? {},
    pendingWhiteHatGuess: roomRow.pending_white_hat_guess ?? null,
    lastWhiteHatGuess: roomRow.last_white_hat_guess ?? null,
    lastRoundResult: roomRow.last_round_result ?? null,
    roundHistory: Array.isArray(roomRow.round_history)
      ? roomRow.round_history
      : [],
    usedWordPairIds: Array.isArray(roomRow.used_word_pair_ids)
      ? roomRow.used_word_pair_ids
      : [],
    currentWordPairId: roomRow.current_word_pair_id ?? undefined,
    currentCategoryLabel: roomRow.current_category_label ?? undefined,
    currentCivilianWord: roomRow.current_civilian_word ?? undefined,
    currentSpyWord: roomRow.current_spy_word ?? undefined,
    currentSwappedAB: Boolean(roomRow.current_swapped_ab),
    result: roomRow.result ?? null,
    pendingRejoins: roomRow.status === "playing" ? activeRejoins : [],
    wordRevision: typeof meta.wordRevision === "number" ? meta.wordRevision : 0,
    lastWordChange: meta.lastWordChange ?? null,
  };
}

async function emitSupabaseSyncSignal(code: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;
  const { error } = await supabase.from("room_sync_signals").upsert(
    {
      room_code: code,
      version: Date.now() * 1000 + Math.floor(Math.random() * 1000),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "room_code" }
  );
  if (error) {
    console.error("[Supabase] sync signal error:", error.message);
  }
}

async function loadRoomOrThrow(rawCode: string): Promise<ServerRoom> {
  const code = normalizeRoomCode(rawCode);
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    const room = getMemoryStore().rooms.get(code);
    if (!room) {
      throw new RoomError(
        "Không tìm thấy phòng chơi này. Vui lòng kiểm tra lại mã phòng.",
        404
      );
    }
    return room;
  }

  const { data: roomRow, error: roomErr } = await supabase
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle();

  if (roomErr) {
    throw new RoomError(`Lỗi đọc dữ liệu phòng: ${roomErr.message}`, 500);
  }
  if (!roomRow) {
    throw new RoomError(
      "Không tìm thấy phòng chơi này. Vui lòng kiểm tra lại mã phòng.",
      404
    );
  }

  const { data: playerRows, error: playerErr } = await supabase
    .from("room_players")
    .select("*")
    .eq("room_code", code)
    .order("joined_at", { ascending: true });

  if (playerErr) {
    throw new RoomError(`Lỗi đọc danh sách người chơi: ${playerErr.message}`, 500);
  }

  const room = mapDbToServerRoom(
    roomRow as DbRoomRow,
    (playerRows ?? []) as DbPlayerRow[]
  );
  dbVersionMap.set(room, (roomRow as DbRoomRow).updated_at);
  return room;
}

async function persistRoom(
  room: ServerRoom,
  options?: {
    removedPlayerId?: string;
    isCreate?: boolean;
    insertOnlyPlayer?: ServerPlayer;
  }
): Promise<void> {
  const supabase = getSupabaseAdmin();
  const prevUpdatedAtIso = dbVersionMap.get(room);
  const parsedPrevMs = prevUpdatedAtIso ? new Date(prevUpdatedAtIso).getTime() : 0;
  const prevMs = Number.isFinite(parsedPrevMs) ? parsedPrevMs : 0;
  const nextMs = Math.max(Date.now(), prevMs + 1);
  const nextUpdatedAtIso = new Date(nextMs).toISOString();
  room.updatedAt = nextMs;

  const cleanMetaRejoins = filterActiveRejoins(room.pendingRejoins, nextMs);
  room.pendingRejoins = room.status === "playing" ? cleanMetaRejoins : [];

  if (!supabase) {
    broadcastMemoryRoom(room);
    return;
  }

  const persistedSettings = {
    ...room.settings,
    __meta: {
      pendingRejoins: room.pendingRejoins,
      wordRevision: room.wordRevision,
      lastWordChange: room.lastWordChange,
    },
  };

  const roomPayload = {
    status: room.status,
    settings: persistedSettings,
    round: room.round,
    game_number: room.gameNumber,
    turn_order: room.turnOrder,
    votes: room.votes,
    pending_white_hat_guess: room.pendingWhiteHatGuess,
    last_white_hat_guess: room.lastWhiteHatGuess,
    last_round_result: room.lastRoundResult,
    round_history: room.roundHistory,
    used_word_pair_ids: room.usedWordPairIds,
    current_word_pair_id: room.currentWordPairId ?? null,
    current_category_label: room.currentCategoryLabel ?? null,
    current_civilian_word: room.currentCivilianWord ?? null,
    current_spy_word: room.currentSpyWord ?? null,
    current_swapped_ab: Boolean(room.currentSwappedAB),
    result: room.result,
    updated_at: nextUpdatedAtIso,
  };

  if (options?.isCreate) {
    const { error: roomErr } = await supabase
      .from("rooms")
      .insert({ code: room.code, ...roomPayload });
    if (roomErr) {
      throw new RoomError(`Không thể lưu phòng: ${roomErr.message}`, 500);
    }
  } else {
    let query = supabase
      .from("rooms")
      .update(roomPayload)
      .eq("code", room.code);
    if (prevUpdatedAtIso) {
      query = query.eq("updated_at", prevUpdatedAtIso);
    }
    const { data: updatedRows, error: roomErr } = await query.select("code");
    if (roomErr) {
      throw new RoomError(`Không thể lưu phòng: ${roomErr.message}`, 500);
    }
    if (!updatedRows || updatedRows.length === 0) {
      throw new ConcurrentConflictError();
    }
  }

  dbVersionMap.set(room, nextUpdatedAtIso);

  if (options?.removedPlayerId) {
    const { error: delErr } = await supabase
      .from("room_players")
      .delete()
      .eq("room_code", room.code)
      .eq("id", options.removedPlayerId);
    if (delErr) {
      throw new RoomError(`Không thể xóa người chơi: ${delErr.message}`, 500);
    }
  }

  if (options?.insertOnlyPlayer) {
    const p = options.insertOnlyPlayer;
    const { error: insertErr } = await supabase.from("room_players").insert({
      id: p.id,
      room_code: room.code,
      name: p.name,
      avatar_color: p.avatarColor,
      is_host: p.isHost,
      joined_at: p.joinedAt,
      role: p.role ?? null,
      word: p.word ?? null,
      is_eliminated: p.isEliminated,
      eliminated_round: p.eliminatedRound ?? null,
    });
    if (insertErr) {
      if (insertErr.code === "23505") {
        throw new ConcurrentConflictError();
      }
      throw new RoomError(
        `Không thể thêm người chơi: ${insertErr.message}`,
        500
      );
    }

    // Kiểm tra hậu-insert chống race condition nếu DB chưa có unique index
    const { data: sameRoomPlayers, error: checkErr } = await supabase
      .from("room_players")
      .select("id, name, joined_at")
      .eq("room_code", room.code);

    if (!checkErr && Array.isArray(sameRoomPlayers)) {
      const pKey = normalizePlayerNameKey(p.name);
      const matching = sameRoomPlayers.filter(
        (row) => normalizePlayerNameKey(String(row.name ?? "")) === pKey
      );
      if (matching.length > 1) {
        matching.sort((a, b) => {
          const diff = Number(a.joined_at) - Number(b.joined_at);
          if (diff !== 0) return diff;
          return String(a.id).localeCompare(String(b.id));
        });
        if (p.id !== matching[0].id) {
          await supabase
            .from("room_players")
            .delete()
            .eq("room_code", room.code)
            .eq("id", p.id);
          throw new ConcurrentConflictError();
        }
      }
    }
  } else if (room.players.length > 0) {
    const playerPayloads = room.players.map((p) => ({
      id: p.id,
      room_code: room.code,
      name: p.name,
      avatar_color: p.avatarColor,
      is_host: p.isHost,
      joined_at: p.joinedAt,
      role: p.role ?? null,
      word: p.word ?? null,
      is_eliminated: p.isEliminated,
      eliminated_round: p.eliminatedRound ?? null,
    }));

    const { error: upsertErr } = await supabase
      .from("room_players")
      .upsert(playerPayloads, { onConflict: "id" });

    if (upsertErr) {
      throw new RoomError(
        `Không thể cập nhật người chơi: ${upsertErr.message}`,
        500
      );
    }
  }

  await emitSupabaseSyncSignal(room.code);
}

async function deleteRoomCompletely(code: string): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    getMemoryStore().rooms.delete(code);
    getMemoryStore().listeners.delete(code);
    getMemoryStore().connectionCounts.delete(code);
    return;
  }
  await supabase.from("rooms").delete().eq("code", code);
}

// ---------- Serialization (Strict Per-Player Secret Filtering) ----------

export function serializeRoomForPlayer(
  room: ServerRoom,
  viewerPlayerId: string | null
): ClientRoomState {
  const viewer = viewerPlayerId
    ? room.players.find((p) => p.id === viewerPlayerId) ?? null
    : null;

  const isHost = Boolean(viewer?.isHost);
  const revealRoles = room.status === "finished";
  const filteredTotal = getFilteredPresetPairs(room.settings).length;
  const remainingPresetPairs = getAvailablePresetPairs(
    room.settings,
    room.usedWordPairIds
  ).length;
  const now = Date.now();
  const pendingRejoins: ClientPendingRejoin[] =
    isHost && room.status === "playing"
      ? filterActiveRejoins(room.pendingRejoins, now)
          .filter((r) => r.status === "pending")
          .map((r) => ({
            publicId: r.publicId,
            targetPlayerId: r.targetPlayerId,
            targetPlayerName: r.targetPlayerName,
            avatarColor: r.avatarColor,
            requestedAt: r.requestedAt,
          }))
      : [];

  return {
    code: room.code,
    status: room.status,
    settings: {
      spyCount: room.settings.spyCount,
      whiteHatCount: room.settings.whiteHatCount,
      randomizeWordAB: room.settings.randomizeWordAB,
      wordSource: room.settings.wordSource,
      selectedDifficulties: [...room.settings.selectedDifficulties],
      selectedCategoryIds: [...room.settings.selectedCategoryIds],
      // Chỉ chủ phòng thấy từ tùy chỉnh đang nhập
      customWordA: isHost ? room.settings.customWordA : "",
      customWordB: isHost ? room.settings.customWordB : "",
    },
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      avatarColor: p.avatarColor,
      isHost: p.isHost,
      isOnline: p.isOnline,
      isEliminated: p.isEliminated,
      eliminatedRound: p.eliminatedRound,
      // Chỉ tiết lộ vai trò khi ván kết thúc; từ khóa người khác không bao giờ nằm trong danh sách players
      role: revealRoles ? p.role : undefined,
    })),
    me: viewer
      ? {
          id: viewer.id,
          name: viewer.name,
          isHost: viewer.isHost,
          isEliminated: viewer.isEliminated,
          // Chỉ trả về thông tin của đúng playerId hiện tại
          isWhiteHat:
            room.status !== "lobby" && viewer.role === "white_hat",
          word: room.status !== "lobby" ? viewer.word : undefined,
          hasVoted: Boolean(room.votes[viewer.id]),
          votedFor: room.votes[viewer.id],
        }
      : null,
    round: room.round,
    gameNumber: room.gameNumber,
    turnOrder: room.turnOrder,
    votedPlayerIds: Object.keys(room.votes),
    voteTally: tallyVotes(room.votes),
    pendingWhiteHatGuess: room.pendingWhiteHatGuess,
    lastWhiteHatGuess: room.lastWhiteHatGuess,
    lastRoundResult: room.lastRoundResult,
    roundHistory: room.roundHistory,
    usedWordPairIds: room.usedWordPairIds,
    remainingPresetPairs,
    totalFilteredPresetPairs: filteredTotal,
    totalPresetPairs: PRESET_WORD_PAIRS.length,
    result: revealRoles ? room.result : null,
    pendingRejoins,
    wordRevision: room.wordRevision,
    lastWordChange: room.lastWordChange,
  };
}

// ---------- Memory SSE Support (Local Fallback when Supabase env is not set) ----------

function broadcastMemoryRoom(room: ServerRoom): void {
  const roomListeners = getMemoryStore().listeners.get(room.code);
  if (!roomListeners || roomListeners.size === 0) return;

  for (const entry of roomListeners) {
    try {
      entry.notify(serializeRoomForPlayer(room, entry.playerId));
    } catch {
      // ignore closed stream
    }
  }
}

function cleanupExpiredMemoryRooms(): void {
  const { rooms, listeners, connectionCounts } = getMemoryStore();
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    const activeListeners = listeners.get(code)?.size ?? 0;
    if (activeListeners === 0 && now - room.updatedAt > ROOM_TTL_MS) {
      rooms.delete(code);
      listeners.delete(code);
      connectionCounts.delete(code);
    }
  }
}

export async function subscribeRoom(
  rawCode: string,
  playerId: string | null,
  notify: (state: ClientRoomState) => void
): Promise<() => void> {
  const room = await loadRoomOrThrow(rawCode);
  const store = getMemoryStore();

  let roomListeners = store.listeners.get(room.code);
  if (!roomListeners) {
    roomListeners = new Set();
    store.listeners.set(room.code, roomListeners);
  }

  const entry: ListenerEntry = { playerId, notify };
  roomListeners.add(entry);

  if (playerId && !getSupabaseAdmin()) {
    let counts = store.connectionCounts.get(room.code);
    if (!counts) {
      counts = new Map();
      store.connectionCounts.set(room.code, counts);
    }
    const prev = counts.get(playerId) ?? 0;
    counts.set(playerId, prev + 1);

    const player = room.players.find((p) => p.id === playerId);
    if (player && !player.isOnline) {
      player.isOnline = true;
      player.lastSeenAt = Date.now();
      broadcastMemoryRoom(room);
    }
  }

  notify(serializeRoomForPlayer(room, playerId));

  return () => {
    roomListeners?.delete(entry);
    if (playerId && !getSupabaseAdmin()) {
      const counts = store.connectionCounts.get(room.code);
      if (counts) {
        const next = Math.max(0, (counts.get(playerId) ?? 1) - 1);
        if (next === 0) {
          counts.delete(playerId);
          const currentRoom = store.rooms.get(room.code);
          const player = currentRoom?.players.find((p) => p.id === playerId);
          if (currentRoom && player && player.isOnline) {
            player.isOnline = false;
            player.lastSeenAt = Date.now();
            broadcastMemoryRoom(currentRoom);
          }
        } else {
          counts.set(playerId, next);
        }
      }
    }
  };
}

// ---------- Public Room Operations ----------

async function allocateUniqueRoomCode(): Promise<string> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const rooms = getMemoryStore().rooms;
    for (let attempt = 0; attempt < 50; attempt++) {
      const code = randomRoomCode();
      if (!rooms.has(code)) return code;
    }
    return crypto.randomBytes(3).toString("hex").toUpperCase();
  }

  for (let attempt = 0; attempt < 25; attempt++) {
    const code = randomRoomCode();
    const { data } = await supabase
      .from("rooms")
      .select("code")
      .eq("code", code)
      .maybeSingle();
    if (!data) return code;
  }
  return crypto.randomBytes(3).toString("hex").toUpperCase();
}

export async function createRoom(playerNameRaw: string): Promise<{
  code: string;
  playerId: string;
  state: ClientRoomState;
}> {
  if (!getSupabaseAdmin()) {
    cleanupExpiredMemoryRooms();
  }
  const name = sanitizePlayerName(playerNameRaw);
  const code = await allocateUniqueRoomCode();
  const now = Date.now();
  const playerId = crypto.randomUUID();

  const hostPlayer: ServerPlayer = {
    id: playerId,
    name,
    avatarColor: AVATAR_COLORS[0],
    isHost: true,
    isOnline: true,
    joinedAt: now,
    lastSeenAt: now,
    isEliminated: false,
  };

  const room: ServerRoom = {
    code,
    status: "lobby",
    createdAt: now,
    updatedAt: now,
    settings: createDefaultSettings(),
    players: [hostPlayer],
    round: 0,
    gameNumber: 0,
    turnOrder: [],
    votes: {},
    pendingWhiteHatGuess: null,
    lastWhiteHatGuess: null,
    lastRoundResult: null,
    roundHistory: [],
    usedWordPairIds: [],
    result: null,
    pendingRejoins: [],
    wordRevision: 0,
    lastWordChange: null,
  };

  if (!getSupabaseAdmin()) {
    getMemoryStore().rooms.set(code, room);
  }
  await persistRoom(room, { isCreate: true });

  return {
    code,
    playerId,
    state: serializeRoomForPlayer(room, playerId),
  };
}

export type JoinRoomResult =
  | {
      code: string;
      playerId: string;
      state: ClientRoomState;
      reclaimed?: boolean;
    }
  | {
      code: string;
      redirectToRoom: true;
      reason: "playing_rejoin" | "lobby_check_presence";
      matchedPlayerName?: string;
    };

export async function joinRoom(
  rawCode: string,
  playerNameRaw: string,
  existingPlayerId?: string,
  options?: { onlinePlayerIds?: string[] }
): Promise<JoinRoomResult> {
  const code = normalizeRoomCode(rawCode);
  if (
    code.length < GAME_RULES.minRoomCodeLength ||
    code.length > GAME_RULES.maxRoomCodeLength
  ) {
    throw new RoomError("Mã phòng phải gồm từ 4 đến 6 ký tự.");
  }

  return withRetry(async () => {
    const room = await loadRoomOrThrow(code);

    // Cho phép người chơi kết nối lại đúng playerId đã lưu trong localStorage
    if (existingPlayerId) {
      const existing = room.players.find((p) => p.id === existingPlayerId);
      if (existing) {
        existing.isOnline = true;
        existing.lastSeenAt = Date.now();
        await persistRoom(room);
        return {
          code: room.code,
          playerId: existing.id,
          state: serializeRoomForPlayer(room, existing.id),
        };
      }
    }

    const name = sanitizePlayerName(playerNameRaw);
    const nameKey = normalizePlayerNameKey(name);
    const matchedByName = room.players.find(
      (p) => normalizePlayerNameKey(p.name) === nameKey
    );

    if (room.status === "playing") {
      return {
        code: room.code,
        redirectToRoom: true,
        reason: "playing_rejoin",
        matchedPlayerName: matchedByName?.name,
      };
    }

    if (
      (room.status === "lobby" || room.status === "finished") &&
      matchedByName
    ) {
      let isOffline: boolean;
      if (!getSupabaseAdmin()) {
        isOffline = !matchedByName.isOnline;
      } else if (Array.isArray(options?.onlinePlayerIds)) {
        isOffline = !options.onlinePlayerIds.includes(matchedByName.id);
      } else {
        return {
          code: room.code,
          redirectToRoom: true,
          reason: "lobby_check_presence",
          matchedPlayerName: matchedByName.name,
        };
      }

      if (isOffline) {
        matchedByName.isOnline = true;
        matchedByName.lastSeenAt = Date.now();
        await persistRoom(room);
        return {
          code: room.code,
          playerId: matchedByName.id,
          state: serializeRoomForPlayer(room, matchedByName.id),
          reclaimed: true,
        };
      }

      throw new RoomError(
        "Tên này đang có người dùng trong phòng. Hãy chọn tên khác nhé.",
        409
      );
    }

    if (room.players.length >= GAME_RULES.maxPlayers) {
      throw new RoomError(
        `Phòng đã đạt giới hạn tối đa ${GAME_RULES.maxPlayers} người chơi.`,
        409
      );
    }

    const now = Date.now();
    const playerId = crypto.randomUUID();
    const newPlayer: ServerPlayer = {
      id: playerId,
      name,
      avatarColor: pickAvatarColor(room.players),
      isHost: room.players.length === 0,
      isOnline: true,
      joinedAt: now,
      lastSeenAt: now,
      isEliminated: false,
    };

    room.players.push(newPlayer);
    await persistRoom(room, { insertOnlyPlayer: newPlayer });

    return {
      code: room.code,
      playerId,
      state: serializeRoomForPlayer(room, playerId),
    };
  });
}

export async function getRoomState(
  rawCode: string,
  playerId: string | null
): Promise<ClientRoomState> {
  const room = await loadRoomOrThrow(rawCode);
  return serializeRoomForPlayer(room, playerId);
}

export async function updateRoomSettings(
  rawCode: string,
  playerId: string,
  patch: Partial<RoomSettings>
): Promise<ClientRoomState> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    const player = room.players.find((p) => p.id === playerId);

    if (!player?.isHost) {
      throw new RoomError("Chỉ chủ phòng mới có thể thay đổi cài đặt.", 403);
    }
    if (room.status !== "lobby") {
      throw new RoomError("Chỉ có thể thay đổi cài đặt khi ở phòng chờ.");
    }

    if (patch.spyCount !== undefined) {
      const num = Number(patch.spyCount);
      if (!Number.isInteger(num) || num < 1 || num > GAME_RULES.maxSpiesCap) {
        throw new RoomError(
          `Số lượng Gián điệp phải từ 1 đến ${GAME_RULES.maxSpiesCap}.`
        );
      }
      room.settings.spyCount = num;
    }

    if (patch.whiteHatCount !== undefined) {
      const num = Number(patch.whiteHatCount);
      if (
        !Number.isInteger(num) ||
        num < 0 ||
        num > GAME_RULES.maxWhiteHatsCap
      ) {
        throw new RoomError(
          `Số lượng Mũ Trắng phải từ 0 đến ${GAME_RULES.maxWhiteHatsCap}.`
        );
      }
      room.settings.whiteHatCount = num;
    }

    if (patch.randomizeWordAB !== undefined) {
      room.settings.randomizeWordAB = Boolean(patch.randomizeWordAB);
    }

    if (patch.wordSource !== undefined) {
      if (patch.wordSource !== "preset" && patch.wordSource !== "custom") {
        throw new RoomError("Nguồn từ không hợp lệ.");
      }
      room.settings.wordSource = patch.wordSource;
    }

    if (patch.selectedDifficulties !== undefined) {
      room.settings.selectedDifficulties = Array.isArray(patch.selectedDifficulties)
        ? Array.from(
            new Set(
              patch.selectedDifficulties.filter((d) => VALID_DIFFICULTIES.has(d))
            )
          )
        : [];
    }

    if (patch.selectedCategoryIds !== undefined) {
      room.settings.selectedCategoryIds = Array.isArray(patch.selectedCategoryIds)
        ? Array.from(
            new Set(
              patch.selectedCategoryIds.filter((id) => VALID_CATEGORY_IDS.has(id))
            )
          )
        : [];
    }

    if (patch.customWordA !== undefined) {
      room.settings.customWordA = String(patch.customWordA).slice(0, 60);
    }

    if (patch.customWordB !== undefined) {
      room.settings.customWordB = String(patch.customWordB).slice(0, 60);
    }

    await persistRoom(room);
    return serializeRoomForPlayer(room, playerId);
  });
}

export async function startMatch(
  rawCode: string,
  playerId: string
): Promise<ClientRoomState> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    const player = room.players.find((p) => p.id === playerId);

    if (!player?.isHost) {
      throw new RoomError("Chỉ chủ phòng mới có thể bắt đầu ván chơi.", 403);
    }

    const validationError = validateStartGame(
      room.players,
      room.settings,
      room.usedWordPairIds
    );
    if (validationError) {
      throw new RoomError(validationError);
    }

    const selected = selectWordsForMatch(room.settings, room.usedWordPairIds);
    if (selected.wordPairId && !room.usedWordPairIds.includes(selected.wordPairId)) {
      room.usedWordPairIds.push(selected.wordPairId);
    }

    assignRolesAndWords(
      room.players,
      room.settings.spyCount,
      room.settings.whiteHatCount,
      selected.civilianWord,
      selected.spyWord
    );

    room.status = "playing";
    room.gameNumber += 1;
    room.round = 1;
    room.votes = {};
    room.pendingWhiteHatGuess = null;
    room.lastWhiteHatGuess = null;
    room.lastRoundResult = null;
    room.roundHistory = [];
    room.result = null;
    room.pendingRejoins = [];
    room.lastWordChange = null;
    room.currentWordPairId = selected.wordPairId;
    room.currentCategoryLabel = selected.categoryLabel;
    room.currentCivilianWord = selected.civilianWord;
    room.currentSpyWord = selected.spyWord;
    room.currentSwappedAB = selected.swappedAB;
    room.turnOrder = buildTurnOrder(room.players);

    await persistRoom(room);
    return serializeRoomForPlayer(room, playerId);
  });
}

function advanceOrFinishAfterElimination(room: ServerRoom): void {
  const winnerResult = evaluateWinner(room);
  if (winnerResult) {
    room.status = "finished";
    room.result = winnerResult;
    room.turnOrder = [];
    room.pendingRejoins = [];
  } else {
    room.round += 1;
    room.turnOrder = buildTurnOrder(room.players);
  }
}

function finalizeCurrentRoundInternal(room: ServerRoom): void {
  const resolution = resolveVotingRound(room);
  room.lastRoundResult = resolution;
  room.roundHistory.push(resolution);
  room.votes = {};

  if (
    !resolution.isTie &&
    resolution.eliminatedWasWhiteHat &&
    resolution.eliminatedPlayerId &&
    resolution.eliminatedPlayerName
  ) {
    const eliminated = room.players.find(
      (p) => p.id === resolution.eliminatedPlayerId
    );
    room.pendingWhiteHatGuess = {
      playerId: resolution.eliminatedPlayerId,
      playerName: resolution.eliminatedPlayerName,
      avatarColor: eliminated?.avatarColor ?? "#94a3b8",
      round: room.round,
    };
    return;
  }

  advanceOrFinishAfterElimination(room);
}

export async function castVote(
  rawCode: string,
  voterId: string,
  targetPlayerId: string
): Promise<ClientRoomState> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);

    if (room.status !== "playing") {
      throw new RoomError("Hiện không trong giai đoạn bỏ phiếu.");
    }
    if (room.pendingWhiteHatGuess) {
      throw new RoomError(
        "Đang tạm dừng để Mũ Trắng thực hiện lượt đoán từ khóa."
      );
    }

    const voter = room.players.find((p) => p.id === voterId);
    if (!voter) {
      throw new RoomError(
        "Bạn không nằm trong danh sách người chơi của phòng này.",
        403
      );
    }
    if (voter.isEliminated) {
      throw new RoomError("Bạn đã bị loại nên không thể bỏ phiếu.");
    }

    const target = room.players.find((p) => p.id === targetPlayerId);
    if (!target || target.isEliminated) {
      throw new RoomError("Người chơi được chọn không hợp lệ.");
    }
    if (target.id === voter.id) {
      throw new RoomError("Bạn không thể tự bỏ phiếu cho chính mình.");
    }

    room.votes[voter.id] = target.id;

    const alivePlayers = room.players.filter((p) => !p.isEliminated);
    const allAliveVoted = alivePlayers.every((p) => Boolean(room.votes[p.id]));

    if (allAliveVoted) {
      finalizeCurrentRoundInternal(room);
    }

    await persistRoom(room);
    return serializeRoomForPlayer(room, voterId);
  });
}

export async function forceFinalizeVote(
  rawCode: string,
  playerId: string
): Promise<ClientRoomState> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    const player = room.players.find((p) => p.id === playerId);

    if (!player?.isHost) {
      throw new RoomError("Chỉ chủ phòng mới có thể chốt phiếu sớm.", 403);
    }
    if (room.status !== "playing") {
      throw new RoomError("Ván đấu không ở trạng thái đang chơi.");
    }
    if (room.pendingWhiteHatGuess) {
      throw new RoomError("Đang chờ Mũ Trắng hoàn thành lượt đoán từ khóa.");
    }
    if (Object.keys(room.votes).length === 0) {
      throw new RoomError("Chưa có phiếu bầu nào được gửi.");
    }

    finalizeCurrentRoundInternal(room);
    await persistRoom(room);
    return serializeRoomForPlayer(room, playerId);
  });
}

export async function submitWhiteHatGuess(
  rawCode: string,
  actorId: string,
  guessRaw: string,
  skip = false
): Promise<ClientRoomState> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);

    if (room.status !== "playing" || !room.pendingWhiteHatGuess) {
      throw new RoomError("Hiện không có lượt đoán nào của Mũ Trắng.");
    }

    const pending = room.pendingWhiteHatGuess;
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor) {
      throw new RoomError("Không tìm thấy người chơi.", 403);
    }

    if (skip) {
      if (!actor.isHost) {
        throw new RoomError("Chỉ chủ phòng mới có thể bỏ qua lượt đoán.", 403);
      }
      const outcome: WhiteHatGuessOutcome = {
        playerId: pending.playerId,
        playerName: pending.playerName,
        guess: "",
        correct: false,
        skipped: true,
        round: pending.round,
      };
      room.lastWhiteHatGuess = outcome;
      room.pendingWhiteHatGuess = null;
      advanceOrFinishAfterElimination(room);
      await persistRoom(room);
      return serializeRoomForPlayer(room, actorId);
    }

    if (actor.id !== pending.playerId) {
      throw new RoomError(
        "Chỉ người chơi Mũ Trắng vừa bị loại mới được đoán từ khóa.",
        403
      );
    }

    const cleanedGuess = guessRaw.trim().slice(0, 60);
    if (!cleanedGuess) {
      throw new RoomError("Vui lòng nhập từ khóa bạn dự đoán.");
    }

    const civilianWord = room.currentCivilianWord ?? "";
    const correct = isWhiteHatGuessCorrect(cleanedGuess, civilianWord);

    const outcome: WhiteHatGuessOutcome = {
      playerId: pending.playerId,
      playerName: pending.playerName,
      guess: cleanedGuess,
      correct,
      round: pending.round,
    };

    room.lastWhiteHatGuess = outcome;
    room.pendingWhiteHatGuess = null;

    if (correct) {
      room.status = "finished";
      room.turnOrder = [];
      room.pendingRejoins = [];
      room.result = buildGameResult(
        room,
        "white_hat",
        `${pending.playerName} (Mũ Trắng) đã đoán trúng từ khóa "${civilianWord}" và chiến thắng ngay lập tức!`,
        {
          winnerPlayerIds: [pending.playerId],
          whiteHatGuess: outcome,
        }
      );
    } else {
      advanceOrFinishAfterElimination(room);
    }

    await persistRoom(room);
    return serializeRoomForPlayer(room, actorId);
  });
}

export async function returnToLobby(
  rawCode: string,
  playerId: string
): Promise<ClientRoomState> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    const player = room.players.find((p) => p.id === playerId);

    if (!player?.isHost) {
      throw new RoomError("Chỉ chủ phòng mới có thể đưa phòng về sảnh chờ.", 403);
    }

    room.status = "lobby";
    room.round = 0;
    room.votes = {};
    room.turnOrder = [];
    room.pendingWhiteHatGuess = null;
    room.lastWhiteHatGuess = null;
    room.lastRoundResult = null;
    room.roundHistory = [];
    room.result = null;
    room.pendingRejoins = [];
    room.lastWordChange = null;
    for (const p of room.players) {
      p.isEliminated = false;
      p.eliminatedRound = undefined;
      p.role = undefined;
      p.word = undefined;
    }

    await persistRoom(room);
    return serializeRoomForPlayer(room, playerId);
  });
}

export async function resetUsedWords(
  rawCode: string,
  playerId: string
): Promise<ClientRoomState> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    const player = room.players.find((p) => p.id === playerId);

    if (!player?.isHost) {
      throw new RoomError("Chỉ chủ phòng mới có thể đặt lại bộ từ đã chơi.", 403);
    }

    room.usedWordPairIds = [];
    await persistRoom(room);
    return serializeRoomForPlayer(room, playerId);
  });
}

export async function transferHost(
  rawCode: string,
  actorId: string,
  targetPlayerId: string
): Promise<ClientRoomState> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor?.isHost) {
      throw new RoomError(
        "Chỉ chủ phòng hiện tại mới có thể giao lại quyền trưởng phòng.",
        403
      );
    }

    const target = room.players.find((p) => p.id === targetPlayerId);
    if (!target) {
      throw new RoomError("Không tìm thấy người chơi được chọn trong phòng.");
    }
    if (target.id === actor.id) {
      throw new RoomError("Bạn đang là chủ phòng rồi.");
    }

    for (const p of room.players) {
      p.isHost = p.id === target.id;
    }

    await persistRoom(room);
    return serializeRoomForPlayer(room, actorId);
  });
}

/**
 * Tự động chuyển quyền chủ phòng khi chủ phòng hiện tại offline / mất kết nối
 * (được kích hoạt thông qua Supabase Presence hoặc bởi người chơi kế tiếp).
 */
export async function claimHostIfOffline(
  rawCode: string,
  actorId: string,
  onlinePlayerIds: string[]
): Promise<ClientRoomState> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor) {
      throw new RoomError("Không tìm thấy người chơi.", 403);
    }

    const onlineSet = new Set(onlinePlayerIds);
    const currentHost = room.players.find((p) => p.isHost);

    // Nếu chủ phòng hiện tại vẫn đang online trong Presence thì giữ nguyên
    if (currentHost && onlineSet.has(currentHost.id)) {
      return serializeRoomForPlayer(room, actorId);
    }

    // Chọn người chơi online tiếp theo theo thứ tự tham gia
    const nextHost =
      room.players.find((p) => !p.isHost && onlineSet.has(p.id)) ??
      room.players.find((p) => !p.isHost);

    if (!nextHost) {
      return serializeRoomForPlayer(room, actorId);
    }

    for (const p of room.players) {
      p.isHost = p.id === nextHost.id;
    }

    await persistRoom(room);
    return serializeRoomForPlayer(room, actorId);
  });
}

export async function restartMatchWithNewWords(
  rawCode: string,
  playerId: string,
  options?: {
    keepRoles?: boolean;
    resetUsedWordsFirst?: boolean;
    customWordA?: string;
    customWordB?: string;
  }
): Promise<ClientRoomState> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    const player = room.players.find((p) => p.id === playerId);

    if (!player?.isHost) {
      throw new RoomError("Chỉ chủ phòng mới có thể đổi cặp từ mới.", 403);
    }
    if (room.status !== "playing") {
      throw new RoomError("Chỉ có thể đổi cặp từ khi ván đấu đang diễn ra.");
    }

    if (room.settings.wordSource === "custom") {
      if (options?.customWordA !== undefined) {
        room.settings.customWordA = String(options.customWordA).slice(0, 60);
      }
      if (options?.customWordB !== undefined) {
        room.settings.customWordB = String(options.customWordB).slice(0, 60);
      }
      const wordA = room.settings.customWordA.trim();
      const wordB = room.settings.customWordB.trim();
      if (!wordA || !wordB) {
        throw new RoomError("Vui lòng nhập đầy đủ cả Từ A và Từ B.");
      }
      if (normalizePlayerNameKey(wordA) === normalizePlayerNameKey(wordB)) {
        throw new RoomError("Từ A và Từ B phải khác nhau.");
      }
    } else {
      const previousWordPairId = room.currentWordPairId;
      if (options?.resetUsedWordsFirst) {
        const filtered = getFilteredPresetPairs(room.settings);
        room.usedWordPairIds =
          previousWordPairId && filtered.length >= 2
            ? [previousWordPairId]
            : [];
      }
    }

    const validationError = validateStartGame(
      room.players,
      room.settings,
      room.usedWordPairIds
    );
    if (validationError) {
      throw new RoomError(validationError);
    }

    const selected = selectWordsForMatch(room.settings, room.usedWordPairIds);
    if (selected.wordPairId && !room.usedWordPairIds.includes(selected.wordPairId)) {
      room.usedWordPairIds.push(selected.wordPairId);
    }

    const allHaveRole = room.players.every(
      (p) => p.role === "civilian" || p.role === "spy" || p.role === "white_hat"
    );
    const currentSpyCount = room.players.filter((p) => p.role === "spy").length;
    const currentWhiteHatCount = room.players.filter(
      (p) => p.role === "white_hat"
    ).length;
    const canKeepRoles =
      allHaveRole &&
      currentSpyCount === room.settings.spyCount &&
      currentWhiteHatCount === room.settings.whiteHatCount;
    const keptRoles = Boolean(options?.keepRoles && canKeepRoles);

    if (keptRoles) {
      for (const p of room.players) {
        if (p.role === "spy") {
          p.word = selected.spyWord;
        } else if (p.role === "white_hat") {
          p.word = undefined;
        } else {
          p.role = "civilian";
          p.word = selected.civilianWord;
        }
        p.isEliminated = false;
        p.eliminatedRound = undefined;
      }
    } else {
      assignRolesAndWords(
        room.players,
        room.settings.spyCount,
        room.settings.whiteHatCount,
        selected.civilianWord,
        selected.spyWord
      );
    }

    room.round = 1;
    room.votes = {};
    room.pendingWhiteHatGuess = null;
    room.lastWhiteHatGuess = null;
    room.lastRoundResult = null;
    room.roundHistory = [];
    room.result = null;
    room.pendingRejoins = [];
    room.currentWordPairId = selected.wordPairId;
    room.currentCategoryLabel = selected.categoryLabel;
    room.currentCivilianWord = selected.civilianWord;
    room.currentSpyWord = selected.spyWord;
    room.currentSwappedAB = selected.swappedAB;
    room.turnOrder = buildTurnOrder(room.players);
    room.wordRevision += 1;
    room.lastWordChange = {
      revision: room.wordRevision,
      changedAt: Date.now(),
      keptRoles,
    };

    await persistRoom(room);
    return serializeRoomForPlayer(room, playerId);
  });
}

export async function requestRejoin(
  rawCode: string,
  targetPlayerId: string,
  options?: { onlinePlayerIds?: string[] }
): Promise<{
  requestId: string;
  publicId: string;
  targetPlayerId: string;
  targetPlayerName: string;
  isTargetHost: boolean;
}> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    if (room.status !== "playing") {
      throw new RoomError("Ván đấu hiện không ở trạng thái đang chơi.", 409);
    }
    const target = room.players.find((p) => p.id === targetPlayerId);
    if (!target) {
      throw new RoomError("Không tìm thấy người chơi này trong phòng.", 404);
    }

    const isTargetOnline = !getSupabaseAdmin()
      ? target.isOnline
      : Array.isArray(options?.onlinePlayerIds) &&
        options.onlinePlayerIds.includes(target.id);
    if (isTargetOnline) {
      throw new RoomError(
        "Người chơi này hiện vẫn đang online trong phòng, không thể xin vào lại thay họ.",
        409
      );
    }

    const now = Date.now();
    room.pendingRejoins = filterActiveRejoins(room.pendingRejoins, now).filter(
      (r) => !(r.targetPlayerId === target.id && r.status === "pending")
    );

    const requestId = crypto.randomUUID();
    const publicId = crypto.randomUUID();

    room.pendingRejoins.push({
      requestId,
      publicId,
      targetPlayerId: target.id,
      targetPlayerName: target.name,
      avatarColor: target.avatarColor,
      status: "pending",
      requestedAt: now,
    });

    await persistRoom(room);
    return {
      requestId,
      publicId,
      targetPlayerId: target.id,
      targetPlayerName: target.name,
      isTargetHost: target.isHost,
    };
  });
}

export async function resolveRejoinRequest(
  rawCode: string,
  hostPlayerId: string,
  publicId: string,
  approve: boolean,
  options?: { onlinePlayerIds?: string[] }
): Promise<ClientRoomState> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    const host = room.players.find((p) => p.id === hostPlayerId);
    if (!host?.isHost) {
      throw new RoomError("Chỉ chủ phòng mới có thể duyệt yêu cầu vào lại.", 403);
    }
    if (room.status !== "playing") {
      throw new RoomError("Ván đấu hiện không ở trạng thái đang chơi.");
    }

    const now = Date.now();
    room.pendingRejoins = filterActiveRejoins(room.pendingRejoins, now);
    const reqIdx = room.pendingRejoins.findIndex(
      (r) => r.publicId === publicId && r.status === "pending"
    );
    if (reqIdx === -1) {
      throw new RoomError("Yêu cầu vào lại đã hết hạn hoặc đã được xử lý.");
    }

    const req = room.pendingRejoins[reqIdx];
    if (approve) {
      const target = room.players.find((p) => p.id === req.targetPlayerId);
      if (!target) {
        room.pendingRejoins.splice(reqIdx, 1);
        await persistRoom(room);
        throw new RoomError("Người chơi này không còn trong phòng.", 404);
      }

      const isTargetOnline = !getSupabaseAdmin()
        ? target.isOnline
        : Array.isArray(options?.onlinePlayerIds) &&
          options.onlinePlayerIds.includes(target.id);
      if (isTargetOnline) {
        room.pendingRejoins.splice(reqIdx, 1);
        await persistRoom(room);
        throw new RoomError(
          "Người chơi này đã kết nối lại và đang online trong phòng.",
          409
        );
      }
    }

    req.status = approve ? "approved" : "rejected";
    await persistRoom(room);
    return serializeRoomForPlayer(room, hostPlayerId);
  });
}

export type ClaimRejoinResult =
  | { status: "pending" | "rejected" | "expired" }
  | {
      status: "approved";
      code: string;
      playerId: string;
      playerName: string;
      state: ClientRoomState;
    };

export async function claimRejoinRequest(
  rawCode: string,
  requestId: string
): Promise<ClaimRejoinResult> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    const now = Date.now();
    room.pendingRejoins = filterActiveRejoins(room.pendingRejoins, now);
    const idx = room.pendingRejoins.findIndex((r) => r.requestId === requestId);
    if (idx === -1) {
      return { status: "expired" };
    }

    const req = room.pendingRejoins[idx];
    if (req.status === "pending") {
      return { status: "pending" };
    }

    room.pendingRejoins.splice(idx, 1);

    if (req.status === "rejected") {
      await persistRoom(room);
      return { status: "rejected" };
    }

    const target = room.players.find((p) => p.id === req.targetPlayerId);
    if (!target) {
      await persistRoom(room);
      return { status: "expired" };
    }

    target.isOnline = true;
    target.lastSeenAt = now;
    await persistRoom(room);

    return {
      status: "approved",
      code: room.code,
      playerId: target.id,
      playerName: target.name,
      state: serializeRoomForPlayer(room, target.id),
    };
  });
}

export async function cancelRejoinRequest(
  rawCode: string,
  requestId: string
): Promise<void> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    const before = room.pendingRejoins.length;
    room.pendingRejoins = room.pendingRejoins.filter(
      (r) => r.requestId !== requestId
    );
    if (room.pendingRejoins.length !== before) {
      await persistRoom(room);
    }
  });
}

export async function removePlayer(
  rawCode: string,
  actorId: string,
  targetPlayerId: string,
  onlinePlayerIds?: string[],
  options?: { allowDuringPlaying?: boolean }
): Promise<ClientRoomState | null> {
  return withRetry(async () => {
    const room = await loadRoomOrThrow(rawCode);
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor) {
      throw new RoomError("Không tìm thấy người chơi.", 403);
    }

    const isSelfLeave = actorId === targetPlayerId;
    if (!isSelfLeave && !actor.isHost) {
      throw new RoomError(
        "Chỉ chủ phòng mới có thể mời người khác ra khỏi phòng.",
        403
      );
    }
    if (!isSelfLeave && room.status === "playing") {
      if (
        !(actor.isHost && options?.allowDuringPlaying && room.players.length > 1)
      ) {
        throw new RoomError("Không thể xóa người chơi khi ván đấu đang diễn ra.");
      }
    }

    const targetIndex = room.players.findIndex((p) => p.id === targetPlayerId);
    if (targetIndex === -1) {
      throw new RoomError("Người chơi không còn trong phòng.");
    }

    const [removed] = room.players.splice(targetIndex, 1);
    delete room.votes[removed.id];
    for (const [voterId, targetId] of Object.entries(room.votes)) {
      if (targetId === removed.id) {
        delete room.votes[voterId];
      }
    }
    room.turnOrder = room.turnOrder.filter((id) => id !== removed.id);
    room.pendingRejoins = room.pendingRejoins.filter(
      (r) => r.targetPlayerId !== removed.id
    );

    if (room.players.length === 0) {
      await deleteRoomCompletely(room.code);
      return null;
    }

    // Nếu chủ phòng thoát: tự động chuyển quyền chủ phòng cho người chơi tiếp theo trong danh sách
    // (trong lúc đang chơi ưu tiên người online và chưa bị loại trước, rồi tới online, rồi tới người kế tiếp)
    if (removed.isHost) {
      const rotated = [
        ...room.players.slice(targetIndex),
        ...room.players.slice(0, targetIndex),
      ];
      const onlineSet =
        onlinePlayerIds && onlinePlayerIds.length > 0
          ? new Set(onlinePlayerIds)
          : null;
      const nextHost =
        (room.status === "playing" && onlineSet
          ? rotated.find((p) => !p.isEliminated && onlineSet.has(p.id))
          : undefined) ??
        (onlineSet ? rotated.find((p) => onlineSet.has(p.id)) : undefined) ??
        (room.status === "playing"
          ? rotated.find((p) => !p.isEliminated)
          : undefined) ??
        rotated[0];
      nextHost.isHost = true;
    }

    if (room.status === "playing") {
      if (room.pendingWhiteHatGuess?.playerId === removed.id) {
        room.pendingWhiteHatGuess = null;
        advanceOrFinishAfterElimination(room);
      } else {
        const winnerResult = evaluateWinner(room);
        if (winnerResult) {
          room.status = "finished";
          room.result = winnerResult;
          room.turnOrder = [];
          room.pendingRejoins = [];
        } else if (!room.pendingWhiteHatGuess) {
          const alivePlayers = room.players.filter((p) => !p.isEliminated);
          if (
            alivePlayers.length > 0 &&
            alivePlayers.every((p) => Boolean(room.votes[p.id]))
          ) {
            finalizeCurrentRoundInternal(room);
          }
        }
      }
    }

    await persistRoom(room, { removedPlayerId: removed.id });
    return isSelfLeave ? null : serializeRoomForPlayer(room, actorId);
  });
}
