"use client";

import {
  Award,
  Crown,
  History,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Users,
} from "lucide-react";
import type { ClientRoomState } from "@/types/game";

interface FinishedViewProps {
  room: ClientRoomState;
  busyAction: string | null;
  onPlayNewGame: () => Promise<void>;
  onReturnToLobby: () => Promise<void>;
  onResetAndPlay: () => Promise<void>;
  onOpenTransferHost: () => void;
}

export function FinishedView({
  room,
  busyAction,
  onPlayNewGame,
  onReturnToLobby,
  onResetAndPlay,
  onOpenTransferHost,
}: FinishedViewProps) {
  const result = room.result;
  if (!result) return null;

  const isHost = Boolean(room.me?.isHost);
  const isPreset = room.settings.wordSource === "preset";
  const presetExhausted =
    isPreset &&
    room.totalFilteredPresetPairs > 0 &&
    room.remainingPresetPairs === 0;

  const heroMeta =
    result.winner === "civilian"
      ? {
          boxCls:
            "border-emerald-400/40 bg-gradient-to-b from-emerald-500/20 via-slate-900 to-slate-900",
          iconBoxCls: "border-emerald-400/40 bg-emerald-500/20 text-emerald-300",
          titleCls: "text-emerald-300",
          title: "Dân thường chiến thắng!",
          Icon: Award,
        }
      : result.winner === "white_hat"
        ? {
            boxCls:
              "border-sky-400/40 bg-gradient-to-b from-sky-500/20 via-slate-900 to-slate-900",
            iconBoxCls: "border-sky-400/40 bg-sky-500/20 text-sky-200",
            titleCls: "text-sky-200",
            title: "Mũ Trắng lật kèo chiến thắng!",
            Icon: Sparkles,
          }
        : {
            boxCls:
              "border-rose-400/40 bg-gradient-to-b from-rose-500/20 via-slate-900 to-slate-900",
            iconBoxCls: "border-rose-400/40 bg-rose-500/20 text-rose-300",
            titleCls: "text-rose-300",
            title:
              result.whiteHats.length > 0
                ? "Đội vai ẩn chiến thắng!"
                : "Gián điệp chiến thắng!",
            Icon: ShieldAlert,
          };

  const HeroIcon = heroMeta.Icon;

  return (
    <div className="space-y-4 pb-32">
      {/* Winner Hero */}
      <section className={`rounded-3xl border p-6 text-center shadow-2xl ${heroMeta.boxCls}`}>
        <div
          className={`mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border ${heroMeta.iconBoxCls}`}
        >
          <HeroIcon className="h-9 w-9" />
        </div>

        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
          Kết thúc ván #{room.gameNumber}
          {result.categoryLabel ? ` • ${result.categoryLabel}` : ""}
        </p>
        <h2 className={`mt-1 text-2xl font-extrabold ${heroMeta.titleCls}`}>
          {heroMeta.title}
        </h2>
        <p className="mt-1.5 text-sm text-slate-300">{result.reason}</p>
      </section>

      {/* Revealed Words Comparison */}
      <section className="rounded-3xl border border-slate-800/90 bg-slate-900/80 p-4 shadow-lg">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Công bố từ khóa</h3>
          {result.swappedAB && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300">
              <Shuffle className="h-3 w-3" />
              Đã tráo A / B
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
              Từ của Dân thường
            </p>
            <p className="mt-2 break-words text-lg font-extrabold text-white">
              {result.civilianWord}
            </p>
          </div>
          <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-center">
            <p className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
              Từ của Gián điệp
            </p>
            <p className="mt-2 break-words text-lg font-extrabold text-white">
              {result.spyWord}
            </p>
          </div>
        </div>
      </section>

      {/* Spy Reveal */}
      <section className="rounded-3xl border border-rose-500/30 bg-slate-900/80 p-4 shadow-lg">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-rose-300">
          <ShieldAlert className="h-4 w-4" />
          Gián điệp ({result.spies.length})
        </h3>
        <ul className="space-y-2">
          {result.spies.map((spy) => {
            const isMe = spy.id === room.me?.id;
            return (
              <li
                key={spy.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-white"
                    style={{ backgroundColor: spy.avatarColor }}
                  >
                    {spy.name.slice(0, 1).toUpperCase()}
                  </div>
                  <span className="truncate text-sm font-bold text-white">
                    {spy.name}
                    {isMe && (
                      <span className="ml-1.5 text-xs text-amber-300">(Bạn)</span>
                    )}
                  </span>
                </div>
                <span className="shrink-0 rounded-full bg-rose-500/25 px-2.5 py-1 text-[11px] font-extrabold uppercase text-rose-200">
                  Gián điệp
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* White Hats Reveal (if any) */}
      {result.whiteHats.length > 0 && (
        <section className="rounded-3xl border border-sky-400/30 bg-slate-900/80 p-4 shadow-lg">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-sky-200">
            <Sparkles className="h-4 w-4" />
            Mũ Trắng ({result.whiteHats.length})
          </h3>
          <ul className="space-y-2">
            {result.whiteHats.map((wh) => {
              const isMe = wh.id === room.me?.id;
              return (
                <li
                  key={wh.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-sky-400/30 bg-sky-500/10 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-white"
                      style={{ backgroundColor: wh.avatarColor }}
                    >
                      {wh.name.slice(0, 1).toUpperCase()}
                    </div>
                    <span className="truncate text-sm font-bold text-white">
                      {wh.name}
                      {isMe && (
                        <span className="ml-1.5 text-xs text-amber-300">(Bạn)</span>
                      )}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full bg-sky-400/20 px-2.5 py-1 text-[11px] font-extrabold uppercase text-sky-200">
                    Mũ Trắng
                  </span>
                </li>
              );
            })}
          </ul>
          {result.whiteHatGuess && (
            <p className="mt-2.5 text-xs text-slate-300">
              Lượt đoán: <strong>{result.whiteHatGuess.playerName}</strong>{" "}
              {result.whiteHatGuess.skipped
                ? "đã bỏ qua."
                : `đoán "${result.whiteHatGuess.guess}" (${result.whiteHatGuess.correct ? "Chính xác!" : "Sai"})`}
            </p>
          )}
        </section>
      )}

      {/* Civilians List */}
      <section className="rounded-3xl border border-slate-800/90 bg-slate-900/80 p-4 shadow-lg">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
          Dân thường ({result.civilians.length})
        </h3>
        <div className="flex flex-wrap gap-2">
          {result.civilians.map((civ) => {
            const isMe = civ.id === room.me?.id;
            return (
              <span
                key={civ.id}
                className="inline-flex items-center gap-2 rounded-full border border-slate-700/80 bg-slate-950/70 px-3 py-1.5 text-xs font-semibold text-slate-200"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: civ.avatarColor }}
                />
                {civ.name}
                {isMe && <span className="text-amber-300">(Bạn)</span>}
              </span>
            );
          })}
        </div>
      </section>

      {/* Round History */}
      {room.roundHistory.length > 0 && (
        <section className="rounded-3xl border border-slate-800/90 bg-slate-900/60 p-4">
          <h3 className="mb-2.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <History className="h-3.5 w-3.5" />
            Diễn biến các vòng
          </h3>
          <ul className="space-y-1.5 text-xs text-slate-300">
            {room.roundHistory.map((item) => (
              <li
                key={item.round}
                className="flex items-center justify-between gap-2 rounded-xl bg-slate-950/60 px-3 py-2"
              >
                <span className="shrink-0 font-semibold text-slate-400">
                  Vòng {item.round}
                </span>
                <span className="text-right">
                  {item.isTie
                    ? "Hòa phiếu (không ai bị loại)"
                    : `Loại ${item.eliminatedPlayerName}${item.eliminatedWasWhiteHat ? " (Mũ Trắng)" : ""}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#262a34] bg-[#0e1014]/95 px-4 py-3.5 backdrop-blur-md">
        <div className="mx-auto max-w-[430px] space-y-2">
          {isHost ? (
            <>
              {isPreset && (
                <p className="text-center text-xs font-medium text-[#9ba1ae]">
                  Đã loại trừ {room.usedWordPairIds.length} cặp từ đã chơi • Còn{" "}
                  <span className="font-bold text-[#e5a93c]">
                    {room.remainingPresetPairs}/{room.totalFilteredPresetPairs}
                  </span>{" "}
                  cặp mới
                </p>
              )}

              <div className="flex gap-2">
                {presetExhausted ? (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void onResetAndPlay()}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#e85d3f] px-4 py-3.5 text-sm font-bold text-[#fffaf5] transition-transform duration-150 active:scale-[0.98] disabled:opacity-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Đặt lại bộ từ &amp; Chơi ván mới
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void onPlayNewGame()}
                    className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#e85d3f] px-4 py-3.5 text-sm font-bold text-[#fffaf5] transition-transform duration-150 active:scale-[0.98] disabled:opacity-50"
                  >
                    <RefreshCw className="h-4 w-4" />
                    {busyAction === "start_match"
                      ? "Đang tạo ván mới..."
                      : isPreset
                        ? "Chơi ván mới"
                        : "Chơi ván mới (nhập từ)"}
                  </button>
                )}

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void onReturnToLobby()}
                  title="Về phòng chờ để chỉnh cài đặt"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[#2d323e] bg-[#161920] px-3.5 py-3.5 text-xs font-bold text-[#f4f1ea] transition-colors duration-150 hover:bg-[#20242e] disabled:opacity-50"
                >
                  <Settings2 className="h-4 w-4" />
                  Cài đặt
                </button>
                {room.players.length > 1 && (
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={onOpenTransferHost}
                    title="Giao lại quyền trưởng phòng"
                    className="inline-flex shrink-0 items-center justify-center rounded-2xl border border-[#2d323e] bg-[#161920] px-3 py-3.5 text-[#e5a93c] transition-colors duration-150 hover:bg-[#20242e] disabled:opacity-50"
                  >
                    <Crown className="h-4 w-4" />
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#262a34] bg-[#161920] px-4 py-3.5 text-sm font-semibold text-[#9ba1ae]">
              <Users className="h-4 w-4 text-[#e5a93c]" />
              Đang chờ chủ phòng bắt đầu ván mới...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
