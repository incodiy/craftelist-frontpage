"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  EmptyState,
  ErrorState,
  Phone,
  Printer,
  RefreshCw,
  SkeletonBlock,
  StatusBadge,
  STOREFRONT_THEME_COOKIE_NAME,
  ThemeToggle,
} from "@craftelist/ui/primitives";
import { buildWhatsappLink } from "@/lib/hours";
import { formatIdr } from "@/lib/money";
import {
  fetchPublicStorefront,
  trackPublicOrder,
  type PublicOrderStatus,
  type PublicStorefront,
} from "@/lib/storefront-api";
import { StorefrontThemeProvider } from "@/providers/StorefrontThemeProvider";
import { GuestPaymentInstructions } from "./GuestPaymentInstructions";

interface GuestOrderTrackingViewProps {
  slug: string;
  orderNo: string;
  initialToken: string;
  basePath: string;
}

const PROGRESS_STEPS = [
  { key: "PENDING_PAYMENT", label: "Menunggu Bayar" },
  { key: "AWAITING_VERIFICATION", label: "Verifikasi" },
  { key: "CONFIRMED", label: "Dikonfirmasi" },
  { key: "IN_PRODUCTION", label: "Diproses" },
  { key: "READY", label: "Siap Diambil" },
  { key: "COMPLETED", label: "Selesai" },
];

const STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Menunggu Pembayaran",
  AWAITING_VERIFICATION: "Menunggu Verifikasi",
  CONFIRMED: "Dikonfirmasi Toko",
  IN_PRODUCTION: "Sedang Dipanggang / Disiapkan",
  READY: "Siap Diambil / Diantar",
  COMPLETED: "Pesanan Selesai",
  EXPIRED: "Kedaluwarsa",
  VOIDED: "Dibatalkan",
  REFUNDED: "Dana Dikembalikan",
};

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

  const loadOrder = async (tok: string, silent = false) => {
    if (!tok.trim()) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const [ordRes, sfRes] = await Promise.all([
        trackPublicOrder(slug, orderNo, tok.trim()),
        fetchPublicStorefront(slug),
      ]);
      setOrder(ordRes.data);
      setStorefront(sfRes.data);
    } catch (e) {
      if (!silent) setError(e instanceof Error ? e.message : "Gagal melacak pesanan.");
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialToken) return;
    void loadOrder(initialToken);
    const id = window.setInterval(() => void loadOrder(initialToken, true), 30_000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, orderNo, initialToken]);

  const body = !order && !loading && !error ? (
    <main className="mx-auto max-w-xl space-y-4 px-4 py-12">
      <EmptyState
        title={`Lacak Pesanan #${orderNo}`}
        description="Masukkan token pelacakan yang diberikan setelah Anda membuat pesanan."
      />
      <div className="flex gap-2">
        <input
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="Token pelacakan pesanan"
          className="min-h-11 flex-1 rounded-xl border border-[var(--store-border)] bg-[var(--store-surface)] px-3 text-sm"
        />
        <button
          type="button"
          onClick={() => void loadOrder(token)}
          className="min-h-11 cursor-pointer rounded-xl bg-[var(--store-brand)] px-5 text-sm font-semibold text-[var(--store-brand-fg)]"
        >
          Lacak
        </button>
      </div>
    </main>
  ) : loading ? (
    <SkeletonBlock className="mx-auto my-8 h-72 max-w-xl rounded-3xl" />
  ) : error ? (
    <main className="mx-auto max-w-xl px-4 py-12">
      <ErrorState message={error} onRetry={() => void loadOrder(token)} />
    </main>
  ) : order ? (
    <GuestTrackingBody
      slug={slug}
      order={order}
      token={token}
      storefront={storefront}
      basePath={basePath}
      onRefresh={() => void loadOrder(token)}
      onPaymentSubmitted={setOrder}
    />
  ) : null;

  return (
    <StorefrontThemeProvider
      brandPrimaryColor={storefront?.brand_primary_color}
      displayFontKey={storefront?.display_font_key}
    >
      {body}
    </StorefrontThemeProvider>
  );
}

