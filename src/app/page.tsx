import { StatusBadge, SurfaceCard } from "@craftelist/ui/primitives";

export default function FrontpageHomePage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <SurfaceCard elevated className="space-y-3 p-6">
        <StatusBadge label="Storefront Publik" tone="warning" />
        <h1 className="text-2xl font-bold">Craftelist Storefront & Tracking</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Katalog publik Ruang A steril, pemesanan Pre-Order, dan pelacakan pesanan pelanggan.
        </p>
      </SurfaceCard>
    </main>
  );
}
