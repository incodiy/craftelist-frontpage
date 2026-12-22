"use client";

import Link from "next/link";
import { ThemeToggle } from "@craftelist/ui/primitives";
import type { PublicOutlet } from "@/lib/storefront-api";

interface GlassStoreHeaderProps {
  slug: string;
  businessName: string;
  logoPublicUrl?: string | null;
  outlets: PublicOutlet[];
  activeOutletId: string;
  onSelectOutlet: (outletId: string) => void;
  cartCount: number;
  basePath: string;
}

export function GlassStoreHeader({
  businessName,
  logoPublicUrl,
  outlets,
  activeOutletId,
  onSelectOutlet,
  cartCount,
  basePath,
}: GlassStoreHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface)]/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href={basePath || "/"} className="flex items-center gap-3">
          {logoPublicUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoPublicUrl}
              alt={businessName}
              className="h-10 w-10 rounded-full border border-[var(--border-subtle)] object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent)]/15 text-sm font-bold text-[var(--accent)]">
              {businessName.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div>
            <p className="text-base font-bold leading-tight">{businessName}</p>
            <p className="text-xs text-[var(--text-muted)]">Toko Resmi · Pesan Langsung</p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          {outlets.length > 0 ? (
            <select
              aria-label="Pilih cabang outlet"
              value={activeOutletId}
              onChange={(e) => onSelectOutlet(e.target.value)}
              className="min-h-11 rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] px-3 text-sm"
            >
              {outlets.map((o) => (
                <option key={o.outlet_id} value={o.outlet_id}>
                  {o.outlet_name} ({o.is_open ? "Buka" : "Tutup"})
                </option>
              ))}
            </select>
          ) : null}
          <ThemeToggle />
          <Link
            href={`${basePath}/checkout`}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white"
          >
            <span>Keranjang</span>
            <span className="rounded-full bg-white/20 px-2 py-0.5 text-xs">{cartCount}</span>
          </Link>
        </div>
      </div>
    </header>
  );
}
