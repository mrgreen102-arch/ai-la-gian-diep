"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  Crown,
  Dices,
  Filter,
  Lock,
  PenLine,
  Play,
  RotateCcw,
  Settings2,
  Shuffle,
  Sparkles,
  UserMinus,
  Users,
} from "lucide-react";
import {
  GAME_RULES,
  getCategoriesMatchingDifficulties,
  getMaxSpiesForPlayers,
  getMaxWhiteHats,
  getMinPlayersForSetup,
} from "@/lib/gameEngine";
import type {
  ClientRoomState,
  RoomSettings,
  WordDifficulty,
  WordSource,
} from "@/types/game";

interface LobbyViewProps {
  room: ClientRoomState;
  busyAction: string | null;
  onUpdateSettings: (patch: Partial<RoomSettings>) => Promise<void>;
  onStartMatch: (pendingSettings?: Partial<RoomSettings>) => Promise<void>;
  onResetUsedWords: () => Promise<void>;
  onKickPlayer: (targetPlayerId: string) => Promise<void>;
  onOpenTransferHost: () => void;
}

const DIFFICULTY_META: Record<
  WordDifficulty,
  { label: string; activeCls: string }
> = {
  easy: {
    label: "Dễ",
    activeCls: "border-emerald-400/70 bg-emerald-500/15 text-emerald-300",
  },
  medium: {
    label: "Trung bình",
    activeCls: "border-[#e5a93c]/70 bg-[#e5a93c]/15 text-[#e5a93c]",
  },
  hard: {
    label: "Khó",
    activeCls: "border-[#e85d3f]/70 bg-[#e85d3f]/15 text-[#ffb4a2]",
  },
};

