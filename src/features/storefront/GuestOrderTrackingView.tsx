"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  EmptyState,
  ErrorState,
  MoneyText,
  SkeletonBlock,
  StatusBadge,
  SurfaceCard,
} from "@craftelist/ui/primitives";
import {
  fetchPublicStorefront,
  trackPublicOrder,
  type PublicOrderStatus,
  type PublicStorefront,
} from "@/lib/storefront-api";
import { GuestPaymentInstructions } from "./GuestPaymentInstructions";

interface GuestOrderTrackingViewProps {
  slug: string;
  orderNo: string;
  initialToken: string;
  basePath: string;
}

export function GuestOrderTrackingView({
  slug,
  orderNo,
  initialToken,
  basePath,
}: GuestOrderTrackingViewProps) {
  const [token, setToken] = useState(initialToken);
  const [order, setOrder] = useState<PublicOrderStatus | null>(null);
  const [storefront, setStorefront] = useState<PublicStorefront | null>(null);
  const [loading, setLoading] = useState(Boolean(initialToken));
  const [error, setError] = useState<string | null>(null);

  const loadOrder = async (tok: string) => {
    if (!tok.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const [ordRes, sfRes] = await Promise.all([
        trackPublicOrder(slug, orderNo, tok.trim()),
        fetchPublicStorefront(slug),
      ]);
      setOrder(ordRes.data);
      setStorefront(sfRes.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal melacak pesanan.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialToken) void loadOrder(initialToken);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, orderNo, initialToken]);

  if (!order && !loading && !error) {
    return (
      <main className="mx-auto max-w-xl space-y-4 px-4 py-10">
        <EmptyState
          title={`Lacak Pesanan ${orderNo}`}
          description="Masukkan token pelacakan yang diberikan saat checkout."
        />
        <div className="flex gap-2">
          <input
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Token pelacakan pesanan"
            className="min-h-11 flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] px-3 text-sm"
          />
          <button
            type="button"
            onClick={() => void loadOrder(token)}
            className="min-h-11 rounded-lg bg-[var(--accent)] px-4 text-sm font-semibold text-white"
          >
            Lacak
          </button>
        </div>
      </main>
    );
  }

  if (loading) return <SkeletonBlock className="mx-auto my-8 h-64 max-w-xl" />;
  if (error) {
    return (
      <main className="mx-auto max-w-xl px-4 py-10">
        <ErrorState message={error} onRetry={() => void loadOrder(token)} />
      </main>
    );
  }
  if (!order) return null;

  return (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-6">
      <div className="flex items-center justify-between gap-2">
        <Link href={basePath || "/"} className="text-xs font-semibold underline">
          ← Kembali ke Toko
        </Link>
        <StatusBadge label={order.status} tone={order.status === "CONFIRMED" || order.status === "COMPLETED" ? "success" : "warning"} />
      </div>

      <SurfaceCard className="space-y-3 p-4 text-sm">
        <h1 className="text-xl font-bold">Pesanan #{order.order_no}</h1>
        {order.queue_label ? (
          <div className="rounded-xl border border-[var(--primary)]/40 bg-[var(--primary)]/10 p-3 text-center">
            <div className="text-[11px] font-semibold uppercase text-[var(--text-muted)]">Nomor Antrian</div>
            <div className="font-mono text-3xl font-extrabold text-[var(--primary)] tabular-nums">
              #{order.queue_label}
            </div>
            {order.estimated_ready_at ? (
              <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                Estimasi siap ±{" "}
                {new Date(order.estimated_ready_at).toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                WIB
              </div>
            ) : null}
          </div>
        ) : null}
        <p className="text-xs text-[var(--text-muted)]">
          {order.order_type} · {order.fulfillment_type}
          {order.pickup_date ? ` · Ambil ${order.pickup_date}` : ""}
        </p>

        <div className="space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
          {order.items.map((it, idx) => (
            <div key={idx} className="flex justify-between gap-2">
              <span>{Number(it.qty)}× {it.name_snapshot}</span>
              <MoneyText value={it.line_total} className="tabular-nums" />
            </div>
          ))}
        </div>

        <div className="space-y-1 border-t border-[var(--border-subtle)] pt-3">
          <div className="flex justify-between font-bold">
            <span>Total</span>
            <MoneyText value={order.total_amount} className="tabular-nums" />
          </div>
          <div className="flex justify-between text-xs text-[var(--text-muted)]">
            <span>Terbayar</span>
            <MoneyText value={order.paid_amount} className="tabular-nums" />
          </div>
        </div>
      </SurfaceCard>

      {storefront ? (
        <GuestPaymentInstructions
          slug={slug}
          order={order}
          token={token}
          paymentMethods={storefront.payment_methods}
          onSubmitted={setOrder}
        />
      ) : null}
    </main>
  );
}
