"use client";

import { ActionButton, EmptyState, MoneyText, StatusBadge, SurfaceCard } from "@craftelist/ui/primitives";
import type { PublicProduct } from "@/lib/storefront-api";

interface PublicProductGridProps {
  products: PublicProduct[];
  onSelect: (product: PublicProduct) => void;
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
        const minPrice = p.variants[0]?.selling_price ?? "0";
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
                <p className="line-clamp-2 text-xs text-[var(--text-muted)]">{p.description}</p>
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
