"use client";

import { ActionButton, SurfaceCard } from "@craftelist/ui/primitives";
import type { PublicOutlet } from "@/lib/storefront-api";

interface StoreClosedBannerProps {
  currentOutlet: PublicOutlet;
  otherOpenOutlets: PublicOutlet[];
  onSwitchOutlet: (outletId: string) => void;
}

/**
 * Sterile Space A banner: only suggests other open branches of the SAME brand
 * or future PO slots — never recommends competing tenants.
 */
export function StoreClosedBanner({
  currentOutlet,
  otherOpenOutlets,
  onSwitchOutlet,
}: StoreClosedBannerProps) {
  if (currentOutlet.is_open) return null;
  return (
    <SurfaceCard className="border-amber-500/40 bg-amber-500/10 p-4 text-sm">
      <p className="font-semibold">
        Cabang {currentOutlet.outlet_name} sedang tutup untuk pengambilan hari ini.
      </p>
      <p className="mt-1 text-xs text-[var(--text-muted)]">
        Anda tetap dapat memesan Pre-Order untuk jadwal berikutnya
        {otherOpenOutlets.length > 0 ? " atau pilih cabang lain kami yang sedang buka." : "."}
      </p>
      {otherOpenOutlets.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {otherOpenOutlets.map((o) => (
            <ActionButton
              key={o.outlet_id}
              type="button"
              onClick={() => onSwitchOutlet(o.outlet_id)}
            >
              Pindah ke {o.outlet_name}
            </ActionButton>
          ))}
        </div>
      ) : null}
    </SurfaceCard>
  );
}
