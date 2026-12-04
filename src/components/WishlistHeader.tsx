"use client";

import Link from "next/link";
import { Gift } from "lucide-react";

interface WishlistHeaderProps {
  roleLabel?: string;
  rightSlot?: React.ReactNode;
}

export function WishlistHeader({ roleLabel, rightSlot }: WishlistHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E7E0D6] bg-[#FAF7F2]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-3 sm:gap-4 sm:px-8 sm:py-3.5">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="inline-flex min-w-0 items-center gap-2 text-[#1C1917] transition-opacity hover:opacity-80 sm:gap-2.5"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D8CEC0] bg-[#F2ECE3] text-[#B4533C] sm:h-8 sm:w-8">
              <Gift className="h-3.5 w-3.5 stroke-[1.75] sm:h-4 sm:w-4" />
            </span>
            <span className="hidden truncate font-serif text-lg font-semibold tracking-tight sm:inline sm:text-2xl">
              Бажання
            </span>
          </Link>
          {roleLabel ? (
            <span className="hidden sm:inline-flex items-center rounded-full border border-[#E2D9CC] bg-[#F2ECE3] px-3 py-0.5 text-xs font-medium text-[#6B6257]">
              {roleLabel}
            </span>
          ) : null}
        </div>
        {rightSlot ? (
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {rightSlot}
          </div>
        ) : null}
      </div>
    </header>
  );
}
