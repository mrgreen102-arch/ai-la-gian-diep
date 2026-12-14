"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  Gavel,
  Hand,
  ListOrdered,
  LogOut,
  RefreshCw,
  Send,
  ShieldOff,
  SkipForward,
  Sparkles,
  UserCheck,
  UserMinus,
  Vote,
  X,
} from "lucide-react";
import { ChangeWordsModal } from "@/components/room/ChangeWordsModal";
import type { ClientRoomState, WordChangeInfo } from "@/types/game";

interface PlayingViewProps {
  room: ClientRoomState;
  busyAction: string | null;
  onCastVote: (targetPlayerId: string) => Promise<void>;
  onFinalizeVote: () => Promise<void>;
  onSubmitWhiteHatGuess: (guess: string) => Promise<void>;
  onSkipWhiteHatGuess: () => Promise<void>;
  onReturnToLobby: () => Promise<void>;
  onOpenTransferHost: () => void;
  onResolveRejoin: (publicId: string, approve: boolean) => Promise<void>;
  onRestartWithNewWords: (options: {
    keepRoles: boolean;
    resetUsedWordsFirst?: boolean;
    customWordA?: string;
    customWordB?: string;
  }) => Promise<boolean>;
  onKickOfflinePlayer: (targetPlayerId: string) => Promise<void>;
}

