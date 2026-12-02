import { getDb } from "@/db";
import {
  jsonBadRequest,
  jsonNotFound,
  jsonOk,
  jsonServerError,
} from "@/lib/api-helpers";
import { validateStatusUpdate } from "@/lib/validation";
import { updateGiftStatusByGiver } from "@/lib/wishlist-service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ shareToken: string; giftId: string }> }
) {
  try {
    const { shareToken, giftId } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = validateStatusUpdate(body);
    if ("errors" in parsed) {
      return jsonBadRequest(parsed.errors);
    }

    const db = getDb();
    const gift = await updateGiftStatusByGiver(db, shareToken, giftId, parsed.data);
    if (!gift) {
      return jsonNotFound("Подарунок або вішліст не знайдено");
    }
    return jsonOk({ gift });
  } catch (err) {
    return jsonServerError(err);
  }
}
