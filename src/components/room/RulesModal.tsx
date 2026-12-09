"use client";

import {
  BookOpen,
  Clock,
  EyeOff,
  Lightbulb,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  Vote,
  X,
} from "lucide-react";

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

const ROLE_LIMIT_TABLE = [
  { players: "3–4 người", spies: "1 Spy", whiteHat: "0 Mũ Trắng" },
  { players: "5 người", spies: "1–2 Spy", whiteHat: "0 Mũ Trắng" },
  { players: "6 người", spies: "1–2 Spy", whiteHat: "Tối đa 1" },
  { players: "7–9 người", spies: "1–3 Spy", whiteHat: "Tối đa 2*" },
  { players: "10–12 người", spies: "1–4 Spy", whiteHat: "Tối đa 2*" },
  { players: "13–15 người", spies: "1–5 Spy", whiteHat: "Tối đa 2*" },
  { players: "16–18 người", spies: "1–6 Spy", whiteHat: "Tối đa 2*" },
  { players: "19–20 người", spies: "1–7 Spy", whiteHat: "Tối đa 2*" },
];

export function RulesModal({ open, onClose }: RulesModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div className="flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-slate-800 bg-[#0f1629] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-amber-400" />
            <h2 id="rules-modal-title" className="text-base font-extrabold text-white">
              Luật chơi &amp; Mẹo mô tả
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng luật chơi"
            className="rounded-xl border border-slate-700/80 bg-slate-800/80 p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="space-y-4 overflow-y-auto px-5 py-4 text-sm text-slate-300">
          {/* 3 Roles */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
              <Users className="h-3.5 w-3.5" />
              3 vai trò trong game (3–20 người)
            </h3>
            <div className="space-y-2">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                <p className="flex items-center gap-1.5 font-bold text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  Dân thường
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                  Nhận cùng một từ khóa. Mô tả đủ rõ để đồng đội nhận ra nhưng không quá lộ cho Gián điệp hay Mũ Trắng bắt bài. Thắng khi toàn bộ vai ẩn bị loại.
                </p>
              </div>
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3">
                <p className="flex items-center gap-1.5 font-bold text-rose-300">
                  <ShieldAlert className="h-4 w-4" />
                  Gián điệp (Spy)
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                  Nhận từ khóa khác gần giống với từ của Dân thường. Hãy lắng nghe tông gợi ý của mọi người và mô tả trung tính để trà trộn.
                </p>
              </div>
              <div className="rounded-2xl border border-sky-400/30 bg-sky-500/10 p-3">
                <p className="flex items-center gap-1.5 font-bold text-sky-200">
                  <Sparkles className="h-4 w-4" />
                  Mũ Trắng (Tùy chọn)
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                  Không nhận từ khóa nào! Phải nghe lén để ứng biến. Khi bị loại, Mũ Trắng có <strong>1 lượt đoán</strong> từ khóa Dân thường: đoán đúng thắng ngay, đoán sai ván tiếp tục.
                </p>
              </div>
            </div>
          </section>

          {/* Round Flow */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-300">
              <Clock className="h-3.5 w-3.5" />
              Tiến trình một vòng chơi
            </h3>
            <ol className="space-y-1.5 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs leading-relaxed">
              <li>
                <strong className="text-white">1. Xem từ bí mật:</strong> Giữ kín từ khóa (hoặc thẻ Mũ Trắng), tuyệt đối không đọc to từ khóa.
              </li>
              <li>
                <strong className="text-white">2. Lần lượt mô tả:</strong> Theo thứ tự ngẫu nhiên trên màn hình, mỗi người nói 1 gợi ý ngắn (gợi ý 10–15 giây/người).
              </li>
              <li>
                <strong className="text-white">3. Thảo luận &amp; Bỏ phiếu:</strong> Tranh luận nhanh rồi bỏ phiếu loại 1 người nghi ngờ nhất.
              </li>
              <li>
                <strong className="text-white">4. Xử lý kết quả:</strong> Nếu hòa phiếu thì không ai bị loại và sang vòng mới. Vai của người bị loại (Dân/Spy) được giữ bí mật đến hết ván; riêng Mũ Trắng bị loại sẽ được đoán từ ngay.
              </li>
              <li>
                <strong className="text-white">5. Điều kiện thắng:</strong> Dân thường thắng khi hết Spy &amp; Mũ Trắng. Đội vai ẩn thắng khi trên bàn chỉ còn 1 Dân thường.
              </li>
            </ol>
          </section>

          {/* Limits Table */}
          <section className="space-y-2">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Vote className="h-3.5 w-3.5 text-rose-400" />
              Giới hạn Spy &amp; Mũ Trắng theo số người
            </h3>
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/60">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-slate-400">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Số người</th>
                    <th className="px-3 py-2 font-semibold">Gián điệp</th>
                    <th className="px-3 py-2 font-semibold">Mũ Trắng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {ROLE_LIMIT_TABLE.map((row) => (
                    <tr key={row.players}>
                      <td className="px-3 py-1.5 font-medium text-white">
                        {row.players}
                      </td>
                      <td className="px-3 py-1.5 text-rose-300">{row.spies}</td>
                      <td className="px-3 py-1.5 text-sky-300">{row.whiteHat}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="border-t border-slate-800 px-3 py-2 text-[11px] text-slate-400">
                *Luôn phải còn ít nhất 2 Dân thường và tổng (Spy + Mũ Trắng) không vượt quá 1/3 số người chơi (làm tròn lên).
              </p>
            </div>
          </section>

          {/* Tips */}
          <section className="space-y-2 pb-2">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
              <Lightbulb className="h-3.5 w-3.5" />
              Mẹo chiến thuật nhanh
            </h3>
            <ul className="space-y-1.5 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs leading-relaxed text-slate-300">
              <li className="flex gap-2">
                <EyeOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>
                  <strong className="text-white">Dân thường:</strong> Dùng gợi ý ẩn dụ đặc trưng (VD: &ldquo;Phở&rdquo; → &ldquo;món quốc dân buổi sáng&rdquo;).
                </span>
              </li>
              <li className="flex gap-2">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                <span>
                  <strong className="text-white">Gián điệp:</strong> Nghe kỹ tông giọng nhóm, chọn mô tả trung tính để không tự mâu thuẫn.
                </span>
              </li>
              <li className="flex gap-2">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />
                <span>
                  <strong className="text-white">Mũ Trắng:</strong> Mô tả mơ hồ, bắt chước nhịp nói của nhóm và giữ thông tin thu thập được cho lượt đoán cuối!
                </span>
              </li>
            </ul>
          </section>
        </div>

        <div className="border-t border-slate-800 p-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl bg-amber-400 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300"
          >
            Đã hiểu, quay lại phòng
          </button>
        </div>
      </div>
    </div>
  );
}
