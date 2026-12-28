"use client";

import Link from "next/link";
import {
  EmptyState,
  ErrorState,
  ShoppingBag,
  SkeletonBlock,
  STOREFRONT_THEME_COOKIE_NAME,
  ThemeToggle,
} from "@craftelist/ui/primitives";
import { CategoryRail, type CategoryOption } from "../catalog/CategoryRail";
import { PublicProductCard } from "../catalog/PublicProductCard";
import { EditorialHeroSection } from "../sections/EditorialHeroSection";
import { PromoBentoStrip } from "../sections/PromoBentoStrip";
import { StoryAndOutletSection } from "../sections/StoryAndOutletSection";
import type {
  PublicOutlet,
  PublicProduct,
  PublicPromotion,
  PublicQueueBoard,
  PublicStorefront,
} from "@/lib/storefront-api";

export interface StorefrontShellProps {
  storefront: PublicStorefront;
  activeOutlet: PublicOutlet | null;
  products: PublicProduct[];
  categories: CategoryOption[];
  promotions: PublicPromotion[];
  queue: PublicQueueBoard | null;
  loadingProducts: boolean;
  productsError: string | null;
  cartCount: number;
  appliedPromoCode: string | null;
  activeCategoryId: string;
  fulfillment: "" | "READY" | "PO";
  onlyBestSeller: boolean;
  search: string;
  sort: string;
  kioskHref: string;
  checkoutHref: string;
  basePath: string;
  recentOrdersCount: number;
  onOutletChange: (outletId: string) => void;
  onCategoryChange: (id: string) => void;
  onFulfillmentChange: (val: "" | "READY" | "PO") => void;
  onToggleBestSeller: () => void;
  onSearchChange: (val: string) => void;
  onSortChange: (val: string) => void;
  onApplyPromo: (code: string) => void;
  onOpenCart: () => void;
  onOpenCustomizer: (product: PublicProduct) => void;
  onQuickAdd: (product: PublicProduct) => void;
  onRetryProducts: () => void;
  onOpenOrdersDrawer: () => void;
}

export function DesktopShell(props: StorefrontShellProps) {
  const { storefront, activeOutlet, products, promotions, queue, cartCount } = props;
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[var(--store-canvas)] text-[var(--store-ink)]">
      <header className="sticky top-0 z-30 border-b border-[var(--store-border)] bg-[var(--store-surface)]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex min-w-0 items-center gap-3">
            {storefront.logo_public_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={storefront.logo_public_url}
                alt={storefront.business_name}
                className="h-9 w-9 shrink-0 rounded-xl border border-[var(--store-border)] object-cover"
              />
            ) : null}
            <div className="min-w-0">
              <p className="truncate font-display-store text-base font-semibold leading-none">
                {storefront.business_name}
              </p>
              <nav className="mt-1 flex items-center gap-4 text-[11px] font-semibold text-[var(--store-ink-muted)]">
                <button type="button" onClick={() => scrollTo("katalog-menu")} className="cursor-pointer hover:text-[var(--store-brand)]">
                  Menu
                </button>
                <button type="button" onClick={() => scrollTo("info-toko")} className="cursor-pointer hover:text-[var(--store-brand)]">
                  Tentang &amp; Cabang
                </button>
                <button type="button" onClick={props.onOpenOrdersDrawer} className="cursor-pointer hover:text-[var(--store-brand)]">
                  Pesanan Saya{props.recentOrdersCount > 0 ? ` (${props.recentOrdersCount})` : ""}
                </button>
              </nav>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {storefront.outlets.length > 1 ? (
              <select
                aria-label="Pilih cabang"
                value={activeOutlet?.outlet_id ?? ""}
                onChange={(e) => props.onOutletChange(e.target.value)}
                className="min-h-10 max-w-[230px] cursor-pointer rounded-xl border border-[var(--store-border)] bg-[var(--store-canvas)] px-3 text-xs font-semibold text-[var(--store-ink)]"
              >
                {storefront.outlets.map((o) => (
                  <option key={o.outlet_id} value={o.outlet_id}>
                    {o.outlet_name} ({o.is_open ? "Buka" : "Tutup"})
                  </option>
                ))}
              </select>
            ) : null}
            <ThemeToggle cookieName={STOREFRONT_THEME_COOKIE_NAME} />
            <button
              type="button"
              onClick={props.onOpenCart}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-[var(--store-brand)] px-4 text-xs font-semibold text-[var(--store-brand-fg)] shadow-sm transition hover:brightness-110"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>Keranjang</span>
              <span className="rounded-full bg-white/20 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <EditorialHeroSection
        storefront={storefront}
        activeOutlet={activeOutlet}
        queue={queue}
        kioskHref={props.kioskHref}
        onJumpToMenu={() => scrollTo("katalog-menu")}
        onJumpToInfo={() => scrollTo("info-toko")}
      />

      <main className="mx-auto max-w-7xl space-y-14 px-6 py-12 lg:px-8">
        <PromoBentoStrip
          promotions={promotions}
          appliedPromoCode={props.appliedPromoCode}
          onApplyPromo={props.onApplyPromo}
        />

        <section id="katalog-menu" className="scroll-mt-24 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--store-brand)]">
                Katalog Segar
              </p>
              <h2 className="mt-1 font-display-store text-3xl font-semibold sm:text-4xl">
                Menu Pilihan Kami
              </h2>
            </div>
            <span className="font-mono text-xs tabular-nums text-[var(--store-ink-muted)]">
              {products.length} produk tersedia
            </span>
          </div>

          <div className="sticky top-[61px] z-20">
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
          </div>

          {props.loadingProducts ? (
            <div className="grid grid-cols-3 gap-5 xl:grid-cols-4">
              <SkeletonBlock className="h-80 rounded-3xl" />
              <SkeletonBlock className="h-80 rounded-3xl" />
              <SkeletonBlock className="h-80 rounded-3xl" />
              <SkeletonBlock className="h-80 rounded-3xl" />
            </div>
          ) : props.productsError ? (
            <ErrorState message={props.productsError} onRetry={props.onRetryProducts} />
          ) : products.length === 0 ? (
            <EmptyState
              title="Menu tidak ditemukan"
              description="Coba ubah filter kategori, pencarian, atau pilih cabang lainnya."
            />
          ) : (
            <div className="grid grid-cols-3 gap-5 xl:grid-cols-4">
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

      <footer className="bg-[#211914] py-8 text-[#D8CBBF]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-6 text-xs lg:px-8">
          <span>
            © {new Date().getFullYear()} {storefront.business_name}. Semua pesanan diproses langsung oleh toko resmi.
          </span>
          {!storefront.white_label_enabled ? (
            <Link href="/" className="font-semibold text-amber-200 hover:underline">
              Didukung oleh Craftelist
            </Link>
          ) : null}
        </div>
      </footer>
    </div>
  );
}
