"use client";

import { useEffect, useState } from "react";
import { Loader2, LogIn, UserPlus, X } from "lucide-react";

export interface AuthUserDTO {
  id: string;
  email: string;
  name: string;
  createdAt: number;
}

export interface UserWishlistSummaryDTO {
  id: string;
  title: string;
  ownerName: string;
  partnerName: string | null;
  occasionNote: string | null;
  editToken: string;
  shareToken: string;
  createdAt: number;
  totalGifts: number;
  giftedCount: number;
}

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: "login" | "register";
  onClose: () => void;
  onAuthenticated: (
    user: AuthUserDTO,
    wishlists: UserWishlistSummaryDTO[]
  ) => void;
}

export function AuthModal({
  isOpen,
  initialMode = "login",
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { email: email.trim(), name: name.trim(), password }
          : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        const detail = data.details?.[0]?.message;
        setError(detail ?? data.error ?? "Не вдалося виконати вхід");
        return;
      }

      onAuthenticated(data.user, data.wishlists ?? []);
      onClose();
    } catch {
      setError("Помилка мережі. Спробуйте ще раз.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#E2D9CC] bg-[#FAF7F2] p-6 shadow-xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#E7E0D6] pb-4">
          <div>
            <h2
              id="auth-modal-title"
              className="font-serif text-2xl font-semibold text-[#1C1917]"
            >
              {mode === "login" ? "Вхід у кабінет" : "Реєстрація"}
            </h2>
            <p className="mt-1 text-xs text-[#6B6257]">
              {mode === "login"
                ? "Увійдіть за поштою, щоб ваші вішлісти підтягнулися автоматично"
                : "Створіть профіль, щоб ваші списки завжди зберігалися за вами"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити вікно"
            className="rounded-full p-2 text-[#6B6257] transition-colors hover:bg-[#EFE8DD] hover:text-[#1C1917]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-full border border-[#E2D9CC] bg-[#F2ECE3] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`rounded-full py-2 text-xs font-medium transition-all ${
              mode === "login"
                ? "bg-white text-[#1C1917] shadow-xs"
                : "text-[#6B6257] hover:text-[#1C1917]"
            }`}
          >
            Увійти
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`rounded-full py-2 text-xs font-medium transition-all ${
              mode === "register"
                ? "bg-white text-[#1C1917] shadow-xs"
                : "text-[#6B6257] hover:text-[#1C1917]"
            }`}
          >
            Реєстрація
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === "register" ? (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-medium text-[#1C1917]"
              >
                Ваше ім&apos;я *
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Олена"
                className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-white px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:outline-none"
              />
            </div>
          ) : null}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-[#1C1917]"
            >
              Електронна пошта *
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="olena@example.com"
              className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-white px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-[#1C1917]"
            >
              Пароль *
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={
                mode === "register" ? "new-password" : "current-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Щонайменше 6 символів"
              className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-white px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:outline-none"
            />
          </div>

          {error ? (
            <div
              role="alert"
              className="rounded-xl border border-[#E5B8AF] bg-[#FDF2EF] px-4 py-2.5 text-xs text-[#9A3B26]"
            >
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#B4533C] px-6 py-3 text-sm font-medium text-white transition-all hover:bg-[#9A432F] active:scale-[0.985] disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === "login" ? (
              <LogIn className="h-4 w-4" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            <span>{mode === "login" ? "Увійти" : "Створити профіль"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
