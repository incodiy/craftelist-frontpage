"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  EmptyState,
  ErrorState,
  SkeletonBlock,
  StatusBadge,
} from "@craftelist/ui/primitives";
import {
  fetchPublicProducts,
  fetchPublicStorefront,
  type PublicProduct,
  type PublicStorefront,
} from "@/lib/storefront-api";
import { useStorefrontCartStore } from "@/stores/cart-store";
import { GlassStoreHeader } from "./GlassStoreHeader";
import { PublicModifierSheet } from "./PublicModifierSheet";
import { PublicProductGrid } from "./PublicProductGrid";
import { StoreClosedBanner } from "./StoreClosedBanner";

interface StorefrontHomeProps {
  slug: string;
  basePath: string;
}

export function StorefrontHome({ slug, basePath }: StorefrontHomeProps) {
  const [storefront, setStorefront] = useState<PublicStorefront | null>(null);
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [activeOutletId, setActiveOutletId] = useState("");
  const [selectedProduct, setSelectedProduct] = useState<PublicProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const items = useStorefrontCartStore((s) => s.items);
  const cartOutletId = useStorefrontCartStore((s) => s.outletId);
  const addItem = useStorefrontCartStore((s) => s.addItem);
  const switchScope = useStorefrontCartStore((s) => s.switchScope);

  const loadData = async (outletOverride?: string) => {
    setLoading(true);
    setError(null);
    try {
      const sfRes = await fetchPublicStorefront(slug);
      setStorefront(sfRes.data);
      const nextOutlet =
        outletOverride ||
        activeOutletId ||
        sfRes.data.outlets.find((o) => o.is_open)?.outlet_id ||
        sfRes.data.outlets[0]?.outlet_id ||
        "";
      setActiveOutletId(nextOutlet);
      const prodRes = await fetchPublicProducts(slug, {
        outletId: nextOutlet || undefined,
        perPage: 50,
      });
      setProducts(prodRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat etalase toko.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const activeOutlet = useMemo(
    () => storefront?.outlets.find((o) => o.outlet_id === activeOutletId) ?? null,
    [storefront, activeOutletId],
  );
  const otherOpenOutlets = useMemo(
    () =>
      storefront?.outlets.filter((o) => o.outlet_id !== activeOutletId && o.is_open) ?? [],
    [storefront, activeOutletId],
  );
  const cartCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items],
  );

  const handleOutletSwitch = (nextOutletId: string) => {
    if (cartOutletId && cartOutletId !== nextOutletId && items.length > 0) {
      const confirmed = window.confirm(
        "Berpindah cabang akan mengosongkan keranjang Anda (aturan 1 outlet per checkout). Lanjutkan?",
      );
      if (!confirmed) return;
      switchScope(slug, nextOutletId);
    }
    setActiveOutletId(nextOutletId);
    void loadData(nextOutletId);
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl space-y-4 px-4 py-8">
        <SkeletonBlock className="h-16 w-full" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonBlock className="h-64 w-full" />
          <SkeletonBlock className="h-64 w-full" />
          <SkeletonBlock className="h-64 w-full" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <ErrorState message={error} onRetry={() => void loadData()} />
      </main>
    );
  }

  if (!storefront) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState title="Toko tidak ditemukan" description="Periksa kembali alamat etalase toko." />
      </main>
    );
  }

  return (
    <div className="min-h-screen pb-24">
      <GlassStoreHeader
        slug={slug}
        businessName={storefront.business_name}
        logoPublicUrl={storefront.logo_public_url}
        outlets={storefront.outlets}
        activeOutletId={activeOutletId}
        onSelectOutlet={handleOutletSwitch}
        cartCount={cartCount}
        basePath={basePath}
      />

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        {notice ? (
          <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-medium">
            {notice}
          </div>
        ) : null}

        {activeOutlet ? (
          <StoreClosedBanner
            currentOutlet={activeOutlet}
            otherOpenOutlets={otherOpenOutlets}
            onSwitchOutlet={handleOutletSwitch}
          />
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">Katalog Segar {storefront.business_name}</h1>
            <p className="text-xs text-[var(--text-muted)]">
              {activeOutlet ? `${activeOutlet.outlet_name} · ${activeOutlet.city}` : "Pilih cabang"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`${basePath}/kiosk`}
              className="inline-flex min-h-8 items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold hover:border-[var(--primary)]"
            >
              Mode Kiosk
            </Link>
            <StatusBadge label="Ruang A Steril" tone="success" />
          </div>
        </div>

        <PublicProductGrid products={products} onSelect={setSelectedProduct} />
      </main>

      {cartCount > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--surface)]/95 p-3 backdrop-blur sm:hidden">
          <Link
            href={`${basePath}/checkout`}
            className="flex min-h-12 w-full items-center justify-between rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-white"
          >
            <span>Lihat Keranjang</span>
            <span>{cartCount} item →</span>
          </Link>
        </div>
      ) : null}

      <PublicModifierSheet
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onConfirm={(payload) => {
          if (!activeOutletId) return;
          addItem(slug, activeOutletId, payload);
          setNotice(`${payload.name} (${payload.variantName}) ditambahkan ke keranjang.`);
          setTimeout(() => setNotice(null), 2500);
        }}
      />
    </div>
  );
}
