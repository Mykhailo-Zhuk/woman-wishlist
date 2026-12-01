import { NextResponse } from "next/server";
import type { ValidationError } from "./validation";

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonBadRequest(errors: ValidationError[] | string) {
  return NextResponse.json(
    {
      error: typeof errors === "string" ? errors : "Помилка валідації",
      details: typeof errors === "string" ? undefined : errors,
    },
    { status: 400 }
  );
}

export function jsonNotFound(message = "Вішліст або подарунок не знайдено") {
  return NextResponse.json({ error: message }, { status: 404 });
}

export function jsonServerError(err: unknown) {
  console.error("[API Error]", err);
  return NextResponse.json(
    { error: "Внутрішня помилка сервера" },
    { status: 500 }
  );
}
