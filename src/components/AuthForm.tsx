"use client";

import { useState } from "react";
import { Loader2, LogIn, UserPlus } from "lucide-react";

export interface AuthUserDTO {
  id: string;
  email: string | null;
  phone: string | null;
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

interface AuthFormProps {
  initialMode?: "login" | "register";
  onAuthenticated: (
    user: AuthUserDTO,
    wishlists: UserWishlistSummaryDTO[]
  ) => void;
}

export function AuthForm({
  initialMode = "login",
  onAuthenticated,
}: AuthFormProps) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [contactType, setContactType] = useState<"email" | "phone">("email");
  const [identifier, setIdentifier] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";

      const payload =
        mode === "register"
          ? {
              name: name.trim(),
              email: contactType === "email" ? email.trim() : null,
              phone: contactType === "phone" ? phone.trim() : null,
              password,
            }
          : {
              identifier: identifier.trim(),
              password,
            };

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
    } catch {
      setError("Помилка мережі. Спробуйте ще раз.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="grid grid-cols-2 gap-1.5 rounded-full border border-[#E2D9CC] bg-[#F2ECE3] p-1">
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
          <>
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
                className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#1C1917]">
                  {contactType === "email"
                    ? "Електронна пошта *"
                    : "Номер телефону *"}
                </span>
                <div className="inline-flex rounded-full border border-[#E2D9CC] bg-[#F2ECE3] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setContactType("email");
                      setError(null);
                    }}
                    className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                      contactType === "email"
                        ? "bg-white text-[#1C1917] shadow-2xs"
                        : "text-[#6B6257]"
                    }`}
                  >
                    Пошта
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setContactType("phone");
                      setError(null);
                    }}
                    className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                      contactType === "phone"
                        ? "bg-white text-[#1C1917] shadow-2xs"
                        : "text-[#6B6257]"
                    }`}
                  >
                    Телефон
                  </button>
                </div>
              </div>

              {contactType === "email" ? (
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="olena@example.com"
                  className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                />
              ) : (
                <input
                  id="auth-phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+380671234567"
                  className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                />
              )}
            </div>
          </>
        ) : (
          <div>
            <label
              htmlFor="auth-identifier"
              className="block text-xs font-medium text-[#1C1917]"
            >
              Електронна пошта або телефон *
            </label>
            <input
              id="auth-identifier"
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="olena@example.com або +380671234567"
              className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
            />
          </div>
        )}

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
            className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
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
          <span>{mode === "login" ? "Увійти" : "Створити акаунт"}</span>
        </button>
      </form>
    </div>
  );
}
