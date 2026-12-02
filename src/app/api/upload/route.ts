import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { jsonBadRequest, jsonOk, jsonServerError } from "@/lib/api-helpers";
import {
  getSupabaseAdmin,
  WISHLIST_IMAGES_BUCKET,
} from "@/lib/supabase";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return jsonBadRequest("Файл не передано");
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return jsonBadRequest("Підтримуються лише зображення JPEG, PNG, WebP або GIF");
    }

    if (file.size > MAX_BYTES) {
      return jsonBadRequest("Максимальний розмір зображення — 5 МБ");
    }

    const filename = `${crypto.randomUUID()}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { error: uploadError } = await supabase.storage
        .from(WISHLIST_IMAGES_BUCKET)
        .upload(filename, buffer, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        return jsonServerError(uploadError);
      }

      const { data: publicData } = supabase.storage
        .from(WISHLIST_IMAGES_BUCKET)
        .getPublicUrl(filename);

      return jsonOk({ url: publicData.publicUrl }, 201);
    }

    const uploadsDir = process.env.VERCEL
      ? "/tmp/uploads"
      : path.join(process.cwd(), "data", "uploads");
    fs.mkdirSync(uploadsDir, { recursive: true });
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);

    return jsonOk({ url: `/api/uploads/${filename}` }, 201);
  } catch (err) {
    return jsonServerError(err);
  }
}
