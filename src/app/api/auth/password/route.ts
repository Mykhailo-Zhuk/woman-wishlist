import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { jsonBadRequest, jsonOk, jsonServerError } from "@/lib/api-helpers";
import { getSessionUserId } from "@/lib/auth";
import { validateChangePassword } from "@/lib/validation";
import { changeUserPassword } from "@/lib/wishlist-service";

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
    const parsed = validateChangePassword(body);
    if ("errors" in parsed) {
      return jsonBadRequest(parsed.errors);
    }

    const db = getDb();
    const result = await changeUserPassword(db, userId, parsed.data);
    if ("error" in result) {
      if (result.error === "NOT_FOUND") {
        return NextResponse.json(
          { error: "Користувача не знайдено" },
          { status: 404 }
        );
      }
      return jsonBadRequest("Поточний пароль невірний");
    }

    return jsonOk({ ok: true });
  } catch (err) {
    return jsonServerError(err);
  }
}
