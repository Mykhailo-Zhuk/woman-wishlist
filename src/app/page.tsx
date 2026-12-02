"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  Gift,
  Heart,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Plus,
  Sparkles,
  User,
} from "lucide-react";
import {
  AuthModal,
  type AuthUserDTO,
  type UserWishlistSummaryDTO,
} from "@/components/AuthModal";
import { WishlistHeader } from "@/components/WishlistHeader";

interface CreatedWishlist {
  id: string;
  title: string;
  ownerName: string;
  editToken: string;
  shareToken: string;
}

export default function HomePage() {
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [userWishlists, setUserWishlists] = useState<UserWishlistSummaryDTO[]>(
    []
  );
  const [authLoaded, setAuthLoaded] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "register">(
    "login"
  );
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [title, setTitle] = useState("Мій вішліст подарунків");
  const [ownerName, setOwnerName] = useState("");
  const [partnerName, setPartnerName] = useState("");
  const [occasionNote, setOccasionNote] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedWishlist | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoTokens, setDemoTokens] = useState<{
    editToken: string;
    shareToken: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = await res.json();
        if (!active) return;
        setUser(data.user ?? null);
        setUserWishlists(data.wishlists ?? []);
        if (data.user?.name) {
          setOwnerName(data.user.name);
        }
      })
      .finally(() => {
        if (active) setAuthLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!ownerName.trim() || !title.trim()) {
      setError("Вкажіть назву вішліста та ваше ім'я");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/wishlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          ownerName: ownerName.trim(),
          partnerName: partnerName.trim() || null,
          occasionNote: occasionNote.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.details?.[0]?.message;
        setError(msg ?? data.error ?? "Не вдалося створити вішліст");
        return;
      }

      const wl: CreatedWishlist = data.wishlist;
      setCreated(wl);
      if (user) {
        setUserWishlists((prev) => [
          {
            ...wl,
            partnerName: partnerName.trim() || null,
            occasionNote: occasionNote.trim() || null,
            createdAt: Date.now(),
            totalGifts: 0,
            giftedCount: 0,
          },
          ...prev,
        ]);
        setShowCreateForm(false);
      }
    } catch {
      setError("Помилка мережі. Спробуйте ще раз.");
    } finally {
      setCreating(false);
    }
  }

  async function handleOpenDemo() {
    setDemoLoading(true);
    try {
      const res = await fetch("/api/wishlists/demo");
      const data = await res.json();
      if (res.ok) {
        setDemoTokens({
          editToken: data.editToken,
          shareToken: data.shareToken,
        });
      }
    } finally {
      setDemoLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setUserWishlists([]);
    setCreated(null);
    setShowCreateForm(false);
  }

  async function copyLink(path: string, key: string) {
    const fullUrl = `${window.location.origin}${path}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  function handleAuthenticated(
    nextUser: AuthUserDTO,
    wishlists: UserWishlistSummaryDTO[]
  ) {
    setUser(nextUser);
    setUserWishlists(wishlists);
    setOwnerName(nextUser.name);
    setCreated(null);
    setShowCreateForm(false);
  }

  const showSavedListsView =
    Boolean(user) && userWishlists.length > 0 && !showCreateForm && !created;

  return (
    <div className="min-h-screen flex flex-col">
      <WishlistHeader
        rightSlot={
          <>
            <button
              type="button"
              onClick={handleOpenDemo}
              disabled={demoLoading}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CEC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] transition-all hover:border-[#B4533C] hover:text-[#B4533C] active:scale-[0.985] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            >
              {demoLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin sm:h-4 sm:w-4" />
              ) : (
                <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              )}
              <span className="hidden sm:inline">Демо-вішліст</span>
              <span className="sm:hidden">Демо</span>
            </button>

            {authLoaded ? (
              user ? (
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#E2D9CC] bg-[#F2ECE3] px-3.5 py-2 text-xs font-medium text-[#1C1917]">
                    <User className="h-3.5 w-3.5 text-[#B4533C]" />
                    <span>{user.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CEC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#6B6257] transition-colors hover:border-[#1C1917] hover:text-[#1C1917] sm:px-4 sm:py-2 sm:text-sm"
                  >
                    <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>Вийти</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setAuthModalMode("login");
                    setAuthModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-3 py-1.5 text-xs font-medium text-white transition-all hover:bg-[#332E2A] active:scale-[0.985] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                >
                  <LogIn className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  <span>Увійти</span>
                </button>
              )
            ) : null}
          </>
        }
      />

      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-20">
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Left Editorial Intro */}
            <div className="min-w-0 lg:col-span-6 animate-enter">
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#E2D9CC] bg-[#F2ECE3] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.06em] text-[#8E4B3B] sm:px-3.5 sm:text-xs sm:tracking-[0.14em]">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>Особистий простір бажань</span>
              </div>

              <h1 className="mt-5 break-words font-serif text-[1.65rem] font-semibold leading-[1.15] tracking-tight text-[#1C1917] sm:mt-6 sm:text-5xl lg:text-[3.2rem]">
                Подарунки, про які не потрібно здогадуватися.
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-[#6B6257] sm:text-lg">
                Збирайте в одному місці речі, прикраси, косметику та послуги, які
                дійсно хочеться отримати. Надішліть йому одне посилання — він
                зможе потайки обрати подарунок і відмітити, коли його подарує.
              </p>

              {demoTokens ? (
                <div className="mt-8 rounded-2xl border border-[#D8CEC0] bg-white p-5 shadow-xs">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#8E4B3B]">
                    Демо-вішліст Олени готовий
                  </p>
                  <p className="mt-1 text-sm text-[#6B6257]">
                    Порівняйте два режими: як список бачить вона і як його бачить
                    він.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link
                      href={`/w/${demoTokens.editToken}`}
                      className="inline-flex items-center gap-2 rounded-full bg-[#1C1917] px-5 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#332E2A] active:scale-[0.985]"
                    >
                      <span>Відкрити її список</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href={`/s/${demoTokens.shareToken}`}
                      className="inline-flex items-center gap-2 rounded-full border border-[#D8CEC0] bg-[#FAF7F2] px-5 py-2.5 text-sm font-medium text-[#1C1917] transition-all hover:border-[#B4533C] hover:text-[#B4533C] active:scale-[0.985]"
                    >
                      <span>Відкрити вигляд для нього</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              ) : null}

              <div className="mt-10 grid grid-cols-1 gap-5 border-t border-[#E7E0D6] pt-8 sm:grid-cols-3">
                <div>
                  <span className="font-serif text-2xl font-semibold text-[#B4533C]">
                    01
                  </span>
                  <h3 className="mt-1.5 text-sm font-semibold text-[#1C1917]">
                    Вона складає список
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B6257]">
                    Додає товари або послуги з посиланням, фото, ціною та
                    нотаткою про розмір чи відтінок.
                  </p>
                </div>
                <div>
                  <span className="font-serif text-2xl font-semibold text-[#B4533C]">
                    02
                  </span>
                  <h3 className="mt-1.5 text-sm font-semibold text-[#1C1917]">
                    Сюрприз збережено
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B6257]">
                    Коли він позначає «Куплю / В процесі», вона цього не бачить —
                    інтрига залишається до самого вручення.
                  </p>
                </div>
                <div>
                  <span className="font-serif text-2xl font-semibold text-[#B4533C]">
                    03
                  </span>
                  <h3 className="mt-1.5 text-sm font-semibold text-[#1C1917]">
                    Відмітка «Подаровано»
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#6B6257]">
                    Після вручення він відмічає подарунок як виконаний, і товар
                    переходить у спільну історію.
                  </p>
                </div>
              </div>
            </div>

            {/* Right Card: Saved Lists (if logged in) OR Create / Show Links */}
            <div className="min-w-0 lg:col-span-6">
              <div className="rounded-3xl border border-[#E2D9CC] bg-white p-4 shadow-sm sm:p-9">
                {showSavedListsView ? (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFE8DD] pb-5">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8E4B3B]">
                          {user?.email}
                        </p>
                        <h2 className="mt-1 font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
                          Ваші вішлісти
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowCreateForm(true)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#B4533C] px-4 py-2 text-xs font-medium text-white transition-all hover:bg-[#9A432F] active:scale-[0.985]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Новий список</span>
                      </button>
                    </div>

                    <div className="space-y-3">
                      {userWishlists.map((wl) => (
                        <div
                          key={wl.id}
                          className="rounded-2xl border border-[#E2D9CC] bg-[#FAF7F2] p-4 transition-colors hover:border-[#CFC3B2]"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                                {wl.title}
                              </h3>
                              <p className="mt-0.5 text-xs text-[#6B6257]">
                                Бажань: {wl.totalGifts} · Подаровано:{" "}
                                {wl.giftedCount}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            <Link
                              href={`/w/${wl.editToken}`}
                              className="inline-flex items-center gap-1.5 rounded-full bg-[#1C1917] px-4 py-2 text-xs font-medium text-white transition-all hover:bg-[#332E2A]"
                            >
                              <span>Відкрити мій список</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                            <button
                              type="button"
                              onClick={() =>
                                copyLink(`/s/${wl.shareToken}`, wl.id)
                              }
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CEC0] bg-white px-4 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#B4533C] hover:text-[#B4533C]"
                            >
                              {copiedKey === wl.id ? (
                                <Check className="h-3.5 w-3.5 text-[#3F624D]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              <span>
                                {copiedKey === wl.id
                                  ? "Скопійовано"
                                  : "Посилання для нього"}
                              </span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : !created ? (
                  <>
                    <div className="border-b border-[#EFE8DD] pb-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
                          Створити мій вішліст
                        </h2>
                        {user && userWishlists.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => setShowCreateForm(false)}
                            className="text-xs font-medium text-[#B4533C] hover:underline"
                          >
                            Назад до моїх списків
                          </button>
                        ) : null}
                      </div>
                      <p className="mt-1.5 text-sm text-[#6B6257]">
                        {user
                          ? `Список буде автоматично збережено для ${user.email}.`
                          : "Увійдіть за поштою, щоб списки завжди підтягувалися автоматично, або створіть швидкий список нижче."}
                      </p>

                      {!user && authLoaded ? (
                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setAuthModalMode("login");
                              setAuthModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CEC0] bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#B4533C] hover:text-[#B4533C]"
                          >
                            <LogIn className="h-3.5 w-3.5" />
                            <span>Вже є пошта — Увійти</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAuthModalMode("register");
                              setAuthModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CEC0] bg-white px-4 py-2 text-xs font-medium text-[#6B6257] transition-colors hover:border-[#1C1917] hover:text-[#1C1917]"
                          >
                            <span>Зареєструватися</span>
                          </button>
                        </div>
                      ) : null}
                    </div>

                    <form onSubmit={handleCreate} className="mt-6 space-y-4">
                      <div>
                        <label
                          htmlFor="wl-title"
                          className="block text-sm font-medium text-[#1C1917]"
                        >
                          Назва вішліста *
                        </label>
                        <input
                          id="wl-title"
                          type="text"
                          required
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="Наприклад: Мої бажання на осінь та день народження"
                          className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="wl-owner"
                            className="block text-sm font-medium text-[#1C1917]"
                          >
                            Ваше ім&apos;я *
                          </label>
                          <input
                            id="wl-owner"
                            type="text"
                            required
                            value={ownerName}
                            onChange={(e) => setOwnerName(e.target.value)}
                            placeholder="Олена"
                            className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="wl-partner"
                            className="block text-sm font-medium text-[#1C1917]"
                          >
                            Ім&apos;я чоловіка (необов&apos;язково)
                          </label>
                          <input
                            id="wl-partner"
                            type="text"
                            value={partnerName}
                            onChange={(e) => setPartnerName(e.target.value)}
                            placeholder="Максим"
                            className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="wl-note"
                          className="block text-sm font-medium text-[#1C1917]"
                        >
                          Коротка примітка (необов&apos;язково)
                        </label>
                        <textarea
                          id="wl-note"
                          rows={2}
                          value={occasionNote}
                          onChange={(e) => setOccasionNote(e.target.value)}
                          placeholder="Речі та враження, які зроблять мене щасливою"
                          className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                        />
                      </div>

                      {error ? (
                        <div
                          role="alert"
                          className="rounded-xl border border-[#E5B8AF] bg-[#FDF2EF] px-4 py-2.5 text-sm text-[#9A3B26]"
                        >
                          {error}
                        </div>
                      ) : null}

                      <button
                        type="submit"
                        disabled={creating}
                        className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#B4533C] px-6 py-3 text-sm font-medium text-white transition-all hover:bg-[#9A432F] active:scale-[0.985] disabled:opacity-60"
                      >
                        {creating ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Heart className="h-4 w-4" />
                        )}
                        <span>Створити вішліст</span>
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 border-b border-[#EFE8DD] pb-5">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EEF5F0] text-[#3F624D]">
                        <Check className="h-5 w-5" />
                      </span>
                      <div>
                        <h2 className="font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
                          Вішліст створено
                        </h2>
                        <p className="text-sm text-[#6B6257]">
                          Збережіть своє посилання для редагування та надішліть
                          гостьове чоловікові
                        </p>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#E2D9CC] bg-[#FAF7F2] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#8E4B3B]">
                        <Lock className="h-3.5 w-3.5" />
                        <span>Ваше секретне посилання (редагування)</span>
                      </div>
                      <p className="mt-1.5 break-all font-mono text-xs text-[#6B6257]">
                        /w/{created.editToken}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Link
                          href={`/w/${created.editToken}`}
                          className="inline-flex items-center gap-2 rounded-full bg-[#1C1917] px-4 py-2 text-xs font-medium text-white transition-all hover:bg-[#332E2A]"
                        >
                          <span>Перейти до мого списку</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            copyLink(`/w/${created.editToken}`, "edit")
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CEC0] bg-white px-4 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F2ECE3]"
                        >
                          {copiedKey === "edit" ? (
                            <Check className="h-3.5 w-3.5 text-[#3F624D]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {copiedKey === "edit" ? "Скопійовано" : "Копіювати"}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#E2D9CC] bg-[#FAF7F2] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#3F624D]">
                        <Gift className="h-3.5 w-3.5" />
                        <span>Посилання для чоловіка (перегляд і відмітка)</span>
                      </div>
                      <p className="mt-1.5 break-all font-mono text-xs text-[#6B6257]">
                        /s/{created.shareToken}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            copyLink(`/s/${created.shareToken}`, "share")
                          }
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#B4533C] px-4 py-2 text-xs font-medium text-white transition-all hover:bg-[#9A432F]"
                        >
                          {copiedKey === "share" ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {copiedKey === "share"
                              ? "Скопійовано для нього"
                              : "Скопіювати посилання для нього"}
                          </span>
                        </button>
                        <Link
                          href={`/s/${created.shareToken}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CEC0] bg-white px-4 py-2 text-xs font-medium text-[#1C1917] transition-colors hover:bg-[#F2ECE3]"
                        >
                          <span>Переглянути як він</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <AuthModal
        key={`${authModalMode}-${authModalOpen}`}
        isOpen={authModalOpen}
        initialMode={authModalMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
