import { readApiBaseUrl } from "./env";

export interface PublicOutlet {
  outlet_id: string;
  tenant_slug: string;
  business_name: string;
  outlet_name: string;
  city: string;
  district?: string | null;
  address?: string | null;
  is_open: boolean;
  daily_po_quota: number;
  po_cutoff_time?: string | null;
  po_reservation_ttl_minutes: number;
}

export interface PublicPaymentMethod {
  id: string;
  code: string;
  name: string;
  channel_type: string;
  requires_manual_verification: boolean;
  account_number?: string | null;
  account_holder?: string | null;
  static_qris_public_url?: string | null;
}

export interface PublicDeliveryZone {
  id: string;
  outlet_id: string;
  name: string;
  max_distance_km?: string | null;
  flat_fee: string;
}

export interface PublicStorefront {
  slug: string;
  business_name: string;
  timezone: string;
  white_label_enabled: boolean;
  tax_enabled: boolean;
  tax_rate_pct: string;
  service_charge_pct: string;
  logo_public_url?: string | null;
  outlets: PublicOutlet[];
  payment_methods: PublicPaymentMethod[];
  delivery_zones: PublicDeliveryZone[];
}

export interface PublicModifier {
  id: string;
  name: string;
  price_delta: string;
}

export interface PublicModifierGroup {
  id: string;
  name: string;
  selection_mode: "SINGLE" | "MULTI";
  is_required: boolean;
  min_select: number;
  max_select: number;
  modifiers: PublicModifier[];
}

export interface PublicVariant {
  id: string;
  name: string;
  sku_code: string;
  selling_price: string;
  po_quota_weight: number;
  prep_time_minutes?: number;
  available: boolean;
}

export interface PublicProduct {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image_public_url?: string | null;
  gallery_images?: string[];
  is_preorder_enabled: boolean;
  is_ready_stock_enabled: boolean;
  remaining_po_quota?: number | null;
  modifier_groups: PublicModifierGroup[];
  variants: PublicVariant[];
}

export interface PublicPromotion {
  code: string;
  promo_type: "PERCENT" | "FIXED_AMOUNT" | "BUNDLE";
  discount_value: string;
  min_order_amount: string;
  remaining_quota?: number | null;
  valid_until: string;
}

export interface PublicOrderCreated {
  order_no: string;
  tracking_token: string;
  status: string;
  subtotal_amount: string;
  discount_amount: string;
  delivery_fee_amount: string;
  tax_amount: string;
  service_charge_amount: string;
  total_amount: string;
  pickup_date?: string | null;
  reservation_expires_at?: string | null;
  queue_label?: string | null;
  estimated_ready_at?: string | null;
}

export interface PublicQueueBoard {
  outlet_id: string;
  outlet_name: string;
  queue_date: string;
  preparing: Array<{
    queue_label: string;
    order_type: string;
    status: string;
    estimated_ready_at?: string | null;
  }>;
  ready: Array<{
    queue_label: string;
    order_type: string;
    status: string;
    estimated_ready_at?: string | null;
  }>;
}

export interface PublicOrderStatus {
  order_no: string;
  outlet_id: string;
  order_type: string;
  fulfillment_type: string;
  status: string;
  total_amount: string;
  paid_amount: string;
  balance_due: string;
  delivery_fee_amount: string;
  pickup_date?: string | null;
  reservation_expires_at?: string | null;
  queue_label?: string | null;
  estimated_ready_at?: string | null;
  created_at: string;
  items: Array<{
    name_snapshot: string;
    qty: string;
    unit_price_snapshot: string;
    line_total: string;
    notes?: string | null;
  }>;
  payments: Array<{
    id: string;
    payment_method_id: string;
    payment_kind: string;
    verification_status: string;
    amount: string;
    paid_at: string;
  }>;
}

export interface GuestProofUploadUrl {
  asset_id: string;
  object_key: string;
  upload_url: string;
  expires_in_seconds: number;
}

interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
}

