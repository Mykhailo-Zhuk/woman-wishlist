import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { jsonBadRequest, jsonOk, jsonServerError } from "@/lib/api-helpers";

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

    const uploadsDir = process.env.VERCEL
      ? "/tmp/uploads"
      : path.join(process.cwd(), "data", "uploads");
    fs.mkdirSync(uploadsDir, { recursive: true });

    const filename = `${crypto.randomUUID()}${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(uploadsDir, filename), buffer);

    return jsonOk({ url: `/api/uploads/${filename}` }, 201);
  } catch (err) {
    return jsonServerError(err);
  }
}
