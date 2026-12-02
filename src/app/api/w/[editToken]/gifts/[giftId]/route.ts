import { getDb } from "@/db";
import {
  jsonBadRequest,
  jsonNotFound,
  jsonOk,
  jsonServerError,
} from "@/lib/api-helpers";
import { validateGiftInput } from "@/lib/validation";
import { deleteGift, updateGift } from "@/lib/wishlist-service";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ editToken: string; giftId: string }> }
) {
  try {
    const { editToken, giftId } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = validateGiftInput(body);
    if ("errors" in parsed) {
      return jsonBadRequest(parsed.errors);
    }

    const db = getDb();
    const gift = await updateGift(db, editToken, giftId, parsed.data);
    if (!gift) {
      return jsonNotFound("Подарунок або вішліст не знайдено");
    }
    return jsonOk({ gift });
  } catch (err) {
    return jsonServerError(err);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ editToken: string; giftId: string }> }
) {
  try {
    const { editToken, giftId } = await context.params;
    const db = getDb();
    const deleted = await deleteGift(db, editToken, giftId);
    if (!deleted) {
      return jsonNotFound("Подарунок або вішліст не знайдено");
    }
    return jsonOk({ deleted: true });
  } catch (err) {
    return jsonServerError(err);
  }
}