export function LobbyView({
  room,
  busyAction,
  onUpdateSettings,
  onStartMatch,
  onResetUsedWords,
  onKickPlayer,
  onOpenTransferHost,
}: LobbyViewProps) {
  const isHost = Boolean(room.me?.isHost);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const [wordA, setWordA] = useState(room.settings.customWordA);
  const [wordB, setWordB] = useState(room.settings.customWordB);
  const wordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isEditingCustomRef = useRef(false);

  useEffect(() => {
    if (!isEditingCustomRef.current) {
      setWordA(room.settings.customWordA);
      setWordB(room.settings.customWordB);
    }
  }, [room.settings.customWordA, room.settings.customWordB]);

  useEffect(() => {
    return () => {
      if (wordTimerRef.current) clearTimeout(wordTimerRef.current);
    };
  }, []);

  function scheduleCustomWordSync(nextA: string, nextB: string) {
    if (wordTimerRef.current) clearTimeout(wordTimerRef.current);
    wordTimerRef.current = setTimeout(() => {
      void onUpdateSettings({ customWordA: nextA, customWordB: nextB });
    }, 350);
  }

  async function copyText(text: string): Promise<boolean> {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      return ok;
    } catch {
      return false;
    }
  }

  async function handleCopyInviteLink() {
    const inviteUrl = `${window.location.origin}/room/${room.code}`;
    const ok = await copyText(inviteUrl);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2200);
    }
  }

  async function handleCopyCode() {
    const ok = await copyText(room.code);
    if (ok) {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    }
  }

  const playerCount = room.players.length;
  const onlineCount = room.players.filter((p) => p.isOnline).length;
  const maxSpiesNow = getMaxSpiesForPlayers(playerCount);
  const maxWhiteHatsNow = getMaxWhiteHats(playerCount, room.settings.spyCount);
  const minRequiredForSetup = getMinPlayersForSetup(
    room.settings.spyCount,
    room.settings.whiteHatCount
  );

  const visibleCategories = useMemo(
    () => getCategoriesMatchingDifficulties(room.settings.selectedDifficulties),
    [room.settings.selectedDifficulties]
  );

  function toggleDifficulty(diff: WordDifficulty) {
    const current = room.settings.selectedDifficulties;
    const exists = current.includes(diff);
    const nextDiffs = exists
      ? current.filter((d) => d !== diff)
      : [...current, diff];

    // Giữ lại các categoryId vẫn khớp với bộ lọc độ khó mới
    const validIds = new Set(
      getCategoriesMatchingDifficulties(nextDiffs).map((c) => c.id)
    );
    const nextCats = room.settings.selectedCategoryIds.filter((id) =>
      validIds.has(id)
    );

    void onUpdateSettings({
      selectedDifficulties: nextDiffs,
      selectedCategoryIds: nextCats,
    });
  }

  function toggleCategory(catId: string) {
    const current = room.settings.selectedCategoryIds;
    const exists = current.includes(catId);
    const next = exists
      ? current.filter((id) => id !== catId)
      : [...current, catId];
    void onUpdateSettings({ selectedCategoryIds: next });
  }

  const customWordsMissing =
    room.settings.wordSource === "custom" &&
    (!wordA.trim() ||
      !wordB.trim() ||
      wordA.trim().toLowerCase() === wordB.trim().toLowerCase());

  const presetEmpty =
    room.settings.wordSource === "preset" &&
    room.totalFilteredPresetPairs === 0;
  const presetExhausted =
    room.settings.wordSource === "preset" &&
    room.totalFilteredPresetPairs > 0 &&
    room.remainingPresetPairs === 0;

  let startDisabledHint: string | null = null;
  if (playerCount < GAME_RULES.minPlayers) {
    startDisabledHint = `Cần thêm ${GAME_RULES.minPlayers - playerCount} người chơi nữa (tối thiểu ${GAME_RULES.minPlayers} người).`;
  } else if (playerCount < minRequiredForSetup) {
    startDisabledHint = `Cần tối thiểu ${minRequiredForSetup} người cho cấu hình ${room.settings.spyCount} Spy + ${room.settings.whiteHatCount} Mũ Trắng.`;
  } else if (room.settings.spyCount > maxSpiesNow) {
    startDisabledHint = `Với ${playerCount} người, chỉ chọn tối đa ${maxSpiesNow} Spy.`;
  } else if (room.settings.whiteHatCount > maxWhiteHatsNow) {
    startDisabledHint = `Với ${playerCount} người và ${room.settings.spyCount} Spy, tối đa ${maxWhiteHatsNow} Mũ Trắng.`;
  } else if (customWordsMissing) {
    startDisabledHint = "Nhập đủ 2 từ khóa khác nhau (Từ A và Từ B) để bắt đầu.";
  } else if (presetEmpty) {
    startDisabledHint = "Bộ lọc hiện tại không có cặp từ nào. Hãy chọn thêm chủ đề.";
  } else if (presetExhausted) {
    startDisabledHint =
      "Đã chơi hết cặp từ trong các chủ đề đang chọn. Hãy bấm 'Đặt lại' hoặc chọn chủ đề khác.";
  }

  const canStart = isHost && startDisabledHint === null;

  async function handleStartClick() {
    if (wordTimerRef.current) {
      clearTimeout(wordTimerRef.current);
      wordTimerRef.current = null;
    }
    const pending =
      room.settings.wordSource === "custom"
        ? { customWordA: wordA, customWordB: wordB }
        : undefined;
    await onStartMatch(pending);
  }

  const estimatedCivilians = Math.max(
    0,
    playerCount - room.settings.spyCount - room.settings.whiteHatCount
  );

  return (
    <div className="space-y-6 pb-36">
      {/* Room Code & Invite */}
      <section className="rounded-3xl border border-[#262a34] bg-[#161920] p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#9ba1ae]">Mã phòng chơi</p>
            <button
              type="button"
              onClick={handleCopyCode}
              title="Chạm để sao chép mã phòng"
              className="mt-1 inline-flex flex-wrap items-center gap-2 text-left"
            >
              <span className="text-2xl font-extrabold tracking-[0.16em] text-[#e5a93c] sm:text-3xl sm:tracking-[0.2em]">
                {room.code}
              </span>
              <span className="rounded-lg border border-[#2d323e] bg-[#0e1014] px-2 py-1 text-[11px] font-medium text-[#9ba1ae]">
                {copiedCode ? "Đã chép" : "Chép mã"}
              </span>
            </button>
          </div>

          <div className="shrink-0 text-right">
            <div className="flex items-center justify-end gap-1.5 text-xs font-semibold text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {onlineCount}/{playerCount} Online
            </div>
            <p className="mt-0.5 text-[11px] text-[#7e8594]">
              Tối đa {GAME_RULES.maxPlayers} người
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyInviteLink}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-[#2d323e] bg-[#20242e] px-4 py-3 text-sm font-bold text-[#f4f1ea] transition-colors duration-150 hover:bg-[#2a2f3c] active:scale-[0.98]"
        >
          {copiedLink ? (
            <>
              <Check className="h-4 w-4 text-emerald-400" />
              Đã sao chép link mời!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 text-[#e5a93c]" />
              Sao chép link mời
            </>
          )}
        </button>
      </section>

      {/* Players List (flat 1px-divided) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#f4f1ea]">
            <Users className="h-4 w-4 text-[#e5a93c]" />
            Người chơi ({playerCount}/{GAME_RULES.maxPlayers})
          </h2>
          {isHost && playerCount > 1 ? (
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={onOpenTransferHost}
              className="inline-flex items-center gap-1 rounded-xl border border-[#2d323e] bg-[#161920] px-2.5 py-1 text-xs font-semibold text-[#e5a93c] transition-colors duration-150 hover:bg-[#20242e] disabled:opacity-50"
            >
              <Crown className="h-3 w-3" />
              Đổi chủ phòng
            </button>
          ) : (
            <span className="text-xs text-[#9ba1ae]">
              Tối thiểu {minRequiredForSetup} người
            </span>
          )}
        </div>

        <ul className="divide-y divide-[#262a34] overflow-hidden rounded-3xl border border-[#262a34] bg-[#161920]">
          {room.players.map((player) => {
            const isMe = player.id === room.me?.id;
            return (
              <li
                key={player.id}
                className="flex items-center justify-between gap-3 px-4 py-3"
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
                      title={player.isOnline ? "Đang online" : "Ngoại tuyến"}
                      className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#161920] ${
                        player.isOnline ? "bg-emerald-400" : "bg-[#666d7d]"
                      }`}
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-semibold text-[#f4f1ea]">
                        {player.name}
                      </p>
                      {isMe && (
                        <span className="text-xs font-bold text-[#e5a93c]">
                          (Bạn)
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#9ba1ae]">
                      {player.isOnline ? "Đang online" : "Tạm mất kết nối"}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {player.isHost && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#e5a93c]">
                      <Crown className="h-3.5 w-3.5" />
                      Chủ phòng
                    </span>
                  )}
                  {isHost && !player.isHost && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void onKickPlayer(player.id)}
                      title={`Mời ${player.name} ra khỏi phòng`}
                      className="rounded-xl border border-[#2d323e] bg-[#0e1014] p-2 text-[#9ba1ae] transition-colors duration-150 hover:border-[#e85d3f]/50 hover:text-[#ffb4a2] disabled:opacity-50"
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Host Settings Panel (flat sections separated by 1px dividers) */}
      <section className="rounded-3xl border border-[#262a34] bg-[#161920] p-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#f4f1ea]">
            <Settings2 className="h-4 w-4 text-[#e85d3f]" />
            Cài đặt ván chơi
          </h2>
          {!isHost && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#9ba1ae]">
              <Lock className="h-3 w-3" />
              Chỉ chủ phòng chỉnh
            </span>
          )}
        </div>

        <div className="divide-y divide-[#262a34]">
          {/* Role Breakdown */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 text-xs">
            <span className="font-semibold text-emerald-400">
              Dân thường: {estimatedCivilians}
            </span>
            <span className="font-semibold text-[#e85d3f]">
              Gián điệp: {room.settings.spyCount}
            </span>
            <span className="font-semibold text-sky-300">
              Mũ Trắng: {room.settings.whiteHatCount}
            </span>
          </div>

          {/* Spy Count (1-7) */}
          <div className="space-y-2 py-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#f4f1ea]">
                Số lượng Gián điệp (Spy)
              </span>
              <span className="text-[11px] text-[#9ba1ae]">
                Tối đa {maxSpiesNow} Spy
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 7].map((count) => {
                const active = room.settings.spyCount === count;
                const exceedsNow = count > maxSpiesNow;
                return (
                  <button
                    key={count}
                    type="button"
                    disabled={!isHost || busyAction !== null}
                    onClick={() => void onUpdateSettings({ spyCount: count })}
                    className={`rounded-xl border py-2.5 text-xs font-bold transition-colors duration-150 ${
                      active
                        ? "border-[#e85d3f] bg-[#e85d3f]/20 text-[#fffaf5]"
                        : exceedsNow
                          ? "border-[#262a34] bg-[#0e1014]/50 text-[#666d7d]"
                          : "border-[#2d323e] bg-[#0e1014] text-[#9ba1ae] hover:border-[#414859]"
                    } disabled:cursor-not-allowed`}
                  >
                    {count}
                  </button>
                );
              })}
            </div>
          </div>

          {/* White Hat Count (0-2) */}
          <div className="space-y-2 py-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#f4f1ea]">
                <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                Mũ Trắng (tùy chọn)
              </span>
              <span className="text-[11px] text-[#9ba1ae]">
                {playerCount < 6
                  ? "Cần >= 6 người"
                  : `Tối đa: ${maxWhiteHatsNow}`}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((count) => {
                const active = room.settings.whiteHatCount === count;
                const exceedsNow = count > maxWhiteHatsNow;
                return (
                  <button
                    key={count}
                    type="button"
                    disabled={!isHost || busyAction !== null}
                    onClick={() =>
                      void onUpdateSettings({ whiteHatCount: count })
                    }
                    className={`rounded-2xl border px-2 py-2.5 text-xs font-bold transition-colors duration-150 ${
                      active
                        ? "border-sky-400/80 bg-sky-500/15 text-sky-200"
                        : exceedsNow
                          ? "border-[#262a34] bg-[#0e1014]/50 text-[#666d7d]"
                          : "border-[#2d323e] bg-[#0e1014] text-[#9ba1ae] hover:border-[#414859]"
                    } disabled:cursor-not-allowed`}
                  >
                    {count === 0 ? "Tắt (0)" : `${count} Mũ Trắng`}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] leading-relaxed text-[#9ba1ae]">
              Mũ Trắng không có từ khóa; nếu bị loại sẽ có 1 lượt đoán từ Dân thường để thắng ngay. Tổng vai ẩn tối đa 1/3 số người và còn ít nhất 2 Dân thường.
            </p>
          </div>

          {/* Randomize Word A / Word B Toggle */}
          <div className="flex items-center justify-between gap-3 py-4">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-[#f4f1ea]">
                <Shuffle className="h-4 w-4 shrink-0 text-[#e5a93c]" />
                Tráo ngẫu nhiên Từ A / Từ B
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#9ba1ae]">
                Không cố định Dân thường luôn nhận Từ A.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={room.settings.randomizeWordAB}
              disabled={!isHost || busyAction !== null}
              onClick={() =>
                void onUpdateSettings({
                  randomizeWordAB: !room.settings.randomizeWordAB,
                })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-150 ${
                room.settings.randomizeWordAB ? "bg-[#e5a93c]" : "bg-[#2d323e]"
              } disabled:opacity-70`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-[#0e1014] transition-transform duration-150 ${
                  room.settings.randomizeWordAB
                    ? "translate-x-6"
                    : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {/* Word Source Selector */}
          <div className="space-y-3 pt-4">
            <span className="block text-xs font-semibold text-[#f4f1ea]">
              Nguồn từ khóa
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    value: "preset" as WordSource,
                    label: "Bộ có sẵn (193)",
                    icon: Dices,
                  },
                  {
                    value: "custom" as WordSource,
                    label: "Tự nhập 2 từ",
                    icon: PenLine,
                  },
                ] as const
              ).map(({ value, label, icon: Icon }) => {
                const active = room.settings.wordSource === value;
                return (
                  <button
                    key={value}
                    type="button"
                    disabled={!isHost || busyAction !== null}
                    onClick={() => void onUpdateSettings({ wordSource: value })}
                    className={`flex items-center justify-center gap-1.5 rounded-2xl border px-2.5 py-3 text-xs font-bold transition-colors duration-150 sm:gap-2 sm:px-3 ${
                      active
                        ? "border-[#e5a93c] bg-[#e5a93c]/15 text-[#f4f1ea]"
                        : "border-[#2d323e] bg-[#0e1014] text-[#9ba1ae] hover:border-[#414859]"
                    } disabled:cursor-not-allowed`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </button>
                );
              })}
            </div>

            {room.settings.wordSource === "preset" ? (
              <div className="space-y-3 pt-1">
                {/* Difficulty filter */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[#9ba1ae]">
                      <Filter className="h-3.5 w-3.5 text-[#e5a93c]" />
                      Lọc độ khó
                    </span>
                    {isHost && room.settings.selectedDifficulties.length > 0 && (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          void onUpdateSettings({
                            selectedDifficulties: [],
                          })
                        }
                        className="text-xs font-semibold text-[#e5a93c]"
                      >
                        Tất cả độ khó
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(["easy", "medium", "hard"] as WordDifficulty[]).map(
                      (diff) => {
                        const active =
                          room.settings.selectedDifficulties.includes(diff);
                        const meta = DIFFICULTY_META[diff];
                        return (
                          <button
                            key={diff}
                            type="button"
                            disabled={!isHost || busyAction !== null}
                            onClick={() => toggleDifficulty(diff)}
                            className={`rounded-xl border py-2 text-xs font-bold transition-colors duration-150 ${
                              active
                                ? meta.activeCls
                                : "border-[#2d323e] bg-[#0e1014] text-[#9ba1ae] hover:border-[#414859]"
                            } disabled:cursor-not-allowed`}
                          >
                            {meta.label}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {/* Category multi-select */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#9ba1ae]">
                      Chủ đề (
                      {room.settings.selectedCategoryIds.length === 0
                        ? `Tất cả ${visibleCategories.length}`
                        : `Đã chọn ${room.settings.selectedCategoryIds.length}`}
                      )
                    </span>
                    {isHost && room.settings.selectedCategoryIds.length > 0 && (
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          void onUpdateSettings({ selectedCategoryIds: [] })
                        }
                        className="text-xs font-semibold text-[#e5a93c]"
                      >
                        Chọn tất cả
                      </button>
                    )}
                  </div>

                  <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto pr-1">
                    {visibleCategories.map((cat) => {
                      const isSelected =
                        room.settings.selectedCategoryIds.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          disabled={!isHost || busyAction !== null}
                          onClick={() => toggleCategory(cat.id)}
                          className={`rounded-xl border px-2.5 py-1.5 text-left text-xs font-medium transition-colors duration-150 ${
                            isSelected
                              ? "border-[#e5a93c] bg-[#e5a93c]/15 text-[#f4f1ea]"
                              : "border-[#2d323e] bg-[#0e1014] text-[#9ba1ae] hover:border-[#414859]"
                          } disabled:cursor-not-allowed`}
                        >
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Remaining counter */}
                <div className="flex items-center justify-between gap-2 border-t border-[#262a34] pt-2.5">
                  <div className="text-xs text-[#9ba1ae]">
                    Còn{" "}
                    <span className="font-bold text-[#e5a93c]">
                      {room.remainingPresetPairs}/{room.totalFilteredPresetPairs}
                    </span>{" "}
                    cặp từ chưa chơi
                  </div>
                  {isHost && room.usedWordPairIds.length > 0 && (
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void onResetUsedWords()}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[#2d323e] bg-[#0e1014] px-2.5 py-1.5 text-xs font-semibold text-[#f4f1ea] hover:bg-[#20242e]"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Đặt lại ({room.usedWordPairIds.length})
                    </button>
                  )}
                </div>
              </div>
            ) : isHost ? (
              <div className="space-y-2.5 pt-1">
                <p className="text-xs text-[#9ba1ae]">
                  Chỉ mình bạn nhìn thấy 2 từ khóa này.{" "}
                  {room.settings.randomizeWordAB
                    ? "Hệ thống sẽ tự tráo ngẫu nhiên Từ A / Từ B khi chia bài."
                    : "Dân thường nhận Từ A, Gián điệp nhận Từ B."}
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="custom-word-a"
                      className="mb-1 block text-xs font-semibold text-[#f4f1ea]"
                    >
                      Từ A {!room.settings.randomizeWordAB && "(Dân thường)"}
                    </label>
                    <input
                      id="custom-word-a"
                      type="text"
                      value={wordA}
                      onFocus={() => {
                        isEditingCustomRef.current = true;
                      }}
                      onBlur={() => {
                        isEditingCustomRef.current = false;
                        void onUpdateSettings({
                          customWordA: wordA,
                          customWordB: wordB,
                        });
                      }}
                      onChange={(e) => {
                        const val = e.target.value;
                        setWordA(val);
                        scheduleCustomWordSync(val, wordB);
                      }}
                      placeholder="VD: Phở bò"
                      maxLength={60}
                      className="w-full rounded-xl border border-[#2d323e] bg-[#0e1014] px-3 py-2.5 text-sm text-[#f4f1ea] placeholder:text-[#666d7d] focus:border-[#e5a93c] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="custom-word-b"
                      className="mb-1 block text-xs font-semibold text-[#f4f1ea]"
                    >
                      Từ B {!room.settings.randomizeWordAB && "(Gián điệp)"}
                    </label>
                    <input
                      id="custom-word-b"
                      type="text"
                      value={wordB}
                      onFocus={() => {
                        isEditingCustomRef.current = true;
                      }}
                      onBlur={() => {
                        isEditingCustomRef.current = false;
                        void onUpdateSettings({
                          customWordA: wordA,
                          customWordB: wordB,
                        });
                      }}
                      onChange={(e) => {
                        const val = e.target.value;
                        setWordB(val);
                        scheduleCustomWordSync(wordA, val);
                      }}
                      placeholder="VD: Hủ tiếu"
                      maxLength={60}
                      className="w-full rounded-xl border border-[#2d323e] bg-[#0e1014] px-3 py-2.5 text-sm text-[#f4f1ea] placeholder:text-[#666d7d] focus:border-[#e85d3f] focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl border border-[#262a34] bg-[#0e1014] px-3.5 py-3 text-xs text-[#9ba1ae]">
                <Lock className="h-4 w-4 shrink-0 text-[#e5a93c]" />
                Chủ phòng đang tự nhập cặp từ khóa bí mật cho ván này.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Fixed Mobile Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#262a34] bg-[#0e1014]/95 px-4 py-3.5 backdrop-blur-md">
        <div className="mx-auto max-w-[430px]">
          {isHost ? (
            <div className="space-y-1.5">
              {startDisabledHint && (
                <p className="text-center text-xs font-medium text-[#e5a93c]">
                  {startDisabledHint}
                </p>
              )}
              <button
                type="button"
                disabled={!canStart || busyAction !== null}
                onClick={() => void handleStartClick()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#e85d3f] px-5 py-3.5 text-base font-bold text-[#fffaf5] transition-transform duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Play className="h-5 w-5 fill-current" />
                {busyAction === "start_match"
                  ? "Đang chia từ khóa..."
                  : "Bắt đầu ván chơi"}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2.5 rounded-2xl border border-[#262a34] bg-[#161920] px-4 py-3.5 text-sm font-semibold text-[#9ba1ae]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#e5a93c]" />
              Đang chờ chủ phòng bắt đầu ván chơi...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
