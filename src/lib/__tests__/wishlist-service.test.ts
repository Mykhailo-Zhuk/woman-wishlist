import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type Database from "better-sqlite3";
import { createDatabase, type AppDatabase } from "@/db";
import {
  validateCreateWishlist,
  validateGiftInput,
  validateLogin,
  validateRegister,
  validateStatusUpdate,
} from "@/lib/validation";
import {
  addGift,
  createWishlist,
  deleteGift,
  getOrCreateDemoWishlist,
  getUserWishlists,
  getWishlistForGiver,
  getWishlistForOwner,
  loginUser,
  registerUser,
  updateGift,
  updateGiftStatusByGiver,
} from "@/lib/wishlist-service";

describe("wishlist-service & validation", () => {
  let db: AppDatabase;
  let sqlite: Database.Database;

  beforeEach(() => {
    const instance = createDatabase(":memory:");
    db = instance.db;
    sqlite = instance.sqlite;
  });

  afterEach(() => {
    sqlite.close();
  });

  it("creates a wishlist and returns distinct editToken and shareToken", () => {
    const wl = createWishlist(db, {
      title: "Мій список",
      ownerName: "Олена",
      partnerName: "Максим",
      occasionNote: "День народження",
    });

    expect(wl.id).toBeTruthy();
    expect(wl.editToken).toBeTruthy();
    expect(wl.shareToken).toBeTruthy();
    expect(wl.editToken).not.toBe(wl.shareToken);
  });

  it("preserves surprise: masks 'reserved' status and reservedByNote from owner view", () => {
    const wl = createWishlist(db, {
      title: "Подарунки",
      ownerName: "Ірина",
    });

    const added = addGift(db, wl.editToken, {
      title: "Фен Dyson",
      kind: "product",
      category: "Техніка",
      price: 18500,
      currency: "UAH",
      priority: "high",
      note: "Колір рожевий",
      url: "https://example.com/dyson",
      imageUrl: null,
    });
    expect(added).not.toBeNull();

    // Man reserves the gift with a private note
    const reserved = updateGiftStatusByGiver(db, wl.shareToken, added!.id, {
      status: "reserved",
      reservedByNote: "Замовив на розетці, заберу у четвер",
    });
    expect(reserved?.status).toBe("reserved");
    expect(reserved?.reservedByNote).toBe("Замовив на розетці, заберу у четвер");

    // Giver view sees 'reserved' and the private note
    const giverView = getWishlistForGiver(db, wl.shareToken);
    expect(giverView?.gifts[0].status).toBe("reserved");
    expect(giverView?.gifts[0].reservedByNote).toBe(
      "Замовив на розетці, заберу у четвер"
    );
    expect("editToken" in (giverView?.wishlist ?? {})).toBe(false);

    // Owner view STILL sees 'available' and null reservedByNote
    const ownerView = getWishlistForOwner(db, wl.editToken);
    expect(ownerView?.gifts[0].status).toBe("available");
    expect(ownerView?.gifts[0].reservedByNote).toBeNull();
  });

  it("shows 'gifted' status and giftedAt to both giver and owner once gifted", () => {
    const wl = createWishlist(db, {
      title: "Свята",
      ownerName: "Анна",
    });

    const added = addGift(db, wl.editToken, {
      title: "СПА-сертифікат",
      kind: "service",
      category: "Враження",
      price: 3500,
      currency: "UAH",
      priority: "normal",
      note: null,
      url: null,
      imageUrl: null,
    });

    const gifted = updateGiftStatusByGiver(db, wl.shareToken, added!.id, {
      status: "gifted",
    });
    expect(gifted?.status).toBe("gifted");
    expect(gifted?.giftedAt).toBeTypeOf("number");

    const ownerView = getWishlistForOwner(db, wl.editToken);
    expect(ownerView?.gifts[0].status).toBe("gifted");
    expect(ownerView?.gifts[0].giftedAt).toBeTypeOf("number");
  });

  it("supports updating and deleting a gift by owner", () => {
    const wl = createWishlist(db, { title: "Список", ownerName: "Марія" });
    const gift = addGift(db, wl.editToken, {
      title: "Шарф",
      kind: "product",
      category: "Одяг",
      price: 2000,
      currency: "UAH",
      priority: "normal",
      note: null,
      url: null,
      imageUrl: null,
    });

    const updated = updateGift(db, wl.editToken, gift!.id, {
      title: "Кашеміровий шарф",
      kind: "product",
      category: "Одяг",
      price: 3900,
      currency: "UAH",
      priority: "high",
      note: "Молочний",
      url: null,
      imageUrl: null,
    });
    expect(updated?.title).toBe("Кашеміровий шарф");
    expect(updated?.priority).toBe("high");

    const deleted = deleteGift(db, wl.editToken, gift!.id);
    expect(deleted).toBe(true);
    expect(getWishlistForOwner(db, wl.editToken)?.gifts).toHaveLength(0);
  });

  it("seeds demo wishlist idempotently", () => {
    const first = getOrCreateDemoWishlist(db);
    const second = getOrCreateDemoWishlist(db);
    expect(first.id).toBe(second.id);

    const giver = getWishlistForGiver(db, first.shareToken);
    expect(giver?.gifts.length).toBeGreaterThanOrEqual(5);
  });

  it("validates invalid payloads with clear errors", () => {
    const badWishlist = validateCreateWishlist({ title: "", ownerName: "" });
    expect("errors" in badWishlist).toBe(true);

    const badGift = validateGiftInput({
      title: "Книга",
      kind: "invalid",
      url: "ftp://not-allowed",
    });
    expect("errors" in badGift).toBe(true);

    const badStatus = validateStatusUpdate({ status: "unknown" });
    expect("errors" in badStatus).toBe(true);

    const badReg = validateRegister({
      email: "invalid",
      name: "",
      password: "123",
    });
    expect("errors" in badReg).toBe(true);

    const badLogin = validateLogin({ email: "invalid", password: "" });
    expect("errors" in badLogin).toBe(true);
  });

  it("registers user, logs in, and returns wishlists owned by that user", () => {
    const reg = registerUser(db, {
      email: "olena@example.com",
      name: "Олена",
      password: "secretPassword123",
    });
    expect("user" in reg).toBe(true);
    if ("error" in reg) return;

    const dup = registerUser(db, {
      email: "olena@example.com",
      name: "Інша",
      password: "secretPassword123",
    });
    expect("error" in dup && dup.error).toBe("EMAIL_EXISTS");

    const badLogin = loginUser(db, {
      email: "olena@example.com",
      password: "wrongPassword",
    });
    expect(badLogin).toBeNull();

    const okLogin = loginUser(db, {
      email: "olena@example.com",
      password: "secretPassword123",
    });
    expect(okLogin?.id).toBe(reg.user.id);

    const wl = createWishlist(
      db,
      { title: "День народження", ownerName: "Олена" },
      reg.user.id
    );
    const gift = addGift(db, wl.editToken, {
      title: "Парфуми",
      kind: "product",
      category: "Краса",
      price: 5000,
      currency: "UAH",
      priority: "high",
      note: null,
      url: null,
      imageUrl: null,
    });
    updateGiftStatusByGiver(db, wl.shareToken, gift!.id, {
      status: "gifted",
    });

    const lists = getUserWishlists(db, reg.user.id);
    expect(lists).toHaveLength(1);
    expect(lists[0].title).toBe("День народження");
    expect(lists[0].totalGifts).toBe(1);
    expect(lists[0].giftedCount).toBe(1);
  });
});
