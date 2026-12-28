"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActionButton,
  CheckCircle2,
  Clock,
  EmptyState,
  ErrorState,
  ItemThumbnail,
  MoneyText,
  SkeletonBlock,
  StatusBadge,
  SurfaceCard,
} from "@craftelist/ui/primitives";
import {
  createPublicOrder,
  fetchPublicProducts,
  fetchPublicStorefront,
  makeIdemKey,
  type PublicOrderCreated,
  type PublicProduct,
  type PublicStorefront,
} from "@/lib/storefront-api";
import { PublicModifierSheet } from "./PublicModifierSheet";

interface KioskLine {
  key: string;
  productId: string;
  variantId: string;
  name: string;
  variantName: string;
  quantity: number;
  unitPrice: string;
  modifierIds: string[];
  modifierNames: string[];
  modifierDelta: string;
  notes?: string;
}

function lineUnit(line: Pick<KioskLine, "unitPrice" | "modifierDelta">): number {
  return Number(line.unitPrice || 0) + Number(line.modifierDelta || 0);
}

/**
 * Self-order touchscreen Kiosk (zero cashier token, zero PII exposed across customers).
 * Submits directly via `POST /api/v1/public/tenants/{slug}/orders`.
 */
export function KioskView({ slug }: { slug: string }) {
  const [storefront, setStorefront] = useState<PublicStorefront | null>(null);
  const [products, setProducts] = useState<PublicProduct[]>([]);
  const [outletId, setOutletId] = useState("");
  const [selected, setSelected] = useState<PublicProduct | null>(null);
  const [lines, setLines] = useState<KioskLine[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [created, setCreated] = useState<PublicOrderCreated | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitErr, setSubmitErr] = useState<string | null>(null);

  const load = useCallback(
    async (oid?: string) => {
      setLoading(true);
      setError(null);
      try {
        const sf = await fetchPublicStorefront(slug);
        setStorefront(sf.data);
        const target =
          oid ||
          outletId ||
          sf.data.outlets.find((o) => o.is_open)?.outlet_id ||
          sf.data.outlets[0]?.outlet_id ||
          "";
        setOutletId(target);
        const prod = await fetchPublicProducts(slug, { outletId: target || undefined, perPage: 50 });
        setProducts(prod.data.filter((p) => p.is_ready_stock_enabled && p.variants.some((v) => v.available)));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal memuat katalog kiosk.");
      } finally {
        setLoading(false);
      }
    },
    [slug, outletId],
  );

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const activeOutlet = useMemo(
    () => storefront?.outlets.find((o) => o.outlet_id === outletId) ?? null,
    [storefront, outletId],
  );
  const subtotal = useMemo(
    () => lines.reduce((sum, l) => sum + lineUnit(l) * l.quantity, 0),
    [lines],
  );

  async function submitOrder() {
    if (!outletId || lines.length === 0) return;
    if (!customerName.trim() || !customerPhone.trim()) {
      setSubmitErr("Isi nama panggilan dan nomor WhatsApp untuk konfirmasi pesanan.");
      return;
    }
    setSubmitting(true);
    setSubmitErr(null);
    try {
      const res = await createPublicOrder(
        slug,
        {
          outlet_id: outletId,
          order_type: "WALK_IN",
          fulfillment_type: "PICKUP",
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          privacy_consent_accepted: true,
          items: lines.map((l) => ({
            product_variant_id: l.variantId,
            qty: String(l.quantity),
            modifier_ids: l.modifierIds,
            notes: l.notes,
          })),
        },
        makeIdemKey("kiosk-ord"),
      );
      setCreated(res.data);
      setLines([]);
      setCustomerName("");
      setCustomerPhone("");
    } catch (e) {
      setSubmitErr(e instanceof Error ? e.message : "Gagal mengirim pesanan kiosk.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl space-y-4 p-6">
        <SkeletonBlock className="h-20 w-full rounded-2xl" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonBlock className="h-64 rounded-2xl" />
          <SkeletonBlock className="h-64 rounded-2xl" />
          <SkeletonBlock className="h-64 rounded-2xl" />
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-2xl p-8">
        <ErrorState message={error} onRetry={() => void load()} />
      </main>
    );
  }

  if (created) {
    const etaStr = created.estimated_ready_at
      ? new Date(created.estimated_ready_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
      : null;
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center p-6 text-center">
        <SurfaceCard className="w-full space-y-5 p-8">
          <CheckCircle2 className="mx-auto h-16 w-16 text-[var(--success-fg)]" />
          <h1 className="text-3xl font-bold">Pesanan Terkirim!</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Tunjukkan nomor ini kepada kasir untuk menyelesaikan pembayaran.
          </p>
          {created.queue_label ? (
            <div className="rounded-3xl border-2 border-[var(--primary)] bg-[var(--primary)]/10 p-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Nomor Antrian Anda
              </div>
              <div className="mt-1 font-mono text-6xl font-extrabold text-[var(--primary)] tabular-nums">
                #{created.queue_label}
              </div>
              {etaStr ? (
                <div className="mt-2 text-sm text-[var(--text-muted)]">
                  Estimasi siap ±{etaStr} WIB
                </div>
              ) : null}
            </div>
          ) : null}
          <div className="text-sm">
            No. Order: <strong className="font-mono">{created.order_no}</strong> · Total{" "}
            <MoneyText value={created.total_amount} className="font-bold tabular-nums" />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href={`/s/${slug}/orders/${created.order_no}?token=${encodeURIComponent(created.tracking_token)}`}
              className="flex min-h-12 flex-1 items-center justify-center rounded-xl border border-[var(--border)] text-sm font-semibold"
            >
              Lacak / Unggah Bukti
            </Link>
            <ActionButton type="button" className="min-h-12 flex-1" onClick={() => setCreated(null)}>
              Pesan Lagi
            </ActionButton>
          </div>
        </SurfaceCard>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] p-5 text-[var(--text)]">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">{storefront?.business_name} — Kiosk Pesan Mandiri</h1>
          <p className="text-xs text-[var(--text-muted)]">
            {activeOutlet ? `${activeOutlet.outlet_name} · ${activeOutlet.city}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge
            label={activeOutlet?.is_open ? "Buka" : "Tutup"}
            tone={activeOutlet?.is_open ? "success" : "danger"}
            dot
          />
          <Link
            href={`/s/${slug}`}
            className="inline-flex min-h-10 items-center rounded-xl border border-[var(--border)] px-3 text-xs font-semibold"
          >
            Mode Toko
          </Link>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
        <section>
          {products.length === 0 ? (
            <EmptyState
              title="Menu siap saji belum tersedia"
              description="Silakan hubungi kasir atau kunjungi kembali halaman toko."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((p) => {
                const minPrice = p.variants[0]?.selling_price ?? "0";
                const prep = p.variants[0]?.prep_time_minutes ?? 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelected(p)}
                    className="flex flex-col gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--primary)] hover:shadow-md"
                  >
                    <ItemThumbnail src={p.image_public_url} alt={p.name} size="lg" itemType="FINISHED_GOOD" />
                    <div className="flex-1">
                      <h2 className="text-base font-bold leading-snug">{p.name}</h2>
                      <div className="mt-1 flex items-center gap-1 text-xs text-[var(--text-muted)]">
                        <Clock className="h-3.5 w-3.5" />
                        {prep > 0 ? `±${prep} menit` : "Siap saji"}
                      </div>
                    </div>
                    <div className="flex items-center justify-between border-t border-[var(--border)] pt-2.5">
                      <MoneyText value={minPrice} className="font-mono text-base font-bold text-[var(--primary)] tabular-nums" />
                      <span className="rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-bold text-[var(--primary-fg)]">
                        Pilih
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <aside className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-sm lg:sticky lg:top-5 lg:self-start">
          <h2 className="text-lg font-bold">Pesanan Anda ({lines.reduce((s, l) => s + l.quantity, 0)})</h2>
          {lines.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--border)] py-8 text-center text-xs text-[var(--text-muted)]">
              Sentuh menu di kiri untuk mulai memesan.
            </p>
          ) : (
            <div className="max-h-[38vh] space-y-2 overflow-y-auto pr-1 text-xs">
              {lines.map((l, idx) => (
                <div key={l.key} className="rounded-xl border border-[var(--border)] p-3">
                  <div className="flex justify-between gap-2 font-semibold">
                    <span>{l.quantity}× {l.name} ({l.variantName})</span>
                    <MoneyText value={String(lineUnit(l) * l.quantity)} className="font-mono tabular-nums" />
                  </div>
                  {l.modifierNames.length > 0 ? (
                    <div className="mt-0.5 text-[var(--text-muted)]">+ {l.modifierNames.join(", ")}</div>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                    className="mt-1.5 text-[11px] font-semibold text-[var(--danger-fg)] hover:underline"
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="space-y-2 border-t border-[var(--border)] pt-3">
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nama panggilan Anda"
              className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 text-sm"
            />
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Nomor WhatsApp (mis. 0812...)"
              className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)] px-3 font-mono text-sm"
            />
          </div>

          {submitErr ? (
            <p className="rounded-xl bg-[var(--danger-bg)] px-3 py-2 text-xs font-medium text-[var(--danger-fg)]">
              {submitErr}
            </p>
          ) : null}

          <div className="flex items-center justify-between text-base font-bold">
            <span>Estimasi Subtotal</span>
            <MoneyText value={String(subtotal)} className="font-mono tabular-nums" />
          </div>

          <ActionButton
            type="button"
            disabled={submitting || lines.length === 0 || activeOutlet?.is_open === false}
            onClick={() => void submitOrder()}
            className="min-h-12 w-full text-sm"
          >
            {submitting
              ? "Mengirim Pesanan..."
              : activeOutlet?.is_open === false
                ? "Outlet Sedang Tutup"
                : "Kirim Pesanan & Ambil Antrian"}
          </ActionButton>
        </aside>
      </div>

      <PublicModifierSheet
        product={selected}
        onClose={() => setSelected(null)}
        onConfirm={(p) => {
          const key = `${p.variantId}::${[...p.modifierIds].sort().join(",")}`;
          setLines((prev) => {
            const idx = prev.findIndex((x) => x.key === key);
            if (idx >= 0) {
              return prev.map((x, i) => (i === idx ? { ...x, quantity: x.quantity + p.quantity } : x));
            }
            return [...prev, { ...p, key }];
          });
        }}
      />
    </div>
  );
}
