import { NextResponse } from "next/server";
import { RoomError } from "@/lib/roomStore";

export function handleApiError(error: unknown) {
  if (error instanceof RoomError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status }
    );
  }
  console.error("[API Error]", error);
  return NextResponse.json(
    { error: "Đã có lỗi xảy ra. Vui lòng thử lại." },
    { status: 500 }
  );
}