async function publicFetch<T>(path: string, init?: RequestInit): Promise<Envelope<T>> {
  const base = readApiBaseUrl().replace(/\/api\/v1$/, "");
  const res = await fetch(`${base}/api/v1${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as Envelope<T> | null;
  if (!res.ok || !json?.success) {
    throw new Error(json?.message ?? `Permintaan gagal (HTTP ${res.status})`);
  }
  return json;
}

export function makeIdemKey(prefix: string): string {
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${rand}`;
}

export function fetchPublicStorefront(slug: string) {
  return publicFetch<PublicStorefront>(`/public/tenants/${encodeURIComponent(slug)}/storefront`);
}

export function fetchPublicPromotions(slug: string, outletId?: string | null) {
  const qs = outletId ? `?outlet_id=${encodeURIComponent(outletId)}` : "";
  return publicFetch<PublicPromotion[]>(`/public/tenants/${encodeURIComponent(slug)}/promotions${qs}`);
}

export function computeStorefrontCheckoutPreview(input: {
  subtotal: number;
  deliveryFee: number;
  totalQty: number;
  promo: PublicPromotion | null;
  taxEnabled: boolean;
  taxRatePct: number;
  serviceChargePct: number;
}) {
  const sub = Math.max(0, input.subtotal);
  let discount = 0;
  if (input.promo && sub >= Math.max(0, Number(input.promo.min_order_amount || 0))) {
    const val = Math.max(0, Number(input.promo.discount_value || 0));
    if (input.promo.promo_type === "PERCENT") {
      discount = (sub * Math.min(100, val)) / 100;
    } else if (input.promo.promo_type === "FIXED_AMOUNT") {
      discount = Math.min(sub, val);
    } else if (input.promo.promo_type === "BUNDLE" && input.totalQty >= 2) {
      discount = Math.min(sub, val);
    }
  }
  const netSub = Math.max(0, sub - discount);
  const serviceCharge = (netSub * Math.max(0, input.serviceChargePct)) / 100;
  const tax = input.taxEnabled
    ? ((netSub + serviceCharge) * Math.max(0, input.taxRatePct)) / 100
    : 0;
  const delivery = Math.max(0, input.deliveryFee);
  return {
    subtotal: sub,
    discount,
    serviceCharge,
    tax,
    deliveryFee: delivery,
    total: netSub + serviceCharge + tax + delivery,
  };
}

export function fetchPublicProducts(
  slug: string,
  opts?: { outletId?: string; pickupDate?: string; page?: number; perPage?: number },
) {
  const qs = new URLSearchParams();
  if (opts?.outletId) qs.set("outlet_id", opts.outletId);
  if (opts?.pickupDate) qs.set("pickup_date", opts.pickupDate);
  if (opts?.page) qs.set("page", String(opts.page));
  if (opts?.perPage) qs.set("per_page", String(opts.perPage));
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return publicFetch<PublicProduct[]>(
    `/public/tenants/${encodeURIComponent(slug)}/products${suffix}`,
  );
}

export function createPublicOrder(
  slug: string,
  payload: {
    outlet_id: string;
    order_type: "WALK_IN" | "PRE_ORDER";
    fulfillment_type: "PICKUP" | "DELIVERY";
    pickup_date?: string;
    delivery_zone_id?: string;
    delivery_address?: string;
    notes?: string;
    customer_name: string;
    customer_phone: string;
    promo_code?: string;
    items: Array<{ product_variant_id: string; qty: string; modifier_ids: string[]; notes?: string }>;
  },
  idemKey: string,
) {
  return publicFetch<PublicOrderCreated>(`/public/tenants/${encodeURIComponent(slug)}/orders`, {
    method: "POST",
    headers: { "Idempotency-Key": idemKey },
    body: JSON.stringify(payload),
  });
}

export function trackPublicOrder(slug: string, orderNo: string, token: string) {
  return publicFetch<PublicOrderStatus>(
    `/public/tenants/${encodeURIComponent(slug)}/orders/${encodeURIComponent(orderNo)}?token=${encodeURIComponent(token)}`,
  );
}

export function fetchPublicQueueBoard(slug: string, outletId?: string) {
  const qs = outletId ? `?outlet_id=${encodeURIComponent(outletId)}` : "";
  return publicFetch<PublicQueueBoard>(`/public/tenants/${encodeURIComponent(slug)}/queue${qs}`);
}

export function requestGuestProofUploadUrl(
  slug: string,
  orderNo: string,
  payload: { tracking_token: string; mime_type: string; size_bytes: number },
) {
  return publicFetch<GuestProofUploadUrl>(
    `/public/tenants/${encodeURIComponent(slug)}/orders/${encodeURIComponent(orderNo)}/payment-proof/upload-url`,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export function submitGuestPaymentProof(
  slug: string,
  orderNo: string,
  payload: {
    tracking_token: string;
    payment_method_id: string;
    amount: string;
    proof_asset_id: string;
  },
) {
  return publicFetch<PublicOrderStatus>(
    `/public/tenants/${encodeURIComponent(slug)}/orders/${encodeURIComponent(orderNo)}/payment-proof`,
    { method: "POST", body: JSON.stringify(payload) },
  );
}

export async function uploadFileToPresignedUrl(uploadUrl: string, file: File): Promise<void> {
  const res = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "content-type": file.type || "application/octet-stream" },
    body: file,
  });
  if (!res.ok) {
    throw new Error(`Unggah file gagal (HTTP ${res.status})`);
  }
}
