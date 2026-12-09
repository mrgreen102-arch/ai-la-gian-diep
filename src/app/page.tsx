"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus } from "lucide-react";
import {
  getRoomSession,
  getSavedPlayerName,
  savePlayerName,
  saveRoomSession,
} from "@/lib/clientStorage";

export default function HomePage() {
  const router = useRouter();
  const [playerName, setPlayerName] = useState("");
  const [roomCode, setRoomCode] = useState("");
  const [loadingAction, setLoadingAction] = useState<"create" | "join" | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const saved = getSavedPlayerName();
    if (saved) setPlayerName(saved);
  }, []);

  async function handleCreateRoom() {
    setError(null);
    const trimmedName = playerName.trim();
    if (!trimmedName) {
      setError("Hãy nhập tên của bạn trước khi tạo phòng.");
      return;
    }

    setLoadingAction("create");
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName: trimmedName }),
      });
      const data = (await res.json()) as {
        code?: string;
        playerId?: string;
        error?: string;
      };
      if (!res.ok || !data.code || !data.playerId) {
        setError(data.error ?? "Không thể tạo phòng. Vui lòng thử lại.");
        return;
      }

      savePlayerName(trimmedName);
      saveRoomSession(data.code, data.playerId, trimmedName);
      router.push(`/room/${data.code}`);
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const trimmedName = playerName.trim();
    const cleanedCode = roomCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

    if (!trimmedName) {
      setError("Hãy nhập tên của bạn trước khi tham gia phòng.");
      return;
    }
    if (cleanedCode.length < 4 || cleanedCode.length > 6) {
      setError("Mã phòng phải gồm từ 4 đến 6 ký tự.");
      return;
    }

    setLoadingAction("join");
    try {
      const existingSession = getRoomSession(cleanedCode);
      const res = await fetch(`/api/rooms/${cleanedCode}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName: trimmedName,
          playerId: existingSession?.playerId,
        }),
      });
      const data = (await res.json()) as {
        code?: string;
        playerId?: string;
        error?: string;
      };
      if (!res.ok || !data.code || !data.playerId) {
        setError(data.error ?? "Không thể tham gia phòng.");
        return;
      }

      savePlayerName(trimmedName);
      saveRoomSession(data.code, data.playerId, trimmedName);
      router.push(`/room/${data.code}`);
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setLoadingAction(null);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-between px-4 py-8">
      <div className="space-y-7">
        {/* Direct Typographic Header */}
        <header className="space-y-2 pt-2">
          <h1 className="text-[2rem] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#f4f1ea]">
            Ai là Gián Điệp?
          </h1>
          <p className="text-sm leading-relaxed text-[#9ba1ae]">
            Nhận từ bí mật, mô tả khéo léo và lật mặt kẻ trà trộn cùng nhóm bạn.
          </p>
        </header>

        {/* Single Clean Entry Surface */}
        <section className="rounded-3xl border border-[#262a34] bg-[#161920] p-5">
          <div className="space-y-2">
            <label
              htmlFor="player-name"
              className="block text-sm font-semibold text-[#f4f1ea]"
            >
              Tên người chơi
            </label>
            <input
              id="player-name"
              type="text"
              value={playerName}
              onChange={(e) => {
                setPlayerName(e.target.value);
                if (error) setError(null);
              }}
              maxLength={24}
              placeholder="Nhập tên hiển thị của bạn"
              autoComplete="nickname"
              className="w-full rounded-2xl border border-[#2d323e] bg-[#0e1014] px-4 py-3.5 text-base font-medium text-[#f4f1ea] placeholder:text-[#666d7d] focus:border-[#e85d3f] focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-2xl border border-[#e85d3f]/40 bg-[#e85d3f]/10 px-4 py-3 text-sm font-medium text-[#ffb4a2]"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleCreateRoom}
            disabled={loadingAction !== null}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#e85d3f] px-5 py-3.5 text-base font-bold text-[#fffaf5] transition-transform duration-150 active:scale-[0.98] disabled:opacity-60"
          >
            <Plus className="h-5 w-5" />
            {loadingAction === "create" ? "Đang tạo phòng..." : "Tạo phòng mới"}
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#262a34]" />
            <span className="text-xs font-medium text-[#7e8594]">
              hoặc vào phòng có sẵn
            </span>
            <div className="h-px flex-1 bg-[#262a34]" />
          </div>

          <form onSubmit={handleJoinRoom} className="space-y-2.5">
            <label
              htmlFor="room-code"
              className="block text-sm font-semibold text-[#f4f1ea]"
            >
              Mã phòng (4–6 ký tự)
            </label>
            <div className="flex gap-2.5">
              <input
                id="room-code"
                type="text"
                value={roomCode}
                onChange={(e) => {
                  const cleaned = e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "")
                    .slice(0, 6);
                  setRoomCode(cleaned);
                  if (error) setError(null);
                }}
                maxLength={6}
                placeholder="VD: K8P2Q"
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                className="min-w-0 flex-1 rounded-2xl border border-[#2d323e] bg-[#0e1014] px-4 py-3.5 text-center text-lg font-bold tracking-[0.2em] text-[#f4f1ea] placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-[#666d7d] focus:border-[#e5a93c] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loadingAction !== null}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-[#2d323e] bg-[#20242e] px-5 py-3.5 text-sm font-bold text-[#f4f1ea] transition-colors duration-150 hover:bg-[#2a2f3c] active:scale-[0.98] disabled:opacity-60"
              >
                {loadingAction === "join" ? "..." : "Tham gia"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </section>

        {/* Clean 1px-Divided 3-Step Sequence */}
        <section className="divide-y divide-[#262a34] border-y border-[#262a34] text-sm">
          <div className="flex items-baseline justify-between gap-4 py-3">
            <span className="font-semibold text-[#f4f1ea]">1. Xem từ bí mật</span>
            <span className="text-right text-xs text-[#9ba1ae]">
              Giữ kín từ của riêng mình
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-3">
            <span className="font-semibold text-[#f4f1ea]">2. Lần lượt mô tả</span>
            <span className="text-right text-xs text-[#9ba1ae]">
              Gợi ý vừa đủ, đừng lộ từ
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-3">
            <span className="font-semibold text-[#f4f1ea]">3. Bỏ phiếu loại</span>
            <span className="text-right text-xs text-[#9ba1ae]">
              Tìm ra gián điệp ẩn nấp
            </span>
          </div>
        </section>
      </div>

      <footer className="mt-8 text-center text-xs text-[#666d7d]">
        Chơi trực tiếp trên điện thoại • 3–20 người
      </footer>
    </main>
  );
}
