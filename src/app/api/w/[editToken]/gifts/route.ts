import { getDb } from "@/db";
import {
  jsonBadRequest,
  jsonNotFound,
  jsonOk,
  jsonServerError,
} from "@/lib/api-helpers";
import { validateGiftInput } from "@/lib/validation";
import { addGift } from "@/lib/wishlist-service";

export async function POST(
  request: Request,
  context: { params: Promise<{ editToken: string }> }
) {
  try {
    const { editToken } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = validateGiftInput(body);
    if ("errors" in parsed) {
      return jsonBadRequest(parsed.errors);
    }

    const db = getDb();
    const gift = await addGift(db, editToken, parsed.data);
    if (!gift) {
      return jsonNotFound("Вішліст не знайдено");
    }
    return jsonOk({ gift }, 201);
  } catch (err) {
    return jsonServerError(err);
  }
}
