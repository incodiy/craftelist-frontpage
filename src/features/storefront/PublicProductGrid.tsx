"use client";

import { ActionButton, EmptyState, MoneyText, SafeRichHtml, StatusBadge, SurfaceCard } from "@craftelist/ui/primitives";
import type { PublicProduct } from "@/lib/storefront-api";

interface PublicProductGridProps {
  products: PublicProduct[];
  onSelect: (product: PublicProduct) => void;
}

function toScaled(raw: string): bigint {
  const s = raw.trim();
  if (!s) return 0n;
  const neg = s.startsWith("-");
  const u = neg ? s.slice(1) : s;
  const [i = "0", f = ""] = u.split(".");
  const val = BigInt(i.replace(/[^0-9]/g, "") || "0") * 10000n + BigInt(f.replace(/[^0-9]/g, "").padEnd(4, "0").slice(0, 4));
  return neg ? -val : val;
}

function getMinActivePrice(variants: PublicProduct["variants"]): string {
  const pool = variants.filter((v) => v.available !== false);
  const src = pool.length > 0 ? pool : variants;
  if (src.length === 0) return "0";
  let best = src[0].selling_price;
  let bestVal = toScaled(best);
  for (let i = 1; i < src.length; i += 1) {
    const val = toScaled(src[i].selling_price);
    if (val < bestVal) {
      bestVal = val;
      best = src[i].selling_price;
    }
  }
  return best;
}

export function PublicProductGrid({ products, onSelect }: PublicProductGridProps) {
  if (products.length === 0) {
    return (
      <EmptyState
        title="Menu belum tersedia"
        description="Toko ini belum mempublikasikan produk pada etalase online."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((p) => {
        const minPrice = getMinActivePrice(p.variants);
        return (
          <SurfaceCard key={p.id} elevated className="flex flex-col overflow-hidden">
            {p.image_public_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.image_public_url}
                alt={p.name}
                className="h-44 w-full object-cover"
              />
            ) : (
              <div className="flex h-44 w-full items-center justify-center bg-[var(--canvas)] text-sm font-semibold text-[var(--text-muted)]">
                {p.name}
              </div>
            )}
            <div className="flex flex-1 flex-col gap-2 p-4">
              <div className="flex flex-wrap gap-1.5">
                {p.is_ready_stock_enabled ? (
                  <StatusBadge label="Ready Stock" tone="success" />
                ) : null}
                {p.is_preorder_enabled ? (
                  <StatusBadge
                    label={
                      p.remaining_po_quota != null
                        ? `PO · Sisa ${p.remaining_po_quota}`
                        : "Pre-Order"
                    }
                    tone="warning"
                  />
                ) : null}
              </div>
              <h3 className="text-base font-bold leading-snug">{p.name}</h3>
              {p.description ? (
                <SafeRichHtml html={p.description} className="line-clamp-2 text-xs text-[var(--text-muted)]" />
              ) : null}
              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                <MoneyText value={minPrice} className="text-sm font-bold tabular-nums" />
                <ActionButton
                  type="button"
                  className="min-h-11 px-4 text-xs"
                  disabled={p.variants.length === 0}
                  onClick={() => onSelect(p)}
                >
                  Pilih
                </ActionButton>
              </div>
            </div>
          </SurfaceCard>
        );
      })}
    </div>
  );
}
