import type {
  Currency,
  GiftCategory,
  GiftKind,
  GiftPriority,
  GiftStatus,
} from "@/db/schema";

export interface WishlistDTO {
  id: string;
  title: string;
  ownerName: string;
  partnerName: string | null;
  occasionNote: string | null;
  editToken?: string;
  shareToken: string;
  createdAt: number;
}

export interface GiftDTO {
  id: string;
  wishlistId: string;
  title: string;
  kind: GiftKind;
  category: GiftCategory;
  price: number | null;
  currency: Currency;
  url: string | null;
  imageUrl: string | null;
  priority: GiftPriority;
  note: string | null;
  status: GiftStatus;
  reservedByNote: string | null;
  giftedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export const CURRENCY_SYMBOL: Record<Currency, string> = {
  UAH: "₴",
  EUR: "€",
  USD: "$",
};

export function formatPrice(price: number | null, currency: Currency): string | null {
  if (price === null || price === undefined) return null;
  const formatted = new Intl.NumberFormat("uk-UA").format(price);
  return currency === "UAH"
    ? `${formatted} ₴`
    : `${CURRENCY_SYMBOL[currency]}${formatted}`;
}

export function formatGiftedDate(timestamp: number | null): string {
  if (!timestamp) return "";
  return new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "long",
  }).format(new Date(timestamp));
}
