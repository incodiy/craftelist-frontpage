"use client";

import {
  EmptyState,
  ErrorState,
  MapPin,
  ReceiptText,
  ShoppingBag,
  SkeletonBlock,
  STOREFRONT_THEME_COOKIE_NAME,
  Store,
  ThemeToggle,
} from "@craftelist/ui/primitives";
import { CategoryRail } from "../catalog/CategoryRail";
import { PublicProductCard } from "../catalog/PublicProductCard";
import { EditorialHeroSection } from "../sections/EditorialHeroSection";
import { PromoBentoStrip } from "../sections/PromoBentoStrip";
import { StoryAndOutletSection } from "../sections/StoryAndOutletSection";
import type { StorefrontShellProps } from "./DesktopShell";

export function MobileNativeShell(props: StorefrontShellProps) {
  const { storefront, activeOutlet, products, promotions, queue, cartCount } = props;
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[var(--store-canvas)] pb-32 text-[var(--store-ink)]">
      <header className="sticky top-0 z-30 border-b border-[var(--store-border)] bg-[var(--store-surface)]/95 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2">
            {storefront.logo_public_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={storefront.logo_public_url}
                alt={storefront.business_name}
                className="h-8 w-8 shrink-0 rounded-lg border border-[var(--store-border)] object-cover"
              />
            ) : null}
            <div className="min-w-0">
              <p className="truncate font-display-store text-sm font-semibold leading-none">
                {storefront.business_name}
              </p>
              {activeOutlet ? (
                <p className="mt-0.5 truncate text-[10px] text-[var(--store-ink-muted)]">
                  {activeOutlet.outlet_name}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {storefront.outlets.length > 1 ? (
              <select
                aria-label="Pilih cabang"
                value={activeOutlet?.outlet_id ?? ""}
                onChange={(e) => props.onOutletChange(e.target.value)}
                className="min-h-9 max-w-[110px] rounded-lg border border-[var(--store-border)] bg-[var(--store-canvas)] px-1.5 text-[11px] font-semibold"
              >
                {storefront.outlets.map((o) => (
                  <option key={o.outlet_id} value={o.outlet_id}>
                    {o.outlet_name}
                  </option>
                ))}
              </select>
            ) : null}
            <ThemeToggle cookieName={STOREFRONT_THEME_COOKIE_NAME} />
          </div>
        </div>
      </header>

      <main className="space-y-6 px-3.5 py-4">
        <div id="beranda-toko">
          <EditorialHeroSection
            compact
            storefront={storefront}
            activeOutlet={activeOutlet}
            queue={queue}
            kioskHref={props.kioskHref}
            onJumpToMenu={() => scrollTo("katalog-menu")}
            onJumpToInfo={() => scrollTo("info-toko")}
          />
        </div>

        <PromoBentoStrip
          promotions={promotions}
          appliedPromoCode={props.appliedPromoCode}
          onApplyPromo={props.onApplyPromo}
        />

        <section id="katalog-menu" className="scroll-mt-16 space-y-3.5">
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
            <div className="grid grid-cols-2 gap-3">
              <SkeletonBlock className="h-60 rounded-2xl" />
              <SkeletonBlock className="h-60 rounded-2xl" />
              <SkeletonBlock className="h-60 rounded-2xl" />
              <SkeletonBlock className="h-60 rounded-2xl" />
            </div>
          ) : props.productsError ? (
            <ErrorState message={props.productsError} onRetry={props.onRetryProducts} />
          ) : products.length === 0 ? (
            <EmptyState
              title="Menu tidak ditemukan"
              description="Ubah filter atau kata kunci untuk melihat menu lainnya."
            />
          ) : (
            <div className="grid grid-cols-2 gap-3">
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

      {cartCount > 0 ? (
        <div className="fixed inset-x-3 bottom-[74px] z-30">
          <button
            type="button"
            onClick={props.onOpenCart}
            className="flex min-h-12 w-full cursor-pointer items-center justify-between rounded-2xl bg-[var(--store-brand)] px-4 text-sm font-semibold text-[var(--store-brand-fg)] shadow-xl"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Lihat Keranjang
            </span>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums">
              {cartCount} item
            </span>
          </button>
        </div>
      ) : null}

      <nav
        aria-label="Navigasi bawah"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-[var(--store-border)] bg-[var(--store-surface)]/95 backdrop-blur-md"
      >
        <div className="grid grid-cols-4 px-2 pt-1.5">
          {[
            { label: "Beranda", icon: Store, action: () => scrollTo("beranda-toko") },
            { label: "Menu", icon: ShoppingBag, action: () => scrollTo("katalog-menu") },
            { label: "Pesanan", icon: ReceiptText, action: props.onOpenOrdersDrawer },
            { label: "Info", icon: MapPin, action: () => scrollTo("info-toko") },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={tab.action}
                className="flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl text-[10px] font-semibold text-[var(--store-ink-muted)] hover:text-[var(--store-brand)]"
              >
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
