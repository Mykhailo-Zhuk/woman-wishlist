"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, KeyRound, Loader2, LogOut, User } from "lucide-react";
import { AuthForm, type AuthUserDTO } from "@/components/AuthForm";
import { WishlistHeader } from "@/components/WishlistHeader";

export default function SettingsPage() {
  const [user, setUser] = useState<AuthUserDTO | null>(null);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSaved, setProfileSaved] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me")
      .then(async (res) => {
        if (!active || !res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (data.user) {
          setUser(data.user);
          setName(data.user.name ?? "");
          setEmail(data.user.email ?? "");
          setPhone(data.user.phone ?? "");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileError(null);
    setProfileSaved(false);
    setSavingProfile(true);

    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim() || null,
          phone: phone.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const detail = data.details?.[0]?.message;
        setProfileError(detail ?? data.error ?? "Не вдалося оновити профіль");
        return;
      }

      setUser(data.user);
      setName(data.user.name ?? "");
      setEmail(data.user.email ?? "");
      setPhone(data.user.phone ?? "");
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch {
      setProfileError("Помилка мережі. Спробуйте ще раз.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSaved(false);

    if (newPassword !== confirmPassword) {
      setPasswordError("Новий пароль і підтвердження не збігаються");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const detail = data.details?.[0]?.message;
        setPasswordError(detail ?? data.error ?? "Не вдалося змінити пароль");
        return;
      }

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordSaved(true);
      setTimeout(() => setPasswordSaved(false), 3000);
    } catch {
      setPasswordError("Помилка мережі. Спробуйте ще раз.");
    } finally {
      setSavingPassword(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
  }

  return (
    <div className="min-h-screen flex flex-col">
      <WishlistHeader
        roleLabel="Налаштування акаунту"
        rightSlot={
          user ? (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CEC0] bg-white px-3 py-1.5 text-xs font-medium text-[#6B6257] transition-colors hover:border-[#1C1917] hover:text-[#1C1917] sm:px-4 sm:py-2 sm:text-sm"
            >
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Вийти</span>
            </button>
          ) : null
        }
      />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-8 sm:py-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-[#6B6257] transition-colors hover:text-[#1C1917]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Назад до моїх вішлістів</span>
        </Link>

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-[#B4533C]" />
          </div>
        ) : !user ? (
          <div className="mt-6 rounded-3xl border border-[#E2D9CC] bg-white p-5 shadow-sm sm:p-8">
            <h1 className="font-serif text-2xl font-semibold text-[#1C1917] sm:text-3xl">
              Увійдіть у свій акаунт
            </h1>
            <p className="mt-1.5 text-sm text-[#6B6257]">
              Щоб змінити пошту, телефон або пароль, спершу авторизуйтесь.
            </p>
            <div className="mt-6">
              <AuthForm
                onAuthenticated={(nextUser) => {
                  setUser(nextUser);
                  setName(nextUser.name ?? "");
                  setEmail(nextUser.email ?? "");
                  setPhone(nextUser.phone ?? "");
                }}
              />
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-8">
            <div>
              <h1 className="font-serif text-3xl font-semibold text-[#1C1917] sm:text-4xl">
                Налаштування акаунту
              </h1>
              <p className="mt-1.5 text-sm text-[#6B6257]">
                Керуйте контактними даними для входу та паролем.
              </p>
            </div>

            {/* Profile & Contacts */}
            <section className="rounded-3xl border border-[#E2D9CC] bg-white p-5 shadow-sm sm:p-8">
              <div className="flex items-center gap-2.5 border-b border-[#EFE8DD] pb-4">
                <User className="h-5 w-5 text-[#B4533C]" />
                <h2 className="font-serif text-xl font-semibold text-[#1C1917] sm:text-2xl">
                  Профіль та контакти
                </h2>
              </div>

              <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="settings-name"
                    className="block text-xs font-medium text-[#1C1917]"
                  >
                    Ваше ім&apos;я *
                  </label>
                  <input
                    id="settings-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="settings-email"
                    className="block text-xs font-medium text-[#1C1917]"
                  >
                    Електронна пошта
                  </label>
                  <input
                    id="settings-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="olena@example.com"
                    className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="settings-phone"
                    className="block text-xs font-medium text-[#1C1917]"
                  >
                    Номер телефону
                  </label>
                  <input
                    id="settings-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+380671234567"
                    className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#6B6257]">
                    Має бути вказана хоча б пошта або номер телефону.
                  </p>
                </div>

                {profileError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#E5B8AF] bg-[#FDF2EF] px-4 py-2.5 text-xs text-[#9A3B26]"
                  >
                    {profileError}
                  </div>
                ) : null}

                {profileSaved ? (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-[#C5D5C9] bg-[#EEF5F0] px-4 py-2.5 text-xs text-[#3F624D]">
                    <Check className="h-4 w-4" />
                    <span>Контактні дані оновлено</span>
                  </div>
                ) : null}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#1C1917] px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#332E2A] active:scale-[0.985] disabled:opacity-60"
                  >
                    {savingProfile ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    <span>Зберегти зміни</span>
                  </button>
                </div>
              </form>
            </section>

            {/* Change Password */}
            <section className="rounded-3xl border border-[#E2D9CC] bg-white p-5 shadow-sm sm:p-8">
              <div className="flex items-center gap-2.5 border-b border-[#EFE8DD] pb-4">
                <KeyRound className="h-5 w-5 text-[#B4533C]" />
                <h2 className="font-serif text-xl font-semibold text-[#1C1917] sm:text-2xl">
                  Зміна паролю
                </h2>
              </div>

              <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="current-password"
                    className="block text-xs font-medium text-[#1C1917]"
                  >
                    Поточний пароль *
                  </label>
                  <input
                    id="current-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="new-password"
                    className="block text-xs font-medium text-[#1C1917]"
                  >
                    Новий пароль *
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Щонайменше 6 символів"
                    className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="confirm-password"
                    className="block text-xs font-medium text-[#1C1917]"
                  >
                    Підтвердження нового паролю *
                  </label>
                  <input
                    id="confirm-password"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-[#FAF7F2]/60 px-4 py-2.5 text-sm text-[#1C1917] focus:border-[#B4533C] focus:bg-white focus:outline-none"
                  />
                </div>

                {passwordError ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#E5B8AF] bg-[#FDF2EF] px-4 py-2.5 text-xs text-[#9A3B26]"
                  >
                    {passwordError}
                  </div>
                ) : null}

                {passwordSaved ? (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-[#C5D5C9] bg-[#EEF5F0] px-4 py-2.5 text-xs text-[#3F624D]">
                    <Check className="h-4 w-4" />
                    <span>Пароль успішно змінено</span>
                  </div>
                ) : null}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingPassword}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#B4533C] px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#9A432F] active:scale-[0.985] disabled:opacity-60"
                  >
                    {savingPassword ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : null}
                    <span>Змінити пароль</span>
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
