import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { jsonNotFound, jsonOk, jsonServerError } from "@/lib/api-helpers";
import { isGiverAuthorized } from "@/lib/auth";
import {
  getGiverAccessInfo,
  getWishlistForGiver,
} from "@/lib/wishlist-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ shareToken: string }> }
) {
  try {
    const { shareToken } = await context.params;
    const db = getDb();
    const access = await getGiverAccessInfo(db, shareToken);
    if (!access) {
      return jsonNotFound("Вішліст не знайдено");
    }

    if (!access.isDemo) {
      const authorized = await isGiverAuthorized(shareToken);
      if (!authorized) {
        return NextResponse.json(
          {
            requiresAuth: true,
            claimed: access.claimed,
            title: access.title,
            ownerName: access.ownerName,
            partnerName: access.partnerName,
          },
          { status: 401 }
        );
      }
    }

    const data = await getWishlistForGiver(db, shareToken);
    if (!data) {
      return jsonNotFound("Вішліст не знайдено");
    }
    return jsonOk(data);
  } catch (err) {
    return jsonServerError(err);
  }
}
