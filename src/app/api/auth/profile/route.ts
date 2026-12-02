import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { jsonBadRequest, jsonOk, jsonServerError } from "@/lib/api-helpers";
import { getSessionUserId } from "@/lib/auth";
import { validateUpdateProfile } from "@/lib/validation";
import { updateUserProfile } from "@/lib/wishlist-service";

export async function PATCH(request: Request) {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return NextResponse.json(
        { error: "Необхідна авторизація" },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = validateUpdateProfile(body);
    if ("errors" in parsed) {
      return jsonBadRequest(parsed.errors);
    }

    const db = getDb();
    const result = await updateUserProfile(db, userId, parsed.data);
    if ("error" in result) {
      if (result.error === "NOT_FOUND") {
        return NextResponse.json(
          { error: "Користувача не знайдено" },
          { status: 404 }
        );
      }
      const msg =
        result.error === "PHONE_EXISTS"
          ? "Цей номер телефону вже використовується"
          : "Ця електронна пошта вже використовується";
      return NextResponse.json({ error: msg }, { status: 409 });
    }

    return jsonOk({ user: result.user });
  } catch (err) {
    return jsonServerError(err);
  }
}
