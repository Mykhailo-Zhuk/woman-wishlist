"use client";

import { GIFT_CATEGORIES, type GiftCategory, type GiftKind } from "@/db/schema";

export type KindFilter = "all" | GiftKind;
export type CategoryFilter = "all" | GiftCategory;

interface GiftFiltersProps {
  kindFilter: KindFilter;
  onKindChange: (kind: KindFilter) => void;
  categoryFilter: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
}

export function GiftFilters({
  kindFilter,
  onKindChange,
  categoryFilter,
  onCategoryChange,
}: GiftFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="inline-flex max-w-full flex-wrap items-center rounded-2xl border border-[#E2D9CC] bg-[#F2ECE3] p-1 sm:w-fit sm:rounded-full">
        {(
          [
            { value: "all", label: "Усі" },
            { value: "product", label: "Товари" },
            { value: "service", label: "Послуги" },
          ] as const
        ).map((item) => {
          const active = kindFilter === item.value;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => onKindChange(item.value)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all sm:px-4 sm:text-sm ${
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

      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => onCategoryChange("all")}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
            categoryFilter === "all"
              ? "border-[#1C1917] bg-[#1C1917] text-[#FAF7F2]"
              : "border-[#E2D9CC] bg-white/70 text-[#6B6257] hover:border-[#C5B9A8] hover:text-[#1C1917]"
          }`}
        >
          Усі категорії
        </button>
        {GIFT_CATEGORIES.map((category) => {
          const active = categoryFilter === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onCategoryChange(category)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? "border-[#B4533C] bg-[#B4533C] text-white"
                  : "border-[#E2D9CC] bg-white/70 text-[#6B6257] hover:border-[#C5B9A8] hover:text-[#1C1917]"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>
    </div>
  );
}
