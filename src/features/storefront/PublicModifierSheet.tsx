"use client";

import { useState } from "react";
import { ActionButton, MoneyText, SafeRichHtml } from "@craftelist/ui/primitives";
import type { PublicModifierGroup, PublicProduct, PublicVariant } from "@/lib/storefront-api";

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

function sumDecimalScale4(values: ReadonlyArray<string>): string {
  let total = 0n;
  for (const raw of values) {
    const cleaned = raw.trim();
    if (!cleaned) continue;
    const neg = cleaned.startsWith("-");
    const u = neg ? cleaned.slice(1) : cleaned;
    const [i = "0", f = ""] = u.split(".");
    const scaled =
      BigInt(i.replace(/[^0-9]/g, "") || "0") * 10000n +
      BigInt(f.replace(/[^0-9]/g, "").padEnd(4, "0").slice(0, 4));
    total += neg ? -scaled : scaled;
  }
  const neg = total < 0n;
  const abs = neg ? -total : total;
  const whole = abs / 10000n;
  const frac = (abs % 10000n).toString().padStart(4, "0");
  return `${neg ? "-" : ""}${whole.toString()}.${frac}`;
}

export function PublicModifierSheet({ product, onClose, onConfirm }: PublicModifierSheetProps) {
  const firstVar: PublicVariant | undefined = product?.variants[0];
  const [variantId, setVariantId] = useState(firstVar?.id ?? "");
  const [selectedMods, setSelectedMods] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!product) return null;
  const activeVariant = product.variants.find((v) => v.id === variantId) ?? firstVar;
  if (!activeVariant) return null;

  const toggleMod = (group: PublicModifierGroup, modId: string) => {
    setValidationError(null);
    const groupModIds = new Set(group.modifiers.map((m) => m.id));
    setSelectedMods((prev) => {
      if (group.selection_mode === "SINGLE") {
        const others = prev.filter((id) => !groupModIds.has(id));
        if (prev.includes(modId) && !group.is_required && group.min_select === 0) {
          return others;
        }
        return [...others, modId];
      }
      if (prev.includes(modId)) {
        return prev.filter((x) => x !== modId);
      }
      const currentInGroup = prev.filter((id) => groupModIds.has(id)).length;
      if (group.max_select > 0 && currentInGroup >= group.max_select) {
        setValidationError(`Maksimal ${group.max_select} pilihan untuk ${group.name}.`);
        return prev;
      }
      return [...prev, modId];
    });
  };

  const allMods = product.modifier_groups.flatMap((g) => g.modifiers);
  const chosenMods = allMods.filter((m) => selectedMods.includes(m.id));
  const modDeltaStr = sumDecimalScale4(chosenMods.map((m) => m.price_delta || "0"));

  const handleAdd = () => {
    for (const g of product.modifier_groups) {
      const ids = new Set(g.modifiers.map((m) => m.id));
      const count = selectedMods.filter((id) => ids.has(id)).length;
      const minReq = g.is_required ? Math.max(1, g.min_select) : g.min_select;
      if (count < minReq) {
        setValidationError(`Pilih minimal ${minReq} opsi untuk "${g.name}".`);
        return;
      }
      if (g.max_select > 0 && count > g.max_select) {
        setValidationError(`Pilih maksimal ${g.max_select} opsi untuk "${g.name}".`);
        return;
      }
    }
    onConfirm({
      productId: product.id,
      variantId: activeVariant.id,
      variantName: activeVariant.name,
      name: product.name,
      quantity: qty,
      unitPrice: activeVariant.selling_price,
      modifierIds: chosenMods.map((m) => m.id),
      modifierNames: chosenMods.map((m) => m.name),
      modifierDelta: modDeltaStr,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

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
              <SafeRichHtml html={product.description} className="mt-1 text-xs text-[var(--text-muted)]" />
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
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
              {g.name} {g.is_required ? "(Wajib)" : "(Opsional)"} ·{" "}
              {g.selection_mode === "SINGLE" ? "Pilih 1" : `Maks. ${g.max_select}`}
            </p>
            <div className="space-y-1.5">
              {g.modifiers.map((m) => (
                <label
                  key={m.id}
                  className="flex min-h-11 cursor-pointer items-center justify-between rounded-lg border border-[var(--border-subtle)] px-3 text-sm"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type={g.selection_mode === "SINGLE" ? "radio" : "checkbox"}
                      name={`mod-group-${g.id}`}
                      checked={selectedMods.includes(m.id)}
                      onChange={() => toggleMod(g, m.id)}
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

        {validationError ? (
          <p className="mt-3 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger-bg)]/50 px-3 py-2 text-xs font-medium text-[var(--danger-fg)]">
            {validationError}
          </p>
        ) : null}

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
          <ActionButton type="button" className="min-h-12 flex-1" onClick={handleAdd}>
            Tambah ke Keranjang
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
