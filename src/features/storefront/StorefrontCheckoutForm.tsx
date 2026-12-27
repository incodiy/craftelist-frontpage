"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ActionButton,
  EmptyState,
  ErrorState,
  MoneyText,
  SkeletonBlock,
  SurfaceCard,
} from "@craftelist/ui/primitives";
import {
  computeStorefrontCheckoutPreview,
  createPublicOrder,
  fetchPublicPromotions,
  fetchPublicStorefront,
  makeIdemKey,
  type PublicPromotion,
  type PublicStorefront,
} from "@/lib/storefront-api";
import { useStorefrontCartStore } from "@/stores/cart-store";

interface StorefrontCheckoutFormProps {
  slug: string;
  basePath: string;
}

export function StorefrontCheckoutForm({ slug, basePath }: StorefrontCheckoutFormProps) {
  const router = useRouter();
  const { items, outletId, updateQty, removeItem, clear } = useStorefrontCartStore();
  const [storefront, setStorefront] = useState<PublicStorefront | null>(null);
  const [promos, setPromos] = useState<PublicPromotion[]>([]);
  const [promoCode, setPromoCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitErr, setSubmitErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [orderType, setOrderType] = useState<"PRE_ORDER" | "WALK_IN">("PRE_ORDER");
  const [fulfillment, setFulfillment] = useState<"PICKUP" | "DELIVERY">("PICKUP");
  const [pickupDate, setPickupDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [zoneId, setZoneId] = useState("");
  const [address, setAddress] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        const [res, promoRes] = await Promise.all([
          fetchPublicStorefront(slug),
          fetchPublicPromotions(slug, outletId).catch(() => ({ data: [] as PublicPromotion[] })),
        ]);
        setStorefront(res.data);
        setPromos(promoRes.data ?? []);
        const targetOutlet = outletId || res.data.outlets[0]?.outlet_id;
        const firstZone = res.data.delivery_zones.find((z) => z.outlet_id === targetOutlet);
        if (firstZone) setZoneId(firstZone.id);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat data checkout.");
      } finally {
        setLoading(false);
      }
    })();
  }, [slug, outletId]);

  const activeOutletId = outletId || storefront?.outlets[0]?.outlet_id || "";
  const zones = useMemo(
    () => storefront?.delivery_zones.filter((z) => z.outlet_id === activeOutletId) ?? [],
    [storefront, activeOutletId],
  );
  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, i) => sum + (Number(i.unitPrice) + Number(i.modifierDelta)) * i.quantity,
        0,
      ),
    [items],
  );
  const deliveryFee =
    fulfillment === "DELIVERY"
      ? Number(zones.find((z) => z.id === zoneId)?.flat_fee ?? 0)
      : 0;
  const totalQty = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const matchedPromo = useMemo(
    () => promos.find((p) => p.code.toUpperCase() === promoCode.trim().toUpperCase()) ?? null,
    [promos, promoCode],
  );
  const preview = useMemo(
    () =>
      computeStorefrontCheckoutPreview({
        subtotal,
        deliveryFee,
        totalQty,
        promo: matchedPromo,
        taxEnabled: Boolean(storefront?.tax_enabled),
        taxRatePct: Number(storefront?.tax_rate_pct ?? 0),
        serviceChargePct: Number(storefront?.service_charge_pct ?? 0),
      }),
    [subtotal, deliveryFee, totalQty, matchedPromo, storefront],
  );

  if (loading) return <SkeletonBlock className="mx-auto my-8 h-64 max-w-2xl" />;
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;
  if (items.length === 0) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <EmptyState
          title="Keranjang masih kosong"
          description="Pilih produk terlebih dahulu di halaman toko."
        />
        <button
          type="button"
          onClick={() => router.push(basePath || "/")}
          className="mt-4 min-h-11 rounded-lg border border-[var(--border-subtle)] px-4 text-sm font-semibold"
        >
          ← Kembali ke Katalog
        </button>
      </main>
    );
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitErr(null);
    setSubmitting(true);
    try {
      const res = await createPublicOrder(
        slug,
        {
          outlet_id: activeOutletId,
          order_type: orderType,
          fulfillment_type: fulfillment,
          pickup_date: orderType === "PRE_ORDER" ? pickupDate : undefined,
          delivery_zone_id: fulfillment === "DELIVERY" && zoneId ? zoneId : undefined,
          delivery_address: fulfillment === "DELIVERY" ? address.trim() : undefined,
          notes: notes.trim() || undefined,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          promo_code: promoCode.trim() || undefined,
          items: items.map((i) => ({
            product_variant_id: i.variantId,
            qty: String(i.quantity),
            modifier_ids: i.modifierIds,
            notes: i.notes,
          })),
        },
        makeIdemKey("sf-ord"),
      );
      clear();
      router.push(
        `${basePath}/orders/${encodeURIComponent(res.data.order_no)}?token=${encodeURIComponent(res.data.tracking_token)}`,
      );
    } catch (err) {
      setSubmitErr(err instanceof Error ? err.message : "Gagal membuat pesanan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl space-y-5 px-4 py-6">
      <h1 className="text-2xl font-bold">Checkout Pesanan</h1>

      <SurfaceCard className="space-y-3 p-4">
        <p className="text-xs font-semibold uppercase text-[var(--text-muted)]">Ringkasan Keranjang</p>
        {items.map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2 text-sm last:border-0">
            <div>
              <p className="font-semibold">{item.name} · {item.variantName}</p>
              {item.modifierNames.length > 0 ? (
                <p className="text-xs text-[var(--text-muted)]">+ {item.modifierNames.join(", ")}</p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => updateQty(item.key, item.quantity - 1)} className="h-9 w-9 rounded border border-[var(--border-subtle)]">-</button>
              <span className="w-6 text-center tabular-nums">{item.quantity}</span>
              <button type="button" onClick={() => updateQty(item.key, item.quantity + 1)} className="h-9 w-9 rounded border border-[var(--border-subtle)]">+</button>
              <button type="button" onClick={() => removeItem(item.key)} className="text-xs text-rose-600">Hapus</button>
            </div>
          </div>
        ))}
        <div className="space-y-1 border-t border-[var(--border-subtle)] pt-2 text-sm">
          <div className="flex justify-between">
            <span>Estimasi Subtotal</span>
            <MoneyText value={preview.subtotal.toFixed(4)} className="font-mono font-semibold tabular-nums" />
          </div>
          {preview.discount > 0 ? (
            <div className="flex justify-between text-emerald-700">
              <span>Diskon Voucher ({matchedPromo?.code})</span>
              <span className="font-mono tabular-nums">-Rp {Math.round(preview.discount).toLocaleString("id-ID")}</span>
            </div>
          ) : null}
          {preview.serviceCharge > 0 ? (
            <div className="flex justify-between">
              <span>Service Charge ({storefront?.service_charge_pct}%)</span>
              <MoneyText value={preview.serviceCharge.toFixed(4)} className="font-mono tabular-nums" />
            </div>
          ) : null}
          {preview.tax > 0 ? (
            <div className="flex justify-between">
              <span>Pajak PB1/PPN ({storefront?.tax_rate_pct}%)</span>
              <MoneyText value={preview.tax.toFixed(4)} className="font-mono tabular-nums" />
            </div>
          ) : null}
          {preview.deliveryFee > 0 ? (
            <div className="flex justify-between">
              <span>Ongkir Zona</span>
              <MoneyText value={preview.deliveryFee.toFixed(4)} className="font-mono tabular-nums" />
            </div>
          ) : null}
          <div className="flex justify-between border-t border-[var(--border-subtle)] pt-2 text-base font-bold">
            <span>Estimasi Total Tagihan</span>
            <MoneyText value={preview.total.toFixed(4)} className="font-mono tabular-nums" />
          </div>
        </div>
      </SurfaceCard>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        {submitErr ? (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-700">
            {submitErr}
          </div>
        ) : null}

        <SurfaceCard className="space-y-3 p-4 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setOrderType("PRE_ORDER")} className={`min-h-11 rounded-lg border font-semibold ${orderType === "PRE_ORDER" ? "border-[var(--accent)] bg-[var(--accent)]/10" : "border-[var(--border-subtle)]"}`}>Pre-Order</button>
            <button type="button" onClick={() => setOrderType("WALK_IN")} className={`min-h-11 rounded-lg border font-semibold ${orderType === "WALK_IN" ? "border-[var(--accent)] bg-[var(--accent)]/10" : "border-[var(--border-subtle)]"}`}>Ready Stock</button>
          </div>
          {orderType === "PRE_ORDER" ? (
            <input required type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] px-3" />
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setFulfillment("PICKUP")} className={`min-h-11 rounded-lg border font-semibold ${fulfillment === "PICKUP" ? "border-[var(--accent)] bg-[var(--accent)]/10" : "border-[var(--border-subtle)]"}`}>Ambil di Outlet</button>
            <button type="button" onClick={() => setFulfillment("DELIVERY")} className={`min-h-11 rounded-lg border font-semibold ${fulfillment === "DELIVERY" ? "border-[var(--accent)] bg-[var(--accent)]/10" : "border-[var(--border-subtle)]"}`}>Kirim Kurir</button>
          </div>

          {fulfillment === "DELIVERY" ? (
            <>
              <select value={zoneId} onChange={(e) => setZoneId(e.target.value)} className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] px-3">
                <option value="">Pilih Zona Pengiriman</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} (+Rp {Number(z.flat_fee).toLocaleString("id-ID")})
                  </option>
                ))}
              </select>
              <input required placeholder="Alamat lengkap pengiriman" value={address} onChange={(e) => setAddress(e.target.value)} className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] px-3" />
            </>
          ) : null}

          <input required placeholder="Nama lengkap" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] px-3" />
          <input required placeholder="Nomor WhatsApp / HP" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] px-3" />
          <input placeholder="Catatan pesanan (opsional)" value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] px-3" />
          <div className="space-y-1.5">
            <input
              placeholder="Kode Voucher / Promo (opsional)"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              className="min-h-11 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--canvas)] px-3 font-mono uppercase"
            />
            {promos.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {promos.map((p) => (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => setPromoCode(p.code)}
                    className="rounded-full border border-[var(--border-subtle)] px-2.5 py-1 font-mono text-xs hover:border-[var(--accent)]"
                  >
                    {p.code} ({p.promo_type === "PERCENT" ? `${Number(p.discount_value)}%` : `Rp ${Number(p.discount_value).toLocaleString("id-ID")}`})
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </SurfaceCard>

        <ActionButton type="submit" disabled={submitting} className="min-h-12 w-full">
          {submitting ? "Memproses Pesanan..." : "Buat Pesanan Sekarang"}
        </ActionButton>
      </form>
    </main>
  );
}
