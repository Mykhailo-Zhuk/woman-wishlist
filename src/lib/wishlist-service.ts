import crypto from "node:crypto";
import { and, desc, eq, isNull, ne } from "drizzle-orm";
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
  ChangePasswordInput,
  CreateWishlistInput,
  GiftInput,
  GiverClaimInput,
  LoginInput,
  RegisterInput,
  UpdateGiftStatusInput,
  UpdateProfileInput,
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
  wishlist: Omit<
    Wishlist,
    "giverEmail" | "giverPhone" | "giverPasswordHash"
  >;
  gifts: OwnerGiftView[];
}

export interface GiverWishlistView {
  wishlist: Omit<
    Wishlist,
    "editToken" | "giverEmail" | "giverPhone" | "giverPasswordHash"
  >;
  isDemo: boolean;
  gifts: Gift[];
}

export interface GiverAccessGateInfo {
  isDemo: boolean;
  claimed: boolean;
  title: string;
  ownerName: string;
  partnerName: string | null;
}

function generateToken(): string {
  return crypto.randomBytes(10).toString("base64url");
}

function generateId(): string {
  return crypto.randomUUID();
}

function toPublicUser(user: User): PublicUser {
  const { passwordHash: _removed, ...rest } = user;
  void _removed;
  return rest;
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

export async function registerUser(
  db: AppDatabase,
  input: RegisterInput
): Promise<{ user: PublicUser } | { error: "EMAIL_EXISTS" | "PHONE_EXISTS" }> {
  if (input.email) {
    const [existingEmail] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, input.email))
      .limit(1);

    if (existingEmail) {
      return { error: "EMAIL_EXISTS" };
    }
  }

  if (input.phone) {
    const [existingPhone] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.phone, input.phone))
      .limit(1);

    if (existingPhone) {
      return { error: "PHONE_EXISTS" };
    }
  }

  const now = Date.now();
  const user: User = {
    id: generateId(),
    email: input.email,
    phone: input.phone,
    name: input.name,
    passwordHash: hashPassword(input.password),
    createdAt: now,
  };

  await db.insert(users).values(user);
  return { user: toPublicUser(user) };
}

export async function loginUser(
  db: AppDatabase,
  input: LoginInput
): Promise<PublicUser | null> {
  const condition =
    input.identifierType === "email"
      ? eq(users.email, input.identifierValue)
      : eq(users.phone, input.identifierValue);

  const [user] = await db.select().from(users).where(condition).limit(1);

  if (!user) return null;
  if (!verifyPassword(input.password, user.passwordHash)) {
    return null;
  }
  return toPublicUser(user);
}

export async function updateUserProfile(
  db: AppDatabase,
  userId: string,
  input: UpdateProfileInput
): Promise<
  { user: PublicUser } | { error: "NOT_FOUND" | "EMAIL_EXISTS" | "PHONE_EXISTS" }
> {
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!existing) {
    return { error: "NOT_FOUND" };
  }

  if (input.email) {
    const [conflictEmail] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, input.email), ne(users.id, userId)))
      .limit(1);
    if (conflictEmail) {
      return { error: "EMAIL_EXISTS" };
    }
  }

  if (input.phone) {
    const [conflictPhone] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.phone, input.phone), ne(users.id, userId)))
      .limit(1);
    if (conflictPhone) {
      return { error: "PHONE_EXISTS" };
    }
  }

  const [updated] = await db
    .update(users)
    .set({
      name: input.name,
      email: input.email,
      phone: input.phone,
    })
    .where(eq(users.id, userId))
    .returning();

  return updated ? { user: toPublicUser(updated) } : { error: "NOT_FOUND" };
}

export async function changeUserPassword(
  db: AppDatabase,
  userId: string,
  input: ChangePasswordInput
): Promise<{ ok: true } | { error: "NOT_FOUND" | "INVALID_PASSWORD" }> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    return { error: "NOT_FOUND" };
  }

  if (!verifyPassword(input.currentPassword, user.passwordHash)) {
    return { error: "INVALID_PASSWORD" };
  }

  await db
    .update(users)
    .set({ passwordHash: hashPassword(input.newPassword) })
    .where(eq(users.id, userId));

  return { ok: true };
}

