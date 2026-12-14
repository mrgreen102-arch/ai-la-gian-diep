"use client";

import { useEffect, useState } from "react";
import { RefreshCw, RotateCcw, Sparkles, X } from "lucide-react";
import type { ClientRoomState } from "@/types/game";

interface ChangeWordsModalProps {
  open: boolean;
  room: ClientRoomState;
  busy: boolean;
  onClose: () => void;
  onConfirm: (options: {
    keepRoles: boolean;
    resetUsedWordsFirst?: boolean;
    customWordA?: string;
    customWordB?: string;
  }) => Promise<boolean>;
}

export function ChangeWordsModal({
  open,
  room,
  busy,
  onClose,
  onConfirm,
}: ChangeWordsModalProps) {
  const isPreset = room.settings.wordSource === "preset";
  const presetExhausted =
    isPreset &&
    room.totalFilteredPresetPairs > 0 &&
    room.remainingPresetPairs === 0;
  const presetEmpty = isPreset && room.totalFilteredPresetPairs === 0;

  const [keepRoles, setKeepRoles] = useState(false);
  const [wordA, setWordA] = useState("");
  const [wordB, setWordB] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setKeepRoles(false);
      setWordA("");
      setWordB("");
      setLocalError(null);
    }
  }, [open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLocalError(null);

    if (!isPreset) {
      const a = wordA.trim();
      const b = wordB.trim();
      if (!a || !b) {
        setLocalError("Vui lòng nhập đầy đủ cả Từ A mới và Từ B mới.");
        return;
      }
      if (a.toLowerCase() === b.toLowerCase()) {
        setLocalError("Từ A và Từ B phải khác nhau.");
        return;
      }
      const ok = await onConfirm({
        keepRoles,
        customWordA: a,
        customWordB: b,
      });
      if (ok) onClose();
      return;
    }

    if (presetEmpty) {
      setLocalError(
        "Bộ lọc chủ đề hiện tại không có cặp từ nào. Hãy về phòng chờ để chọn lại chủ đề."
      );
      return;
    }

    const ok = await onConfirm({
      keepRoles,
      resetUsedWordsFirst: presetExhausted,
    });
    if (ok) onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="change-words-title"
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[85dvh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-3xl border border-[#262a34] bg-[#161920] sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#262a34] px-5 py-4">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-[#e5a93c]" />
            <div>
              <h2
                id="change-words-title"
                className="text-base font-extrabold text-[#f4f1ea]"
              >
                Đổi cặp từ khóa mới
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-[#9ba1ae]">
                Thay cặp từ ngay trong ván mà không cần thoát về phòng chờ. Tiến độ bỏ phiếu sẽ đặt lại về Vòng 1.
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

        {/* Body */}
        <div className="space-y-4 overflow-y-auto px-5 py-4">
          {isPreset ? (
            <div className="rounded-2xl border border-[#262a34] bg-[#0e1014] p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#9ba1ae]">Bộ có sẵn đang lọc</span>
                <span className="font-bold text-[#e5a93c]">
                  Còn {room.remainingPresetPairs}/{room.totalFilteredPresetPairs} cặp
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed text-[#9ba1ae]">
                {presetExhausted
                  ? "Đã dùng hết các cặp từ trong bộ lọc này. Hệ thống sẽ tự đặt lại bộ từ (tránh lặp cặp vừa chơi nếu có từ 2 cặp trở lên)."
                  : "Hệ thống sẽ rút ngẫu nhiên một cặp từ mới chưa chơi. Cặp từ cũ vẫn được đánh dấu đã chơi để không lặp lại."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#9ba1ae]">
                Chỉ mình bạn nhìn thấy 2 từ này.{" "}
                {room.settings.randomizeWordAB
                  ? "Hệ thống sẽ tự tráo ngẫu nhiên Từ A / Từ B."
                  : "Dân thường nhận Từ A, Gián điệp nhận Từ B."}
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-custom-word-a"
                    className="mb-1 block text-xs font-semibold text-[#f4f1ea]"
                  >
                    Từ A mới
                  </label>
                  <input
                    id="new-custom-word-a"
                    type="text"
                    value={wordA}
                    onChange={(e) => {
                      setWordA(e.target.value);
                      if (localError) setLocalError(null);
                    }}
                    maxLength={60}
                    placeholder="VD: Bún bò Huế"
                    autoFocus
                    className="w-full rounded-xl border border-[#2d323e] bg-[#0e1014] px-3 py-2.5 text-sm text-[#f4f1ea] placeholder:text-[#666d7d] focus:border-[#e5a93c] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-custom-word-b"
                    className="mb-1 block text-xs font-semibold text-[#f4f1ea]"
                  >
                    Từ B mới
                  </label>
                  <input
                    id="new-custom-word-b"
                    type="text"
                    value={wordB}
                    onChange={(e) => {
                      setWordB(e.target.value);
                      if (localError) setLocalError(null);
                    }}
                    maxLength={60}
                    placeholder="VD: Mì Quảng"
                    className="w-full rounded-xl border border-[#2d323e] bg-[#0e1014] px-3 py-2.5 text-sm text-[#f4f1ea] placeholder:text-[#666d7d] focus:border-[#e85d3f] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Role retention option */}
          <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-[#262a34] bg-[#0e1014] p-3.5">
            <input
              type="checkbox"
              checked={keepRoles}
              disabled={busy}
              onChange={(e) => setKeepRoles(e.target.checked)}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#2d323e] accent-[#e5a93c]"
            />
            <span className="text-xs leading-relaxed text-[#d7dce5]">
              <strong className="block text-[#f4f1ea]">
                Giữ nguyên vai trò hiện tại (chỉ đổi cặp từ)
              </strong>
              Mặc định tắt: hệ thống sẽ chia lại ngẫu nhiên vai trò Dân thường / Gián điệp / Mũ Trắng và thứ tự mô tả.
            </span>
          </label>

          {localError && (
            <div className="rounded-2xl border border-[#e85d3f]/40 bg-[#e85d3f]/10 px-3.5 py-2.5 text-xs font-medium text-[#ffb4a2]">
              {localError}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="space-y-2 border-t border-[#262a34] p-4">
          <button
            type="submit"
            disabled={busy || presetEmpty}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#e85d3f] px-4 py-3.5 text-sm font-bold text-[#fffaf5] transition-transform duration-150 active:scale-[0.98] disabled:opacity-45"
          >
            {presetExhausted ? (
              <RotateCcw className="h-4 w-4" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            {busy
              ? "Đang đổi từ khóa..."
              : isPreset
                ? presetExhausted
                  ? "Đặt lại bộ từ & Đổi cặp từ mới"
                  : "Đổi sang cặp từ mới ngay"
                : "Áp dụng cặp từ mới"}
          </button>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="w-full rounded-2xl border border-[#2d323e] bg-[#0e1014] px-4 py-2.5 text-xs font-semibold text-[#9ba1ae] hover:text-[#f4f1ea] disabled:opacity-50"
          >
            Hủy
          </button>
        </div>
      </form>
    </div>
  );
}
