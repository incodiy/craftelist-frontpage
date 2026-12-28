"use client";

import Link from "next/link";
import { ArrowRight, ReceiptText, X } from "@craftelist/ui/primitives";
import { formatIdr } from "@/lib/money";
import { useRecentOrdersStore, type RecentGuestOrder } from "@/stores/recent-orders-store";

const EMPTY_ORDERS: RecentGuestOrder[] = [];

interface RecentOrdersDrawerProps {
  open: boolean;
  slug: string;
  basePath: string;
  onClose: () => void;
}

export function RecentOrdersDrawer({
  open,
  slug,
  basePath,
  onClose,
}: RecentOrdersDrawerProps) {
  const orders = useRecentOrdersStore(
    (s) => s.bySlug[slug.trim().toLowerCase()] ?? EMPTY_ORDERS,
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-black/50 backdrop-blur-xs md:items-stretch"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Pesanan Saya"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[82vh] w-full flex-col rounded-t-3xl border border-[var(--store-border)] bg-[var(--store-surface)] shadow-2xl md:h-full md:max-h-none md:max-w-md md:rounded-l-3xl md:rounded-tr-none"
      >
        <div className="flex items-center justify-between gap-2 border-b border-[var(--store-border)] px-5 py-4">
          <div className="flex items-center gap-2">
            <ReceiptText className="h-5 w-5 text-[var(--store-brand)]" aria-hidden="true" />
            <div>
              <h2 className="font-display-store text-lg font-semibold leading-none">
                Pesanan Saya
              </h2>
              <p className="mt-0.5 text-[11px] text-[var(--store-ink-muted)]">
                Tersimpan di perangkat ini khusus untuk toko ini.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar pesanan"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--store-border)]"
          >
            <X className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--store-border)] px-6 py-12 text-center">
              <p className="font-display-store text-base font-semibold">Belum ada pesanan</p>
              <p className="mt-1 text-xs text-[var(--store-ink-muted)]">
                Nomor pesanan dan tautan pelacakan Anda akan muncul di sini setelah checkout.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((ord) => (
                <Link
                  key={ord.orderNo}
                  href={`${basePath}/orders/${encodeURIComponent(ord.orderNo)}?token=${encodeURIComponent(ord.trackingToken)}`}
                  onClick={onClose}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--store-border)] bg-[var(--store-canvas)]/70 p-4 transition hover:border-[var(--store-brand)]"
                >
                  <div className="min-w-0">
                    <p className="font-mono text-sm font-bold text-[var(--store-ink)]">
                      #{ord.orderNo}
                    </p>
                    <p className="text-[11px] text-[var(--store-ink-muted)]">
                      {ord.outletName ? `${ord.outletName} · ` : ""}
                      {new Date(ord.createdAt).toLocaleString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    <p className="mt-1 font-mono text-xs font-bold tabular-nums text-[var(--store-brand)]">
                      {formatIdr(ord.totalAmount)}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[var(--store-brand)]" aria-hidden="true" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
