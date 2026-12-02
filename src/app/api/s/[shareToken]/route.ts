import { getDb } from "@/db";
import { jsonNotFound, jsonOk, jsonServerError } from "@/lib/api-helpers";
import { getWishlistForGiver } from "@/lib/wishlist-service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ shareToken: string }> }
) {
  try {
    const { shareToken } = await context.params;
    const db = getDb();
    const data = await getWishlistForGiver(db, shareToken);
    if (!data) {
      return jsonNotFound("Вішліст не знайдено");
    }
    return jsonOk(data);
  } catch (err) {
    return jsonServerError(err);
  }
}
