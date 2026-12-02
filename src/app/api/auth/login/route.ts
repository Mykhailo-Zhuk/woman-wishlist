import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { jsonBadRequest, jsonOk, jsonServerError } from "@/lib/api-helpers";
import { setSessionCookie } from "@/lib/auth";
import { validateLogin } from "@/lib/validation";
import { getUserWishlists, loginUser } from "@/lib/wishlist-service";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = validateLogin(body);
    if ("errors" in parsed) {
      return jsonBadRequest(parsed.errors);
    }

    const db = getDb();
    const user = await loginUser(db, parsed.data);
    if (!user) {
      return NextResponse.json(
        { error: "Невірна електронна пошта або пароль" },
        { status: 401 }
      );
    }

    await setSessionCookie(user.id);
    const wishlists = await getUserWishlists(db, user.id);

    return jsonOk({ user, wishlists });
  } catch (err) {
    return jsonServerError(err);
  }
}
