"use client";

import { useState } from "react";
import { ActionButton, MoneyText } from "@craftelist/ui/primitives";
import type { PublicProduct, PublicVariant } from "@/lib/storefront-api";

interface PublicModifierSheetProps {
  product: PublicProduct | null;
  onClose: () => void;
  onConfirm: (payload: {
    productId: string;
    variantId: string;
    variantName: string;
    name: string;
    quantity: number;
    unitPrice: string;
    modifierIds: string[];
    modifierNames: string[];
    modifierDelta: string;
    notes?: string;
  }) => void;
}

export function PublicModifierSheet({ product, onClose, onConfirm }: PublicModifierSheetProps) {
  const firstVar: PublicVariant | undefined = product?.variants[0];
  const [variantId, setVariantId] = useState(firstVar?.id ?? "");
  const [selectedMods, setSelectedMods] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState("");

  if (!product) return null;
  const activeVariant = product.variants.find((v) => v.id === variantId) ?? firstVar;
  if (!activeVariant) return null;

  const toggleMod = (id: string) => {
    setSelectedMods((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const allMods = product.modifier_groups.flatMap((g) => g.modifiers);
  const chosenMods = allMods.filter((m) => selectedMods.includes(m.id));
  const modDeltaNum = chosenMods.reduce((sum, m) => sum + Number(m.price_delta || 0), 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Pilih varian ${product.name}`}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-[var(--surface)] p-5 shadow-xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">{product.name}</h2>
            {product.description ? (
              <p className="mt-1 text-xs text-[var(--text-muted)]">{product.description}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 min-w-10 rounded-lg border border-[var(--border-subtle)] text-sm"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-2">
          <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">Pilih Varian</p>
          <div className="grid gap-2">
            {product.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                className={`flex min-h-12 items-center justify-between rounded-xl border px-3 text-left text-sm ${
                  activeVariant.id === v.id
                    ? "border-[var(--accent)] bg-[var(--accent)]/10"
                    : "border-[var(--border-subtle)]"
                }`}
              >
                <span className="font-medium">{v.name}</span>
                <MoneyText value={v.selling_price} className="font-semibold tabular-nums" />
              </button>
            ))}
          </div>
        </div>

        {product.modifier_groups.map((g) => (
          <div key={g.id} className="mt-4 space-y-2">
            <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">
              {g.name} {g.is_required ? "(Wajib)" : "(Opsional)"}
            </p>
            <div className="space-y-1.5">
              {g.modifiers.map((m) => (
                <label
                  key={m.id}
                  className="flex min-h-11 cursor-pointer items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3 text-sm"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedMods.includes(m.id)}
                      onChange={() => toggleMod(m.id)}
                    />
                    {m.name}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">
                    +<MoneyText value={m.price_delta} />
                  </span>
                </label>
              ))}
            </div>
          </div>
        ))}

        <div className="mt-4 space-y-2">
          <label className="block text-xs font-semibold uppercase text-[var(--text-muted)]">
            Catatan untuk dapur (opsional)
          </label>
          <input
            type="text"
            maxLength={200}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: potong 8 bagian, tanpa kartu ucapan"
            className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] px-3 text-sm"
          />
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              className="min-h-12 min-w-12 rounded-lg border border-[var(--border-subtle)] text-lg font-bold"
            >
              -
            </button>
            <span className="w-8 text-center font-semibold tabular-nums">{qty}</span>
            <button
              type="button"
              onClick={() => setQty((q) => q + 1)}
              className="min-h-12 min-w-12 rounded-lg border border-[var(--border-subtle)] text-lg font-bold"
            >
              +
            </button>
          </div>
          <ActionButton
            type="button"
            className="min-h-12 flex-1"
            onClick={() => {
              onConfirm({
                productId: product.id,
                variantId: activeVariant.id,
                variantName: activeVariant.name,
                name: product.name,
                quantity: qty,
                unitPrice: activeVariant.selling_price,
                modifierIds: chosenMods.map((m) => m.id),
                modifierNames: chosenMods.map((m) => m.name),
                modifierDelta: modDeltaNum.toFixed(4),
                notes: notes.trim() || undefined,
              });
              onClose();
            }}
          >
            Tambah ke Keranjang
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
