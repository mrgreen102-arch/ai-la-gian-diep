const SAVED_NAME_KEY = "spy_game_player_name";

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
  } catch {
    // ignore storage errors
  }
}

export function clearRoomSession(code: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(roomSessionKey(code));
  } catch {
    // ignore storage errors
  }
}