export async function getUserById(
  db: AppDatabase,
  userId: string
): Promise<PublicUser | null> {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return user ? toPublicUser(user) : null;
}

export async function getUserWishlists(
  db: AppDatabase,
  userId: string
): Promise<UserWishlistSummary[]> {
  const lists = await db
    .select()
    .from(wishlists)
    .where(eq(wishlists.userId, userId))
    .orderBy(desc(wishlists.createdAt));

  return Promise.all(
    lists.map(async (list) => {
      const listGifts = await db
        .select({ status: gifts.status })
        .from(gifts)
        .where(eq(gifts.wishlistId, list.id));

      return {
        ...list,
        totalGifts: listGifts.length,
        giftedCount: listGifts.filter((g) => g.status === "gifted").length,
      };
    })
  );
}

export async function createWishlist(
  db: AppDatabase,
  input: CreateWishlistInput,
  userId?: string | null
): Promise<Wishlist> {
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
    giverEmail: null,
    giverPhone: null,
    giverPasswordHash: null,
    giverClaimedAt: null,
    createdAt: now,
  };

  await db.insert(wishlists).values(wishlist);
  return wishlist;
}

export async function getWishlistForOwner(
  db: AppDatabase,
  editToken: string
): Promise<OwnerWishlistView | null> {
  const [wishlist] = await db
    .select()
    .from(wishlists)
    .where(eq(wishlists.editToken, editToken))
    .limit(1);

  if (!wishlist) return null;

  const items = await db
    .select()
    .from(gifts)
    .where(eq(gifts.wishlistId, wishlist.id))
    .orderBy(desc(gifts.priority), desc(gifts.createdAt));

  const {
    giverEmail: _ge,
    giverPhone: _gp,
    giverPasswordHash: _gh,
    ...safeWishlist
  } = wishlist;
  void _ge;
  void _gp;
  void _gh;

  return {
    wishlist: safeWishlist,
    gifts: items.map(maskGiftForOwner),
  };
}

export async function getGiverAccessInfo(
  db: AppDatabase,
  shareToken: string
): Promise<GiverAccessGateInfo | null> {
  const [wishlist] = await db
    .select({
      shareToken: wishlists.shareToken,
      title: wishlists.title,
      ownerName: wishlists.ownerName,
      partnerName: wishlists.partnerName,
      giverClaimedAt: wishlists.giverClaimedAt,
    })
    .from(wishlists)
    .where(eq(wishlists.shareToken, shareToken))
    .limit(1);

  if (!wishlist) return null;

  return {
    isDemo: wishlist.shareToken === DEMO_SHARE_TOKEN,
    claimed: Boolean(wishlist.giverClaimedAt),
    title: wishlist.title,
    ownerName: wishlist.ownerName,
    partnerName: wishlist.partnerName,
  };
}

export async function claimGiverAccess(
  db: AppDatabase,
  shareToken: string,
  input: GiverClaimInput
): Promise<{ ok: true } | { error: "NOT_FOUND" | "ALREADY_CLAIMED" }> {
  const [wishlist] = await db
    .select({
      id: wishlists.id,
      giverClaimedAt: wishlists.giverClaimedAt,
    })
    .from(wishlists)
    .where(eq(wishlists.shareToken, shareToken))
    .limit(1);

  if (!wishlist) {
    return { error: "NOT_FOUND" };
  }
  if (wishlist.giverClaimedAt) {
    return { error: "ALREADY_CLAIMED" };
  }

  const now = Date.now();
  const updated = await db
    .update(wishlists)
    .set({
      giverEmail: input.email,
      giverPhone: input.phone,
      giverPasswordHash: hashPassword(input.password),
      giverClaimedAt: now,
    })
    .where(
      and(
        eq(wishlists.id, wishlist.id),
        isNull(wishlists.giverClaimedAt)
      )
    )
    .returning({ id: wishlists.id });

  if (updated.length === 0) {
    return { error: "ALREADY_CLAIMED" };
  }

  return { ok: true };
}

