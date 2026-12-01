"use client";

import { useEffect, useState } from "react";
import { Heart, Loader2, Upload, X } from "lucide-react";
import {
  CURRENCIES,
  GIFT_CATEGORIES,
  type Currency,
  type GiftCategory,
  type GiftKind,
  type GiftPriority,
} from "@/db/schema";
import type { GiftDTO } from "./types";

interface GiftFormModalProps {
  isOpen: boolean;
  editToken: string;
  initialGift?: GiftDTO | null;
  onClose: () => void;
  onSaved: (gift: GiftDTO, isEdit: boolean) => void;
}

export function GiftFormModal({
  isOpen,
  editToken,
  initialGift,
  onClose,
  onSaved,
}: GiftFormModalProps) {
  const isEdit = Boolean(initialGift);

  const [title, setTitle] = useState(initialGift?.title ?? "");
  const [kind, setKind] = useState<GiftKind>(initialGift?.kind ?? "product");
  const [category, setCategory] = useState<GiftCategory>(
    initialGift?.category ?? "Краса"
  );
  const [price, setPrice] = useState(
    initialGift?.price !== null && initialGift?.price !== undefined
      ? String(initialGift.price)
      : ""
  );
  const [currency, setCurrency] = useState<Currency>(
    initialGift?.currency ?? "UAH"
  );
  const [url, setUrl] = useState(initialGift?.url ?? "");
  const [imageUrl, setImageUrl] = useState(initialGift?.imageUrl ?? "");
  const [priority, setPriority] = useState<GiftPriority>(
    initialGift?.priority ?? "normal"
  );
  const [note, setNote] = useState(initialGift?.note ?? "");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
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

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Не вдалося завантажити фото");
        return;
      }
      setImageUrl(data.url);
    } catch {
      setError("Помилка мережі під час завантаження фото");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Вкажіть назву подарунка або послуги");
      return;
    }

    setSaving(true);
    try {
      const endpoint = isEdit
        ? `/api/w/${editToken}/gifts/${initialGift!.id}`
        : `/api/w/${editToken}/gifts`;
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          kind,
          category,
          price: price.trim() ? Number(price) : null,
          currency,
          url: url.trim() || null,
          imageUrl: imageUrl.trim() || null,
          priority,
          note: note.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const detailMsg = data.details?.[0]?.message;
        setError(detailMsg ?? data.error ?? "Не вдалося зберегти подарунок");
        return;
      }

      onSaved(data.gift, isEdit);
      onClose();
    } catch {
      setError("Помилка мережі. Спробуйте ще раз.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gift-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E2D9CC] bg-[#FAF7F2] p-6 shadow-xl sm:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-[#E7E0D6] pb-4">
          <div>
            <h2
              id="gift-modal-title"
              className="font-serif text-3xl font-semibold text-[#1C1917]"
            >
              {isEdit ? "Редагувати бажання" : "Нове бажання"}
            </h2>
            <p className="mt-1 text-sm text-[#6B6257]">
              Додайте деталі, щоб подарунок був саме таким, як ви мрієте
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

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="gift-title"
              className="block text-sm font-medium text-[#1C1917]"
            >
              Назва подарунка або послуги *
            </label>
            <input
              id="gift-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Наприклад: Парфуми Byredo Blanche або СПА-день"
              className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-white px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-sm font-medium text-[#1C1917]">
                Тип
              </span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(
                  [
                    { value: "product", label: "Товар" },
                    { value: "service", label: "Послуга" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setKind(item.value)}
                    className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                      kind === item.value
                        ? "border-[#1C1917] bg-[#1C1917] text-white"
                        : "border-[#D8CEC0] bg-white text-[#6B6257] hover:text-[#1C1917]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="gift-category"
                className="block text-sm font-medium text-[#1C1917]"
              >
                Категорія
              </label>
              <select
                id="gift-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as GiftCategory)}
                className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#B4533C] focus:outline-none"
              >
                {GIFT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="gift-price"
                className="block text-sm font-medium text-[#1C1917]"
              >
                Орієнтовна ціна
              </label>
              <input
                id="gift-price"
                type="number"
                min={0}
                step={1}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Наприклад: 4500"
                className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-white px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="gift-currency"
                className="block text-sm font-medium text-[#1C1917]"
              >
                Валюта
              </label>
              <select
                id="gift-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#B4533C] focus:outline-none"
              >
                {CURRENCIES.map((cur) => (
                  <option key={cur} value={cur}>
                    {cur}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="gift-url"
              className="block text-sm font-medium text-[#1C1917]"
            >
              Посилання на магазин або салон
            </label>
            <input
              id="gift-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-white px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="gift-image-url"
              className="block text-sm font-medium text-[#1C1917]"
            >
              Фото (посилання або завантаження)
            </label>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input
                id="gift-image-url"
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://... або завантажте файл"
                className="flex-1 rounded-xl border border-[#D8CEC0] bg-white px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:outline-none"
              />
              <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#D8CEC0] bg-[#F2ECE3] px-4 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#E7DFD3]">
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                <span>{uploading ? "Завантаження..." : "Завантажити"}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <span className="block text-sm font-medium text-[#1C1917]">
              Пріоритет
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPriority("normal")}
                className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                  priority === "normal"
                    ? "border-[#1C1917] bg-[#1C1917] text-white"
                    : "border-[#D8CEC0] bg-white text-[#6B6257] hover:text-[#1C1917]"
                }`}
              >
                Звичайний
              </button>
              <button
                type="button"
                onClick={() => setPriority("high")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${
                  priority === "high"
                    ? "border-[#B4533C] bg-[#B4533C] text-white"
                    : "border-[#D8CEC0] bg-white text-[#6B6257] hover:text-[#1C1917]"
                }`}
              >
                <Heart className="h-4 w-4" />
                <span>Дуже хочу</span>
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="gift-note"
              className="block text-sm font-medium text-[#1C1917]"
            >
              Нотатка (розмір, відтінок, важливі деталі)
            </label>
            <textarea
              id="gift-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Наприклад: Розмір S, колір молочний або теплий беж..."
              className="mt-1.5 w-full rounded-xl border border-[#D8CEC0] bg-white px-4 py-2.5 text-sm text-[#1C1917] placeholder:text-[#9C9286] focus:border-[#B4533C] focus:outline-none"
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

          <div className="flex flex-col-reverse gap-3 border-t border-[#E7E0D6] pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-[#D8CEC0] bg-white px-5 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F2ECE3]"
            >
              Скасувати
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#B4533C] px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-[#9A432F] active:scale-[0.985] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>
                {isEdit ? "Зберегти зміни" : "Додати до вішліста"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
