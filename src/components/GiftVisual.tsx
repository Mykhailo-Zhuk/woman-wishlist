"use client";

import { useState } from "react";
import {
  Gem,
  Home,
  Laptop,
  Package,
  Shirt,
  Sparkles,
  Ticket,
} from "lucide-react";
import type { GiftCategory, GiftKind } from "@/db/schema";

interface GiftVisualProps {
  imageUrl: string | null;
  title: string;
  category: GiftCategory;
  kind: GiftKind;
  isGifted?: boolean;
}

const CATEGORY_ACCENT: Record<GiftCategory, string> = {
  Краса: "bg-[#F5EBE4] text-[#8E4B3B]",
  Прикраси: "bg-[#F4EFE4] text-[#846838]",
  Одяг: "bg-[#EEEAE4] text-[#5C5349]",
  Враження: "bg-[#E8EFEA] text-[#3F624D]",
  Дім: "bg-[#EFECE6] text-[#6B5B4B]",
  Техніка: "bg-[#EAECEE] text-[#495461]",
  Інше: "bg-[#F2ECE3] text-[#6B6257]",
};

function CategoryIcon({ category }: { category: GiftCategory }) {
  const cls = "w-7 h-7 stroke-[1.4]";
  switch (category) {
    case "Краса":
      return <Sparkles className={cls} />;
    case "Прикраси":
      return <Gem className={cls} />;
    case "Одяг":
      return <Shirt className={cls} />;
    case "Враження":
      return <Ticket className={cls} />;
    case "Дім":
      return <Home className={cls} />;
    case "Техніка":
      return <Laptop className={cls} />;
    default:
      return <Package className={cls} />;
  }
}

export function GiftVisual({
  imageUrl,
  title,
  category,
  kind,
  isGifted = false,
}: GiftVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F2ECE3]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={title}
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
            isGifted ? "grayscale-[35%] opacity-85" : ""
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[4/3] w-full overflow-hidden flex flex-col items-center justify-center gap-2.5 p-6 transition-colors ${
        CATEGORY_ACCENT[category]
      } ${isGifted ? "opacity-75" : ""}`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-current/20 bg-white/45 backdrop-blur-xs">
        <CategoryIcon category={category} />
      </div>
      <span className="text-xs font-medium uppercase tracking-[0.16em] opacity-80">
        {kind === "service" ? "Послуга · " : ""}
        {category}
      </span>
    </div>
  );
}
