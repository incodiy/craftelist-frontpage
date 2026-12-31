"use client";

import { Check, Copy, Zap } from "@craftelist/ui/primitives";
import { formatIdr } from "@/lib/money";
import type { PublicPromotion } from "@/lib/storefront-api";

interface PromoBentoStripProps {
  promotions: PublicPromotion[];
  appliedPromoCode: string | null;
  onApplyPromo: (code: string) => void;
}

export function PromoBentoStrip({
  promotions,
  appliedPromoCode,
  onApplyPromo,
}: PromoBentoStripProps) {
  if (promotions.length === 0) return null;

  return (
    <section className="space-y-2.5" aria-label="Promo aktif">
      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[var(--store-brand)]">
        <Zap className="h-3.5 w-3.5" aria-hidden="true" />
        Promo Aktif Hari Ini
      </div>
      <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 lg:grid-cols-3">
        {promotions.map((p) => {
          const active = appliedPromoCode === p.code;
          const headline =
            p.promo_type === "PERCENT"
              ? `Hemat ${Number(p.discount_value)}%`
              : p.promo_type === "BUNDLE"
                ? `Bundle Hemat ${formatIdr(p.discount_value)}`
                : `Potongan ${formatIdr(p.discount_value)}`;
          return (
            <div
              key={p.code}
              className={`flex min-w-[260px] flex-col justify-between gap-2 rounded-2xl border p-4 shadow-sm transition sm:min-w-0 ${
                active
                  ? "border-[var(--store-brand)] bg-[var(--store-brand)]/10"
                  : "border-[var(--store-border)] bg-[var(--store-surface)]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display-store text-lg font-semibold leading-tight text-[var(--store-ink)]">
                    {headline}
                  </p>
                  {p.title ? (
                    <p className="mt-0.5 truncate text-xs font-semibold text-[var(--store-ink)]">{p.title}</p>
                  ) : null}
                  {p.description ? (
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--store-ink-muted)]">{p.description}</p>
                  ) : null}
                  <p className="mt-1 text-[11px] text-[var(--store-ink-muted)]">
                    Min. belanja {formatIdr(p.min_order_amount)}
                    {p.promo_type === "PERCENT" && p.max_discount_amount
                      ? ` · Maks. ${formatIdr(p.max_discount_amount)}`
                      : ""}
                    {p.remaining_quota !== null && p.remaining_quota !== undefined
                      ? ` · Sisa ${p.remaining_quota}`
                      : ""}
                  </p>
                  {p.promo_type === "BUNDLE" && (p.bundle_items?.length ?? 0) > 0 ? (
                    <p className="mt-0.5 text-[10px] font-medium text-[var(--store-brand)]">
                      Paket: {p.bundle_items!.map((bi) => `${Number(bi.required_qty)}× ${bi.product_name}`).join(" + ")}
                    </p>
                  ) : null}
                  <p className="mt-0.5 font-mono text-[10px] text-[var(--store-ink-muted)]">
                    Berlaku s/d {new Date(p.valid_until).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" })}
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-[var(--store-surface-soft)] px-2 py-1 font-mono text-[11px] font-bold text-[var(--store-ink)]">
                  {p.code}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onApplyPromo(p.code)}
                className={`inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition ${
                  active
                    ? "bg-emerald-700 text-white"
                    : "bg-[var(--store-surface-soft)] text-[var(--store-ink)] hover:bg-[var(--store-brand)] hover:text-[var(--store-brand-fg)]"
                }`}
              >
                {active ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Dipasang di Keranjang
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Pakai Voucher Ini
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
