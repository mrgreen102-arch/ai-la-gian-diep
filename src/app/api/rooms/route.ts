import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/apiHelpers";
import { createRoom } from "@/lib/roomStore";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { playerName?: string };
    const result = await createRoom(body.playerName ?? "");
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
