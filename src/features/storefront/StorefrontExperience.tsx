"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { EmptyState, ErrorState } from "@craftelist/ui/primitives";
import { useViewportMode } from "@/hooks/useViewportMode";
import {
  fetchPublicProducts,
  fetchPublicPromotions,
  fetchPublicQueueBoard,
  fetchPublicStorefront,
  type PublicProduct,
  type PublicPromotion,
  type PublicQueueBoard,
  type PublicStorefront,
} from "@/lib/storefront-api";
import { StorefrontThemeProvider } from "@/providers/StorefrontThemeProvider";
import { useStorefrontCartStore } from "@/stores/cart-store";
import { useRecentOrdersStore } from "@/stores/recent-orders-store";
import { CartDrawerOrSheet } from "./cart/CartDrawerOrSheet";
import { SingleOutletGuardDialog } from "./cart/SingleOutletGuardDialog";
import { type CategoryOption } from "./catalog/CategoryRail";
import { RecentOrdersDrawer } from "./orders/RecentOrdersDrawer";
import { PublicModifierSheet } from "./PublicModifierSheet";
import { DesktopShell, type StorefrontShellProps } from "./shells/DesktopShell";
import { MobileNativeShell } from "./shells/MobileNativeShell";
import { TabletShell } from "./shells/TabletShell";

interface StorefrontExperienceProps {
  slug: string;
  basePath: string;
  initialStorefront: PublicStorefront | null;
  initialProducts: PublicProduct[];
}

