import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/apiHelpers";
import { getRoomState } from "@/lib/roomStore";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const { searchParams } = new URL(request.url);
    const playerId = searchParams.get("playerId");
    const state = await getRoomState(code, playerId);
    return NextResponse.json({ state });
  } catch (error) {
    return handleApiError(error);
  }
}
