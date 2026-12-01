import {
  CURRENCIES,
  GIFT_CATEGORIES,
  GIFT_KINDS,
  GIFT_PRIORITIES,
  GIFT_STATUSES,
  type Currency,
  type GiftCategory,
  type GiftKind,
  type GiftPriority,
  type GiftStatus,
} from "@/db/schema";

export interface ValidationError {
  field: string;
  message: string;
}

export interface CreateWishlistInput {
  title: string;
  ownerName: string;
  partnerName?: string | null;
  occasionNote?: string | null;
}

export interface GiftInput {
  title: string;
  kind: GiftKind;
  category: GiftCategory;
  price?: number | null;
  currency: Currency;
  url?: string | null;
  imageUrl?: string | null;
  priority: GiftPriority;
  note?: string | null;
}

export interface UpdateGiftStatusInput {
  status: GiftStatus;
  reservedByNote?: string | null;
}

export interface RegisterInput {
  email: string;
  name: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegister(
  body: unknown
): { data: RegisterInput } | { errors: ValidationError[] } {
  if (!body || typeof body !== "object") {
    return { errors: [{ field: "body", message: "Некоректний формат запиту" }] };
  }

  const record = body as Record<string, unknown>;
  const errors: ValidationError[] = [];

  const emailRaw = asTrimmedString(record.email);
  const email = emailRaw ? emailRaw.toLowerCase() : null;
  if (!email || !EMAIL_RE.test(email) || email.length > 160) {
    errors.push({
      field: "email",
      message: "Вкажіть коректну електронну пошту",
    });
  }

  const name = asTrimmedString(record.name);
  if (!name || name.length > 60) {
    errors.push({
      field: "name",
      message: "Вкажіть ваше ім'я (до 60 символів)",
    });
  }

  const password =
    typeof record.password === "string" ? record.password : "";
  if (password.length < 6 || password.length > 128) {
    errors.push({
      field: "password",
      message: "Пароль має містити щонайменше 6 символів",
    });
  }

  if (errors.length > 0 || !email || !name) {
    return { errors };
  }

  return {
    data: { email, name, password },
  };
}

export function validateLogin(
  body: unknown
): { data: LoginInput } | { errors: ValidationError[] } {
  if (!body || typeof body !== "object") {
    return { errors: [{ field: "body", message: "Некоректний формат запиту" }] };
  }

  const record = body as Record<string, unknown>;
  const errors: ValidationError[] = [];

  const emailRaw = asTrimmedString(record.email);
  const email = emailRaw ? emailRaw.toLowerCase() : null;
  if (!email || !EMAIL_RE.test(email)) {
    errors.push({
      field: "email",
      message: "Вкажіть коректну електронну пошту",
    });
  }

  const password =
    typeof record.password === "string" ? record.password : "";
  if (!password) {
    errors.push({
      field: "password",
      message: "Введіть пароль",
    });
  }

  if (errors.length > 0 || !email) {
    return { errors };
  }

  return {
    data: { email, password },
  };
}

function asTrimmedString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isValidHttpUrl(raw: string): boolean {
  if (raw.startsWith("/api/uploads/") || raw.startsWith("/uploads/")) {
    return true;
  }
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function validateCreateWishlist(
  body: unknown
): { data: CreateWishlistInput } | { errors: ValidationError[] } {
  if (!body || typeof body !== "object") {
    return { errors: [{ field: "body", message: "Некоректний формат запиту" }] };
  }

  const record = body as Record<string, unknown>;
  const errors: ValidationError[] = [];

  const title = asTrimmedString(record.title);
  if (!title || title.length > 120) {
    errors.push({
      field: "title",
      message: "Вкажіть назву вішліста (до 120 символів)",
    });
  }

  const ownerName = asTrimmedString(record.ownerName);
  if (!ownerName || ownerName.length > 60) {
    errors.push({
      field: "ownerName",
      message: "Вкажіть ваше ім'я (до 60 символів)",
    });
  }

  const partnerName = asTrimmedString(record.partnerName);
  if (partnerName && partnerName.length > 60) {
    errors.push({
      field: "partnerName",
      message: "Ім'я партнера задовге (до 60 символів)",
    });
  }

  const occasionNote = asTrimmedString(record.occasionNote);
  if (occasionNote && occasionNote.length > 240) {
    errors.push({
      field: "occasionNote",
      message: "Опис задовгий (до 240 символів)",
    });
  }

  if (errors.length > 0 || !title || !ownerName) {
    return { errors };
  }

  return {
    data: {
      title,
      ownerName,
      partnerName,
      occasionNote,
    },
  };
}

export function validateGiftInput(
  body: unknown
): { data: GiftInput } | { errors: ValidationError[] } {
  if (!body || typeof body !== "object") {
    return { errors: [{ field: "body", message: "Некоректний формат запиту" }] };
  }

  const record = body as Record<string, unknown>;
  const errors: ValidationError[] = [];

  const title = asTrimmedString(record.title);
  if (!title || title.length > 140) {
    errors.push({
      field: "title",
      message: "Вкажіть назву подарунка (до 140 символів)",
    });
  }

  const kindRaw = record.kind ?? "product";
  if (typeof kindRaw !== "string" || !GIFT_KINDS.includes(kindRaw as GiftKind)) {
    errors.push({ field: "kind", message: "Оберіть тип: товар або послуга" });
  }

  const categoryRaw = record.category ?? "Інше";
  if (
    typeof categoryRaw !== "string" ||
    !GIFT_CATEGORIES.includes(categoryRaw as GiftCategory)
  ) {
    errors.push({ field: "category", message: "Некоректна категорія" });
  }

  let price: number | null = null;
  if (record.price !== undefined && record.price !== null && record.price !== "") {
    const parsedPrice = Number(record.price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || parsedPrice > 10_000_000) {
      errors.push({ field: "price", message: "Вкажіть коректну ціну" });
    } else {
      price = Math.round(parsedPrice);
    }
  }

  const currencyRaw = record.currency ?? "UAH";
  if (
    typeof currencyRaw !== "string" ||
    !CURRENCIES.includes(currencyRaw as Currency)
  ) {
    errors.push({ field: "currency", message: "Непідтримувана валюта" });
  }

  const url = asTrimmedString(record.url);
  if (url && !isValidHttpUrl(url)) {
    errors.push({
      field: "url",
      message: "Посилання має починатися з http:// або https://",
    });
  }

  const imageUrl = asTrimmedString(record.imageUrl);
  if (imageUrl && !isValidHttpUrl(imageUrl)) {
    errors.push({
      field: "imageUrl",
      message: "Посилання на фото має бути коректним URL",
    });
  }

  const priorityRaw = record.priority ?? "normal";
  if (
    typeof priorityRaw !== "string" ||
    !GIFT_PRIORITIES.includes(priorityRaw as GiftPriority)
  ) {
    errors.push({ field: "priority", message: "Некоректний пріоритет" });
  }

  const note = asTrimmedString(record.note);
  if (note && note.length > 500) {
    errors.push({
      field: "note",
      message: "Нотатка задовга (до 500 символів)",
    });
  }

  if (errors.length > 0 || !title) {
    return { errors };
  }

  return {
    data: {
      title,
      kind: kindRaw as GiftKind,
      category: categoryRaw as GiftCategory,
      price,
      currency: currencyRaw as Currency,
      url,
      imageUrl,
      priority: priorityRaw as GiftPriority,
      note,
    },
  };
}

export function validateStatusUpdate(
  body: unknown
): { data: UpdateGiftStatusInput } | { errors: ValidationError[] } {
  if (!body || typeof body !== "object") {
    return { errors: [{ field: "body", message: "Некоректний формат запиту" }] };
  }

  const record = body as Record<string, unknown>;
  const errors: ValidationError[] = [];

  const statusRaw = record.status;
  if (
    typeof statusRaw !== "string" ||
    !GIFT_STATUSES.includes(statusRaw as GiftStatus)
  ) {
    errors.push({ field: "status", message: "Некоректний статус подарунка" });
  }

  let reservedByNote: string | null | undefined = undefined;
  if (record.reservedByNote !== undefined) {
    if (record.reservedByNote === null) {
      reservedByNote = null;
    } else if (typeof record.reservedByNote === "string") {
      const trimmed = record.reservedByNote.trim();
      if (trimmed.length > 240) {
        errors.push({
          field: "reservedByNote",
          message: "Приватна нотатка задовга (до 240 символів)",
        });
      } else {
        reservedByNote = trimmed.length > 0 ? trimmed : null;
      }
    } else {
      errors.push({
        field: "reservedByNote",
        message: "Некоректний формат нотатки",
      });
    }
  }

  if (errors.length > 0) {
    return { errors };
  }

  return {
    data: {
      status: statusRaw as GiftStatus,
      reservedByNote,
    },
  };
}
