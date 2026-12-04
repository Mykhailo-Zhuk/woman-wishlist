"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Check,
  Copy,
  ExternalLink,
  Gift,
  Heart,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  GiftFilters,
  type CategoryFilter,
  type KindFilter,
} from "@/components/GiftFilters";
import { GiftFormModal } from "@/components/GiftFormModal";
import { GiftVisual } from "@/components/GiftVisual";
import {
  formatGiftedDate,
  formatPrice,
  type GiftDTO,
  type WishlistDTO,
} from "@/components/types";
import { WishlistHeader } from "@/components/WishlistHeader";

function OwnerWishlistContent() {
  const { editToken } = useParams<{ editToken: string }>();

  const [wishlist, setWishlist] = useState<WishlistDTO | null>(null);
  const [gifts, setGifts] = useState<GiftDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [tab, setTab] = useState<"active" | "gifted">("active");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGift, setEditingGift] = useState<GiftDTO | null>(null);
  const [copiedShare, setCopiedShare] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!editToken) return;
    let active = true;
    fetch(`/api/w/${editToken}`)
      .then(async (res) => {
        if (!active) return;
        if (res.status === 404) {
          setNotFound(true);
          return;
        }
        if (res.ok) {
          const data = await res.json();
          if (!active) return;
          setWishlist(data.wishlist);
          setGifts(data.gifts);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editToken]);

  const activeCount = useMemo(
    () => gifts.filter((g) => g.status !== "gifted").length,
    [gifts]
  );
  const highPriorityCount = useMemo(
    () =>
      gifts.filter((g) => g.status !== "gifted" && g.priority === "high").length,
    [gifts]
  );
  const giftedCount = useMemo(
    () => gifts.filter((g) => g.status === "gifted").length,
    [gifts]
  );

  const filteredGifts = useMemo(() => {
    return gifts.filter((g) => {
      const matchesTab =
        tab === "gifted" ? g.status === "gifted" : g.status !== "gifted";
      const matchesKind = kindFilter === "all" || g.kind === kindFilter;
      const matchesCategory =
        categoryFilter === "all" || g.category === categoryFilter;
      return matchesTab && matchesKind && matchesCategory;
    });
  }, [gifts, tab, kindFilter, categoryFilter]);

  async function handleCopyShareLink() {
    if (!wishlist) return;
    const shareUrl = `${window.location.origin}/s/${wishlist.shareToken}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2200);
  }

  async function handleDelete(giftId: string) {
    setDeletingId(giftId);
    try {
      const res = await fetch(`/api/w/${editToken}/gifts/${giftId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setGifts((prev) => prev.filter((g) => g.id !== giftId));
      }
    } finally {
      setDeletingId(null);
    }
  }

  function handleSaved(savedGift: GiftDTO, isEdit: boolean) {
    if (isEdit) {
      setGifts((prev) =>
        prev.map((g) => (g.id === savedGift.id ? savedGift : g))
      );
    } else {
      setGifts((prev) => [savedGift, ...prev]);
      setTab("active");
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <WishlistHeader roleLabel="Режим власниці" />
        <div className="flex flex-1 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#B4533C]" />
        </div>
      </div>
    );
  }

  if (notFound || !wishlist) {
    return (
      <div className="min-h-screen flex flex-col">
        <WishlistHeader roleLabel="Режим власниці" />
        <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-5 text-center">
          <h1 className="font-serif text-4xl font-semibold text-[#1C1917]">
            Вішліст не знайдено
          </h1>
          <p className="mt-3 text-sm text-[#6B6257]">
            Перевірте посилання або створіть новий список бажань на головній
            сторінці.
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
        roleLabel="Режим власниці"
        rightSlot={
          <>
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CEC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] transition-all hover:border-[#B4533C] hover:text-[#B4533C] active:scale-[0.985] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            >
              {copiedShare ? (
                <Check className="h-3.5 w-3.5 text-[#3F624D] sm:h-4 sm:w-4" />
              ) : (
                <Copy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              )}
              <span className="hidden sm:inline">
                {copiedShare ? "Посилання скопійовано" : "Поділитися з ним"}
              </span>
              <span className="sm:hidden">
                {copiedShare ? "Готово" : "Посилання"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingGift(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#B4533C] px-2.5 py-1.5 text-xs font-medium text-white transition-all hover:bg-[#9A432F] active:scale-[0.985] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Додати подарунок</span>
              <span className="sm:hidden">Додати</span>
            </button>
          </>
        }
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-8 sm:py-12">
        {/* Editorial Hero Header */}
        <section className="border-b border-[#E7E0D6] pb-8">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8E4B3B] sm:tracking-[0.16em]">
                Вішліст · {wishlist.ownerName}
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

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl border border-[#E2D9CC] bg-white px-4 py-2.5 text-center">
                <span className="block font-serif text-2xl font-semibold text-[#1C1917]">
                  {activeCount}
                </span>
                <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6B6257]">
                  Бажань
                </span>
              </div>
              <div className="rounded-2xl border border-[#E2D9CC] bg-white px-4 py-2.5 text-center">
                <span className="block font-serif text-2xl font-semibold text-[#B4533C]">
                  {highPriorityCount}
                </span>
                <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6B6257]">
                  Дуже хочу
                </span>
              </div>
              <div className="rounded-2xl border border-[#E2D9CC] bg-white px-4 py-2.5 text-center">
                <span className="block font-serif text-2xl font-semibold text-[#3F624D]">
                  {giftedCount}
                </span>
                <span className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6B6257]">
                  Подаровано
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-2xl border border-[#E2D9CC] bg-[#F2ECE3] p-1 sm:gap-2 sm:rounded-full">
              <button
                type="button"
                onClick={() => setTab("active")}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all sm:px-4 sm:text-sm ${
                  tab === "active"
                    ? "bg-white text-[#1C1917] shadow-xs"
                    : "text-[#6B6257] hover:text-[#1C1917]"
                }`}
              >
                Активні бажання ({activeCount})
              </button>
              <button
                type="button"
                onClick={() => setTab("gifted")}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all sm:px-4 sm:text-sm ${
                  tab === "gifted"
                    ? "bg-white text-[#1C1917] shadow-xs"
                    : "text-[#6B6257] hover:text-[#1C1917]"
                }`}
              >
                Подаровані ({giftedCount})
              </button>
            </div>

            {wishlist.shareToken === "demo-olena-share" ? (
              <Link
                href={`/s/${wishlist.shareToken}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B6257] underline decoration-[#D8CEC0] underline-offset-4 transition-colors hover:text-[#1C1917]"
              >
                <span>Відкрити його вигляд (Демо)</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            ) : null}
          </div>
        </section>

        {/* Filters */}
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
              {tab === "gifted"
                ? "Поки що немає подарованих позицій"
                : "Список у цьому фільтрі порожній"}
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6B6257]">
              {tab === "gifted"
                ? "Коли ваш чоловік відмітить подарунок як виконаний, він з'явиться тут."
                : "Додайте першу річ або послугу, щоб наповнити свій вішліст."}
            </p>
            {tab === "active" ? (
              <button
                type="button"
                onClick={() => {
                  setEditingGift(null);
                  setModalOpen(true);
                }}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#B4533C] px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#9A432F]"
              >
                <Plus className="h-4 w-4" />
                <span>Додати подарунок</span>
              </button>
            ) : null}
          </div>
        ) : (
          <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredGifts.map((gift) => {
              const priceLabel = formatPrice(gift.price, gift.currency);
              const isGifted = gift.status === "gifted";

              return (
                <article
                  key={gift.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E2D9CC] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CFC3B2] hover:shadow-sm"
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
                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[#6B6257]">
                        {gift.note}
                      </p>
                    ) : null}

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#EFE8DD] pt-4 mt-5">
                      {gift.url ? (
                        <a
                          href={gift.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B4533C] transition-colors hover:text-[#9A432F]"
                        >
                          <span>Відкрити посилання</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <span className="text-xs text-[#9C9286]">
                          Без посилання
                        </span>
                      )}

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingGift(gift);
                            setModalOpen(true);
                          }}
                          aria-label={`Редагувати ${gift.title}`}
                          className="rounded-full p-2 text-[#6B6257] transition-colors hover:bg-[#F2ECE3] hover:text-[#1C1917]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === gift.id}
                          onClick={() => handleDelete(gift.id)}
                          aria-label={`Видалити ${gift.title}`}
                          className="rounded-full p-2 text-[#6B6257] transition-colors hover:bg-[#FDF2EF] hover:text-[#B4533C] disabled:opacity-50"
                        >
                          {deletingId === gift.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>

      <GiftFormModal
        key={`${editingGift?.id ?? "new"}-${modalOpen}`}
        isOpen={modalOpen}
        editToken={editToken}
        initialGift={editingGift}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}

export default function OwnerWishlistPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex flex-col">
          <WishlistHeader roleLabel="Режим власниці" />
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#B4533C]" />
          </div>
        </div>
      }
    >
      <OwnerWishlistContent />
    </Suspense>
  );
}
