"use client";

import {
  EmptyState,
  ErrorState,
  ShoppingBag,
  SkeletonBlock,
  STOREFRONT_THEME_COOKIE_NAME,
  ThemeToggle,
} from "@craftelist/ui/primitives";
import { CategoryRail } from "../catalog/CategoryRail";
import { PublicProductCard } from "../catalog/PublicProductCard";
import { EditorialHeroSection } from "../sections/EditorialHeroSection";
import { PromoBentoStrip } from "../sections/PromoBentoStrip";
import { StoryAndOutletSection } from "../sections/StoryAndOutletSection";
import type { StorefrontShellProps } from "./DesktopShell";

export function TabletShell(props: StorefrontShellProps) {
  const { storefront, activeOutlet, products, promotions, queue, cartCount } = props;
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[var(--store-canvas)] text-[var(--store-ink)]">
      <header className="sticky top-0 z-30 border-b border-[var(--store-border)] bg-[var(--store-surface)]/92 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {storefront.logo_public_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={storefront.logo_public_url}
                alt={storefront.business_name}
                className="h-9 w-9 shrink-0 rounded-xl border border-[var(--store-border)] object-cover"
              />
            ) : null}
            <p className="truncate font-display-store text-base font-semibold">
              {storefront.business_name}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {storefront.outlets.length > 1 ? (
              <select
                aria-label="Pilih cabang"
                value={activeOutlet?.outlet_id ?? ""}
                onChange={(e) => props.onOutletChange(e.target.value)}
                className="min-h-10 max-w-[180px] rounded-xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-2.5 text-xs font-semibold"
              >
                {storefront.outlets.map((o) => (
                  <option key={o.outlet_id} value={o.outlet_id}>
                    {o.outlet_name}
                  </option>
                ))}
              </select>
            ) : null}
            <ThemeToggle cookieName={STOREFRONT_THEME_COOKIE_NAME} />
            <button
              type="button"
              onClick={props.onOpenCart}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-[var(--store-brand)] px-3.5 text-xs font-semibold text-[var(--store-brand-fg)]"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span className="font-mono tabular-nums">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      <EditorialHeroSection
        compact
        storefront={storefront}
        activeOutlet={activeOutlet}
        queue={queue}
        kioskHref={props.kioskHref}
        onJumpToMenu={() => scrollTo("katalog-menu")}
        onJumpToInfo={() => scrollTo("info-toko")}
      />

      <main className="space-y-8 px-5 py-8">
        <PromoBentoStrip
          promotions={promotions}
          appliedPromoCode={props.appliedPromoCode}
          onApplyPromo={props.onApplyPromo}
        />
        <section id="katalog-menu" className="scroll-mt-20 space-y-4">
          <CategoryRail
            categories={props.categories}
            activeCategoryId={props.activeCategoryId}
            fulfillment={props.fulfillment}
            onlyBestSeller={props.onlyBestSeller}
            search={props.search}
            sort={props.sort}
            onCategoryChange={props.onCategoryChange}
            onFulfillmentChange={props.onFulfillmentChange}
            onToggleBestSeller={props.onToggleBestSeller}
            onSearchChange={props.onSearchChange}
            onSortChange={props.onSortChange}
          />
          {props.loadingProducts ? (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              <SkeletonBlock className="h-72 rounded-3xl" />
              <SkeletonBlock className="h-72 rounded-3xl" />
              <SkeletonBlock className="h-72 rounded-3xl" />
            </div>
          ) : props.productsError ? (
            <ErrorState message={props.productsError} onRetry={props.onRetryProducts} />
          ) : products.length === 0 ? (
            <EmptyState
              title="Menu tidak ditemukan"
              description="Coba ubah filter pencarian atau kategori."
            />
          ) : (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {products.map((p) => (
                <PublicProductCard
                  key={p.id}
                  product={p}
                  onOpenCustomizer={props.onOpenCustomizer}
                  onQuickAdd={props.onQuickAdd}
                />
              ))}
            </div>
          )}
        </section>
        <StoryAndOutletSection storefront={storefront} activeOutlet={activeOutlet} />
      </main>
    </div>
  );
}
