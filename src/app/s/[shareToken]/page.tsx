"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Check,
  Clock,
  ExternalLink,
  EyeOff,
  Gift,
  Heart,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
} from "lucide-react";
import {
  GiftFilters,
  type CategoryFilter,
  type KindFilter,
} from "@/components/GiftFilters";
import { GiftVisual } from "@/components/GiftVisual";
import {
  formatGiftedDate,
  formatPrice,
  type GiftDTO,
  type WishlistDTO,
} from "@/components/types";
import { WishlistHeader } from "@/components/WishlistHeader";
import type { GiftStatus } from "@/db/schema";

type StatusFilter = "available" | "reserved" | "gifted" | "all";
type SortOrder = "default" | "price_asc" | "price_desc";

interface GiverGateInfo {
  claimed: boolean;
  title: string;
  ownerName: string;
  partnerName: string | null;
}

function GiverWishlistContent() {
  const { shareToken } = useParams<{ shareToken: string }>();

  const [wishlist, setWishlist] = useState<WishlistDTO | null>(null);
  const [isDemo, setIsDemo] = useState(false);
  const [gifts, setGifts] = useState<GiftDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [gateInfo, setGateInfo] = useState<GiverGateInfo | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [claimEmail, setClaimEmail] = useState("");
  const [claimPhone, setClaimPhone] = useState("");
  const [claimPassword, setClaimPassword] = useState("");
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("default");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);

  useEffect(() => {
    if (!shareToken) return;
    let active = true;
    fetch(`/api/s/${shareToken}`)
      .then(async (res) => {
        if (!active) return;
        if (res.status === 404) {
          setNotFound(true);
          return;
        }
        if (res.status === 401) {
          const data = await res.json();
          if (!active) return;
          setWishlist(null);
          setGifts([]);
          setGateInfo({
            claimed: Boolean(data.claimed),
            title: data.title ?? "Вішліст",
            ownerName: data.ownerName ?? "",
            partnerName: data.partnerName ?? null,
          });
          return;
        }
        if (res.ok) {
          const data = await res.json();
          if (!active) return;
          setGateInfo(null);
          setWishlist(data.wishlist);
          setIsDemo(Boolean(data.isDemo));
          setGifts(data.gifts);
          const initialNotes: Record<string, string> = {};
          for (const item of data.gifts as GiftDTO[]) {
            if (item.reservedByNote) {
              initialNotes[item.id] = item.reservedByNote;
            }
          }
          setNoteDrafts(initialNotes);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shareToken, reloadTick]);

  const counts = useMemo(() => {
    return {
      all: gifts.length,
      available: gifts.filter((g) => g.status === "available").length,
      reserved: gifts.filter((g) => g.status === "reserved").length,
      gifted: gifts.filter((g) => g.status === "gifted").length,
    };
  }, [gifts]);

  const filteredGifts = useMemo(() => {
    const list = gifts.filter((g) => {
      const matchesStatus =
        statusFilter === "all" || g.status === statusFilter;
      const matchesKind = kindFilter === "all" || g.kind === kindFilter;
      const matchesCategory =
        categoryFilter === "all" || g.category === categoryFilter;
      return matchesStatus && matchesKind && matchesCategory;
    });

    if (sortOrder === "price_asc") {
      return [...list].sort(
        (a, b) => (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER)
      );
    }
    if (sortOrder === "price_desc") {
      return [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    }
    return list;
  }, [gifts, statusFilter, kindFilter, categoryFilter, sortOrder]);

  async function updateStatus(
    giftId: string,
    status: GiftStatus,
    reservedByNote?: string | null
  ) {
    setBusyId(giftId);
    try {
      const res = await fetch(`/api/s/${shareToken}/gifts/${giftId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reservedByNote }),
      });
      if (res.ok) {
        const data = await res.json();
        const updated: GiftDTO = data.gift;
        setGifts((prev) =>
          prev.map((g) => (g.id === updated.id ? updated : g))
        );
        if (reservedByNote !== undefined) {
          setSavedNoteId(giftId);
          setTimeout(() => setSavedNoteId(null), 1800);
        }
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleClaimSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch(`/api/s/${shareToken}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "claim",
          email: claimEmail.trim(),
          phone: claimPhone.trim(),
          password: claimPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const detail = data.details?.[0]?.message;
        setAuthError(
          detail ?? data.error ?? "Не вдалося активувати приватний доступ"
        );
        return;
      }
      setLoading(true);
      setReloadTick((t) => t + 1);
    } catch {
      setAuthError("Помилка мережі. Спробуйте ще раз.");
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleLoginSubmit(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch(`/api/s/${shareToken}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          identifier: loginIdentifier.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const detail = data.details?.[0]?.message;
        setAuthError(detail ?? data.error ?? "Невірні дані для входу");
        return;
      }
      setLoginPassword("");
      setLoading(true);
      setReloadTick((t) => t + 1);
    } catch {
      setAuthError("Помилка мережі. Спробуйте ще раз.");
    } finally {
      setAuthSubmitting(false);
    }
  }

  async function handleGiverLogout() {
    await fetch(`/api/s/${shareToken}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    setLoading(true);
    setReloadTick((t) => t + 1);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <WishlistHeader roleLabel="Режим дарувальника" />
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#B4533C]" />
        </div>
      </div>
    );
  }

  if (gateInfo) {
    return (
      <div className="min-h-screen flex flex-col">
        <WishlistHeader roleLabel="Режим дарувальника" />
        <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-4 py-10 sm:px-6">
          <div className="rounded-3xl border border-[#E2D9CC] bg-white p-5 shadow-sm sm:p-8">
            <div className="flex items-start gap-3 border-b border-[#EFE8DD] pb-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F2ECE3] text-[#B4533C]">
                {gateInfo.claimed ? (
                  <Lock className="h-5 w-5" />
                ) : (
                  <ShieldCheck className="h-5 w-5" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E4B3B]">
                  Вішліст · {gateInfo.ownerName}
                </p>
                <h1 className="mt-1 break-words font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
                  {gateInfo.claimed
                    ? "Вхід для дарувальника"
                    : "Захистіть доступ до списку"}
                </h1>
              </div>
            </div>

            {!gateInfo.claimed ? (
              <form onSubmit={handleClaimSubmit} className="mt-5 space-y-4">
                <p className="text-xs leading-relaxed text-[#6B6257] sm:text-sm">
                  Ви відкрили посилання вперше. Вкажіть вашу пошту, номер
                  телефону та пароль, щоб наступного разу ніхто крім вас не зміг
                  відкрити цей список і побачити обрані подарунки.
                </p>

                <div>
                  <label
                    htmlFor="giver-claim-email"
                    className="block text-xs font-medium text-[#1C1917]"
                  >
                    Електронна пошта *
                  </label>
                  <input
                    id="giver-claim-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={claimEmail}
                    onChange={(e) => setClaimEmail(e.target.value)}
                    placeholder="maksym@example.com"
                    className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="giver-claim-phone"
                    className="block text-xs font-medium text-[#1C1917]"
                  >
                    Номер телефону *
                  </label>
                  <input
                    id="giver-claim-phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={claimPhone}
                    onChange={(e) => setClaimPhone(e.target.value)}
                    placeholder="+380671234567"
                    className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="giver-claim-password"
                    className="block text-xs font-medium text-[#1C1917]"
                  >
                    Пароль *
                  </label>
                  <input
                    id="giver-claim-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={claimPassword}
                    onChange={(e) => setClaimPassword(e.target.value)}
                    placeholder="Щонайменше 6 символів"
                    className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                  />
                </div>

                {authError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#E5B8AF] bg-[#FDF2EF] px-4 py-2.5 text-xs text-[#9A3B26]"
                  >
                    {authError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#B4533C] px-6 py-3 text-sm font-medium text-white transition-all hover:bg-[#9A432F] active:scale-[0.985] disabled:opacity-60"
                >
                  {authSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  <span>Активувати та відкрити вішліст</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                <p className="text-xs leading-relaxed text-[#6B6257] sm:text-sm">
                  Список «{gateInfo.title}» захищено паролем, щоб зберегти
                  сюрприз. Увійдіть за поштою або телефоном, які ви вказали при
                  першому вході.
                </p>

                <div>
                  <label
                    htmlFor="giver-login-id"
                    className="block text-xs font-medium text-[#1C1917]"
                  >
                    Електронна пошта або телефон *
                  </label>
                  <input
                    id="giver-login-id"
                    type="text"
                    required
                    autoComplete="username"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    placeholder="maksym@example.com або +380671234567"
                    className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="giver-login-password"
                    className="block text-xs font-medium text-[#1C1917]"
                  >
                    Пароль *
                  </label>
                  <input
                    id="giver-login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Ваш пароль"
                    className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                  />
                </div>

                {authError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#E5B8AF] bg-[#FDF2EF] px-4 py-2.5 text-xs text-[#9A3B26]"
                  >
                    {authError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1C1917] px-6 py-3 text-sm font-medium text-white transition-all hover:bg-[#332E2A] active:scale-[0.985] disabled:opacity-60"
                >
                  {authSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <LogIn className="h-4 w-4" />
                  )}
                  <span>Увійти до вішліста</span>
                </button>
              </form>
            )}
          </div>
        </main>
      </div>
    );
  }

  if (notFound || !wishlist) {
    return (
      <div className="min-h-screen flex flex-col">
        <WishlistHeader roleLabel="Режим дарувальника" />
        <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-5 text-center">
          <h1 className="font-serif text-4xl font-semibold text-[#1C1917]">
            Вішліст не знайдено
          </h1>
          <p className="mt-3 text-sm text-[#6B6257]">
            Перевірте посилання або попросіть надіслати його ще раз.
          </p>
          <Link
            href="/"
            className="mt-6 rounded-full bg-[#B4533C] px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#9A432F]"
          >
            На головну
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <WishlistHeader
        roleLabel="Режим дарувальника"
        rightSlot={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2D9CC] bg-[#F2ECE3] px-3 py-1.5 text-xs font-medium text-[#6B6257] sm:px-3.5">
              <EyeOff className="h-3.5 w-3.5 text-[#8E4B3B]" />
              <span className="hidden sm:inline">Бронь прихована від неї</span>
              <span className="sm:hidden">Сюрприз</span>
            </span>
            {!isDemo ? (
              <button
                type="button"
                onClick={handleGiverLogout}
                aria-label="Вийти"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CEC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#6B6257] transition-colors hover:border-[#1C1917] hover:text-[#1C1917] sm:px-3.5"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Вийти</span>
              </button>
            ) : null}
          </>
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-12">
        {/* Hero Header */}
        <section className="border-b border-[#E7E0D6] pb-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8E4B3B] sm:tracking-[0.16em]">
                Вішліст · {wishlist.ownerName}
                {wishlist.partnerName ? ` → для ${wishlist.partnerName}` : ""}
              </p>
              <h1 className="mt-2 break-words font-serif text-2xl font-semibold tracking-tight text-[#1C1917] sm:text-5xl">
                {wishlist.title}
              </h1>
              {wishlist.occasionNote ? (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#6B6257] sm:text-base">
                  {wishlist.occasionNote}
                </p>
              ) : null}
            </div>

            <div className="rounded-2xl border border-[#E2D9CC] bg-white px-4 py-3 text-xs leading-relaxed text-[#6B6257] max-w-sm">
              <div className="flex items-center gap-2 font-semibold text-[#1C1917]">
                <EyeOff className="h-4 w-4 text-[#B4533C]" />
                <span>Сюрприз під захистом</span>
              </div>
              <p className="mt-1">
                Позначка «Куплю / В процесі» та ваша нотатка видні лише вам.
                Вона побачить подарунок у виконаних лише після натискання
                «Подаровано».
              </p>
            </div>
          </div>

          {/* Status Tabs + Sort */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl border border-[#E2D9CC] bg-[#F2ECE3] p-1 sm:w-fit sm:rounded-full">
              {(
                [
                  { value: "all", label: `Усі (${counts.all})` },
                  { value: "available", label: `Доступні (${counts.available})` },
                  { value: "reserved", label: `У процесі (${counts.reserved})` },
                  { value: "gifted", label: `Подаровані (${counts.gifted})` },
                ] as const
              ).map((item) => {
                const active = statusFilter === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setStatusFilter(item.value)}
                    className={`rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-medium transition-all ${
                      active
                        ? "bg-white text-[#1C1917] shadow-xs"
                        : "text-[#6B6257] hover:text-[#1C1917]"
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex max-w-full flex-wrap items-center gap-2">
              <label
                htmlFor="sort-order"
                className="shrink-0 text-xs font-medium text-[#6B6257]"
              >
                Сортування:
              </label>
              <select
                id="sort-order"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                className="min-w-0 max-w-full flex-1 rounded-full border border-[#D8CEC0] bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] focus:border-[#B4533C] focus:outline-none sm:flex-initial sm:px-3.5"
              >
                <option value="default">За пріоритетом</option>
                <option value="price_asc">Спочатку дешевші</option>
                <option value="price_desc">Спочатку дорожчі</option>
              </select>
            </div>
          </div>
        </section>

        {/* Category & Kind Filters */}
        <section className="py-6">
          <GiftFilters
            kindFilter={kindFilter}
            onKindChange={setKindFilter}
            categoryFilter={categoryFilter}
            onCategoryChange={setCategoryFilter}
          />
        </section>

        {/* Grid */}
        {filteredGifts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#D8CEC0] bg-white/60 px-6 py-16 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F2ECE3] text-[#B4533C]">
              <Gift className="h-6 w-6 stroke-[1.5]" />
            </div>
            <h2 className="mt-4 font-serif text-2xl font-semibold text-[#1C1917]">
              У цьому фільтрі порожньо
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6B6257]">
              Спробуйте змінити вкладку статусу або категорію вище.
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGifts.map((gift) => {
              const priceLabel = formatPrice(gift.price, gift.currency);
              const isBusy = busyId === gift.id;
              const isGifted = gift.status === "gifted";
              const isReserved = gift.status === "reserved";

              return (
                <article
                  key={gift.id}
                  className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm ${
                    isReserved
                      ? "border-[#D8B67A]"
                      : isGifted
                        ? "border-[#C5D5C9]"
                        : "border-[#E2D9CC] hover:border-[#CFC3B2]"
                  }`}
                >
                  <div className="relative">
                    <GiftVisual
                      imageUrl={gift.imageUrl}
                      title={gift.title}
                      category={gift.category}
                      kind={gift.kind}
                      isGifted={isGifted}
                    />
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      {gift.priority === "high" && !isGifted ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#B4533C] px-2.5 py-1 text-[11px] font-medium text-white shadow-xs">
                          <Heart className="h-3 w-3 fill-current" />
                          <span>Дуже хочу</span>
                        </span>
                      ) : null}
                      {isReserved ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#926227] px-2.5 py-1 text-[11px] font-medium text-white shadow-xs">
                          <Clock className="h-3 w-3" />
                          <span>Куплю / В процесі</span>
                        </span>
                      ) : null}
                      {isGifted ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#3F624D] px-2.5 py-1 text-[11px] font-medium text-white shadow-xs">
                          <Check className="h-3 w-3" />
                          <span>
                            Подаровано
                            {gift.giftedAt
                              ? ` · ${formatGiftedDate(gift.giftedAt)}`
                              : ""}
                          </span>
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#6B6257]">
                      <span>
                        {gift.kind === "service" ? "Послуга" : "Товар"} ·{" "}
                        {gift.category}
                      </span>
                      {priceLabel ? (
                        <span className="font-semibold text-[#1C1917]">
                          {priceLabel}
                        </span>
                      ) : null}
                    </div>

                    <h2 className="mt-2 font-serif text-2xl font-semibold leading-snug text-[#1C1917]">
                      {gift.title}
                    </h2>

                    {gift.note ? (
                      <p className="mt-2 text-sm leading-relaxed text-[#6B6257]">
                        {gift.note}
                      </p>
                    ) : null}

                    {gift.url ? (
                      <a
                        href={gift.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-flex w-fit items-center gap-1.5 text-xs font-medium text-[#B4533C] transition-colors hover:text-[#9A432F]"
                      >
                        <span>Перейти в магазин</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : null}

                    {/* Private Note for Reserved */}
                    {isReserved ? (
                      <div className="mt-4 rounded-xl border border-[#EFE3CE] bg-[#FBF6EC] p-3">
                        <label
                          htmlFor={`note-${gift.id}`}
                          className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#926227]"
                        >
                          Ваша приватна нотатка
                        </label>
                        <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                          <input
                            id={`note-${gift.id}`}
                            type="text"
                            value={noteDrafts[gift.id] ?? ""}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({
                                ...prev,
                                [gift.id]: e.target.value,
                              }))
                            }
                            placeholder="Напр.: Замовив, приїде у п'ятницю"
                            className="w-full min-w-0 rounded-lg border border-[#E4D3B5] bg-white px-2.5 py-1.5 text-xs text-[#1C1917] placeholder:text-[#A59885] focus:border-[#926227] focus:outline-none sm:flex-1"
                          />
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              updateStatus(
                                gift.id,
                                "reserved",
                                noteDrafts[gift.id] ?? ""
                              )
                            }
                            className="w-full shrink-0 rounded-lg bg-[#926227] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#7A511F] disabled:opacity-60 sm:w-auto"
                          >
                            {savedNoteId === gift.id ? "Збережено" : "Зберегти"}
                          </button>
                        </div>
                      </div>
                    ) : null}

                    {/* Saved Private Note for Gifted */}
                    {isGifted && gift.reservedByNote ? (
                      <div className="mt-4 rounded-xl border border-[#D4E2D8] bg-[#F4F8F5] p-3">
                        <span className="block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#3F624D]">
                          Ваша приватна нотатка
                        </span>
                        <p className="mt-1 break-words text-xs leading-relaxed text-[#33463A]">
                          {gift.reservedByNote}
                        </p>
                      </div>
                    ) : null}

                    {/* Action Footer */}
                    <div className="mt-auto pt-5">
                      <div className="border-t border-[#EFE8DD] pt-4">
                        {gift.status === "available" ? (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => updateStatus(gift.id, "reserved")}
                              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#D8CEC0] bg-[#FAF7F2] px-3 py-2 text-xs font-medium text-[#1C1917] transition-all hover:border-[#926227] hover:text-[#926227] active:scale-[0.985] disabled:opacity-60"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <ShoppingBag className="h-3.5 w-3.5" />
                              )}
                              <span>Куплю</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => updateStatus(gift.id, "gifted")}
                              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#3F624D] px-3 py-2 text-xs font-medium text-white transition-all hover:bg-[#324F3E] active:scale-[0.985] disabled:opacity-60"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>Подаровано</span>
                            </button>
                          </div>
                        ) : null}

                        {isReserved ? (
                          <div className="flex flex-col gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => updateStatus(gift.id, "gifted")}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#3F624D] px-4 py-2.5 text-xs font-medium text-white transition-all hover:bg-[#324F3E] active:scale-[0.985] disabled:opacity-60"
                            >
                              {isBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Check className="h-3.5 w-3.5" />
                              )}
                              <span>Відмітити як подаровано</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => updateStatus(gift.id, "available")}
                              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#E2D9CC] bg-white px-4 py-2 text-xs font-medium text-[#6B6257] transition-colors hover:bg-[#F2ECE3] hover:text-[#1C1917] disabled:opacity-60"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Скасувати бронь</span>
                            </button>
                          </div>
                        ) : null}

                        {isGifted ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => updateStatus(gift.id, "available")}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[#E2D9CC] bg-white px-4 py-2 text-xs font-medium text-[#6B6257] transition-colors hover:bg-[#F2ECE3] hover:text-[#1C1917] disabled:opacity-60"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Повернути в активні</span>
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}

export default function GiverWishlistPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col">
          <WishlistHeader roleLabel="Режим дарувальника" />
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#B4533C]" />
          </div>
        </div>
      }
    >
      <GiverWishlistContent />
    </Suspense>
  );
}
