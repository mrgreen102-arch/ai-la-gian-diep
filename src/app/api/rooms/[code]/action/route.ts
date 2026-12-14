import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/apiHelpers";
import {
  RoomError,
  castVote,
  claimHostIfOffline,
  forceFinalizeVote,
  removePlayer,
  resetUsedWords,
  resolveRejoinRequest,
  restartMatchWithNewWords,
  returnToLobby,
  startMatch,
  submitWhiteHatGuess,
  transferHost,
  updateRoomSettings,
} from "@/lib/roomStore";
import type { RoomSettings } from "@/types/game";

export const dynamic = "force-dynamic";

type RoomActionBody =
  | {
      type: "update_settings";
      playerId: string;
      settings: Partial<RoomSettings>;
    }
  | { type: "start_match"; playerId: string }
  | { type: "cast_vote"; playerId: string; targetPlayerId: string }
  | { type: "finalize_vote"; playerId: string }
  | {
      type: "white_hat_guess";
      playerId: string;
      guess?: string;
      skip?: boolean;
    }
  | { type: "return_to_lobby"; playerId: string }
  | { type: "reset_used_words"; playerId: string }
  | {
      type: "remove_player";
      playerId: string;
      targetPlayerId: string;
      onlinePlayerIds?: string[];
      allowDuringPlaying?: boolean;
    }
  | {
      type: "resolve_rejoin";
      playerId: string;
      publicId: string;
      approve: boolean;
      onlinePlayerIds?: string[];
    }
  | {
      type: "restart_with_new_words";
      playerId: string;
      keepRoles?: boolean;
      resetUsedWordsFirst?: boolean;
      customWordA?: string;
      customWordB?: string;
    }
  | {
      type: "claim_host_if_offline";
      playerId: string;
      onlinePlayerIds?: string[];
    }
  | {
      type: "transfer_host";
      playerId: string;
      targetPlayerId: string;
    };

export async function POST(
  request: Request,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    const body = (await request.json()) as RoomActionBody;

    if (!body?.playerId) {
      throw new RoomError("Thiếu định danh người chơi.", 400);
    }

    switch (body.type) {
      case "update_settings": {
        const state = await updateRoomSettings(
          code,
          body.playerId,
          body.settings ?? {}
        );
        return NextResponse.json({ state });
      }
      case "start_match": {
        const state = await startMatch(code, body.playerId);
        return NextResponse.json({ state });
      }
      case "cast_vote": {
        const state = await castVote(code, body.playerId, body.targetPlayerId);
        return NextResponse.json({ state });
      }
      case "finalize_vote": {
        const state = await forceFinalizeVote(code, body.playerId);
        return NextResponse.json({ state });
      }
      case "white_hat_guess": {
        const state = await submitWhiteHatGuess(
          code,
          body.playerId,
          body.guess ?? "",
          Boolean(body.skip)
        );
        return NextResponse.json({ state });
      }
      case "return_to_lobby": {
        const state = await returnToLobby(code, body.playerId);
        return NextResponse.json({ state });
      }
      case "reset_used_words": {
        const state = await resetUsedWords(code, body.playerId);
        return NextResponse.json({ state });
      }
      case "remove_player": {
        const state = await removePlayer(
          code,
          body.playerId,
          body.targetPlayerId,
          Array.isArray(body.onlinePlayerIds) ? body.onlinePlayerIds : undefined,
          { allowDuringPlaying: Boolean(body.allowDuringPlaying) }
        );
        return NextResponse.json({ state });
      }
      case "resolve_rejoin": {
        const state = await resolveRejoinRequest(
          code,
          body.playerId,
          body.publicId,
          Boolean(body.approve),
          {
            onlinePlayerIds: Array.isArray(body.onlinePlayerIds)
              ? body.onlinePlayerIds
              : undefined,
          }
        );
        return NextResponse.json({ state });
      }
      case "restart_with_new_words": {
        const state = await restartMatchWithNewWords(code, body.playerId, {
          keepRoles: Boolean(body.keepRoles),
          resetUsedWordsFirst: Boolean(body.resetUsedWordsFirst),
          customWordA: body.customWordA,
          customWordB: body.customWordB,
        });
        return NextResponse.json({ state });
      }
      case "claim_host_if_offline": {
        const state = await claimHostIfOffline(
          code,
          body.playerId,
          Array.isArray(body.onlinePlayerIds) ? body.onlinePlayerIds : []
        );
        return NextResponse.json({ state });
      }
      case "transfer_host": {
        const state = await transferHost(
          code,
          body.playerId,
          body.targetPlayerId
        );
        return NextResponse.json({ state });
      }
      default:
        throw new RoomError("Hành động không hợp lệ.", 400);
    }
  } catch (error) {
    return handleApiError(error);
  }
}
