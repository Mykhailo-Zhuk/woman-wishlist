import crypto from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import type { AppDatabase } from "@/db";
import {
  gifts,
  users,
  wishlists,
  type Gift,
  type User,
  type Wishlist,
} from "@/db/schema";
import { hashPassword, verifyPassword } from "./auth";
import type {
  CreateWishlistInput,
  GiftInput,
  LoginInput,
  RegisterInput,
  UpdateGiftStatusInput,
} from "./validation";

export type PublicUser = Omit<User, "passwordHash">;

export interface UserWishlistSummary extends Wishlist {
  totalGifts: number;
  giftedCount: number;
}

export type OwnerGiftView = Omit<Gift, "reservedByNote"> & {
  reservedByNote: null;
};

export interface OwnerWishlistView {
  wishlist: Wishlist;
  gifts: OwnerGiftView[];
}

export interface GiverWishlistView {
  wishlist: Omit<Wishlist, "editToken">;
  gifts: Gift[];
}

function generateToken(): string {
  return crypto.randomBytes(10).toString("base64url");
}

function generateId(): string {
  return crypto.randomUUID();
}

/**
 * Masks reserved gifts as "available" for the wishlist owner so the surprise
 * is preserved until the gift is actually marked as "gifted".
 */
export function maskGiftForOwner(gift: Gift): OwnerGiftView {
  return {
    ...gift,
    status: gift.status === "reserved" ? "available" : gift.status,
    reservedByNote: null,
  };
}

function toPublicUser(user: User): PublicUser {
  const { passwordHash: _removed, ...rest } = user;
  void _removed;
  return rest;
}

export function registerUser(
  db: AppDatabase,
  input: RegisterInput
): { user: PublicUser } | { error: "EMAIL_EXISTS" } {
  const existing = db
    .select()
    .from(users)
    .where(eq(users.email, input.email))
    .get();

  if (existing) {
    return { error: "EMAIL_EXISTS" };
  }

  const now = Date.now();
  const user: User = {
    id: generateId(),
    email: input.email,
    name: input.name,
    passwordHash: hashPassword(input.password),
    createdAt: now,
  };

  db.insert(users).values(user).run();
  return { user: toPublicUser(user) };
}

export function loginUser(
  db: AppDatabase,
  input: LoginInput
): PublicUser | null {
  const user = db
    .select()
    .from(users)
    .where(eq(users.email, input.email))
    .get();

  if (!user) return null;
  if (!verifyPassword(input.password, user.passwordHash)) {
    return null;
  }
  return toPublicUser(user);
}

export function getUserById(
  db: AppDatabase,
  userId: string
): PublicUser | null {
  const user = db.select().from(users).where(eq(users.id, userId)).get();
  return user ? toPublicUser(user) : null;
}

export function getUserWishlists(
  db: AppDatabase,
  userId: string
): UserWishlistSummary[] {
  const lists = db
    .select()
    .from(wishlists)
    .where(eq(wishlists.userId, userId))
    .orderBy(desc(wishlists.createdAt))
    .all();

  return lists.map((list) => {
    const listGifts = db
      .select({ status: gifts.status })
      .from(gifts)
      .where(eq(gifts.wishlistId, list.id))
      .all();

    return {
      ...list,
      totalGifts: listGifts.length,
      giftedCount: listGifts.filter((g) => g.status === "gifted").length,
    };
  });
}

export function createWishlist(
  db: AppDatabase,
  input: CreateWishlistInput,
  userId?: string | null
): Wishlist {
  const now = Date.now();
  const wishlist: Wishlist = {
    id: generateId(),
    userId: userId ?? null,
    title: input.title,
    ownerName: input.ownerName,
    partnerName: input.partnerName ?? null,
    occasionNote: input.occasionNote ?? null,
    editToken: generateToken(),
    shareToken: generateToken(),
    createdAt: now,
  };

  db.insert(wishlists).values(wishlist).run();
  return wishlist;
}

