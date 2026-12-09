"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { RealtimeChannel } from "@supabase/supabase-js";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Loader2,
  LogOut,
  UserRound,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import {
  clearRoomSession,
  getRoomSession,
  getSavedPlayerName,
  savePlayerName,
  saveRoomSession,
} from "@/lib/clientStorage";
import {
  getSupabaseBrowserClient,
  isSupabaseClientConfigured,
} from "@/lib/supabaseClient";
import { FinishedView } from "@/components/room/FinishedView";
import { LobbyView } from "@/components/room/LobbyView";
import { PlayingView } from "@/components/room/PlayingView";
import { RulesModal } from "@/components/room/RulesModal";
import { TransferHostModal } from "@/components/room/TransferHostModal";
import type { ClientRoomState, RoomSettings } from "@/types/game";

interface RoomClientProps {
  rawCode: string;
}

const HOST_OFFLINE_GRACE_MS = 10000;

export function RoomClient({ rawCode }: RoomClientProps) {
  const router = useRouter();
  const code = rawCode.trim().toUpperCase();

  const [playerId, setPlayerId] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [room, setRoom] = useState<ClientRoomState | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [transferModalMode, setTransferModalMode] = useState<
    "transfer_only" | "transfer_and_leave" | null
  >(null);

  // Supabase Presence tracking
  const [presenceOnlineIds, setPresenceOnlineIds] = useState<string[] | null>(
    null
  );
  const channelRef = useRef<RealtimeChannel | null>(null);
  const hostTransferTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

  const [joinName, setJoinName] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const wasJoinedRef = useRef(false);
  const fetchSeqRef = useRef(0);

  const fetchRoom = useCallback(
    async (pid: string | null) => {
      const seq = ++fetchSeqRef.current;
      try {
        const query = pid ? `?playerId=${encodeURIComponent(pid)}` : "";
        const res = await fetch(`/api/rooms/${code}${query}`, {
          cache: "no-store",
        });
        const data = (await res.json()) as {
          state?: ClientRoomState;
          error?: string;
        };
        if (seq !== fetchSeqRef.current) return;
        if (!res.ok || !data.state) {
          setNotFoundError(data.error ?? "Không tìm thấy phòng chơi này.");
          setRoom(null);
          return;
        }
        setNotFoundError(null);
        setRoom(data.state);

        if (pid && !data.state.me) {
          clearRoomSession(code);
          setPlayerId(null);
          if (wasJoinedRef.current) {
            setJoinError("Bạn không còn trong phòng chơi này.");
            wasJoinedRef.current = false;
          }
        } else if (data.state.me) {
          wasJoinedRef.current = true;
          saveRoomSession(code, data.state.me.id, data.state.me.name);
        }
      } catch {
        if (seq !== fetchSeqRef.current) return;
        setNotFoundError("Không thể kết nối đến máy chủ.");
      } finally {
        if (seq === fetchSeqRef.current) {
          setLoading(false);
        }
      }
    },
    [code]
  );

  // Khôi phục playerId & playerName từ localStorage theo từng roomCode khi reload / mở lại máy
  useEffect(() => {
    const session = getRoomSession(code);
    const fallbackName = getSavedPlayerName();
    setJoinName(session?.playerName ?? fallbackName);
    const savedPid = session?.playerId ?? null;
    setPlayerId(savedPid);
    setSessionReady(true);
    void fetchRoom(savedPid);
  }, [code, fetchRoom]);

  // Đồng bộ thời gian thực: ưu tiên Supabase Realtime (Postgres Changes + Broadcast + Presence),
  // fallback sang SSE nội bộ nếu chưa cấu hình Supabase env
  useEffect(() => {
    if (!sessionReady || notFoundError) return;

    const useSupabase = isSupabaseClientConfigured();
    const supabase = useSupabase ? getSupabaseBrowserClient() : null;

    if (supabase) {
      const channel = supabase.channel(`room:${code}`, {
        config: {
          presence: {
            key: playerId ?? `guest-${Math.random().toString(36).slice(2, 8)}`,
          },
        },
      });
      channelRef.current = channel;

      const syncPresence = () => {
        const state = channel.presenceState<{
          playerId?: string | null;
          name?: string;
        }>();
        const ids = new Set<string>();
        for (const entries of Object.values(state)) {
          for (const entry of entries) {
            if (entry.playerId) ids.add(entry.playerId);
          }
        }
        setPresenceOnlineIds(Array.from(ids));
      };

      channel
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "room_sync_signals",
            filter: `room_code=eq.${code}`,
          },
          () => {
            void fetchRoom(playerId);
          }
        )
        .on("broadcast", { event: "room_ping" }, () => {
          void fetchRoom(playerId);
        })
        .on("presence", { event: "sync" }, syncPresence)
        .on("presence", { event: "join" }, syncPresence)
        .on("presence", { event: "leave" }, syncPresence)
        .subscribe(async (status) => {
          if (status === "SUBSCRIBED") {
            setIsConnected(true);
            if (playerId) {
              const session = getRoomSession(code);
              await channel.track({
                playerId,
                name: session?.playerName ?? "",
                onlineAt: Date.now(),
              });
            }
          } else if (
            status === "CHANNEL_ERROR" ||
            status === "TIMED_OUT" ||
            status === "CLOSED"
          ) {
            setIsConnected(false);
          }
        });

      const handleVisibility = () => {
        if (document.visibilityState === "visible") {
          void fetchRoom(playerId);
        }
      };
      document.addEventListener("visibilitychange", handleVisibility);

      return () => {
        channelRef.current = null;
        document.removeEventListener("visibilitychange", handleVisibility);
        void supabase.removeChannel(channel);
      };
    }

    // Fallback SSE khi chưa cấu hình biến môi trường Supabase
    const query = playerId ? `?playerId=${encodeURIComponent(playerId)}` : "";
    const es = new EventSource(`/api/rooms/${code}/events${query}`);

    es.onopen = () => {
      setIsConnected(true);
    };

    es.addEventListener("state", (event) => {
      try {
        const nextState = JSON.parse(event.data) as ClientRoomState;
        setRoom(nextState);
        setLoading(false);
        setIsConnected(true);

        if (playerId && !nextState.me) {
          clearRoomSession(code);
          setPlayerId(null);
          if (wasJoinedRef.current) {
            setJoinError("Bạn đã rời hoặc được mời ra khỏi phòng.");
            wasJoinedRef.current = false;
          }
        } else if (nextState.me) {
          wasJoinedRef.current = true;
          saveRoomSession(code, nextState.me.id, nextState.me.name);
        }
      } catch {
        // ignore malformed payload
      }
    });

    es.onerror = () => {
      setIsConnected(false);
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void fetchRoom(playerId);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      es.close();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [code, playerId, sessionReady, notFoundError, fetchRoom]);

  // Hợp nhất trạng thái Online từ Supabase Presence vào danh sách người chơi
  const effectiveRoom = useMemo<ClientRoomState | null>(() => {
    if (!room) return null;
    if (!presenceOnlineIds) return room;
    const onlineSet = new Set(presenceOnlineIds);
    return {
      ...room,
      players: room.players.map((p) => ({
        ...p,
        isOnline: onlineSet.has(p.id) || p.id === playerId,
      })),
    };
  }, [room, presenceOnlineIds, playerId]);

  const sendAction = useCallback(
    async (
      type: string,
      payload: Record<string, unknown> = {},
      silent = false
    ): Promise<boolean> => {
      if (!playerId) return false;
      if (!silent) {
        setActionError(null);
        setBusyAction(type);
      }
      try {
        const res = await fetch(`/api/rooms/${code}/action`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type, playerId, ...payload }),
        });
        const data = (await res.json()) as {
          state?: ClientRoomState | null;
          error?: string;
        };
        if (!res.ok) {
          if (!silent) {
            setActionError(data.error ?? "Không thể thực hiện thao tác.");
          }
          return false;
        }
        if (data.state) {
          setRoom(data.state);
        }
        // Gửi broadcast nudge ngay lập tức cho các client cùng channel
        if (channelRef.current) {
          void channelRef.current.send({
            type: "broadcast",
            event: "room_ping",
            payload: { at: Date.now() },
          });
        }
        return true;
      } catch {
        if (!silent) {
          setActionError("Mất kết nối máy chủ. Vui lòng thử lại.");
        }
        return false;
      } finally {
        if (!silent) {
          setBusyAction(null);
        }
      }
    },
    [code, playerId]
  );

  // Tự động chuyển quyền chủ phòng nếu chủ phòng hiện tại rời đi / mất kết nối quá grace period
  useEffect(() => {
    if (hostTransferTimerRef.current) {
      clearTimeout(hostTransferTimerRef.current);
      hostTransferTimerRef.current = null;
    }

    if (!effectiveRoom || !playerId || !presenceOnlineIds) return;
    const me = effectiveRoom.me;
    if (!me || me.isHost) return;

    const currentHost = effectiveRoom.players.find((p) => p.isHost);
    if (!currentHost) return;

    const onlineSet = new Set(presenceOnlineIds);
    onlineSet.add(playerId);

    if (onlineSet.has(currentHost.id)) {
      return;
    }

    // Chỉ người chơi online đầu tiên trong danh sách đứng ra kích hoạt chuyển quyền để tránh gọi trùng
    const firstOnlineCandidate = effectiveRoom.players.find(
      (p) => !p.isHost && onlineSet.has(p.id)
    );
    if (!firstOnlineCandidate || firstOnlineCandidate.id !== playerId) {
      return;
    }

    hostTransferTimerRef.current = setTimeout(() => {
      void sendAction(
        "claim_host_if_offline",
        { onlinePlayerIds: Array.from(onlineSet) },
        true
      );
    }, HOST_OFFLINE_GRACE_MS);

    return () => {
      if (hostTransferTimerRef.current) {
        clearTimeout(hostTransferTimerRef.current);
        hostTransferTimerRef.current = null;
      }
    };
  }, [effectiveRoom, playerId, presenceOnlineIds, sendAction]);

  async function handleJoinViaLink(e: React.FormEvent) {
    e.preventDefault();
    setJoinError(null);
    const trimmed = joinName.trim();
    if (!trimmed) {
      setJoinError("Vui lòng nhập tên hiển thị của bạn.");
      return;
    }

    setJoining(true);
    try {
      const existingSession = getRoomSession(code);
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName: trimmed,
          playerId: existingSession?.playerId,
        }),
      });
      const data = (await res.json()) as {
        playerId?: string;
        state?: ClientRoomState;
        error?: string;
      };
      if (!res.ok || !data.playerId || !data.state) {
        setJoinError(data.error ?? "Không thể tham gia phòng.");
        return;
      }

      savePlayerName(trimmed);
      saveRoomSession(code, data.playerId, trimmed);
      wasJoinedRef.current = true;
      setPlayerId(data.playerId);
      setRoom(data.state);

      if (channelRef.current) {
        void channelRef.current.send({
          type: "broadcast",
          event: "room_ping",
          payload: { at: Date.now() },
        });
      }
    } catch {
      setJoinError("Không thể kết nối máy chủ.");
    } finally {
      setJoining(false);
    }
  }

  async function leaveRoomNow() {
    if (playerId) {
      await sendAction("remove_player", {
        targetPlayerId: playerId,
        onlinePlayerIds: presenceOnlineIds ?? undefined,
      });
      clearRoomSession(code);
    }
    router.push("/");
  }

  async function handleLeaveRoom() {
    if (
      effectiveRoom?.me?.isHost &&
      effectiveRoom.players.length > 1
    ) {
      setTransferModalMode("transfer_and_leave");
      return;
    }
    await leaveRoomNow();
  }

  async function handleConfirmTransferHost(targetPlayerId: string) {
    const mode = transferModalMode;
    const ok = await sendAction("transfer_host", { targetPlayerId });
    if (!ok) return;
    setTransferModalMode(null);
    if (mode === "transfer_and_leave") {
      await leaveRoomNow();
    }
  }

  async function handleUpdateSettings(patch: Partial<RoomSettings>) {
    await sendAction("update_settings", { settings: patch });
  }

  async function handleStartMatch(pendingSettings?: Partial<RoomSettings>) {
    if (pendingSettings) {
      const ok = await sendAction("update_settings", {
        settings: pendingSettings,
      });
      if (!ok) return;
    }
    await sendAction("start_match");
  }

  async function handlePlayNewGame() {
    if (!effectiveRoom) return;
    if (effectiveRoom.settings.wordSource === "custom") {
      await sendAction("update_settings", {
        settings: { customWordA: "", customWordB: "" },
      });
      await sendAction("return_to_lobby");
      return;
    }
    await sendAction("start_match");
  }

  async function handleResetAndPlay() {
    const resetOk = await sendAction("reset_used_words");
    if (resetOk) {
      await sendAction("start_match");
    }
  }

  if (loading) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col items-center justify-center px-4 text-center">
        <Loader2 className="h-8 w-8 animate-spin text-[#e85d3f]" />
        <p className="mt-3 text-sm font-medium text-[#9ba1ae]">
          Đang tải phòng <span className="font-bold text-[#f4f1ea]">{code}</span>...
        </p>
      </main>
    );
  }

  if (notFoundError || !effectiveRoom) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col items-center justify-center px-4 text-center">
        <div className="w-full rounded-3xl border border-[#262a34] bg-[#161920] p-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e85d3f]/15 text-[#e85d3f]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-extrabold text-[#f4f1ea]">
            Không thể vào phòng
          </h1>
          <p className="mt-2 text-sm text-[#9ba1ae]">
            {notFoundError ?? "Phòng chơi không tồn tại hoặc đã đóng."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#e85d3f] px-5 py-3.5 text-sm font-bold text-[#fffaf5] transition-transform duration-150 active:scale-[0.98]"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay về trang chủ
          </Link>
        </div>
      </main>
    );
  }

  if (!effectiveRoom.me) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col justify-center px-4 py-8">
        <div className="rounded-3xl border border-[#262a34] bg-[#161920] p-6">
          <div className="space-y-1 text-center">
            <p className="text-xs font-medium text-[#9ba1ae]">
              Lời mời vào phòng
            </p>
            <h1 className="text-3xl font-extrabold tracking-[0.18em] text-[#e5a93c]">
              {effectiveRoom.code}
            </h1>
            <p className="text-xs text-[#9ba1ae]">
              Hiện có {effectiveRoom.players.length} người chơi trong phòng
              {effectiveRoom.status === "playing" ? " (đang trong ván đấu)" : ""}
            </p>
          </div>

          <form onSubmit={handleJoinViaLink} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="invite-player-name"
                className="flex items-center gap-1.5 text-sm font-semibold text-[#f4f1ea]"
              >
                <UserRound className="h-4 w-4 text-[#e85d3f]" />
                Tên của bạn
              </label>
              <input
                id="invite-player-name"
                type="text"
                value={joinName}
                onChange={(e) => {
                  setJoinName(e.target.value);
                  if (joinError) setJoinError(null);
                }}
                maxLength={24}
                placeholder="Nhập tên để tham gia"
                autoFocus
                className="w-full rounded-2xl border border-[#2d323e] bg-[#0e1014] px-4 py-3.5 text-base font-medium text-[#f4f1ea] placeholder:text-[#666d7d] focus:border-[#e85d3f] focus:outline-none"
              />
            </div>

            {joinError && (
              <div className="rounded-2xl border border-[#e85d3f]/40 bg-[#e85d3f]/10 px-4 py-3 text-xs font-medium text-[#ffb4a2]">
                {joinError}
              </div>
            )}

            <button
              type="submit"
              disabled={joining || effectiveRoom.status === "playing"}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#e85d3f] px-5 py-3.5 text-base font-bold text-[#fffaf5] transition-transform duration-150 active:scale-[0.98] disabled:opacity-50"
            >
              {joining
                ? "Đang tham gia..."
                : effectiveRoom.status === "playing"
                  ? "Phòng đang chơi — hãy đợi ván sau"
                  : "Tham gia phòng ngay"}
            </button>
          </form>

          <Link
            href="/"
            className="mt-4 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#9ba1ae] hover:text-[#f4f1ea]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Về trang chủ
          </Link>
        </div>
      </main>
    );
  }

  const statusBadge =
    effectiveRoom.status === "lobby"
      ? {
          label: "Phòng chờ",
          cls: "text-[#9ba1ae]",
        }
      : effectiveRoom.status === "playing"
        ? {
            label: effectiveRoom.pendingWhiteHatGuess
              ? "Mũ Trắng đoán"
              : `Chơi • Vòng ${effectiveRoom.round}`,
            cls: effectiveRoom.pendingWhiteHatGuess
              ? "text-sky-300"
              : "text-[#e5a93c]",
          }
        : {
            label: "Kết thúc",
            cls: "text-emerald-400",
          };

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] px-3 pt-2 sm:px-4">
      {/* Top Sticky Bar */}
      <header className="sticky top-0 z-20 -mx-3 mb-4 border-b border-[#262a34] bg-[#0e1014]/95 px-3 py-2.5 backdrop-blur-md sm:-mx-4 sm:px-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-sm font-extrabold tracking-[0.14em] text-[#e5a93c]">
              {effectiveRoom.code}
            </span>
            <span className="text-[#2d323e]">/</span>
            <span className={`truncate text-xs font-semibold ${statusBadge.cls}`}>
              {statusBadge.label}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#2d323e] bg-[#161920] px-2.5 text-xs font-semibold text-[#f4f1ea] transition-colors duration-150 hover:bg-[#20242e]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#e5a93c]" />
              Luật
            </button>

            <span
              title={
                isConnected
                  ? "Đã kết nối thời gian thực"
                  : "Đang kết nối lại..."
              }
              className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border ${
                isConnected
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                  : "border-[#e5a93c]/30 bg-[#e5a93c]/10 text-[#e5a93c]"
              }`}
            >
              {isConnected ? (
                <Wifi className="h-3.5 w-3.5" />
              ) : (
                <WifiOff className="h-3.5 w-3.5" />
              )}
            </span>

            <button
              type="button"
              onClick={() => void handleLeaveRoom()}
              title="Rời phòng"
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#2d323e] bg-[#161920] px-2.5 text-xs font-semibold text-[#9ba1ae] transition-colors duration-150 hover:border-[#e85d3f]/50 hover:text-[#ffb4a2]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Rời
            </button>
          </div>
        </div>
      </header>

      {/* Action Error Banner */}
      {actionError && (
        <div
          role="alert"
          className="mb-4 flex items-start justify-between gap-2 rounded-2xl border border-[#e85d3f]/40 bg-[#e85d3f]/10 px-3.5 py-3 text-xs font-medium text-[#ffb4a2]"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="shrink-0 text-[#ffb4a2] hover:text-white"
            aria-label="Đóng thông báo"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Room Status Views */}
      {effectiveRoom.status === "lobby" && (
        <LobbyView
          room={effectiveRoom}
          busyAction={busyAction}
          onUpdateSettings={handleUpdateSettings}
          onStartMatch={handleStartMatch}
          onResetUsedWords={async () => {
            await sendAction("reset_used_words");
          }}
          onKickPlayer={async (targetPlayerId) => {
            await sendAction("remove_player", { targetPlayerId });
          }}
          onOpenTransferHost={() => setTransferModalMode("transfer_only")}
        />
      )}

      {effectiveRoom.status === "playing" && (
        <PlayingView
          room={effectiveRoom}
          busyAction={busyAction}
          onCastVote={async (targetPlayerId) => {
            await sendAction("cast_vote", { targetPlayerId });
          }}
          onFinalizeVote={async () => {
            await sendAction("finalize_vote");
          }}
          onSubmitWhiteHatGuess={async (guess) => {
            await sendAction("white_hat_guess", { guess });
          }}
          onSkipWhiteHatGuess={async () => {
            await sendAction("white_hat_guess", { skip: true });
          }}
          onReturnToLobby={async () => {
            await sendAction("return_to_lobby");
          }}
          onOpenTransferHost={() => setTransferModalMode("transfer_only")}
        />
      )}

      {effectiveRoom.status === "finished" && (
        <FinishedView
          room={effectiveRoom}
          busyAction={busyAction}
          onPlayNewGame={handlePlayNewGame}
          onReturnToLobby={async () => {
            await sendAction("return_to_lobby");
          }}
          onResetAndPlay={handleResetAndPlay}
          onOpenTransferHost={() => setTransferModalMode("transfer_only")}
        />
      )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      {effectiveRoom.me && (
        <TransferHostModal
          mode={transferModalMode}
          roomStatus={effectiveRoom.status}
          players={effectiveRoom.players}
          myId={effectiveRoom.me.id}
          busy={busyAction !== null}
          onClose={() => setTransferModalMode(null)}
          onConfirmTransfer={handleConfirmTransferHost}
          onAutoLeave={async () => {
            setTransferModalMode(null);
            await leaveRoomNow();
          }}
        />
      )}
    </div>
  );
}