export function StorefrontExperience({
  slug,
  basePath,
  initialStorefront,
  initialProducts,
}: StorefrontExperienceProps) {
  const viewport = useViewportMode();
  const [storefront, setStorefront] = useState<PublicStorefront | null>(initialStorefront);
  const [sfError, setSfError] = useState<string | null>(null);
  const [products, setProducts] = useState<PublicProduct[]>(initialProducts);
  const [allCategories, setAllCategories] = useState<CategoryOption[]>(() => extractCategories(initialProducts));
  const [promotions, setPromotions] = useState<PublicPromotion[]>([]);
  const [queue, setQueue] = useState<PublicQueueBoard | null>(null);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);

  const defaultOutletId =
    initialStorefront?.outlets.find((o) => o.is_open)?.outlet_id ??
    initialStorefront?.outlets[0]?.outlet_id ??
    "";
  const [outletId, setOutletId] = useState(defaultOutletId);
  const [activeCategoryId, setActiveCategoryId] = useState("");
  const [fulfillment, setFulfillment] = useState<"" | "READY" | "PO">("");
  const [onlyBestSeller, setOnlyBestSeller] = useState(false);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");

  const [selectedProduct, setSelectedProduct] = useState<PublicProduct | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [pendingOutletId, setPendingOutletId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const cartItems = useStorefrontCartStore((s) => s.items);
  const cartPromo = useStorefrontCartStore((s) => s.promoCode);
  const addItem = useStorefrontCartStore((s) => s.addItem);
  const switchScope = useStorefrontCartStore((s) => s.switchScope);
  const wouldCrossScope = useStorefrontCartStore((s) => s.wouldCrossScope);
  const setPromoCode = useStorefrontCartStore((s) => s.setPromoCode);
  const recentOrdersCount = useRecentOrdersStore(
    (s) => s.bySlug[slug.trim().toLowerCase()]?.length ?? 0,
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  }, []);

  // Load storefront client-side only if SSR missed it
  const reloadStorefront = useCallback(async () => {
    setSfError(null);
    try {
      const res = await fetchPublicStorefront(slug);
      setStorefront(res.data);
      const nextOut =
        res.data.outlets.find((o) => o.is_open)?.outlet_id ??
        res.data.outlets[0]?.outlet_id ??
        "";
      setOutletId((prev) => prev || nextOut);
    } catch (e) {
      setSfError(e instanceof Error ? e.message : "Toko tidak ditemukan.");
    }
  }, [slug]);

  useEffect(() => {
    if (!initialStorefront) void reloadStorefront();
  }, [initialStorefront, reloadStorefront]);

  // Fetch promotions & live queue for active outlet
  useEffect(() => {
    if (!outletId) return;
    let alive = true;
    void fetchPublicPromotions(slug, outletId)
      .then((res) => {
        if (alive) setPromotions(res.data);
      })
      .catch(() => {});
    void fetchPublicQueueBoard(slug, outletId)
      .then((res) => {
        if (alive) setQueue(res.data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [slug, outletId]);

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    setProductsError(null);
    try {
      const res = await fetchPublicProducts(slug, {
        outletId: outletId || undefined,
        categoryId: activeCategoryId || undefined,
        fulfillment,
        search: search.trim() || undefined,
        sort: sort !== "featured" ? sort : undefined,
        perPage: 60,
      });
      setProducts(res.data);
      setAllCategories((prev) => mergeCategories(prev, extractCategories(res.data)));
    } catch (e) {
      setProductsError(e instanceof Error ? e.message : "Gagal memuat katalog produk.");
    } finally {
      setLoadingProducts(false);
    }
  }, [slug, outletId, activeCategoryId, fulfillment, search, sort]);

  useEffect(() => {
    const hasFilter = Boolean(activeCategoryId || fulfillment || search.trim() || sort !== "featured");
    if (!hasFilter && initialProducts.length > 0 && outletId === defaultOutletId) {
      setProducts(initialProducts);
      return;
    }
    const timer = window.setTimeout(() => void loadProducts(), search.trim() ? 280 : 0);
    return () => window.clearTimeout(timer);
  }, [activeCategoryId, fulfillment, search, sort, outletId, defaultOutletId, initialProducts, loadProducts]);

  const activeOutlet = useMemo(
    () => storefront?.outlets.find((o) => o.outlet_id === outletId) ?? storefront?.outlets[0] ?? null,
    [storefront, outletId],
  );
  const pendingOutlet = useMemo(
    () => storefront?.outlets.find((o) => o.outlet_id === pendingOutletId) ?? null,
    [storefront, pendingOutletId],
  );

  const visibleProducts = useMemo(
    () => (onlyBestSeller ? products.filter((p) => p.is_best_seller) : products),
    [products, onlyBestSeller],
  );

  const handleOutletChange = (nextId: string) => {
    if (!nextId || nextId === outletId) return;
    if (wouldCrossScope(slug, nextId)) {
      setPendingOutletId(nextId);
      return;
    }
    const nextName = storefront?.outlets.find((o) => o.outlet_id === nextId)?.outlet_name ?? null;
    switchScope(slug, nextId, nextName);
    setOutletId(nextId);
  };

  const handleQuickAdd = (product: PublicProduct) => {
    const targetOutletId = activeOutlet?.outlet_id;
    const variant = product.variants.find((v) => v.available);
    if (!targetOutletId || !variant) return;
    if (wouldCrossScope(slug, targetOutletId)) {
      setPendingOutletId(targetOutletId);
      return;
    }
    addItem(
      slug,
      targetOutletId,
      {
        productId: product.id,
        variantId: variant.id,
        variantName: variant.name,
        name: product.name,
        imageUrl: product.image_public_url ?? product.gallery_images?.[0] ?? null,
        quantity: 1,
        unitPrice: variant.selling_price,
        modifierIds: [],
        modifierNames: [],
        modifierDelta: "0.0000",
      },
      activeOutlet?.outlet_name ?? null,
    );
    showToast(`${product.name} ditambahkan ke keranjang.`);
  };

  if (sfError) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <ErrorState message={sfError} onRetry={() => void reloadStorefront()} />
      </main>
    );
  }
  if (!storefront) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <EmptyState
          title="Memuat toko..."
          description="Menghubungkan ke katalog resmi bakery pilihan Anda."
        />
      </main>
    );
  }

  const cartCount = cartItems.reduce((s, it) => s + it.quantity, 0);
  const shellProps: StorefrontShellProps = {
    storefront,
    activeOutlet,
    products: visibleProducts,
    categories: allCategories,
    promotions,
    queue,
    loadingProducts,
    productsError,
    cartCount,
    appliedPromoCode: cartPromo,
    activeCategoryId,
    fulfillment,
    onlyBestSeller,
    search,
    sort,
    kioskHref: `${basePath}/kiosk`,
    checkoutHref: `${basePath}/checkout`,
    basePath,
    recentOrdersCount,
    onOutletChange: handleOutletChange,
    onCategoryChange: setActiveCategoryId,
    onFulfillmentChange: setFulfillment,
    onToggleBestSeller: () => setOnlyBestSeller((v) => !v),
    onSearchChange: setSearch,
    onSortChange: setSort,
    onApplyPromo: (code) => {
      setPromoCode(code);
      showToast(`Voucher ${code} siap digunakan saat checkout.`);
    },
    onOpenCart: () => setCartOpen(true),
    onOpenCustomizer: setSelectedProduct,
    onQuickAdd: handleQuickAdd,
    onRetryProducts: () => void loadProducts(),
    onOpenOrdersDrawer: () => setOrdersOpen(true),
  };

  return (
    <StorefrontThemeProvider
      brandPrimaryColor={storefront.brand_primary_color}
      displayFontKey={storefront.display_font_key}
    >
      {viewport === "mobile" ? (
        <MobileNativeShell {...shellProps} />
      ) : viewport === "tablet" ? (
        <TabletShell {...shellProps} />
      ) : (
        <DesktopShell {...shellProps} />
      )}

      {toast ? (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#2D241F] px-4 py-2.5 text-xs font-semibold text-white shadow-xl md:bottom-6"
        >
          {toast}
        </div>
      ) : null}

      <PublicModifierSheet
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onConfirm={(payload) => {
          const targetOutletId = activeOutlet?.outlet_id;
          if (!targetOutletId) return;
          addItem(slug, targetOutletId, payload, activeOutlet?.outlet_name ?? null);
          showToast(`${payload.name} ditambahkan ke keranjang.`);
        }}
      />

      <CartDrawerOrSheet
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        checkoutHref={`${basePath}/checkout`}
        outletName={activeOutlet?.outlet_name ?? storefront.business_name}
      />

      <RecentOrdersDrawer
        open={ordersOpen}
        slug={slug}
        basePath={basePath}
        onClose={() => setOrdersOpen(false)}
      />

      <SingleOutletGuardDialog
        open={Boolean(pendingOutlet)}
        currentOutletName={activeOutlet?.outlet_name ?? "cabang sebelumnya"}
        targetOutletName={pendingOutlet?.outlet_name ?? "cabang baru"}
        itemCount={cartCount}
        onCancel={() => setPendingOutletId(null)}
        onConfirm={() => {
          if (pendingOutlet) {
            switchScope(slug, pendingOutlet.outlet_id, pendingOutlet.outlet_name);
            setOutletId(pendingOutlet.outlet_id);
          }
          setPendingOutletId(null);
        }}
      />
    </StorefrontThemeProvider>
  );
}

function extractCategories(items: PublicProduct[]): CategoryOption[] {
  const map = new Map<string, string>();
  for (const p of items) {
    if (p.category_id && p.category_name) {
      map.set(p.category_id, p.category_name);
    }
  }
  return Array.from(map.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name, "id"));
}

function mergeCategories(a: CategoryOption[], b: CategoryOption[]): CategoryOption[] {
  const map = new Map<string, string>();
  for (const item of [...a, ...b]) map.set(item.id, item.name);
  return Array.from(map.entries())
    .map(([id, name]) => ({ id, name }))
    .sort((x, y) => x.name.localeCompare(y.name, "id"));
}