function GuestTrackingBody({
  slug,
  order,
  token,
  storefront,
  basePath,
  onRefresh,
  onPaymentSubmitted,
}: {
  slug: string;
  order: PublicOrderStatus;
  token: string;
  storefront: PublicStorefront | null;
  basePath: string;
  onRefresh: () => void;
  onPaymentSubmitted: (next: PublicOrderStatus) => void;
}) {
  const isTerminalNegative = ["EXPIRED", "VOIDED", "REFUNDED"].includes(order.status);
  const currentIdx = PROGRESS_STEPS.findIndex((s) => s.key === order.status);
  const waHref = buildWhatsappLink(
    storefront?.outlets.find((o) => o.outlet_id === order.outlet_id)?.whatsapp_number ||
      storefront?.whatsapp_number,
    `Halo ${storefront?.business_name ?? "Toko"}, saya ingin menanyakan status pesanan #${order.order_no}.`,
  );

  return (
    <div className="min-h-screen bg-[var(--store-canvas)] text-[var(--store-ink)]">
      <header className="no-print sticky top-0 z-20 border-b border-[var(--store-border)] bg-[var(--store-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-2 px-4 py-3">
          <Link href={basePath || "/"} className="inline-flex items-center gap-1.5 text-xs font-semibold hover:text-[var(--store-brand)]">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Kembali ke Toko
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              aria-label="Segarkan status"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--store-border)]"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Cetak struk"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--store-border)]"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
            </button>
            <ThemeToggle cookieName={STOREFRONT_THEME_COOKIE_NAME} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
        <section className="space-y-4 rounded-3xl border border-[var(--store-border)] bg-[var(--store-surface)] p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--store-ink-muted)]">
                {storefront?.business_name ?? "Pesanan Bakery"}
              </p>
              <h1 className="font-display-store text-2xl font-semibold">
                Pesanan #{order.order_no}
              </h1>
            </div>
            <StatusBadge
              label={STATUS_LABEL[order.status] ?? order.status}
              tone={
                isTerminalNegative
                  ? "danger"
                  : order.status === "CONFIRMED" || order.status === "READY" || order.status === "COMPLETED"
                    ? "success"
                    : "warning"
              }
              dot
            />
          </div>

          {order.queue_label ? (
            <div className="rounded-2xl border border-[var(--store-brand)]/35 bg-[var(--store-brand)]/10 p-4 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--store-ink-muted)]">
                Nomor Antrian
              </p>
              <p className="font-mono text-4xl font-extrabold tabular-nums text-[var(--store-brand)]">
                #{order.queue_label}
              </p>
              {order.estimated_ready_at ? (
                <p className="mt-1 text-xs text-[var(--store-ink-muted)]">
                  Estimasi siap ±{" "}
                  {new Date(order.estimated_ready_at).toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              ) : null}
            </div>
          ) : null}

          {!isTerminalNegative ? (
            <div className="grid grid-cols-3 gap-2 pt-1 sm:grid-cols-6">
              {PROGRESS_STEPS.map((st, idx) => {
                const done = currentIdx >= idx;
                return (
                  <div key={st.key} className="space-y-1 text-center">
                    <div
                      className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${
                        done
                          ? "bg-[var(--store-brand)] text-[var(--store-brand-fg)]"
                          : "bg-[var(--store-surface-soft)] text-[var(--store-ink-muted)]"
                      }`}
                    >
                      {done ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : idx + 1}
                    </div>
                    <p className="text-[10px] leading-tight text-[var(--store-ink-muted)]">
                      {st.label}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : null}

          <div className="space-y-2 border-t border-[var(--store-border)] pt-4 text-xs">
            {order.items.map((it, idx) => (
              <div key={idx} className="flex justify-between gap-2">
                <span>
                  {Number(it.qty)}× {it.name_snapshot}
                  {it.notes ? <span className="text-[var(--store-ink-muted)]"> ({it.notes})</span> : null}
                </span>
                <span className="font-mono tabular-nums">{formatIdr(it.line_total)}</span>
              </div>
            ))}
          </div>

          <dl className="space-y-1 border-t border-[var(--store-border)] pt-3 text-sm">
            <div className="flex justify-between font-bold">
              <dt>Total Tagihan</dt>
              <dd className="font-mono tabular-nums">{formatIdr(order.total_amount)}</dd>
            </div>
            <div className="flex justify-between text-xs text-[var(--store-ink-muted)]">
              <dt>Sudah Dibayar</dt>
              <dd className="font-mono tabular-nums">{formatIdr(order.paid_amount)}</dd>
            </div>
            <div className="flex justify-between text-xs font-semibold text-[var(--store-brand)]">
              <dt>Sisa Tagihan</dt>
              <dd className="font-mono tabular-nums">{formatIdr(order.balance_due)}</dd>
            </div>
          </dl>

          {waHref ? (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="no-print inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 text-xs font-semibold text-white transition hover:bg-emerald-800"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              Konfirmasi via WhatsApp Cabang
            </a>
          ) : null}
        </section>

        {storefront ? (
          <div className="no-print">
            <GuestPaymentInstructions
              slug={slug}
              order={order}
              token={token}
              paymentMethods={storefront.payment_methods}
              onSubmitted={onPaymentSubmitted}
            />
          </div>
        ) : null}
      </main>
    </div>
  );
}
