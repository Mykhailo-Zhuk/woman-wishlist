import { jsonOk, jsonServerError } from "@/lib/api-helpers";
import { clearSessionCookie } from "@/lib/auth";

export async function POST() {
  try {
    await clearSessionCookie();
    return jsonOk({ ok: true });
  } catch (err) {
    return jsonServerError(err);
  }
}
