import { describe, expect, it } from "vitest";
import type { Gift } from "@/db/schema";
import {
  hashPassword,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from "@/lib/auth";
import {
  validateCreateWishlist,
  validateGiftInput,
  validateLogin,
  validateRegister,
  validateStatusUpdate,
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
    expect("errors" in validateLogin({ email: "invalid", password: "" })).toBe(
      true
    );
  });
});
