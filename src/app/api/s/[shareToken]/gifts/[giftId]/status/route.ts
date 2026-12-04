import { NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  jsonBadRequest,
  jsonNotFound,
  jsonOk,
  jsonServerError,
} from "@/lib/api-helpers";
import { isGiverAuthorized } from "@/lib/auth";
import { validateStatusUpdate } from "@/lib/validation";
import {
  getGiverAccessInfo,
  updateGiftStatusByGiver,
} from "@/lib/wishlist-service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ shareToken: string; giftId: string }> }
) {
  try {
    const { shareToken, giftId } = await context.params;
    const db = getDb();
    const access = await getGiverAccessInfo(db, shareToken);
    if (!access) {
      return jsonNotFound("Подарунок або вішліст не знайдено");
    }

    if (!access.isDemo) {
      const authorized = await isGiverAuthorized(shareToken);
      if (!authorized) {
        return NextResponse.json(
          { error: "Необхідна авторизація дарувальника" },
          { status: 401 }
        );
      }
    }

    const body = await request.json().catch(() => null);
    const parsed = validateStatusUpdate(body);
    if ("errors" in parsed) {
      return jsonBadRequest(parsed.errors);
    }

    const gift = await updateGiftStatusByGiver(
      db,
      shareToken,
      giftId,
      parsed.data
    );
    if (!gift) {
      return jsonNotFound("Подарунок або вішліст не знайдено");
    }
    return jsonOk({ gift });
  } catch (err) {
    return jsonServerError(err);
  }
}
