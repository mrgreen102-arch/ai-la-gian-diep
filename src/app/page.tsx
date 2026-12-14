"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Crown,
  History,
  KeyRound,
  Plus,
  X,
} from "lucide-react";
import { RulesModal } from "@/components/room/RulesModal";
import {
  clearLastActiveRoomCode,
  getLastActiveRoomSession,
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
  const [rulesOpen, setRulesOpen] = useState(false);
  const [lastRoom, setLastRoom] = useState<{
    code: string;
    playerName: string;
  } | null>(null);

  useEffect(() => {
    const saved = getSavedPlayerName();
    if (saved) setPlayerName(saved);

    const active = getLastActiveRoomSession();
    if (active) {
      setLastRoom({
        code: active.code,
        playerName: active.session.playerName,
      });
    }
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
        redirectToRoom?: boolean;
        error?: string;
      };
      if (res.ok && data.redirectToRoom && data.code) {
        savePlayerName(trimmedName);
        router.push(
          `/room/${data.code}?rejoinName=${encodeURIComponent(trimmedName)}`
        );
        return;
      }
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
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-between px-4 py-6 pb-8">
      <div className="space-y-5">
        {/* Header + Rules Trigger */}
        <header className="space-y-2 pt-1">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-[1.85rem] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#f4f1ea]">
              Ai là Gián Điệp?
            </h1>
            <button
              type="button"
              onClick={() => setRulesOpen(true)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#2d323e] bg-[#161920] px-3 py-2 text-xs font-bold text-[#f4f1ea] transition-colors duration-150 hover:bg-[#20242e]"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#e5a93c]" />
              Luật chơi
            </button>
          </div>
          <p className="text-sm leading-relaxed text-[#9ba1ae]">
            Nhận từ bí mật, mô tả khéo léo và lật mặt kẻ trà trộn cùng nhóm bạn.
          </p>
        </header>

        {lastRoom && (
          <section className="flex items-center justify-between gap-3 rounded-3xl border border-[#e5a93c]/40 bg-[#e5a93c]/10 px-4 py-3">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#e5a93c]">
                <History className="h-3.5 w-3.5 shrink-0" />
                Phòng gần nhất: {lastRoom.code}
              </p>
              <p className="mt-0.5 truncate text-xs text-[#d7dce5]">
                Tên: <span className="font-semibold text-[#f4f1ea]">{lastRoom.playerName}</span>
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => router.push(`/room/${lastRoom.code}`)}
                className="rounded-xl bg-[#e5a93c] px-3 py-2 text-xs font-extrabold text-[#0e1014] transition-transform duration-150 active:scale-[0.97]"
              >
                Vào lại
              </button>
              <button
                type="button"
                aria-label="Ẩn phòng gần nhất"
                onClick={() => {
                  clearLastActiveRoomCode(lastRoom.code);
                  setLastRoom(null);
                }}
                className="rounded-xl border border-[#2d323e] bg-[#161920] p-2 text-[#9ba1ae] hover:text-[#f4f1ea]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </section>
        )}

        {/* Step 1: Player Name (Shared) */}
        <section className="rounded-3xl border border-[#262a34] bg-[#161920] p-4">
          <label
            htmlFor="player-name"
            className="block text-sm font-bold text-[#f4f1ea]"
          >
            1. Tên hiển thị của bạn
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
            placeholder="Nhập tên của bạn trước khi chọn phòng"
            autoComplete="nickname"
            className="mt-2.5 w-full rounded-2xl border border-[#2d323e] bg-[#0e1014] px-4 py-3 text-base font-medium text-[#f4f1ea] placeholder:text-sm placeholder:text-[#666d7d] focus:border-[#e5a93c] focus:outline-none"
          />
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-[#e85d3f]/40 bg-[#e85d3f]/10 px-4 py-3 text-sm font-medium text-[#ffb4a2]"
          >
            {error}
          </div>
        )}

        {/* Step 2A: Create Room (Host) */}
        <section className="rounded-3xl border border-[#e85d3f]/35 bg-[#161920] p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#f4f1ea]">
                <Crown className="h-4 w-4 text-[#e85d3f]" />
                2A. Tạo phòng mới (Làm chủ phòng)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#9ba1ae]">
                Mở phòng chơi mới, tùy chỉnh số Gián điệp / Mũ Trắng và gửi link cho bạn bè.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCreateRoom}
            disabled={loadingAction !== null}
            className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#e85d3f] px-5 py-3.5 text-sm font-bold text-[#fffaf5] transition-transform duration-150 active:scale-[0.98] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {loadingAction === "create" ? "Đang tạo phòng..." : "Tạo phòng mới"}
          </button>
        </section>

        {/* Step 2B: Join Room (Guest with Code) */}
        <section className="rounded-3xl border border-[#e5a93c]/35 bg-[#161920] p-4">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#f4f1ea]">
            <KeyRound className="h-4 w-4 text-[#e5a93c]" />
            2B. Tham gia phòng (Đã có mã mời)
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#9ba1ae]">
            Nhập mã phòng 4–6 ký tự do chủ phòng cung cấp để vào chơi cùng nhóm.
          </p>

          <form onSubmit={handleJoinRoom} className="mt-3.5 flex gap-2.5">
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
              placeholder="Mã phòng"
              aria-label="Mã phòng 4 đến 6 ký tự"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              className="min-w-0 flex-1 rounded-2xl border border-[#2d323e] bg-[#0e1014] px-3.5 py-3 text-center text-base font-bold tracking-[0.2em] text-[#f4f1ea] placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-[#666d7d] focus:border-[#e5a93c] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loadingAction !== null}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-[#e5a93c] px-4 py-3 text-sm font-bold text-[#0e1014] transition-transform duration-150 active:scale-[0.98] disabled:opacity-60"
            >
              {loadingAction === "join" ? "..." : "Tham gia"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </section>

        {/* Quick How-to-Play Summary + Full Rules Link */}
        <section className="divide-y divide-[#262a34] border-y border-[#262a34] text-sm">
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <span className="font-semibold text-[#f4f1ea]">1. Xem từ bí mật</span>
            <span className="text-right text-xs text-[#9ba1ae]">
              Giữ kín từ của riêng mình
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <span className="font-semibold text-[#f4f1ea]">2. Lần lượt mô tả</span>
            <span className="text-right text-xs text-[#9ba1ae]">
              Gợi ý vừa đủ, đừng lộ từ
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <span className="font-semibold text-[#f4f1ea]">3. Bỏ phiếu loại</span>
            <span className="text-right text-xs text-[#9ba1ae]">
              Tìm ra gián điệp ẩn nấp
            </span>
          </div>
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="flex w-full items-center justify-between py-3 text-left text-xs font-bold text-[#e5a93c] hover:text-[#f3be59]"
          >
            <span>Xem chi tiết luật chơi (Mũ Trắng, bảng giới hạn &amp; mẹo)</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </button>
        </section>
      </div>

      <footer className="mt-6 text-center text-xs text-[#666d7d]">
        Chơi trực tiếp trên điện thoại • 3–20 người
      </footer>

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </main>
  );
}