export function getWishlistForOwner(
  db: AppDatabase,
  editToken: string
): OwnerWishlistView | null {
  const wishlist = db
    .select()
    .from(wishlists)
    .where(eq(wishlists.editToken, editToken))
    .get();

  if (!wishlist) return null;

  const items = db
    .select()
    .from(gifts)
    .where(eq(gifts.wishlistId, wishlist.id))
    .orderBy(desc(gifts.priority), desc(gifts.createdAt))
    .all();

  return {
    wishlist,
    gifts: items.map(maskGiftForOwner),
  };
}

export function getWishlistForGiver(
  db: AppDatabase,
  shareToken: string
): GiverWishlistView | null {
  const wishlist = db
    .select()
    .from(wishlists)
    .where(eq(wishlists.shareToken, shareToken))
    .get();

  if (!wishlist) return null;

  const items = db
    .select()
    .from(gifts)
    .where(eq(gifts.wishlistId, wishlist.id))
    .orderBy(desc(gifts.priority), desc(gifts.createdAt))
    .all();

  const { editToken: _redacted, ...publicWishlist } = wishlist;
  void _redacted;

  return {
    wishlist: publicWishlist,
    gifts: items,
  };
}

export function addGift(
  db: AppDatabase,
  editToken: string,
  input: GiftInput
): OwnerGiftView | null {
  const wishlist = db
    .select()
    .from(wishlists)
    .where(eq(wishlists.editToken, editToken))
    .get();

  if (!wishlist) return null;

  const now = Date.now();
  const newGift: Gift = {
    id: generateId(),
    wishlistId: wishlist.id,
    title: input.title,
    kind: input.kind,
    category: input.category,
    price: input.price ?? null,
    currency: input.currency,
    url: input.url ?? null,
    imageUrl: input.imageUrl ?? null,
    priority: input.priority,
    note: input.note ?? null,
    status: "available",
    reservedByNote: null,
    giftedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  db.insert(gifts).values(newGift).run();
  return maskGiftForOwner(newGift);
}

export function updateGift(
  db: AppDatabase,
  editToken: string,
  giftId: string,
  input: GiftInput
): OwnerGiftView | null {
  const wishlist = db
    .select()
    .from(wishlists)
    .where(eq(wishlists.editToken, editToken))
    .get();

  if (!wishlist) return null;

  const existing = db
    .select()
    .from(gifts)
    .where(and(eq(gifts.id, giftId), eq(gifts.wishlistId, wishlist.id)))
    .get();

  if (!existing) return null;

  const now = Date.now();
  db.update(gifts)
    .set({
      title: input.title,
      kind: input.kind,
      category: input.category,
      price: input.price ?? null,
      currency: input.currency,
      url: input.url ?? null,
      imageUrl: input.imageUrl ?? null,
      priority: input.priority,
      note: input.note ?? null,
      updatedAt: now,
    })
    .where(eq(gifts.id, giftId))
    .run();

  const updated = db.select().from(gifts).where(eq(gifts.id, giftId)).get();
  return updated ? maskGiftForOwner(updated) : null;
}

export function deleteGift(
  db: AppDatabase,
  editToken: string,
  giftId: string
): boolean {
  const wishlist = db
    .select()
    .from(wishlists)
    .where(eq(wishlists.editToken, editToken))
    .get();

  if (!wishlist) return false;

  const result = db
    .delete(gifts)
    .where(and(eq(gifts.id, giftId), eq(gifts.wishlistId, wishlist.id)))
    .run();

  return result.changes > 0;
}

export function updateGiftStatusByGiver(
  db: AppDatabase,
  shareToken: string,
  giftId: string,
  input: UpdateGiftStatusInput
): Gift | null {
  const wishlist = db
    .select()
    .from(wishlists)
    .where(eq(wishlists.shareToken, shareToken))
    .get();

  if (!wishlist) return null;

  const existing = db
    .select()
    .from(gifts)
    .where(and(eq(gifts.id, giftId), eq(gifts.wishlistId, wishlist.id)))
    .get();

  if (!existing) return null;

  const now = Date.now();
  const nextGiftedAt =
    input.status === "gifted"
      ? existing.giftedAt ?? now
      : null;

  const nextReservedNote =
    input.status === "available"
      ? null
      : input.reservedByNote !== undefined
        ? input.reservedByNote
        : existing.reservedByNote;

  db.update(gifts)
    .set({
      status: input.status,
      reservedByNote: nextReservedNote,
      giftedAt: nextGiftedAt,
      updatedAt: now,
    })
    .where(eq(gifts.id, giftId))
    .run();

  return db.select().from(gifts).where(eq(gifts.id, giftId)).get() ?? null;
}

const DEMO_EDIT_TOKEN = "demo-olena-edit";
const DEMO_SHARE_TOKEN = "demo-olena-share";

export function getOrCreateDemoWishlist(db: AppDatabase): Wishlist {
  const existing = db
    .select()
    .from(wishlists)
    .where(eq(wishlists.editToken, DEMO_EDIT_TOKEN))
    .get();

  if (existing) {
    return existing;
  }

  const now = Date.now();
  const demoWishlist: Wishlist = {
    id: "demo-wishlist-id",
    userId: null,
    title: "Осінньо-зимові бажання Олени",
    ownerName: "Олена",
    partnerName: "Максим",
    occasionNote:
      "Список речей та вражень, які зроблять будь-який день особливим",
    editToken: DEMO_EDIT_TOKEN,
    shareToken: DEMO_SHARE_TOKEN,
    createdAt: now,
  };

  db.insert(wishlists).values(demoWishlist).run();

  const demoGifts: Gift[] = [
    {
      id: "demo-gift-1",
      wishlistId: demoWishlist.id,
      title: "Парфумована вода Byredo Blanche (50 мл)",
      kind: "product",
      category: "Краса",
      price: 6850,
      currency: "UAH",
      url: "https://www.byredo.com",
      imageUrl: null,
      priority: "high",
      note: "Саме 50 мл або тревел-набір. Люблю чистий аромат свіжої білизни та півонії.",
      status: "available",
      reservedByNote: null,
      giftedAt: null,
      createdAt: now - 500_000,
      updatedAt: now - 500_000,
    },
    {
      id: "demo-gift-2",
      wishlistId: demoWishlist.id,
      title: "СПА-день удвох із масажем гарячим камінням",
      kind: "service",
      category: "Враження",
      price: 4500,
      currency: "UAH",
      url: null,
      imageUrl: null,
      priority: "high",
      note: "Сертифікат із відкритою датою на вихідний день, бажано з хаммамом.",
      status: "reserved",
      reservedByNote: "Замовив сертифікат, заберу в п'ятницю",
      giftedAt: null,
      createdAt: now - 400_000,
      updatedAt: now - 400_000,
    },
    {
      id: "demo-gift-3",
      wishlistId: demoWishlist.id,
      title: "Мінімалістичні золоті сережки-кільця",
      kind: "product",
      category: "Прикраси",
      price: 5200,
      currency: "UAH",
      url: null,
      imageUrl: null,
      priority: "normal",
      note: "Жовте золото 585, діаметр 14–16 мм, без камінців.",
      status: "available",
      reservedByNote: null,
      giftedAt: null,
      createdAt: now - 300_000,
      updatedAt: now - 300_000,
    },
    {
      id: "demo-gift-4",
      wishlistId: demoWishlist.id,
      title: "Кашеміровий шарф молочного відтінку",
      kind: "product",
      category: "Одяг",
      price: 3900,
      currency: "UAH",
      url: null,
      imageUrl: null,
      priority: "normal",
      note: "Широкий, щоб можна було носити як палантин. Колір — екрю або теплий беж.",
      status: "available",
      reservedByNote: null,
      giftedAt: null,
      createdAt: now - 200_000,
      updatedAt: now - 200_000,
    },
    {
      id: "demo-gift-5",
      wishlistId: demoWishlist.id,
      title: "Індивідуальний майстер-клас із гончарства",
      kind: "service",
      category: "Враження",
      price: 2200,
      currency: "UAH",
      url: null,
      imageUrl: null,
      priority: "normal",
      note: "Хочу зліпити дві чашки для ранкової кави.",
      status: "gifted",
      reservedByNote: null,
      giftedAt: now - 86_400_000 * 3,
      createdAt: now - 600_000,
      updatedAt: now - 86_400_000 * 3,
    },
  ];

  db.insert(gifts).values(demoGifts).run();
  return demoWishlist;
}