export async function verifyGiverLogin(
  db: AppDatabase,
  shareToken: string,
  input: LoginInput
): Promise<{ ok: true } | { error: "NOT_FOUND" | "NOT_CLAIMED" | "INVALID_CREDENTIALS" }> {
  const [wishlist] = await db
    .select({
      giverEmail: wishlists.giverEmail,
      giverPhone: wishlists.giverPhone,
      giverPasswordHash: wishlists.giverPasswordHash,
      giverClaimedAt: wishlists.giverClaimedAt,
    })
    .from(wishlists)
    .where(eq(wishlists.shareToken, shareToken))
    .limit(1);

  if (!wishlist) {
    return { error: "NOT_FOUND" };
  }
  if (!wishlist.giverClaimedAt || !wishlist.giverPasswordHash) {
    return { error: "NOT_CLAIMED" };
  }

  const identifierMatches =
    input.identifierType === "email"
      ? wishlist.giverEmail === input.identifierValue
      : wishlist.giverPhone === input.identifierValue;

  if (
    !identifierMatches ||
    !verifyPassword(input.password, wishlist.giverPasswordHash)
  ) {
    return { error: "INVALID_CREDENTIALS" };
  }

  return { ok: true };
}

export async function getWishlistForGiver(
  db: AppDatabase,
  shareToken: string
): Promise<GiverWishlistView | null> {
  const [wishlist] = await db
    .select()
    .from(wishlists)
    .where(eq(wishlists.shareToken, shareToken))
    .limit(1);

  if (!wishlist) return null;

  const items = await db
    .select()
    .from(gifts)
    .where(eq(gifts.wishlistId, wishlist.id))
    .orderBy(desc(gifts.priority), desc(gifts.createdAt));

  const {
    editToken: _redacted,
    giverEmail: _ge,
    giverPhone: _gp,
    giverPasswordHash: _gh,
    ...publicWishlist
  } = wishlist;
  void _redacted;
  void _ge;
  void _gp;
  void _gh;

  return {
    wishlist: publicWishlist,
    isDemo: wishlist.shareToken === DEMO_SHARE_TOKEN,
    gifts: items,
  };
}

export async function addGift(
  db: AppDatabase,
  editToken: string,
  input: GiftInput
): Promise<OwnerGiftView | null> {
  const [wishlist] = await db
    .select()
    .from(wishlists)
    .where(eq(wishlists.editToken, editToken))
    .limit(1);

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

  await db.insert(gifts).values(newGift);
  return maskGiftForOwner(newGift);
}

export async function updateGift(
  db: AppDatabase,
  editToken: string,
  giftId: string,
  input: GiftInput
): Promise<OwnerGiftView | null> {
  const [wishlist] = await db
    .select()
    .from(wishlists)
    .where(eq(wishlists.editToken, editToken))
    .limit(1);

  if (!wishlist) return null;

  const [existing] = await db
    .select()
    .from(gifts)
    .where(and(eq(gifts.id, giftId), eq(gifts.wishlistId, wishlist.id)))
    .limit(1);

  if (!existing) return null;

  const now = Date.now();
  const [updated] = await db
    .update(gifts)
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
    .returning();

  return updated ? maskGiftForOwner(updated) : null;
}

export async function deleteGift(
  db: AppDatabase,
  editToken: string,
  giftId: string
): Promise<boolean> {
  const [wishlist] = await db
    .select()
    .from(wishlists)
    .where(eq(wishlists.editToken, editToken))
    .limit(1);

  if (!wishlist) return false;

  const deleted = await db
    .delete(gifts)
    .where(and(eq(gifts.id, giftId), eq(gifts.wishlistId, wishlist.id)))
    .returning({ id: gifts.id });

  return deleted.length > 0;
}

export async function updateGiftStatusByGiver(
  db: AppDatabase,
  shareToken: string,
  giftId: string,
  input: UpdateGiftStatusInput
): Promise<Gift | null> {
  const [wishlist] = await db
    .select()
    .from(wishlists)
    .where(eq(wishlists.shareToken, shareToken))
    .limit(1);

  if (!wishlist) return null;

  const [existing] = await db
    .select()
    .from(gifts)
    .where(and(eq(gifts.id, giftId), eq(gifts.wishlistId, wishlist.id)))
    .limit(1);

  if (!existing) return null;

  const now = Date.now();
  const nextGiftedAt =
    input.status === "gifted" ? (existing.giftedAt ?? now) : null;

  const nextReservedNote =
    input.status === "available"
      ? null
      : input.reservedByNote !== undefined
        ? input.reservedByNote
        : existing.reservedByNote;

  const [updated] = await db
    .update(gifts)
    .set({
      status: input.status,
      reservedByNote: nextReservedNote,
      giftedAt: nextGiftedAt,
      updatedAt: now,
    })
    .where(eq(gifts.id, giftId))
    .returning();

  return updated ?? null;
}