export function PlayingView({
  room,
  busyAction,
  onCastVote,
  onFinalizeVote,
  onSubmitWhiteHatGuess,
  onSkipWhiteHatGuess,
  onReturnToLobby,
  onOpenTransferHost,
  onResolveRejoin,
  onRestartWithNewWords,
  onKickOfflinePlayer,
}: PlayingViewProps) {
  const me = room.me;
  const isHost = Boolean(me?.isHost);
  const isEliminated = Boolean(me?.isEliminated);
  const isWhiteHat = Boolean(me?.isWhiteHat);
  const pendingGuess = room.pendingWhiteHatGuess;
  const isMyWhiteHatGuess =
    Boolean(pendingGuess) && pendingGuess?.playerId === me?.id;

  const [revealMode, setRevealMode] = useState<"hold" | "tap">("hold");
  const [isWordVisible, setIsWordVisible] = useState(false);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(
    me?.votedFor ?? null
  );
  const [whiteHatGuessInput, setWhiteHatGuessInput] = useState("");
  const [confirmReturnLobby, setConfirmReturnLobby] = useState(false);
  const [changeWordsOpen, setChangeWordsOpen] = useState(false);
  const [confirmKickPlayerId, setConfirmKickPlayerId] = useState<string | null>(
    null
  );
  const [wordChangedBanner, setWordChangedBanner] =
    useState<WordChangeInfo | null>(null);
  const prevWordRevisionRef = useRef(room.wordRevision);

  useEffect(() => {
    if (room.wordRevision > prevWordRevisionRef.current) {
      prevWordRevisionRef.current = room.wordRevision;
      setIsWordVisible(false);
      setSelectedTargetId(null);
      setConfirmKickPlayerId(null);
      setWordChangedBanner(
        room.lastWordChange ?? {
          revision: room.wordRevision,
          changedAt: Date.now(),
          keptRoles: false,
        }
      );
    } else if (room.wordRevision < prevWordRevisionRef.current) {
      prevWordRevisionRef.current = room.wordRevision;
    }
  }, [room.wordRevision, room.lastWordChange]);

  useEffect(() => {
    if (!wordChangedBanner) return;
    const t = setTimeout(() => setWordChangedBanner(null), 8000);
    return () => clearTimeout(t);
  }, [wordChangedBanner]);

  useEffect(() => {
    if (!confirmKickPlayerId) return;
    const t = setTimeout(() => setConfirmKickPlayerId(null), 5000);
    return () => clearTimeout(t);
  }, [confirmKickPlayerId]);

  useEffect(() => {
    if (!confirmReturnLobby) return;
    const t = setTimeout(() => setConfirmReturnLobby(false), 4500);
    return () => clearTimeout(t);
  }, [confirmReturnLobby]);

  useEffect(() => {
    const hideWord = () => setIsWordVisible(false);
    window.addEventListener("blur", hideWord);
    document.addEventListener("visibilitychange", hideWord);
    return () => {
      window.removeEventListener("blur", hideWord);
      document.removeEventListener("visibilitychange", hideWord);
    };
  }, []);

  useEffect(() => {
    setSelectedTargetId(me?.votedFor ?? null);
  }, [room.round, me?.votedFor]);

  useEffect(() => {
    setWhiteHatGuessInput("");
  }, [pendingGuess?.playerId, pendingGuess?.round]);

  const alivePlayers = room.players.filter((p) => !p.isEliminated);
  const eliminatedPlayers = room.players.filter((p) => p.isEliminated);
  const votedCount = room.votedPlayerIds.length;
  const totalAlive = alivePlayers.length;
  const voteProgress =
    totalAlive > 0 ? Math.min(100, Math.round((votedCount / totalAlive) * 100)) : 0;

  const turnOrderPlayers = room.turnOrder
    .map((id) => room.players.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const selectedCandidate = alivePlayers.find((p) => p.id === selectedTargetId);

  function handlePointerDown() {
    if (revealMode === "hold") {
      setIsWordVisible(true);
    }
  }

  function handlePointerUpOrLeave() {
    if (revealMode === "hold") {
      setIsWordVisible(false);
    }
  }

  function handleTapToggle() {
    if (revealMode === "tap") {
      setIsWordVisible((prev) => !prev);
    }
  }

  async function handleGuessSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!whiteHatGuessInput.trim()) return;
    await onSubmitWhiteHatGuess(whiteHatGuessInput.trim());
  }

  return (
    <div className="space-y-5 pb-10">
      {/* Host Rejoin Approval Banner */}
      {isHost && room.pendingRejoins.length > 0 && (
        <section className="space-y-2.5 rounded-3xl border-2 border-[#e5a93c]/60 bg-[#e5a93c]/10 p-4">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#e5a93c]">
            <UserCheck className="h-4 w-4" />
            Yêu cầu vào lại ván ({room.pendingRejoins.length})
          </div>
          <ul className="space-y-2">
            {room.pendingRejoins.map((req) => (
              <li
                key={req.publicId}
                className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#262a34] bg-[#161920] px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-white"
                    style={{ backgroundColor: req.avatarColor }}
                  >
                    {req.targetPlayerName.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#f4f1ea]">
                      {req.targetPlayerName}
                    </p>
                    <p className="text-[11px] text-[#9ba1ae]">
                      Muốn vào lại đúng vị trí cũ
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void onResolveRejoin(req.publicId, true)}
                    className="rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-[#0e1014] transition-transform active:scale-[0.97] disabled:opacity-50"
                  >
                    Cho vào lại
                  </button>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void onResolveRejoin(req.publicId, false)}
                    className="rounded-xl border border-[#2d323e] bg-[#0e1014] px-2.5 py-1.5 text-xs font-semibold text-[#ffb4a2] hover:border-[#e85d3f]/50 disabled:opacity-50"
                  >
                    Từ chối
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Word Changed Notification Banner */}
      {wordChangedBanner && (
        <section className="flex items-start justify-between gap-2.5 rounded-2xl border border-[#e5a93c]/50 bg-[#e5a93c]/15 px-4 py-3 text-xs text-[#f4f1ea]">
          <div className="flex items-start gap-2.5">
            <RefreshCw className="mt-0.5 h-4 w-4 shrink-0 text-[#e5a93c]" />
            <div>
              <p className="font-bold text-[#e5a93c]">
                Chủ phòng vừa đổi cặp từ khóa mới!
              </p>
              <p className="mt-0.5 text-[#d7dce5]">
                {wordChangedBanner.keptRoles
                  ? "Vai trò giữ nguyên — hãy lật thẻ để xem từ khóa mới của bạn."
                  : "Vai trò và thứ tự mô tả đã được chia lại — hãy lật thẻ để xem từ khóa mới!"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setWordChangedBanner(null)}
            aria-label="Đóng thông báo đổi từ"
            className="shrink-0 text-[#9ba1ae] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* 3D Flip Secret Word / Role Card (Anti-peek) */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[#e5a93c]" />
            <span className="text-sm font-bold text-[#f4f1ea]">
              Thẻ từ khóa cá nhân
            </span>
          </div>

          <div className="inline-flex shrink-0 rounded-xl border border-[#2d323e] bg-[#161920] p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setRevealMode("hold");
                setIsWordVisible(false);
              }}
              className={`rounded-lg px-2.5 py-1 transition-colors duration-150 ${
                revealMode === "hold"
                  ? "bg-[#e5a93c] text-[#0e1014]"
                  : "text-[#9ba1ae]"
              }`}
            >
              Nhấn giữ
            </button>
            <button
              type="button"
              onClick={() => {
                setRevealMode("tap");
                setIsWordVisible(false);
              }}
              className={`rounded-lg px-2.5 py-1 transition-colors duration-150 ${
                revealMode === "tap"
                  ? "bg-[#e5a93c] text-[#0e1014]"
                  : "text-[#9ba1ae]"
              }`}
            >
              Bật/tắt
            </button>
          </div>
        </div>

        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUpOrLeave}
          onPointerLeave={handlePointerUpOrLeave}
          onPointerCancel={handlePointerUpOrLeave}
          onClick={handleTapToggle}
          onContextMenu={(e) => e.preventDefault()}
          className={`card-flip-scene block w-full select-none text-left ${
            revealMode === "hold" ? "touch-none" : ""
          }`}
        >
          <div
            className="card-flip-inner grid"
            data-flipped={isWordVisible ? "true" : "false"}
          >
            {/* Front Face (Hidden) */}
            <div className="card-flip-face col-start-1 row-start-1 flex min-h-40 flex-col items-center justify-center rounded-3xl border-2 border-dashed border-[#2d323e] bg-[#161920] px-5 py-6 text-center">
              <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0e1014] text-[#e5a93c]">
                {revealMode === "hold" ? (
                  <Hand className="h-5 w-5" />
                ) : (
                  <EyeOff className="h-5 w-5" />
                )}
              </div>
              <p className="text-lg font-bold tracking-[0.35em] text-[#666d7d]">
                ••••••
              </p>
              <p className="mt-2 text-xs font-semibold text-[#f4f1ea]">
                {revealMode === "hold"
                  ? "Bấm giữ để lật xem thẻ bí mật"
                  : "Chạm để lật hiện / ẩn thẻ bí mật"}
              </p>
              <p className="mt-0.5 text-xs text-[#9ba1ae]">
                Cẩn thận người ngồi cạnh nhìn lén
              </p>
            </div>

            {/* Back Face (Revealed) */}
            <div
              className={`card-flip-face card-flip-back col-start-1 row-start-1 flex min-h-40 flex-col items-center justify-center rounded-3xl border-2 px-5 py-6 text-center ${
                isWhiteHat
                  ? "border-sky-400 bg-[#131d29]"
                  : "border-[#e5a93c] bg-[#1c1b18]"
              }`}
            >
              {isWhiteHat ? (
                <>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-300">
                    <Eye className="h-3.5 w-3.5" />
                    Vai trò đặc biệt
                  </span>
                  <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-sky-200">
                    Bạn là Mũ Trắng
                  </p>
                  <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#d7dce5]">
                    Bạn <strong>không có từ khóa</strong>. Hãy lắng nghe gợi ý của mọi người và ứng biến khéo léo!
                  </p>
                </>
              ) : (
                <>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#e5a93c]">
                    <Eye className="h-3.5 w-3.5" />
                    Từ khóa của bạn
                  </span>
                  <p className="mt-2 max-w-full break-words text-2xl font-extrabold tracking-tight text-[#f4f1ea] sm:text-3xl">
                    {me?.word ?? "—"}
                  </p>
                  <p className="mt-2 text-xs text-[#9ba1ae]">
                    {revealMode === "hold"
                      ? "Thả tay ra để úp thẻ ngay"
                      : "Chạm lại để úp thẻ"}
                  </p>
                </>
              )}
            </div>
          </div>
        </button>

        {isEliminated && !isMyWhiteHatGuess && (
          <div className="flex items-center gap-2 rounded-2xl border border-[#e85d3f]/40 bg-[#e85d3f]/10 px-3.5 py-2.5 text-xs font-medium text-[#ffb4a2]">
            <ShieldOff className="h-4 w-4 shrink-0 text-[#e85d3f]" />
            Bạn đã bị loại khỏi ván này. Hãy giữ bí mật đến cuối ván nhé!
          </div>
        )}
      </section>

      {/* Pending White Hat Guess Card (Pauses Voting) */}
      {pendingGuess && (
        <section className="rounded-3xl border-2 border-sky-400/60 bg-gradient-to-br from-sky-950/80 via-slate-900 to-indigo-950/80 p-5 shadow-2xl shadow-sky-950/40">
          <div className="flex items-start gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-base font-extrabold text-white"
              style={{ backgroundColor: pendingGuess.avatarColor }}
            >
              {pendingGuess.playerName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-400/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-200">
                <Sparkles className="h-3 w-3" />
                Lượt đoán của Mũ Trắng
              </span>
              <h2 className="mt-1 text-base font-extrabold text-white">
                {pendingGuess.playerName} là Mũ Trắng vừa bị loại!
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                Trò chơi tạm dừng để {pendingGuess.playerName} đoán từ khóa của Dân thường. Đoán đúng sẽ thắng ngay!
              </p>
            </div>
          </div>

          {isMyWhiteHatGuess ? (
            <form onSubmit={handleGuessSubmit} className="mt-4 space-y-3">
              <input
                type="text"
                value={whiteHatGuessInput}
                onChange={(e) => setWhiteHatGuessInput(e.target.value)}
                maxLength={60}
                placeholder="Nhập từ khóa Dân thường bạn đoán được..."
                autoFocus
                className="w-full rounded-2xl border border-sky-400/50 bg-slate-950/90 px-4 py-3.5 text-base font-semibold text-white placeholder:text-slate-500 focus:border-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-400/25"
              />
              <button
                type="submit"
                disabled={
                  !whiteHatGuessInput.trim() || busyAction !== null
                }
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-indigo-400 px-5 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition active:scale-[0.98] disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {busyAction === "white_hat_guess"
                  ? "Đang kiểm tra..."
                  : "Chốt đáp án đoán từ"}
              </button>
            </form>
          ) : (
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-sky-400/30 bg-slate-950/70 px-4 py-3 text-xs font-semibold text-sky-200">
                <span className="h-2 w-2 animate-ping rounded-full bg-sky-400" />
                Đang chờ {pendingGuess.playerName} nhập đáp án...
              </div>
              {isHost && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void onSkipWhiteHatGuess()}
                  className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                  Bỏ qua lượt đoán (nếu người chơi mất kết nối)
                </button>
              )}
            </div>
          )}
        </section>
      )}

      {/* Previous White Hat Guess Missed Banner */}
      {!pendingGuess &&
        room.lastWhiteHatGuess &&
        !room.lastWhiteHatGuess.correct && (
          <section className="flex items-start gap-2.5 rounded-2xl border border-sky-400/35 bg-sky-500/10 px-4 py-3 text-xs text-sky-100">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
            <div>
              <p className="font-bold">
                Mũ Trắng {room.lastWhiteHatGuess.playerName}{" "}
                {room.lastWhiteHatGuess.skipped
                  ? "đã bỏ qua lượt đoán"
                  : `đoán "${room.lastWhiteHatGuess.guess}" — Không chính xác!`}
              </p>
              <p className="mt-0.5 opacity-80">
                Ván đấu tiếp tục sang Vòng {room.round}.
              </p>
            </div>
          </section>
        )}

      {/* Previous Round Outcome Banner */}
      {!pendingGuess && room.lastRoundResult && (
        <section
          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
            room.lastRoundResult.isTie
              ? "border-indigo-400/35 bg-indigo-500/10 text-indigo-100"
              : "border-rose-400/35 bg-rose-500/10 text-rose-100"
          }`}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-bold">
              Kết quả Vòng {room.lastRoundResult.round}:{" "}
              {room.lastRoundResult.isTie
                ? "Hòa phiếu — không ai bị loại!"
                : `${room.lastRoundResult.eliminatedPlayerName} đã bị loại!`}
            </p>
            <p className="mt-0.5 text-xs opacity-80">
              {room.lastRoundResult.isTie
                ? `Mọi người giữ nguyên và chuyển sang Vòng ${room.round}.`
                : "Vai trò được giữ bí mật đến cuối ván. Chuyển sang Vòng " +
                  room.round +
                  "."}
            </p>
          </div>
        </section>
      )}

      {/* Randomized Speaking Order */}
      <section className="rounded-3xl border border-slate-800/90 bg-slate-900/80 p-4 shadow-lg">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <ListOrdered className="h-4 w-4 text-indigo-400" />
            Thứ tự mô tả — Vòng {room.round}
          </h2>
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
            Ngẫu nhiên
          </span>
        </div>

        <ol className="grid grid-cols-1 gap-2">
          {turnOrderPlayers.map((player, idx) => {
            const isMe = player.id === me?.id;
            const hasVoted = room.votedPlayerIds.includes(player.id);
            return (
              <li
                key={player.id}
                className={`flex items-center justify-between rounded-2xl border px-3 py-2.5 ${
                  isMe
                    ? "border-amber-400/40 bg-amber-400/10"
                    : "border-slate-800 bg-slate-950/60"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 font-mono text-xs font-extrabold text-indigo-300">
                    {idx + 1}
                  </span>
                  <div className="relative shrink-0">
                    <div
                      className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: player.avatarColor }}
                    >
                      {player.name.slice(0, 1).toUpperCase()}
                    </div>
                    <span
                      title={player.isOnline ? "Đang online" : "Mất kết nối"}
                      className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-slate-950 ${
                        player.isOnline ? "bg-emerald-400" : "bg-[#666d7d]"
                      }`}
                    />
                  </div>
                  <span className="flex min-w-0 items-center gap-1 truncate text-sm font-semibold text-slate-100">
                    <span className="truncate">{player.name}</span>
                    {player.isHost && (
                      <span title="Chủ phòng" className="shrink-0 text-[#e5a93c]">
                        <Crown className="h-3.5 w-3.5" />
                      </span>
                    )}
                    {isMe && (
                      <span className="shrink-0 text-xs font-bold text-amber-300">
                        (Bạn)
                      </span>
                    )}
                    {!player.isOnline && (
                      <span className="shrink-0 rounded-full bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-[#9ba1ae]">
                        Mất kết nối
                      </span>
                    )}
                  </span>
                </div>
                {hasVoted && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    Đã vote
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {/* Voting Area */}
      <section className="rounded-3xl border border-slate-800/90 bg-slate-900/80 p-4 shadow-lg">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-white">
            <Vote className="h-4 w-4 text-rose-400" />
            Bỏ phiếu loại người nghi ngờ
          </h2>
          <span className="text-xs font-bold text-slate-300">
            {votedCount}/{totalAlive} phiếu
          </span>
        </div>

        {/* Vote Progress Bar */}
        <div className="mb-4 h-2 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-amber-400 to-rose-500 transition-all duration-300"
            style={{ width: `${voteProgress}%` }}
          />
        </div>

        <div className="space-y-2">
          {alivePlayers.map((player) => {
            const isMe = player.id === me?.id;
            const votesForPlayer = room.voteTally[player.id] ?? 0;
            const isSelected = selectedTargetId === player.id;
            const isMyConfirmedVote = me?.votedFor === player.id;
            const disabled =
              Boolean(pendingGuess) ||
              isEliminated ||
              isMe ||
              busyAction !== null;

            const canKickOffline =
              isHost && !player.isOnline && !isMe && room.players.length > 1;
            const isConfirmingKick = confirmKickPlayerId === player.id;

            return (
              <div key={player.id} className="space-y-1.5">
                <div className="flex items-stretch gap-2">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedTargetId(player.id)}
                    className={`flex min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-left transition ${
                      isSelected
                        ? "border-rose-400 bg-rose-500/20 shadow-md shadow-rose-950/40"
                        : "border-slate-800 bg-slate-950/70 hover:border-slate-700"
                    } ${isMe ? "opacity-65" : ""} disabled:cursor-not-allowed`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative shrink-0">
                        <div
                          className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-extrabold text-white"
                          style={{ backgroundColor: player.avatarColor }}
                        >
                          {player.name.slice(0, 1).toUpperCase()}
                        </div>
                        <span
                          title={player.isOnline ? "Đang online" : "Mất kết nối"}
                          className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-slate-950 ${
                            player.isOnline ? "bg-emerald-400" : "bg-[#666d7d]"
                          }`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">
                          {player.name}
                          {isMe && (
                            <span className="ml-1.5 text-xs font-medium text-slate-400">
                              (Không thể tự vote)
                            </span>
                          )}
                        </p>
                        {isMyConfirmedVote ? (
                          <p className="text-[11px] font-semibold text-rose-300">
                            Phiếu hiện tại của bạn
                          </p>
                        ) : (
                          !player.isOnline && (
                            <p className="text-[11px] text-[#9ba1ae]">
                              Đang mất kết nối
                            </p>
                          )
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {votesForPlayer > 0 && (
                        <span className="rounded-full border border-rose-400/40 bg-rose-500/20 px-2.5 py-1 text-xs font-extrabold text-rose-200">
                          {votesForPlayer} phiếu
                        </span>
                      )}
                      {!isMe && !isEliminated && !pendingGuess && (
                        <span
                          className={`h-5 w-5 rounded-full border-2 ${
                            isSelected
                              ? "border-rose-400 bg-rose-400"
                              : "border-slate-600"
                          }`}
                        />
                      )}
                    </div>
                  </button>

                  {canKickOffline && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        setConfirmKickPlayerId(
                          isConfirmingKick ? null : player.id
                        )
                      }
                      title={`Xóa ${player.name} (mất kết nối) khỏi ván`}
                      className="flex shrink-0 items-center justify-center rounded-2xl border border-[#2d323e] bg-[#0e1014] px-3 text-[#9ba1ae] transition-colors hover:border-[#e85d3f]/50 hover:text-[#ffb4a2] disabled:opacity-50"
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {canKickOffline && isConfirmingKick && (
                  <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#e85d3f]/40 bg-[#e85d3f]/10 px-3 py-2 text-xs">
                    <span className="text-[#ffb4a2]">
                      Xóa <strong>{player.name}</strong> khỏi ván đang chơi?
                    </span>
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => {
                          setConfirmKickPlayerId(null);
                          void onKickOfflinePlayer(player.id);
                        }}
                        className="rounded-xl bg-[#e85d3f] px-2.5 py-1 font-bold text-[#fffaf5]"
                      >
                        Xóa
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmKickPlayerId(null)}
                        className="rounded-xl border border-[#2d323e] bg-[#0e1014] px-2.5 py-1 font-semibold text-[#9ba1ae]"
                      >
                        Huỷ
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Confirm Vote Button */}
        {!isEliminated && !pendingGuess && (
          <button
            type="button"
            disabled={
              !selectedTargetId ||
              selectedTargetId === me?.votedFor ||
              busyAction !== null
            }
            onClick={() => {
              if (selectedTargetId) void onCastVote(selectedTargetId);
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-rose-500 to-orange-500 px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-rose-900/30 transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Vote className="h-4 w-4" />
            {busyAction === "cast_vote"
              ? "Đang gửi phiếu..."
              : selectedCandidate
                ? me?.votedFor === selectedCandidate.id
                  ? `Đã bỏ phiếu cho ${selectedCandidate.name}`
                  : me?.hasVoted
                    ? `Đổi phiếu sang ${selectedCandidate.name}`
                    : `Xác nhận bỏ phiếu loại ${selectedCandidate.name}`
                : "Chọn một người chơi để bỏ phiếu"}
          </button>
        )}

        {/* Eliminated Players */}
        {eliminatedPlayers.length > 0 && (
          <div className="mt-4 border-t border-slate-800 pt-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Đã bị loại ({eliminatedPlayers.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {eliminatedPlayers.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-950/60 px-3 py-1 text-xs text-slate-400 line-through"
                >
                  {p.name}
                  {p.eliminatedRound && (
                    <span className="no-underline text-[10px] text-slate-500">
                      (V{p.eliminatedRound})
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Host Controls */}
        {isHost && (
          <div className="mt-4 space-y-2 border-t border-[#262a34] pt-4">
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                disabled={
                  Boolean(pendingGuess) || votedCount === 0 || busyAction !== null
                }
                onClick={() => void onFinalizeVote()}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-[#e5a93c]/40 bg-[#e5a93c]/15 px-4 py-2.5 text-xs font-bold text-[#e5a93c] transition-colors duration-150 hover:bg-[#e5a93c]/25 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Gavel className="h-4 w-4" />
                Chốt phiếu sớm ({votedCount}/{totalAlive})
              </button>

              {room.players.length > 1 && (
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={onOpenTransferHost}
                  className="flex items-center justify-center gap-1.5 rounded-2xl border border-[#2d323e] bg-[#0e1014] px-4 py-2.5 text-xs font-semibold text-[#f4f1ea] transition-colors duration-150 hover:bg-[#20242e] disabled:opacity-50"
                >
                  <Crown className="h-3.5 w-3.5 text-[#e5a93c]" />
                  Giao quyền chủ phòng
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => setChangeWordsOpen(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[#e5a93c]/40 bg-[#0e1014] px-4 py-2.5 text-xs font-bold text-[#e5a93c] transition-colors duration-150 hover:bg-[#20242e] disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Đổi cặp từ mới (không cần hủy ván)
            </button>

            {confirmReturnLobby ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#e85d3f]/40 bg-[#e85d3f]/10 px-3 py-2">
                <span className="text-xs font-medium text-[#ffb4a2]">
                  Hủy ván đang chơi cho cả phòng?
                </span>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => {
                      setConfirmReturnLobby(false);
                      void onReturnToLobby();
                    }}
                    className="rounded-xl bg-[#e85d3f] px-3 py-1.5 text-xs font-bold text-[#fffaf5]"
                  >
                    Xác nhận
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReturnLobby(false)}
                    className="rounded-xl border border-[#2d323e] bg-[#0e1014] px-2.5 py-1.5 text-xs font-semibold text-[#9ba1ae]"
                  >
                    Huỷ
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => setConfirmReturnLobby(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[#262a34] bg-[#0e1014] px-4 py-2 text-xs font-semibold text-[#9ba1ae] transition-colors duration-150 hover:text-[#f4f1ea]"
              >
                <LogOut className="h-3.5 w-3.5" />
                Hủy ván &amp; Về phòng chờ
              </button>
            )}
          </div>
        )}
      </section>

      <ChangeWordsModal
        open={changeWordsOpen}
        room={room}
        busy={busyAction === "restart_with_new_words"}
        onClose={() => setChangeWordsOpen(false)}
        onConfirm={onRestartWithNewWords}
      />
    </div>
  );
}
