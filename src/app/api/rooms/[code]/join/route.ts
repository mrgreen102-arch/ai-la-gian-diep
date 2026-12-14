import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/apiHelpers";
import { joinRoom } from "@/lib/roomStore";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = (await request.json()) as {
      playerName?: string;
      playerId?: string;
      onlinePlayerIds?: string[];
    };
    const result = await joinRoom(code, body.playerName ?? "", body.playerId, {
      onlinePlayerIds: Array.isArray(body.onlinePlayerIds)
        ? body.onlinePlayerIds
        : undefined,
    });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