const DEMO_EDIT_TOKEN = "demo-olena-edit";
const DEMO_SHARE_TOKEN = "demo-olena-share";

export async function getOrCreateDemoWishlist(
  db: AppDatabase
): Promise<Wishlist> {
  const now = Date.now();
  const [existing] = await db
    .select()
    .from(wishlists)
    .where(eq(wishlists.editToken, DEMO_EDIT_TOKEN))
    .limit(1);

  const demoWishlist: Wishlist = existing ?? {
    id: "demo-wishlist-id",
    userId: null,
    title: "Осінньо-зимові бажання Олени",
    ownerName: "Олена",
    partnerName: "Максим",
    occasionNote:
      "Список речей та вражень, які зроблять будь-який день особливим",
    editToken: DEMO_EDIT_TOKEN,
    shareToken: DEMO_SHARE_TOKEN,
    giverEmail: null,
    giverPhone: null,
    giverPasswordHash: null,
    giverClaimedAt: null,
    createdAt: now,
  };

  if (!existing) {
    await db.insert(wishlists).values(demoWishlist).onConflictDoNothing();
  }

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
    {
      id: "demo-gift-6",
      wishlistId: demoWishlist.id,
      title: "Стайлер Dyson Airwrap Complete Long",
      kind: "product",
      category: "Техніка",
      price: 22900,
      currency: "UAH",
      url: "https://www.dyson.com",
      imageUrl: null,
      priority: "high",
      note: "Версія Long у кольорі Ceramic Pop або Strawberry Bronze.",
      status: "available",
      reservedByNote: null,
      giftedAt: null,
      createdAt: now - 150_000,
      updatedAt: now - 150_000,
    },
    {
      id: "demo-gift-7",
      wishlistId: demoWishlist.id,
      title: "Ароматична свічка Diptyque Baies (190 г)",
      kind: "product",
      category: "Дім",
      price: 3100,
      currency: "UAH",
      url: null,
      imageUrl: null,
      priority: "normal",
      note: "Класична чорна або прозора скляна баночка з ароматом чорної смородини та троянди.",
      status: "available",
      reservedByNote: null,
      giftedAt: null,
      createdAt: now - 120_000,
      updatedAt: now - 120_000,
    },
    {
      id: "demo-gift-8",
      wishlistId: demoWishlist.id,
      title: "Шовкова піжама кольору шампань",
      kind: "product",
      category: "Одяг",
      price: 4800,
      currency: "UAH",
      url: null,
      imageUrl: null,
      priority: "high",
      note: "Розмір S, 100% натуральний шовк, комплект із сорочкою на ґудзиках і шортами або брюками.",
      status: "available",
      reservedByNote: null,
      giftedAt: null,
      createdAt: now - 90_000,
      updatedAt: now - 90_000,
    },
    {
      id: "demo-gift-9",
      wishlistId: demoWishlist.id,
      title: "Портретна фотосесія у світлій студії (1 година)",
      kind: "service",
      category: "Враження",
      price: 5500,
      currency: "UAH",
      url: null,
      imageUrl: null,
      priority: "normal",
      note: "Можна разом або індивідуальну з макіяжем і зачіскою.",
      status: "available",
      reservedByNote: null,
      giftedAt: null,
      createdAt: now - 60_000,
      updatedAt: now - 60_000,
    },
    {
      id: "demo-gift-10",
      wishlistId: demoWishlist.id,
      title: "Тонкий браслет-ланцюжок із перлиною",
      kind: "product",
      category: "Прикраси",
      price: 3400,
      currency: "UAH",
      url: null,
      imageUrl: null,
      priority: "normal",
      note: "Довжина 16.5 см, жовте золото або позолочене срібло.",
      status: "gifted",
      reservedByNote: null,
      giftedAt: now - 86_400_000 * 7,
      createdAt: now - 700_000,
      updatedAt: now - 86_400_000 * 7,
    },
  ];

  await db.insert(gifts).values(demoGifts).onConflictDoNothing();
  return demoWishlist;
}
