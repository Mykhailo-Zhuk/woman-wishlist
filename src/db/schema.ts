import { bigint, integer, pgTable, text } from "drizzle-orm/pg-core";

export const GIFT_KINDS = ["product", "service"] as const;
export type GiftKind = (typeof GIFT_KINDS)[number];

export const GIFT_CATEGORIES = [
  "Краса",
  "Прикраси",
  "Одяг",
  "Враження",
  "Дім",
  "Техніка",
  "Інше",
] as const;
export type GiftCategory = (typeof GIFT_CATEGORIES)[number];

export const GIFT_PRIORITIES = ["high", "normal"] as const;
export type GiftPriority = (typeof GIFT_PRIORITIES)[number];

export const GIFT_STATUSES = ["available", "reserved", "gifted"] as const;
export type GiftStatus = (typeof GIFT_STATUSES)[number];

export const CURRENCIES = ["UAH", "EUR", "USD"] as const;
export type Currency = (typeof CURRENCIES)[number];

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  email: text("email").unique(),
  phone: text("phone").unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: bigint("created_at", { mode: "number" }).notNull(),
});

export const wishlists = pgTable("wishlists", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  ownerName: text("owner_name").notNull(),
  partnerName: text("partner_name"),
  occasionNote: text("occasion_note"),
  editToken: text("edit_token").notNull().unique(),
  shareToken: text("share_token").notNull().unique(),
  giverEmail: text("giver_email"),
  giverPhone: text("giver_phone"),
  giverPasswordHash: text("giver_password_hash"),
  giverClaimedAt: bigint("giver_claimed_at", { mode: "number" }),
  createdAt: bigint("created_at", { mode: "number" }).notNull(),
});

export const gifts = pgTable("gifts", {
  id: text("id").primaryKey(),
  wishlistId: text("wishlist_id")
    .notNull()
    .references(() => wishlists.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  kind: text("kind").$type<GiftKind>().notNull().default("product"),
  category: text("category").$type<GiftCategory>().notNull().default("Інше"),
  price: integer("price"),
  currency: text("currency").$type<Currency>().notNull().default("UAH"),
  url: text("url"),
  imageUrl: text("image_url"),
  priority: text("priority").$type<GiftPriority>().notNull().default("normal"),
  note: text("note"),
  status: text("status").$type<GiftStatus>().notNull().default("available"),
  reservedByNote: text("reserved_by_note"),
  giftedAt: bigint("gifted_at", { mode: "number" }),
  createdAt: bigint("created_at", { mode: "number" }).notNull(),
  updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Wishlist = typeof wishlists.$inferSelect;
export type NewWishlist = typeof wishlists.$inferInsert;
export type Gift = typeof gifts.$inferSelect;
export type NewGift = typeof gifts.$inferInsert;
