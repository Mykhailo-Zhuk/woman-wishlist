"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import {
  AuthForm,
  type AuthUserDTO,
  type UserWishlistSummaryDTO,
} from "./AuthForm";

export type { AuthUserDTO, UserWishlistSummaryDTO };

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
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md rounded-3xl border border-[#E2D9CC] bg-[#FAF7F2] p-5 shadow-xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#E7E0D6] pb-4">
          <div>
            <h2
              id="auth-modal-title"
              className="font-serif text-2xl font-semibold text-[#1C1917]"
            >
              Особистий кабінет
            </h2>
            <p className="mt-1 text-xs text-[#6B6257]">
              Увійдіть або створіть акаунт за поштою чи телефоном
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

        <div className="mt-5">
          <AuthForm
            initialMode={initialMode}
            onAuthenticated={(user, wishlists) => {
              onAuthenticated(user, wishlists);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
}
