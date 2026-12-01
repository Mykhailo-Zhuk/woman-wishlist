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
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-[#1C1917] transition-opacity hover:opacity-80"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D8CEC0] bg-[#F2ECE3] text-[#B4533C]">
              <Gift className="h-4 w-4 stroke-[1.75]" />
            </span>
            <span className="font-serif text-2xl font-semibold tracking-tight">
              Бажання
            </span>
          </Link>
          {roleLabel ? (
            <span className="hidden sm:inline-flex items-center rounded-full border border-[#E2D9CC] bg-[#F2ECE3] px-3 py-0.5 text-xs font-medium text-[#6B6257]">
              {roleLabel}
            </span>
          ) : null}
        </div>
        {rightSlot ? <div className="flex items-center gap-2.5">{rightSlot}</div> : null}
      </div>
    </header>
  );
}
