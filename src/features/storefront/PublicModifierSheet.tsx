"use client";

import { useEffect, useMemo, useState } from "react";
import { SafeRichHtml, X } from "@craftelist/ui/primitives";
import {
  addScale4,
  formatIdrFromScale4,
  formatScale4,
  mulScale4Int,
  parseScale4,
} from "@/lib/money";
import type { PublicProduct } from "@/lib/storefront-api";

export interface ModifierConfirmPayload {
  productId: string;
  variantId: string;
  variantName: string;
  name: string;
  imageUrl?: string | null;
  quantity: number;
  unitPrice: string;
  modifierIds: string[];
  modifierNames: string[];
  modifierDelta: string;
  notes?: string;
}

interface PublicModifierSheetProps {
  product: PublicProduct | null;
  onClose: () => void;
  onConfirm: (payload: ModifierConfirmPayload) => void;
}

export function PublicModifierSheet({ product, onClose, onConfirm }: PublicModifierSheetProps) {
  const [variantId, setVariantId] = useState("");
  const [selectedMods, setSelectedMods] = useState<Record<string, string[]>>({});
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!product) return;
    setVariantId(product.variants.find((v) => v.available)?.id ?? product.variants[0]?.id ?? "");
    const defaults: Record<string, string[]> = {};
    for (const g of product.modifier_groups) {
      defaults[g.id] = [];
    }
    setSelectedMods(defaults);
    setQuantity(1);
    setNotes("");
    setActivePhotoIdx(0);
    setError(null);
  }, [product]);

  const gallery = useMemo(() => {
    if (!product) return [];
    const list = product.gallery_images?.length ? product.gallery_images : [];
    if (list.length > 0) return list;
    return product.image_public_url ? [product.image_public_url] : [];
  }, [product]);

  if (!product) return null;

  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const allModifiers = product.modifier_groups.flatMap((g) => g.modifiers);
  const chosenIds = Object.values(selectedMods).flat();
  const chosenObjs = chosenIds
    .map((id) => allModifiers.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  const deltaScale4 = chosenObjs.reduce((s, m) => addScale4(s, parseScale4(m.price_delta)), 0n);
  const unitScale4 = addScale4(parseScale4(variant?.selling_price), deltaScale4);
  const lineTotalScale4 = mulScale4Int(unitScale4, quantity);

  const toggleMod = (groupId: string, modId: string, mode: "SINGLE" | "MULTI", max: number) => {
    setSelectedMods((prev) => {
      const cur = prev[groupId] ?? [];
      if (mode === "SINGLE") {
        return { ...prev, [groupId]: cur[0] === modId ? [] : [modId] };
      }
      if (cur.includes(modId)) {
        return { ...prev, [groupId]: cur.filter((id) => id !== modId) };
      }
      if (max > 0 && cur.length >= max) return prev;
      return { ...prev, [groupId]: [...cur, modId] };
    });
    setError(null);
  };

  const handleConfirm = () => {
    if (!variant || !variant.available) {
      setError("Varian produk ini sedang tidak tersedia.");
      return;
    }
    for (const g of product.modifier_groups) {
      const cnt = (selectedMods[g.id] ?? []).length;
      const min = g.is_required ? Math.max(1, g.min_select) : g.min_select;
      if (cnt < min) {
        setError(`Pilih minimal ${min} opsi pada "${g.name}".`);
        return;
      }
    }
    onConfirm({
      productId: product.id,
      variantId: variant.id,
      variantName: variant.name,
      name: product.name,
      imageUrl: gallery[0] ?? null,
      quantity,
      unitPrice: variant.selling_price,
      modifierIds: chosenIds,
      modifierNames: chosenObjs.map((m) => m.name),
      modifierDelta: formatScale4(deltaScale4),
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs md:items-center md:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="customizer-title"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-[var(--store-border)] bg-[var(--store-surface)] shadow-2xl md:max-w-xl md:rounded-3xl"
      >
        <div className="relative flex-1 overflow-y-auto">
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail produk"
            className="absolute right-3 top-3 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md transition hover:bg-black/80"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          {gallery.length > 0 ? (
            <div className="relative aspect-[16/10] w-full bg-[var(--store-surface-soft)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={gallery[activePhotoIdx] ?? gallery[0]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
              {gallery.length > 1 ? (
                <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
                  {gallery.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Foto ${idx + 1}`}
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`h-2 cursor-pointer rounded-full transition ${
                        idx === activePhotoIdx ? "w-6 bg-white" : "w-2 bg-white/55"
                      }`}
                    />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-5 p-5">
            <div className="space-y-1.5">
              {product.category_name ? (
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--store-brand)]">
                  {product.category_name}
                </p>
              ) : null}
              <h2 id="customizer-title" className="font-display-store text-2xl font-semibold leading-tight">
                {product.name}
              </h2>
              {product.description ? (
                <SafeRichHtml
                  html={product.description}
                  className="prose prose-sm max-w-none text-xs leading-relaxed text-[var(--store-ink-muted)]"
                />
              ) : null}
            </div>

            {product.variants.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wide text-[var(--store-ink-muted)]">
                  Pilih Varian
                </p>
                <div className="grid gap-2">
                  {product.variants.map((v) => {
                    const active = v.id === variant?.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={!v.available}
                        onClick={() => {
                          setVariantId(v.id);
                          setError(null);
                        }}
                        className={`flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-45 ${
                          active
                            ? "border-[var(--store-brand)] bg-[var(--store-brand)]/10"
                            : "border-[var(--store-border)] bg-[var(--store-canvas)]/50 hover:border-[var(--store-brand)]/50"
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-[var(--store-ink)]">{v.name}</p>
                          {(v.prep_time_minutes ?? 0) > 0 ? (
                            <p className="text-[11px] text-[var(--store-ink-muted)]">
                              Estimasi ±{v.prep_time_minutes} menit
                            </p>
                          ) : null}
                        </div>
                        <span className="font-mono text-sm font-bold tabular-nums text-[var(--store-ink)]">
                          {v.available ? formatIdrFromScale4(parseScale4(v.selling_price)) : "Habis"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {product.modifier_groups.map((g) => {
              const selected = selectedMods[g.id] ?? [];
              const required = g.is_required || g.min_select > 0;
              return (
                <div key={g.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--store-ink-muted)]">
                      {g.name}
                    </p>
                    <span className="rounded-full bg-[var(--store-surface-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--store-ink-muted)]">
                      {required ? `Wajib min ${Math.max(1, g.min_select)}` : `Opsional${g.max_select > 0 ? ` · Maks ${g.max_select}` : ""}`}
                    </span>
                  </div>
                  <div className="grid gap-2">
                    {g.modifiers.map((m) => {
                      const active = selected.includes(m.id);
                      const delta = parseScale4(m.price_delta);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => toggleMod(g.id, m.id, g.selection_mode, g.max_select)}
                          className={`flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 text-sm transition ${
                            active
                              ? "border-[var(--store-brand)] bg-[var(--store-brand)]/10 font-semibold"
                              : "border-[var(--store-border)] bg-[var(--store-canvas)]/40 hover:border-[var(--store-brand)]/50"
                          }`}
                        >
                          <span>{m.name}</span>
                          <span className="font-mono text-xs tabular-nums text-[var(--store-ink-muted)]">
                            {delta > 0n ? `+${formatIdrFromScale4(delta)}` : "Gratis"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            <div className="space-y-1.5">
              <label htmlFor="item-notes" className="text-xs font-bold uppercase tracking-wide text-[var(--store-ink-muted)]">
                Catatan untuk Dapur (Opsional)
              </label>
              <textarea
                id="item-notes"
                rows={2}
                maxLength={200}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Misal: potong jadi 8, kurang manis, tambah tulisan ucapan..."
                className="w-full rounded-2xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-3.5 py-2.5 text-xs text-[var(--store-ink)] placeholder:text-[var(--store-ink-muted)] focus:border-[var(--store-brand)] focus:outline-none"
              />
            </div>

            {error ? (
              <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {error}
              </p>
            ) : null}
          </div>
        </div>

        <div className="pb-safe flex items-center gap-3 border-t border-[var(--store-border)] bg-[var(--store-surface)] px-5 pt-3.5">
          <div className="inline-flex h-12 shrink-0 items-center rounded-2xl border border-[var(--store-border)] bg-[var(--store-canvas)]">
            <button
              type="button"
              aria-label="Kurangi jumlah"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="h-12 w-10 cursor-pointer text-base font-bold"
            >
              −
            </button>
            <span className="min-w-8 text-center font-mono text-sm font-bold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Tambah jumlah"
              onClick={() => setQuantity((q) => q + 1)}
              className="h-12 w-10 cursor-pointer text-base font-bold"
            >
              +
            </button>
          </div>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex min-h-12 flex-1 cursor-pointer items-center justify-between gap-2 rounded-2xl bg-[var(--store-brand)] px-4 text-sm font-semibold text-[var(--store-brand-fg)] shadow-sm transition hover:brightness-110"
          >
            <span>Tambah ke Keranjang</span>
            <span className="font-mono tabular-nums">{formatIdrFromScale4(lineTotalScale4)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
