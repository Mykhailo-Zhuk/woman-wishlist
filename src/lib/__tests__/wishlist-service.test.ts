import { describe, expect, it } from "vitest";
import type { Gift } from "@/db/schema";
import {
  hashPassword,
  signGiverTokens,
  signSessionToken,
  verifyGiverTokens,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";
import {
  normalizePhone,
  validateChangePassword,
  validateCreateWishlist,
  validateGiftInput,
  validateGiverClaim,
  validateLogin,
  validateRegister,
  validateStatusUpdate,
  validateUpdateProfile,
} from "@/lib/validation";
import { maskGiftForOwner } from "@/lib/wishlist-service";

function makeGift(overrides: Partial<Gift> = {}): Gift {
  return {
    id: "gift-1",
    wishlistId: "wl-1",
    title: "Фен Dyson",
    kind: "product",
    category: "Техніка",
    price: 18500,
    currency: "UAH",
    url: "https://example.com/dyson",
    imageUrl: null,
    priority: "high",
    note: "Колір рожевий",
    status: "available",
    reservedByNote: null,
    giftedAt: null,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_000_000,
    ...overrides,
  };
}

describe("wishlist surprise masking, auth & validation", () => {
  it("preserves surprise: masks 'reserved' status and reservedByNote from owner view", () => {
    const reservedGift = makeGift({
      status: "reserved",
      reservedByNote: "Замовив на розетці, заберу у четвер",
    });

    const ownerView = maskGiftForOwner(reservedGift);
    expect(ownerView.status).toBe("available");
    expect(ownerView.reservedByNote).toBeNull();
  });

  it("keeps 'gifted' status and giftedAt visible to owner", () => {
    const giftedAt = 1_700_100_000_000;
    const giftedGift = makeGift({
      status: "gifted",
      reservedByNote: "Приватна нотатка",
      giftedAt,
    });

    const ownerView = maskGiftForOwner(giftedGift);
    expect(ownerView.status).toBe("gifted");
    expect(ownerView.giftedAt).toBe(giftedAt);
    expect(ownerView.reservedByNote).toBeNull();
  });

  it("hashes and verifies passwords with scrypt", () => {
    const hash = hashPassword("secretPassword123");
    expect(hash).toContain(":");
    expect(verifyPassword("secretPassword123", hash)).toBe(true);
    expect(verifyPassword("wrongPassword", hash)).toBe(false);
  });

  it("signs and verifies session tokens", () => {
    const token = signSessionToken("user-123");
    expect(verifySessionToken(token)).toBe("user-123");
    expect(verifySessionToken(`${token}tampered`)).toBeNull();
    expect(verifySessionToken("invalid")).toBeNull();
  });

  it("signs and verifies giver session tokens", () => {
    const token = signGiverTokens(["share-1", "share-2"]);
    expect(verifyGiverTokens(token)).toEqual(["share-1", "share-2"]);
    expect(verifyGiverTokens(`${token}tampered`)).toEqual([]);
  });

  it("validates giver claim input (email, phone, password)", () => {
    expect(
      "errors" in
        validateGiverClaim({
          email: "maksym@example.com",
          phone: "",
          password: "secretPassword",
        })
    ).toBe(true);

    const valid = validateGiverClaim({
      email: "Maksym@Example.com",
      phone: "067 123-45-67",
      password: "secretPassword",
    });
    expect("data" in valid).toBe(true);
    if ("data" in valid) {
      expect(valid.data.email).toBe("maksym@example.com");
      expect(valid.data.phone).toBe("+380671234567");
    }
  });

  it("validates valid and invalid payloads", () => {
    expect("data" in validateCreateWishlist({ title: "Мій список", ownerName: "Олена" })).toBe(true);
    expect("errors" in validateCreateWishlist({ title: "", ownerName: "" })).toBe(true);

    expect(
      "data" in
        validateGiftInput({
          title: "Парфуми",
          kind: "product",
          category: "Краса",
          price: 4500,
          currency: "UAH",
          priority: "high",
        })
    ).toBe(true);
    expect(
      "errors" in
        validateGiftInput({
          title: "Книга",
          kind: "invalid",
          url: "ftp://not-allowed",
        })
    ).toBe(true);

    expect("errors" in validateStatusUpdate({ status: "unknown" })).toBe(true);
    expect(
      "errors" in
        validateRegister({ email: "invalid", name: "", password: "123" })
    ).toBe(true);
    expect(
      "data" in
        validateRegister({
          name: "Олена",
          phone: "067 123-45-67",
          password: "secretPassword",
        })
    ).toBe(true);

    expect(normalizePhone("067 123-45-67")).toBe("+380671234567");
    expect(normalizePhone("+380671234567")).toBe("+380671234567");
    expect(normalizePhone("abc")).toBeNull();

    expect("errors" in validateLogin({ identifier: "invalid", password: "" })).toBe(
      true
    );
    expect(
      "data" in
        validateLogin({ identifier: "0671234567", password: "secret" })
    ).toBe(true);

    expect(
      "errors" in validateUpdateProfile({ name: "Олена", email: null, phone: null })
    ).toBe(true);
    expect(
      "data" in
        validateUpdateProfile({
          name: "Олена",
          email: "olena@example.com",
          phone: "+380671234567",
        })
    ).toBe(true);

    expect(
      "errors" in
        validateChangePassword({ currentPassword: "", newPassword: "123" })
    ).toBe(true);
  });
});
