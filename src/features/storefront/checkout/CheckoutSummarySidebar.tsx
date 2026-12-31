"use client";

import {
  addScale4,
  formatIdrFromScale4,
  mulScale4Int,
  parseScale4,
  type ExactCheckoutPreview,
} from "@/lib/money";
import type { CartItem } from "@/stores/cart-store";

interface CheckoutSummarySidebarProps {
  items: CartItem[];
  promoInput: string;
  promoFeedback?: { valid: boolean; message: string } | null;
  promoLoadError?: string | null;
  preview: ExactCheckoutPreview;
  submitting: boolean;
  submitErr: string | null;
  onPromoChange: (value: string) => void;
}

export function CheckoutSummarySidebar({
  items,
  promoInput,
  promoFeedback,
  promoLoadError,
  preview,
  submitting,
  submitErr,
  onPromoChange,
}: CheckoutSummarySidebarProps) {
  return (
    <aside className="space-y-4 rounded-3xl border border-[var(--store-border)] bg-[var(--store-surface)] p-5 shadow-sm lg:sticky lg:top-20">
      <h2 className="font-display-store text-lg font-semibold">Ringkasan Tagihan</h2>
      <div className="max-h-56 space-y-2 overflow-y-auto pr-1 text-xs">
        {items.map((it) => {
          const lineTotal = mulScale4Int(
            addScale4(parseScale4(it.unitPrice), parseScale4(it.modifierDelta)),
            it.quantity,
          );
          return (
            <div key={it.key} className="flex justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-[var(--store-ink)]">
                  {it.quantity}× {it.name}
                </p>
                <p className="truncate text-[10px] text-[var(--store-ink-muted)]">
                  {it.variantName}
                </p>
              </div>
              <span className="shrink-0 font-mono tabular-nums">
                {formatIdrFromScale4(lineTotal)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="space-y-1.5 border-t border-[var(--store-border)] pt-3">
        <div className="flex gap-2">
          <input
            value={promoInput}
            onChange={(e) => onPromoChange(e.target.value.toUpperCase())}
            placeholder="Kode voucher"
            className="min-h-10 flex-1 rounded-xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-3 font-mono text-xs uppercase"
          />
        </div>
        {promoLoadError ? (
          <p className="text-[11px] text-amber-700 dark:text-amber-300">{promoLoadError}</p>
        ) : promoFeedback ? (
          <p
            className={`text-[11px] font-medium ${
              promoFeedback.valid
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-rose-700 dark:text-rose-300"
            }`}
          >
            {promoFeedback.message}
          </p>
        ) : null}
      </div>

      <dl className="space-y-1.5 border-t border-[var(--store-border)] pt-3 text-xs">
        <div className="flex justify-between">
          <dt className="text-[var(--store-ink-muted)]">Subtotal</dt>
          <dd className="font-mono tabular-nums">{formatIdrFromScale4(preview.subtotal)}</dd>
        </div>
        {preview.discount > 0n ? (
          <div className="flex justify-between text-emerald-700 dark:text-emerald-300">
            <dt>Diskon Voucher</dt>
            <dd className="font-mono tabular-nums">−{formatIdrFromScale4(preview.discount)}</dd>
          </div>
        ) : null}
        {preview.serviceCharge > 0n ? (
          <div className="flex justify-between">
            <dt className="text-[var(--store-ink-muted)]">Biaya Layanan</dt>
            <dd className="font-mono tabular-nums">{formatIdrFromScale4(preview.serviceCharge)}</dd>
          </div>
        ) : null}
        {preview.tax > 0n ? (
          <div className="flex justify-between">
            <dt className="text-[var(--store-ink-muted)]">Pajak</dt>
            <dd className="font-mono tabular-nums">{formatIdrFromScale4(preview.tax)}</dd>
          </div>
        ) : null}
        {preview.deliveryFee > 0n ? (
          <div className="flex justify-between">
            <dt className="text-[var(--store-ink-muted)]">Ongkos Kirim</dt>
            <dd className="font-mono tabular-nums">{formatIdrFromScale4(preview.deliveryFee)}</dd>
          </div>
        ) : null}
        <div className="flex justify-between border-t border-[var(--store-border)] pt-2 text-base font-bold">
          <dt>Estimasi Total</dt>
          <dd className="font-mono tabular-nums text-[var(--store-brand)]">
            {formatIdrFromScale4(preview.total)}
          </dd>
        </div>
      </dl>

      {submitErr ? (
        <p
          role="alert"
          className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300"
        >
          {submitErr}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="min-h-12 w-full cursor-pointer rounded-2xl bg-[var(--store-brand)] text-sm font-semibold text-[var(--store-brand-fg)] shadow-sm transition hover:brightness-110 disabled:opacity-55"
      >
        {submitting ? "Membuat Pesanan..." : "Buat Pesanan & Lanjut Bayar"}
      </button>
      <p className="text-center text-[10px] text-[var(--store-ink-muted)]">
        Total akhir dikonfirmasi ulang secara aman oleh server.
      </p>
    </aside>
  );
}
