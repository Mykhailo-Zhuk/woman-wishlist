import { getDb } from "@/db";
import { jsonOk, jsonServerError } from "@/lib/api-helpers";
import { getSessionUserId } from "@/lib/auth";
import { getUserById, getUserWishlists } from "@/lib/wishlist-service";

export async function GET() {
  try {
    const userId = await getSessionUserId();
    if (!userId) {
      return jsonOk({ user: null, wishlists: [] });
    }

    const db = getDb();
    const user = await getUserById(db, userId);
    if (!user) {
      return jsonOk({ user: null, wishlists: [] });
    }

    const wishlists = await getUserWishlists(db, user.id);
    return jsonOk({ user, wishlists });
  } catch (err) {
    return jsonServerError(err);
  }
}
