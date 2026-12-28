"use client";

import Link from "next/link";
import { ShoppingBag, Trash2, X } from "@craftelist/ui/primitives";
import {
  addScale4,
  formatIdrFromScale4,
  mulScale4Int,
  parseScale4,
} from "@/lib/money";
import { useStorefrontCartStore } from "@/stores/cart-store";

interface CartDrawerOrSheetProps {
  open: boolean;
  onClose: () => void;
  checkoutHref: string;
  outletName: string;
}

export function CartDrawerOrSheet({
  open,
  onClose,
  checkoutHref,
  outletName,
}: CartDrawerOrSheetProps) {
  const items = useStorefrontCartStore((s) => s.items);
  const promoCode = useStorefrontCartStore((s) => s.promoCode);
  const updateQty = useStorefrontCartStore((s) => s.updateQty);
  const removeItem = useStorefrontCartStore((s) => s.removeItem);
  const setPromoCode = useStorefrontCartStore((s) => s.setPromoCode);

  if (!open) return null;

  const totalCount = items.reduce((acc, it) => acc + it.quantity, 0);
  const subtotal = items.reduce(
    (sum, it) =>
      sum + mulScale4Int(addScale4(parseScale4(it.unitPrice), parseScale4(it.modifierDelta)), it.quantity),
    0n,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-black/50 backdrop-blur-xs md:items-stretch"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Keranjang Belanja"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full flex-col rounded-t-3xl border border-[var(--store-border)] bg-[var(--store-surface)] shadow-2xl md:h-full md:max-h-none md:max-w-md md:rounded-l-3xl md:rounded-tr-none"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--store-border)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[var(--store-brand)]" aria-hidden="true" />
            <div>
              <h2 className="font-display-store text-lg font-semibold leading-none">
                Keranjang ({totalCount})
              </h2>
              <p className="mt-0.5 text-[11px] text-[var(--store-ink-muted)]">{outletName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup keranjang"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--store-border)] text-[var(--store-ink)] hover:bg-[var(--store-surface-soft)]"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--store-border)] px-6 py-12 text-center">
              <ShoppingBag className="h-10 w-10 text-[var(--store-ink-muted)] opacity-50" aria-hidden="true" />
              <p className="font-display-store text-base font-semibold">Keranjang masih kosong</p>
              <p className="text-xs text-[var(--store-ink-muted)]">
                Pilih roti, pastry, atau cake favorit Anda untuk mulai memesan.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => {
                const lineTotal = mulScale4Int(
                  addScale4(parseScale4(item.unitPrice), parseScale4(item.modifierDelta)),
                  item.quantity,
                );
                return (
                  <div
                    key={item.key}
                    className="flex gap-3 rounded-2xl border border-[var(--store-border)] bg-[var(--store-canvas)]/70 p-3"
                  >
                    {item.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-16 w-16 shrink-0 rounded-xl object-cover"
                      />
                    ) : null}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[var(--store-ink)]">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[var(--store-ink-muted)]">
                            {item.variantName}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          aria-label={`Hapus ${item.name}`}
                          className="cursor-pointer rounded-lg p-1 text-[var(--store-ink-muted)] hover:bg-rose-500/10 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      {item.modifierNames.length > 0 ? (
                        <p className="text-[11px] text-[var(--store-ink-muted)]">
                          + {item.modifierNames.join(", ")}
                        </p>
                      ) : null}
                      {item.notes ? (
                        <p className="text-[11px] italic text-[var(--store-ink-muted)]">
                          “{item.notes}”
                        </p>
                      ) : null}
                      <div className="flex items-center justify-between pt-1">
                        <div className="inline-flex items-center rounded-full border border-[var(--store-border)] bg-[var(--store-surface)]">
                          <button
                            type="button"
                            aria-label="Kurangi jumlah"
                            onClick={() => updateQty(item.key, item.quantity - 1)}
                            className="h-8 w-8 cursor-pointer text-sm font-bold"
                          >
                            −
                          </button>
                          <span className="min-w-7 text-center font-mono text-xs font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Tambah jumlah"
                            onClick={() => updateQty(item.key, item.quantity + 1)}
                            className="h-8 w-8 cursor-pointer text-sm font-bold"
                          >
                            +
                          </button>
                        </div>
                        <span className="font-mono text-sm font-bold tabular-nums">
                          {formatIdrFromScale4(lineTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {items.length > 0 ? (
          <div className="pb-safe space-y-3 border-t border-[var(--store-border)] bg-[var(--store-surface)] px-5 pt-4">
            {promoCode ? (
              <div className="flex items-center justify-between rounded-xl bg-emerald-500/10 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
                <span>
                  Voucher dipilih: <strong className="font-mono">{promoCode}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setPromoCode(null)}
                  className="cursor-pointer font-semibold underline"
                >
                  Hapus
                </button>
              </div>
            ) : null}
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--store-ink-muted)]">Estimasi Subtotal</span>
              <span className="font-mono text-lg font-bold tabular-nums">
                {formatIdrFromScale4(subtotal)}
              </span>
            </div>
            <Link
              href={checkoutHref}
              onClick={onClose}
              className="flex min-h-12 w-full items-center justify-center rounded-2xl bg-[var(--store-brand)] text-sm font-semibold text-[var(--store-brand-fg)] shadow-sm transition hover:brightness-110"
            >
              Lanjut ke Checkout →
            </Link>
            <p className="text-center text-[10px] text-[var(--store-ink-muted)]">
              Pajak, ongkir, &amp; diskon final dihitung otomatis oleh server saat checkout.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
