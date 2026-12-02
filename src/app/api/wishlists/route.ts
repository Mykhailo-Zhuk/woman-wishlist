import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { jsonBadRequest, jsonOk, jsonServerError } from "@/lib/api-helpers";
import { getSessionUserId } from "@/lib/auth";
import { validateCreateWishlist } from "@/lib/validation";
import { createWishlist } from "@/lib/wishlist-service";

export async function POST(request: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Увійдіть або зареєструйтеся, щоб створити вішліст" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = validateCreateWishlist(body);
    if ("errors" in parsed) {
      return jsonBadRequest(parsed.errors);
    }

    const db = getDb();
    const wishlist = await createWishlist(db, parsed.data, userId);
    return jsonOk({ wishlist }, 201);
  } catch (err) {
    return jsonServerError(err);
  }
}
