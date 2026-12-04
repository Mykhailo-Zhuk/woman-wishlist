import { NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  jsonBadRequest,
  jsonNotFound,
  jsonOk,
  jsonServerError,
} from "@/lib/api-helpers";
import { authorizeGiverToken, revokeGiverToken } from "@/lib/auth";
import { validateGiverClaim, validateLogin } from "@/lib/validation";
import {
  claimGiverAccess,
  verifyGiverLogin,
} from "@/lib/wishlist-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ shareToken: string }> }
) {
  try {
    const { shareToken } = await context.params;
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return jsonBadRequest("Некоректний формат запиту");
    }

    const action = (body as Record<string, unknown>).action;
    const db = getDb();

    if (action === "logout") {
      await revokeGiverToken(shareToken);
      return jsonOk({ ok: true });
    }

    if (action === "claim") {
      const parsed = validateGiverClaim(body);
      if ("errors" in parsed) {
        return jsonBadRequest(parsed.errors);
      }

      const result = await claimGiverAccess(db, shareToken, parsed.data);
      if ("error" in result) {
        if (result.error === "NOT_FOUND") {
          return jsonNotFound("Вішліст не знайдено");
        }
        return NextResponse.json(
          {
            error:
              "Доступ до цього вішліста вже захищено. Увійдіть за поштою або телефоном та паролем.",
          },
          { status: 409 }
        );
      }

      await authorizeGiverToken(shareToken);
      return jsonOk({ ok: true });
    }

    if (action === "login") {
      const parsed = validateLogin(body);
      if ("errors" in parsed) {
        return jsonBadRequest(parsed.errors);
      }

      const result = await verifyGiverLogin(db, shareToken, parsed.data);
      if ("error" in result) {
        if (result.error === "NOT_FOUND") {
          return jsonNotFound("Вішліст не знайдено");
        }
        if (result.error === "NOT_CLAIMED") {
          return jsonBadRequest("Цей вішліст ще не активовано");
        }
        return NextResponse.json(
          { error: "Невірна пошта/телефон або пароль" },
          { status: 401 }
        );
      }

      await authorizeGiverToken(shareToken);
      return jsonOk({ ok: true });
    }

    return jsonBadRequest("Невідома дія");
  } catch (err) {
    return jsonServerError(err);
  }
}
