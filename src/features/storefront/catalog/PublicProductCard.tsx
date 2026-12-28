"use client";

import { useState } from "react";
import { Calendar, Flame, Plus, Store, Zap } from "@craftelist/ui/primitives";
import { formatIdrFromScale4, minScale4 } from "@/lib/money";
import type { PublicProduct } from "@/lib/storefront-api";

interface PublicProductCardProps {
  product: PublicProduct;
  onOpenCustomizer: (product: PublicProduct) => void;
  onQuickAdd: (product: PublicProduct) => void;
}

export function PublicProductCard({
  product,
  onOpenCustomizer,
  onQuickAdd,
}: PublicProductCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const activeVariants = product.variants.filter((v) => v.available);
  const lowestPrice = minScale4(activeVariants.map((v) => v.selling_price));
  const hasMultipleVariants = activeVariants.length > 1;
  const hasRequiredModifiers = product.modifier_groups.some((g) => g.is_required || g.min_select > 0);
  const canQuickAdd = activeVariants.length === 1 && !hasRequiredModifiers;
  const photo = product.image_public_url || product.gallery_images?.[0] || null;
  const isAvailable = activeVariants.length > 0;
  const prepMin = activeVariants[0]?.prep_time_minutes ?? 0;

  return (
    <article
      onClick={() => onOpenCustomizer(product)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpenCustomizer(product);
        }
      }}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-3xl border border-[var(--store-border)] bg-[var(--store-surface)] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[var(--store-brand)]/60 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--store-brand)]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--store-surface-soft)]">
        {photo && !imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo}
            alt={product.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-[#F0E9DC] to-[#E2D5C1] text-[#66584F]">
            <Store className="h-8 w-8 opacity-45" aria-hidden="true" />
            <span className="px-3 text-center text-[11px] font-medium opacity-75">
              {product.name}
            </span>
          </div>
        )}

        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {product.is_best_seller ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-950/80 px-2 py-0.5 text-[10px] font-semibold text-amber-100 backdrop-blur-sm">
              <Flame className="h-3 w-3 text-amber-300" aria-hidden="true" />
              Terlaris
            </span>
          ) : null}
          {product.is_ready_stock_enabled ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-100 backdrop-blur-sm">
              <Zap className="h-3 w-3 text-emerald-300" aria-hidden="true" />
              Ready
            </span>
          ) : null}
          {product.is_preorder_enabled ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-stone-900/80 px-2 py-0.5 text-[10px] font-semibold text-amber-100 backdrop-blur-sm">
              <Calendar className="h-3 w-3 text-amber-200" aria-hidden="true" />
              PO
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3.5 sm:p-4">
        <div className="space-y-1">
          {product.category_name ? (
            <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--store-brand)]">
              {product.category_name}
            </p>
          ) : null}
          <h3 className="line-clamp-2 font-display-store text-[15px] font-semibold leading-snug text-[var(--store-ink)] sm:text-base">
            {product.name}
          </h3>
          {product.description ? (
            <p className="line-clamp-2 text-xs leading-relaxed text-[var(--store-ink-muted)]">
              {product.description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}
            </p>
          ) : null}
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 pt-2">
          <div className="min-w-0">
            <p className="text-[10px] text-[var(--store-ink-muted)]">
              {hasMultipleVariants ? "Mulai dari" : prepMin > 0 ? `±${prepMin} menit` : "Harga"}
            </p>
            <p className="font-mono text-sm font-bold tabular-nums text-[var(--store-ink)] sm:text-base">
              {isAvailable ? formatIdrFromScale4(lowestPrice) : "Habis"}
            </p>
          </div>

          <button
            type="button"
            disabled={!isAvailable}
            aria-label={canQuickAdd ? `Tambah ${product.name}` : `Pilih varian ${product.name}`}
            onClick={(e) => {
              e.stopPropagation();
              if (canQuickAdd) onQuickAdd(product);
              else onOpenCustomizer(product);
            }}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full bg-[var(--store-brand)] px-3.5 text-xs font-semibold text-[var(--store-brand-fg)] shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {canQuickAdd ? (
              <>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Tambah</span>
              </>
            ) : (
              <span>Pilih</span>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
