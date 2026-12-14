"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { RealtimeChannel } from "@supabase/supabase-js";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldAlert,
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
import type { ClientRoomState, RoomSettings, RoomStatus } from "@/types/game";

interface RoomClientProps {
  rawCode: string;
}

const HOST_OFFLINE_GRACE_MS = 15000;

function normalizeNameForCompare(raw: string): string {
  return raw
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

interface PendingRejoinSession {
  requestId: string;
  publicId: string;
  targetPlayerId: string;
  targetPlayerName: string;
  isTargetHost: boolean;
}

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
  const [leavePlayingModalOpen, setLeavePlayingModalOpen] = useState(false);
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

  const [selectedRejoinPlayerId, setSelectedRejoinPlayerId] = useState<
    string | null
  >(null);
  const [pendingRejoin, setPendingRejoin] =
    useState<PendingRejoinSession | null>(null);
  const [rejoinActionBusy, setRejoinActionBusy] = useState(false);
  const [rejoinError, setRejoinError] = useState<string | null>(null);

  const wasJoinedRef = useRef(false);
  const fetchSeqRef = useRef(0);
  const claimingRejoinRef = useRef(false);
  const playerIdRef = useRef<string | null>(playerId);
  const roomStatusRef = useRef<RoomStatus | null>(null);
  const presenceKeyRef = useRef<string>(
    `tab-${Math.random().toString(36).slice(2, 10)}`
  );

  useEffect(() => {
    playerIdRef.current = playerId;
  }, [playerId]);

  useEffect(() => {
    roomStatusRef.current = room?.status ?? null;
  }, [room?.status]);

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
    const params = new URLSearchParams(window.location.search);
    const rejoinName = params.get("rejoinName")?.trim() ?? "";
    setJoinName(rejoinName || session?.playerName || fallbackName);
    const savedPid = session?.playerId ?? null;
    playerIdRef.current = savedPid;
    setPlayerId(savedPid);
    setSessionReady(true);
    void fetchRoom(savedPid);
  }, [code, fetchRoom]);

  // Đồng bộ thời gian thực qua Supabase Realtime (Postgres Changes + Broadcast + Presence)
  // Không phụ thuộc vào playerId để tránh teardown/resubscribe channel khi vừa đăng nhập/vào lại phòng
  useEffect(() => {
    if (!sessionReady || notFoundError) return;
    if (!isSupabaseClientConfigured()) return;

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let cancelled = false;
    let createdChannel: RealtimeChannel | null = null;
    let presenceSynced = false;
    let presenceFallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let hiddenUntrackTimer: ReturnType<typeof setTimeout> | null = null;

    const handlePageHideOrUnload = () => {
      if (hiddenUntrackTimer) {
        clearTimeout(hiddenUntrackTimer);
        hiddenUntrackTimer = null;
      }
      if (channelRef.current) {
        void channelRef.current.untrack().catch(() => undefined);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        if (hiddenUntrackTimer) {
          clearTimeout(hiddenUntrackTimer);
          hiddenUntrackTimer = null;
        }
        const activePid = playerIdRef.current;
        if (channelRef.current && activePid) {
          const session = getRoomSession(code);
          void channelRef.current.track({
            playerId: activePid,
            name: session?.playerName ?? "",
            onlineAt: Date.now(),
          });
        }
        void fetchRoom(activePid);
      } else if (document.visibilityState === "hidden") {
        if (roomStatusRef.current === "playing" && playerIdRef.current) {
          if (hiddenUntrackTimer) {
            clearTimeout(hiddenUntrackTimer);
          }
          hiddenUntrackTimer = setTimeout(() => {
            if (document.visibilityState === "hidden" && channelRef.current) {
              void channelRef.current.untrack().catch(() => undefined);
            }
          }, 2000);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", handlePageHideOrUnload);
    window.addEventListener("beforeunload", handlePageHideOrUnload);

    async function setupChannel() {
      if (!supabase) return;
      const stale = supabase
        .getChannels()
        .find((c) => c.topic === `realtime:room:${code}`);
      if (stale) {
        await supabase.removeChannel(stale);
      }
      if (cancelled) return;

      const channel = supabase.channel(`room:${code}`, {
        config: {
          presence: {
            key: presenceKeyRef.current,
          },
        },
      });
      createdChannel = channel;
      channelRef.current = channel;

      const syncPresence = () => {
        presenceSynced = true;
        if (presenceFallbackTimer) {
          clearTimeout(presenceFallbackTimer);
          presenceFallbackTimer = null;
        }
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
            void fetchRoom(playerIdRef.current);
          }
        )
        .on("broadcast", { event: "room_ping" }, () => {
          void fetchRoom(playerIdRef.current);
        })
        .on("presence", { event: "sync" }, syncPresence)
        .on("presence", { event: "join" }, syncPresence)
        .on("presence", { event: "leave" }, syncPresence)
        .subscribe(async (status) => {
          if (cancelled) return;
          if (status === "SUBSCRIBED") {
            setIsConnected(true);
            const activePid = playerIdRef.current;
            if (activePid) {
              const session = getRoomSession(code);
              await channel.track({
                playerId: activePid,
                name: session?.playerName ?? "",
                onlineAt: Date.now(),
              });
            }
            if (!presenceSynced && !presenceFallbackTimer) {
              presenceFallbackTimer = setTimeout(() => {
                if (!presenceSynced && !cancelled) {
                  syncPresence();
                }
              }, 1500);
            }
          } else if (
            status === "CHANNEL_ERROR" ||
            status === "TIMED_OUT" ||
            status === "CLOSED"
          ) {
            setIsConnected(false);
          }
        });
    }

    void setupChannel();

    return () => {
      cancelled = true;
      if (presenceFallbackTimer) {
        clearTimeout(presenceFallbackTimer);
        presenceFallbackTimer = null;
      }
      if (hiddenUntrackTimer) {
        clearTimeout(hiddenUntrackTimer);
        hiddenUntrackTimer = null;
      }
      channelRef.current = null;
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", handlePageHideOrUnload);
      window.removeEventListener("beforeunload", handlePageHideOrUnload);
      if (createdChannel) {
        void supabase.removeChannel(createdChannel);
      }
    };
  }, [code, sessionReady, notFoundError, fetchRoom]);

  // Cập nhật Presence track khi playerId thay đổi trên channel đang mở
  useEffect(() => {
    if (!isSupabaseClientConfigured() || !isConnected || !channelRef.current) {
      return;
    }
    const channel = channelRef.current;
    if (playerId) {
      const session = getRoomSession(code);
      void channel.track({
        playerId,
        name: session?.playerName ?? "",
        onlineAt: Date.now(),
      });
    } else {
      void channel.untrack().catch(() => undefined);
    }
  }, [code, playerId, isConnected]);

  // Fallback SSE khi chưa cấu hình biến môi trường Supabase
  useEffect(() => {
    if (!sessionReady || notFoundError) return;
    if (isSupabaseClientConfigured()) return;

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

  const getLatestOnlineIds = useCallback((): string[] | undefined => {
    if (presenceOnlineIds === null) return undefined;
    if (channelRef.current) {
      const state = channelRef.current.presenceState<{
        playerId?: string | null;
      }>();
      const ids = new Set<string>();
      for (const entries of Object.values(state)) {
        for (const entry of entries) {
          if (entry.playerId) ids.add(entry.playerId);
        }
      }
      return Array.from(ids);
    }
    return presenceOnlineIds;
  }, [presenceOnlineIds]);

  const sendRoomPing = useCallback(() => {
    if (channelRef.current) {
      void channelRef.current.send({
        type: "broadcast",
        event: "room_ping",
        payload: { at: Date.now() },
      });
    }
  }, []);

  const claimPendingRejoin = useCallback(
    async (requestId: string) => {
      if (claimingRejoinRef.current) return;
      claimingRejoinRef.current = true;
      try {
        const res = await fetch(`/api/rooms/${code}/rejoin`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "claim", requestId }),
        });
        const data = (await res.json()) as {
          status?: "pending" | "approved" | "rejected" | "expired";
          playerId?: string;
          playerName?: string;
          state?: ClientRoomState;
          error?: string;
        };
        if (!res.ok) return;

        if (data.status === "approved" && data.playerId && data.state) {
          const finalName = data.playerName ?? data.state.me?.name ?? "";
          saveRoomSession(code, data.playerId, finalName);
          wasJoinedRef.current = true;
          setPendingRejoin(null);
          setRejoinError(null);
          setPlayerId(data.playerId);
          setRoom(data.state);
          sendRoomPing();
        } else if (data.status === "rejected") {
          setPendingRejoin(null);
          setRejoinError(
            "Chủ phòng đã từ chối yêu cầu vào lại. Hãy chọn đúng tên của bạn hoặc nhờ chủ phòng xác nhận."
          );
        } else if (data.status === "expired") {
          setPendingRejoin(null);
          setRejoinError("Yêu cầu vào lại đã hết hạn. Vui lòng gửi lại.");
        }
      } catch {
        // ignore transient network errors while polling
      } finally {
        claimingRejoinRef.current = false;
      }
    },
    [code, sendRoomPing]
  );

  // Tự chọn ứng viên vào lại (CHỈ trong danh sách người đang mất kết nối)
  useEffect(() => {
    if (!effectiveRoom || effectiveRoom.me || effectiveRoom.status !== "playing") {
      if (pendingRejoin) setPendingRejoin(null);
      return;
    }
    const waitingPresence =
      isSupabaseClientConfigured() && presenceOnlineIds === null;
    if (waitingPresence) return;

    const offlinePlayers = effectiveRoom.players.filter((p) => !p.isOnline);
    if (
      selectedRejoinPlayerId &&
      offlinePlayers.some((p) => p.id === selectedRejoinPlayerId)
    ) {
      return;
    }

    const normalizedHint = normalizeNameForCompare(joinName);
    const matchedOfflineByHint = normalizedHint
      ? offlinePlayers.find(
          (p) => normalizeNameForCompare(p.name) === normalizedHint
        )
      : undefined;
    const fallback = matchedOfflineByHint ?? offlinePlayers[0] ?? null;
    setSelectedRejoinPlayerId(fallback?.id ?? null);
  }, [
    effectiveRoom,
    joinName,
    pendingRejoin,
    presenceOnlineIds,
    selectedRejoinPlayerId,
  ]);

  // Kiểm tra trạng thái duyệt yêu cầu vào lại khi room cập nhật + poll dự phòng 2.5s
  useEffect(() => {
    if (!pendingRejoin) return;
    void claimPendingRejoin(pendingRejoin.requestId);
    const timer = setInterval(() => {
      void claimPendingRejoin(pendingRejoin.requestId);
    }, 2500);
    return () => clearInterval(timer);
  }, [pendingRejoin, room, claimPendingRejoin]);

  async function submitJoinWithName(targetName: string) {
    setJoinError(null);
    const trimmed = targetName.trim();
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
          onlinePlayerIds: getLatestOnlineIds(),
        }),
      });
      const data = (await res.json()) as {
        playerId?: string;
        state?: ClientRoomState;
        redirectToRoom?: boolean;
        reason?: "playing_rejoin" | "lobby_check_presence";
        error?: string;
      };
      if (res.ok && data.redirectToRoom) {
        if (data.reason === "playing_rejoin") {
          await fetchRoom(null);
        } else {
          setJoinError(
            "Đang đồng bộ danh sách trực tuyến trong phòng, vui lòng bấm lại sau 1 giây."
          );
        }
        return;
      }
      if (!res.ok || !data.playerId || !data.state) {
        setJoinError(data.error ?? "Không thể tham gia phòng.");
        return;
      }

      const finalName = data.state.me?.name ?? trimmed;
      savePlayerName(finalName);
      saveRoomSession(code, data.playerId, finalName);
      wasJoinedRef.current = true;
      setPlayerId(data.playerId);
      setRoom(data.state);
      sendRoomPing();
    } catch {
      setJoinError("Không thể kết nối máy chủ.");
    } finally {
      setJoining(false);
    }
  }

  async function handleJoinViaLink(e: React.FormEvent) {
    e.preventDefault();
    await submitJoinWithName(joinName);
  }

  async function handleRequestPlayingRejoin() {
    if (!selectedRejoinPlayerId) {
      setRejoinError("Vui lòng chọn tên của bạn trong danh sách người đang mất kết nối.");
      return;
    }
    setRejoinError(null);
    setRejoinActionBusy(true);
    try {
      const res = await fetch(`/api/rooms/${code}/rejoin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "request",
          targetPlayerId: selectedRejoinPlayerId,
          onlinePlayerIds: getLatestOnlineIds(),
        }),
      });
      const data = (await res.json()) as {
        requestId?: string;
        publicId?: string;
        targetPlayerId?: string;
        targetPlayerName?: string;
        isTargetHost?: boolean;
        error?: string;
      };
      if (
        !res.ok ||
        !data.requestId ||
        !data.publicId ||
        !data.targetPlayerId ||
        !data.targetPlayerName
      ) {
        setRejoinError(data.error ?? "Không thể gửi yêu cầu vào lại.");
        return;
      }
      setPendingRejoin({
        requestId: data.requestId,
        publicId: data.publicId,
        targetPlayerId: data.targetPlayerId,
        targetPlayerName: data.targetPlayerName,
        isTargetHost: Boolean(data.isTargetHost),
      });
      sendRoomPing();
    } catch {
      setRejoinError("Không thể kết nối máy chủ.");
    } finally {
      setRejoinActionBusy(false);
    }
  }

  async function handleCancelPlayingRejoin() {
    if (!pendingRejoin) return;
    setRejoinActionBusy(true);
    try {
      await fetch(`/api/rooms/${code}/rejoin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancel",
          requestId: pendingRejoin.requestId,
        }),
      });
      setPendingRejoin(null);
      sendRoomPing();
    } catch {
      setRejoinError("Không thể hủy yêu cầu. Vui lòng thử lại.");
    } finally {
      setRejoinActionBusy(false);
    }
  }

  async function leaveRoomNow() {
    if (playerId) {
      const ok = await sendAction("remove_player", {
        targetPlayerId: playerId,
        onlinePlayerIds: getLatestOnlineIds(),
      });
      if (!ok) return;
      clearRoomSession(code);
    }
    router.push("/");
  }

  async function handleLeaveRoom() {
    if (effectiveRoom?.status === "playing" && effectiveRoom.me) {
      setLeavePlayingModalOpen(true);
      return;
    }
    if (
      effectiveRoom?.me?.isHost &&
      effectiveRoom.players.length > 1
    ) {
      setTransferModalMode("transfer_and_leave");
      return;
    }
    await leaveRoomNow();
  }

  async function handleTempLeavePlaying() {
    setLeavePlayingModalOpen(false);
    if (channelRef.current) {
      try {
        await channelRef.current.untrack();
      } catch {
        // ignore untrack error
      }
    }
    router.push("/");
  }

  async function handlePermanentLeavePlaying() {
    setLeavePlayingModalOpen(false);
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
    if (effectiveRoom.status === "playing") {
      const waitingPresence =
        isSupabaseClientConfigured() && presenceOnlineIds === null;
      const offlinePlayers = effectiveRoom.players.filter((p) => !p.isOnline);
      const onlinePlayers = effectiveRoom.players.filter((p) => p.isOnline);
      const selectedPlayer = offlinePlayers.find(
        (p) => p.id === selectedRejoinPlayerId
      );

      return (
        <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col justify-center px-4 py-8">
          <div className="rounded-3xl border border-[#262a34] bg-[#161920] p-6">
            <div className="space-y-1.5 text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e5a93c]/40 bg-[#e5a93c]/10 px-3 py-1 text-[11px] font-bold text-[#e5a93c]">
                <ShieldAlert className="h-3.5 w-3.5" />
                Ván đấu đang diễn ra • Vòng {effectiveRoom.round}
              </span>
              <h1 className="pt-1 text-3xl font-extrabold tracking-[0.18em] text-[#e5a93c]">
                {effectiveRoom.code}
              </h1>
              <p className="text-xs leading-relaxed text-[#9ba1ae]">
                Nếu bạn vừa bị văng hoặc tạm thoát, hãy chọn đúng tên đang mất kết nối để xin chủ phòng duyệt vào lại từ khóa cũ.
              </p>
            </div>

            {pendingRejoin ? (
              <div className="mt-6 space-y-4">
                <div className="rounded-2xl border border-[#e5a93c]/40 bg-[#e5a93c]/10 p-4 text-center">
                  <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#e5a93c]" />
                  <p className="mt-2.5 text-sm font-bold text-[#f4f1ea]">
                    Đang chờ chủ phòng duyệt cho{" "}
                    <span className="text-[#e5a93c]">
                      {pendingRejoin.targetPlayerName}
                    </span>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#9ba1ae]">
                    Hệ thống sẽ tự động đưa bạn vào lại ngay khi chủ phòng bấm chấp nhận.
                  </p>
                  {pendingRejoin.isTargetHost && (
                    <p className="mt-2 rounded-xl border border-sky-400/30 bg-sky-500/10 px-3 py-2 text-[11px] leading-relaxed text-sky-200">
                      Bạn là chủ phòng trước đó — sau khoảng 15 giây mất kết nối, quyền duyệt sẽ tự chuyển cho người chơi online kế tiếp trong phòng.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={rejoinActionBusy}
                  onClick={() => void handleCancelPlayingRejoin()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[#2d323e] bg-[#0e1014] px-4 py-3 text-xs font-semibold text-[#9ba1ae] hover:text-[#f4f1ea] disabled:opacity-50"
                >
                  <X className="h-4 w-4" />
                  Hủy yêu cầu &amp; chọn lại tên
                </button>
              </div>
            ) : waitingPresence ? (
              <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-[#262a34] bg-[#0e1014] px-4 py-8 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#e5a93c]" />
                <p className="mt-2.5 text-xs font-medium text-[#9ba1ae]">
                  Đang kiểm tra trạng thái kết nối trong phòng...
                </p>
              </div>
            ) : (
              <div className="mt-5 space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#f4f1ea]">
                      Người chơi đang mất kết nối ({offlinePlayers.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => void fetchRoom(null)}
                      className="inline-flex items-center gap-1 font-semibold text-[#e5a93c] hover:text-[#f3be59]"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Làm mới
                    </button>
                  </div>

                  {offlinePlayers.length > 0 ? (
                    <ul className="max-h-56 divide-y divide-[#262a34] overflow-y-auto rounded-2xl border border-[#262a34] bg-[#0e1014]">
                      {offlinePlayers.map((player) => {
                        const isSelected = selectedRejoinPlayerId === player.id;
                        return (
                          <li key={player.id}>
                            <button
                              type="button"
                              disabled={rejoinActionBusy}
                              onClick={() => {
                                setSelectedRejoinPlayerId(player.id);
                                setRejoinError(null);
                              }}
                              className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors duration-150 ${
                                isSelected ? "bg-[#e5a93c]/15" : "hover:bg-[#161920]"
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <div className="relative shrink-0">
                                  <div
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold text-white"
                                    style={{ backgroundColor: player.avatarColor }}
                                  >
                                    {player.name.slice(0, 1).toUpperCase()}
                                  </div>
                                  <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0e1014] bg-[#666d7d]" />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-semibold text-[#f4f1ea]">
                                    {player.name}
                                  </p>
                                  <p className="text-[11px] text-[#e5a93c]">
                                    Tạm mất kết nối
                                    {player.isEliminated ? " • Đã bị loại" : ""}
                                  </p>
                                </div>
                              </div>
                              <span
                                className={`h-4 w-4 shrink-0 rounded-full border-2 ${
                                  isSelected
                                    ? "border-[#e5a93c] bg-[#e5a93c]"
                                    : "border-[#414859]"
                                }`}
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className="rounded-2xl border border-[#262a34] bg-[#0e1014] p-4 text-xs leading-relaxed text-[#9ba1ae]">
                      Hiện không có người chơi nào đang bị mất kết nối trong ván này. Nếu bạn vừa bị văng hoặc đổi từ Zalo/Messenger sang trình duyệt khác, trạng thái sẽ tự chuyển sang tạm thoát sau 2–3 giây — danh sách sẽ tự cập nhật hoặc bạn có thể bấm{" "}
                      <strong className="text-[#e5a93c]">Làm mới</strong>. Nếu bạn đã chọn{" "}
                      <strong className="text-[#f4f1ea]">Rời hẳn khỏi ván</strong> hoặc là người mới, hãy chờ ván hiện tại kết thúc.
                    </div>
                  )}

                  {onlinePlayers.length > 0 && (
                    <div className="mt-3">
                      <p className="mb-1.5 text-[11px] font-medium text-[#666d7d]">
                        Đang trong ván (không thể chọn):
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {onlinePlayers.map((player) => (
                          <span
                            key={player.id}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#262a34] bg-[#0e1014]/60 px-2.5 py-1 text-[11px] text-[#7e8594]"
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            {player.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {rejoinError && (
                  <div className="rounded-2xl border border-[#e85d3f]/40 bg-[#e85d3f]/10 px-4 py-3 text-xs font-medium text-[#ffb4a2]">
                    {rejoinError}
                  </div>
                )}

                {offlinePlayers.length > 0 && (
                  <button
                    type="button"
                    disabled={!selectedPlayer || rejoinActionBusy}
                    onClick={() => void handleRequestPlayingRejoin()}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#e85d3f] px-5 py-3.5 text-sm font-bold text-[#fffaf5] transition-transform duration-150 active:scale-[0.98] disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {rejoinActionBusy
                      ? "Đang gửi yêu cầu..."
                      : selectedPlayer
                        ? `Xin vào lại với tên "${selectedPlayer.name}"`
                        : "Chọn tên của bạn để vào lại"}
                  </button>
                )}
              </div>
            )}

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

    const offlinePlayers = effectiveRoom.players.filter((p) => !p.isOnline);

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
            </p>
          </div>

          {offlinePlayers.length > 0 && (
            <div className="mt-5 rounded-2xl border border-[#e5a93c]/35 bg-[#e5a93c]/10 p-3.5">
              <p className="text-xs font-bold text-[#e5a93c]">
                Bị thoát giữa chừng? Chạm tên cũ để vào lại:
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {offlinePlayers.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={joining}
                    onClick={() => {
                      setJoinName(p.name);
                      void submitJoinWithName(p.name);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5a93c]/40 bg-[#0e1014] px-3 py-1.5 text-xs font-semibold text-[#f4f1ea] transition-colors hover:border-[#e5a93c] disabled:opacity-50"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: p.avatarColor }}
                    />
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleJoinViaLink} className="mt-5 space-y-4">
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
              disabled={joining}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#e85d3f] px-5 py-3.5 text-base font-bold text-[#fffaf5] transition-transform duration-150 active:scale-[0.98] disabled:opacity-50"
            >
              {joining ? "Đang tham gia..." : "Tham gia phòng ngay"}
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
          onResolveRejoin={async (publicId, approve) => {
            await sendAction("resolve_rejoin", {
              publicId,
              approve,
              onlinePlayerIds: getLatestOnlineIds(),
            });
          }}
          onRestartWithNewWords={async (options) =>
            sendAction("restart_with_new_words", options)
          }
          onKickOfflinePlayer={async (targetPlayerId) => {
            await sendAction("remove_player", {
              targetPlayerId,
              onlinePlayerIds: getLatestOnlineIds(),
              allowDuringPlaying: true,
            });
          }}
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

      {leavePlayingModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-playing-title"
        >
          <div className="w-full max-w-[430px] overflow-hidden rounded-t-3xl border border-[#262a34] bg-[#161920] sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#262a34] px-5 py-4">
              <div>
                <h2
                  id="leave-playing-title"
                  className="text-base font-extrabold text-[#f4f1ea]"
                >
                  Bạn muốn rời ván đang chơi?
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-[#9ba1ae]">
                  Chọn tạm thoát nếu bạn muốn quay lại tiếp tục ván này sau. Khi bị văng hoặc đổi trình duyệt, hệ thống luôn mặc định giữ chỗ (Tạm thoát) cho bạn.
                </p>
              </div>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => setLeavePlayingModalOpen(false)}
                aria-label="Đóng"
                className="rounded-xl border border-[#2d323e] bg-[#0e1014] p-1.5 text-[#9ba1ae] hover:text-[#f4f1ea] disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5 p-4">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleTempLeavePlaying()}
                className="w-full rounded-2xl bg-[#e5a93c] px-4 py-3 text-left transition-transform duration-150 active:scale-[0.98] disabled:opacity-50"
              >
                <span className="block text-sm font-extrabold text-[#0e1014]">
                  Tạm thoát (Giữ chỗ &amp; từ khóa để vào lại)
                </span>
                <span className="mt-0.5 block text-[11px] font-medium text-[#2c220a]">
                  Trạng thái trong phòng chuyển thành mất kết nối để bạn quay lại đúng vai trò cũ.
                </span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handlePermanentLeavePlaying()}
                className="w-full rounded-2xl border border-[#e85d3f]/45 bg-[#e85d3f]/15 px-4 py-3 text-left transition-colors hover:bg-[#e85d3f]/25 disabled:opacity-50"
              >
                <span className="block text-sm font-bold text-[#ffb4a2]">
                  Rời hẳn khỏi ván đấu
                </span>
                <span className="mt-0.5 block text-[11px] text-[#e29a89]">
                  Tên và vai trò của bạn sẽ bị xóa khỏi ván này và không thể vào lại giữa ván.
                </span>
              </button>

              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => setLeavePlayingModalOpen(false)}
                className="w-full rounded-2xl border border-[#2d323e] bg-[#0e1014] px-4 py-2.5 text-xs font-semibold text-[#9ba1ae] hover:text-[#f4f1ea]"
              >
                Ở lại ván chơi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
