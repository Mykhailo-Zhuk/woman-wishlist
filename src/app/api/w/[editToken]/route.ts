import { getDb } from "@/db";
import { jsonNotFound, jsonOk, jsonServerError } from "@/lib/api-helpers";
import { getWishlistForOwner } from "@/lib/wishlist-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ editToken: string }> }
) {
  try {
    const { editToken } = await context.params;
    const db = getDb();
    const data = await getWishlistForOwner(db, editToken);
    if (!data) {
      return jsonNotFound("Вішліст не знайдено");
    }
    return jsonOk(data);
  } catch (err) {
    return jsonServerError(err);
  }
}
