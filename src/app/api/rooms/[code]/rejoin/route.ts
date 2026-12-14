import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/apiHelpers";
import {
  RoomError,
  cancelRejoinRequest,
  claimRejoinRequest,
  requestRejoin,
} from "@/lib/roomStore";

export const dynamic = "force-dynamic";

type RejoinBody =
  | { action: "request"; targetPlayerId: string; onlinePlayerIds?: string[] }
  | { action: "claim"; requestId: string }
  | { action: "cancel"; requestId: string };

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = (await request.json()) as RejoinBody;

    switch (body?.action) {
      case "request": {
        if (!body.targetPlayerId) {
          throw new RoomError("Thiếu định danh người chơi cần vào lại.", 400);
        }
        const result = await requestRejoin(code, body.targetPlayerId, {
          onlinePlayerIds: Array.isArray(body.onlinePlayerIds)
            ? body.onlinePlayerIds
            : undefined,
        });
        return NextResponse.json(result);
      }
      case "claim": {
        if (!body.requestId) {
          throw new RoomError("Thiếu mã yêu cầu vào lại.", 400);
        }
        const result = await claimRejoinRequest(code, body.requestId);
        return NextResponse.json(result);
      }
      case "cancel": {
        if (!body.requestId) {
          throw new RoomError("Thiếu mã yêu cầu cần hủy.", 400);
        }
        await cancelRejoinRequest(code, body.requestId);
        return NextResponse.json({ ok: true });
      }
      default:
        throw new RoomError("Hành động không hợp lệ.", 400);
    }
  } catch (error) {
    return handleApiError(error);
  }
}
