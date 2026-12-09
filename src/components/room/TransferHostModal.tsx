"use client";

import { useEffect, useMemo, useState } from "react";
import { Crown, LogOut, X } from "lucide-react";
import type { ClientPlayer, RoomStatus } from "@/types/game";

interface TransferHostModalProps {
  mode: "transfer_only" | "transfer_and_leave" | null;
  roomStatus: RoomStatus;
  players: ClientPlayer[];
  myId: string;
  busy: boolean;
  onClose: () => void;
  onConfirmTransfer: (targetPlayerId: string) => Promise<void>;
  onAutoLeave?: () => Promise<void>;
}

export function TransferHostModal({
  mode,
  roomStatus,
  players,
  myId,
  busy,
  onClose,
  onConfirmTransfer,
  onAutoLeave,
}: TransferHostModalProps) {
  const candidates = useMemo(() => {
    const others = players.filter((p) => p.id !== myId);
    // Ưu tiên: đang online + chưa bị loại -> đang online -> chưa bị loại -> còn lại
    return [...others].sort((a, b) => {
      const score = (p: ClientPlayer) =>
        (p.isOnline ? 2 : 0) + (roomStatus === "playing" && !p.isEliminated ? 1 : 0);
      return score(b) - score(a);
    });
  }, [players, myId, roomStatus]);

  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (mode && candidates.length > 0) {
      setSelectedId(candidates[0].id);
    } else {
      setSelectedId(null);
    }
  }, [mode, candidates]);

  if (!mode) return null;

  const isLeaveMode = mode === "transfer_and_leave";
  const selectedPlayer = candidates.find((p) => p.id === selectedId);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-host-title"
    >
      <div className="flex max-h-[85dvh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-3xl border border-[#262a34] bg-[#161920] sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#262a34] px-5 py-4">
          <div className="flex items-start gap-2.5">
            <Crown className="mt-0.5 h-5 w-5 shrink-0 text-[#e5a93c]" />
            <div>
              <h2
                id="transfer-host-title"
                className="text-base font-extrabold text-[#f4f1ea]"
              >
                {isLeaveMode
                  ? "Giao lại quyền trưởng phòng trước khi rời"
                  : "Giao lại quyền trưởng phòng"}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#9ba1ae]">
                {isLeaveMode
                  ? "Ván chơi và những người còn lại sẽ tiếp tục bình thường sau khi bạn rời phòng."
                  : "Chọn người chơi sẽ tiếp nhận quyền điều hành phòng."}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-xl border border-[#2d323e] bg-[#0e1014] p-1.5 text-[#9ba1ae] hover:text-[#f4f1ea] disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Candidates List */}
        <div className="overflow-y-auto px-5 py-4">
          {candidates.length === 0 ? (
            <p className="text-center text-sm text-[#9ba1ae]">
              Không có người chơi nào khác trong phòng.
            </p>
          ) : (
            <ul className="divide-y divide-[#262a34] overflow-hidden rounded-2xl border border-[#262a34] bg-[#0e1014]">
              {candidates.map((player) => {
                const isSelected = selectedId === player.id;
                return (
                  <li key={player.id}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setSelectedId(player.id)}
                      className={`flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors duration-150 ${
                        isSelected ? "bg-[#e5a93c]/12" : "hover:bg-[#161920]"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-white"
                          style={{ backgroundColor: player.avatarColor }}
                        >
                          {player.name.slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#f4f1ea]">
                            {player.name}
                          </p>
                          <p className="text-xs text-[#9ba1ae]">
                            {player.isOnline ? "Đang online" : "Tạm mất kết nối"}
                            {roomStatus === "playing" &&
                              (player.isEliminated
                                ? " • Đã bị loại"
                                : " • Đang chơi")}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`h-5 w-5 shrink-0 rounded-full border-2 ${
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
          )}
        </div>

        {/* Footer Actions */}
        <div className="space-y-2 border-t border-[#262a34] p-4">
          <button
            type="button"
            disabled={!selectedId || busy}
            onClick={() => {
              if (selectedId) void onConfirmTransfer(selectedId);
            }}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-bold transition-transform duration-150 active:scale-[0.98] disabled:opacity-45 ${
              isLeaveMode
                ? "bg-[#e85d3f] text-[#fffaf5]"
                : "bg-[#e5a93c] text-[#0e1014]"
            }`}
          >
            {isLeaveMode ? (
              <LogOut className="h-4 w-4" />
            ) : (
              <Crown className="h-4 w-4" />
            )}
            {busy
              ? "Đang xử lý..."
              : selectedPlayer
                ? isLeaveMode
                  ? `Giao quyền cho ${selectedPlayer.name} & Rời phòng`
                  : `Giao quyền trưởng phòng cho ${selectedPlayer.name}`
                : "Chọn một người chơi"}
          </button>

          {isLeaveMode && onAutoLeave && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onAutoLeave()}
              className="w-full rounded-2xl border border-[#2d323e] bg-[#0e1014] px-4 py-2.5 text-xs font-semibold text-[#9ba1ae] hover:text-[#f4f1ea] disabled:opacity-50"
            >
              Rời ngay (hệ thống tự giao cho người kế tiếp)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
