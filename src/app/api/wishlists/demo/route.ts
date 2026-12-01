import { getDb } from "@/db";
import { jsonOk, jsonServerError } from "@/lib/api-helpers";
import { getOrCreateDemoWishlist } from "@/lib/wishlist-service";

export async function GET() {
  try {
    const db = getDb();
    const wishlist = getOrCreateDemoWishlist(db);
    return jsonOk({
      editToken: wishlist.editToken,
      shareToken: wishlist.shareToken,
      title: wishlist.title,
    });
  } catch (err) {
    return jsonServerError(err);
  }
}
