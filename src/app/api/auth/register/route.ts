import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { jsonBadRequest, jsonOk, jsonServerError } from "@/lib/api-helpers";
import { setSessionCookie } from "@/lib/auth";
import { validateRegister } from "@/lib/validation";
import { getUserWishlists, registerUser } from "@/lib/wishlist-service";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = validateRegister(body);
    if ("errors" in parsed) {
      return jsonBadRequest(parsed.errors);
    }

    const db = getDb();
    const result = await registerUser(db, parsed.data);
    if ("error" in result) {
      const msg =
        result.error === "PHONE_EXISTS"
          ? "Користувач із таким номером телефону вже існує"
          : "Користувач із такою поштою вже існує";
      return NextResponse.json({ error: msg }, { status: 409 });
    }

    await setSessionCookie(result.user.id);
    const wishlists = await getUserWishlists(db, result.user.id);

    return jsonOk({ user: result.user, wishlists }, 201);
  } catch (err) {
    return jsonServerError(err);
  }
}
