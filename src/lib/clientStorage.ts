const SAVED_NAME_KEY = "spy_game_player_name";
const LAST_ROOM_KEY = "spy_game_last_room_code";
const ROOM_SESSION_TTL_MS = 6 * 60 * 60 * 1000;

export interface RoomSession {
  playerId: string;
  playerName: string;
  savedAt: number;
}

function roomSessionKey(code: string): string {
  return `spy_room_${code.trim().toUpperCase()}_session`;
}

export function getSavedPlayerName(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(SAVED_NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function savePlayerName(name: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SAVED_NAME_KEY, name.trim());
  } catch {
    // ignore storage errors
  }
}

export function getRoomSession(code: string): RoomSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(roomSessionKey(code));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RoomSession>;
    if (!parsed.playerId || !parsed.playerName) return null;
    return {
      playerId: parsed.playerId,
      playerName: parsed.playerName,
      savedAt: parsed.savedAt ?? Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveRoomSession(
  code: string,
  playerId: string,
  playerName: string
): void {
  if (typeof window === "undefined") return;
  try {
    const session: RoomSession = {
      playerId,
      playerName: playerName.trim(),
      savedAt: Date.now(),
    };
    window.localStorage.setItem(roomSessionKey(code), JSON.stringify(session));
    savePlayerName(playerName);
    setLastActiveRoomCode(code);
  } catch {
    // ignore storage errors
  }
}

export function clearRoomSession(code: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(roomSessionKey(code));
    clearLastActiveRoomCode(code);
  } catch {
    // ignore storage errors
  }
}

export function getLastActiveRoomCode(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_ROOM_KEY);
    if (!raw) return null;
    const cleaned = raw.trim().toUpperCase();
    return cleaned.length > 0 ? cleaned : null;
  } catch {
    return null;
  }
}

export function setLastActiveRoomCode(code: string): void {
  if (typeof window === "undefined") return;
  try {
    const cleaned = code.trim().toUpperCase();
    if (cleaned) {
      window.localStorage.setItem(LAST_ROOM_KEY, cleaned);
    }
  } catch {
    // ignore storage errors
  }
}

export function clearLastActiveRoomCode(code?: string): void {
  if (typeof window === "undefined") return;
  try {
    if (code) {
      const current = getLastActiveRoomCode();
      if (current && current !== code.trim().toUpperCase()) {
        return;
      }
    }
    window.localStorage.removeItem(LAST_ROOM_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getLastActiveRoomSession(): {
  code: string;
  session: RoomSession;
} | null {
  if (typeof window === "undefined") return null;
  const code = getLastActiveRoomCode();
  if (!code) return null;
  const session = getRoomSession(code);
  if (!session) return null;
  if (Date.now() - session.savedAt >= ROOM_SESSION_TTL_MS) {
    return null;
  }
  return { code, session };
}
