import { readApiBaseUrl } from "./env";
import { computeCheckoutPreviewExact, parseScale4 } from "./money";

export interface PublicOutlet {
  outlet_id: string;
  tenant_slug: string;
  business_name: string;
  outlet_name: string;
  city: string;
  district?: string | null;
  address?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  is_open: boolean;
  availability_status?: "OPEN" | "PO_ONLY" | "CLOSED";
  operating_hours_json?: Record<string, unknown> | null;
  whatsapp_number?: string | null;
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
  hero_banner_public_url?: string | null;
  tagline?: string | null;
  story_html?: string | null;
  brand_primary_color?: string | null;
  display_font_key?: string | null;
  whatsapp_number?: string | null;
  instagram_handle?: string | null;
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
  po_lead_time_hours?: number;
  available: boolean;
}

export interface PublicProduct {
  id: string;
  category_id?: string | null;
  category_name?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  image_public_url?: string | null;
  gallery_images?: string[];
  is_preorder_enabled: boolean;
  is_ready_stock_enabled: boolean;
  is_best_seller?: boolean;
  remaining_po_quota?: number | null;
  modifier_groups: PublicModifierGroup[];
  variants: PublicVariant[];
}

export interface PublicPromotionBundleItem {
  product_variant_id: string;
  sku_code: string;
  product_name: string;
  variant_name: string;
  required_qty: string;
}

export interface PublicPromotion {
  title?: string | null;
  description?: string | null;
  code: string;
  promo_type: "PERCENT" | "FIXED_AMOUNT" | "BUNDLE";
  discount_value: string;
  min_order_amount: string;
  max_discount_amount?: string | null;
  channel_scope?: "ALL" | "POS" | "STOREFRONT";
  bundle_min_qty?: number;
  bundle_items?: PublicPromotionBundleItem[];
  remaining_quota?: number | null;
  valid_until: string;
}

export interface PoSlotDay {
  date: string;
  quota_limit: number;
  quota_remaining: number;
  is_unlimited?: boolean;
  holiday_name?: string | null;
  status: "AVAILABLE" | "FULL" | "CLOSED" | "UNLIMITED" | "CUTOFF_PASSED";
}

export interface DirectoryOutlet {
  id: string;
  tenant_id: string;
  tenant_slug: string;
  tenant_name: string;
  outlet_name: string;
  city: string;
  district?: string | null;
  latitude?: string | null;
  longitude?: string | null;
  is_open: boolean;
  operating_hours_json?: Record<string, unknown> | null;
  qr_token: string;
  distance_km?: string | null;
  tagline?: string | null;
  brand_primary_color?: string | null;
  logo_public_url?: string | null;
  banner_public_url?: string | null;
  published_products_count: number;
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

export interface PaginationMeta {
  current_page: number;
  per_page: number;
  total: number;
}

export interface Envelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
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

export function fetchPublicPoSlots(slug: string, outletId: string, days = 14) {
  const qs = new URLSearchParams({ outlet_id: outletId, days: String(days) });
  return publicFetch<PoSlotDay[]>(`/public/tenants/${encodeURIComponent(slug)}/po-slots?${qs.toString()}`);
}

export function fetchPublicDirectoryOutlets(opts?: {
  search?: string;
  city?: string;
  lat?: string;
  lng?: string;
  page?: number;
  perPage?: number;
}) {
  const qs = new URLSearchParams();
  if (opts?.search?.trim()) qs.set("search", opts.search.trim());
  if (opts?.city?.trim()) qs.set("city", opts.city.trim());
  if (opts?.lat) qs.set("lat", opts.lat);
  if (opts?.lng) qs.set("lng", opts.lng);
  qs.set("page", String(opts?.page ?? 1));
  qs.set("per_page", String(opts?.perPage ?? 24));
  return publicFetch<DirectoryOutlet[]>(`/public/directory/outlets?${qs.toString()}`);
}

export function fetchPublicProducts(
  slug: string,
  opts?: {
    outletId?: string;
    pickupDate?: string;
    categoryId?: string;
    fulfillment?: "READY" | "PO" | "";
    search?: string;
    sort?: string;
    page?: number;
    perPage?: number;
  },
) {
  const qs = new URLSearchParams();
  if (opts?.outletId) qs.set("outlet_id", opts.outletId);
  if (opts?.pickupDate) qs.set("pickup_date", opts.pickupDate);
  if (opts?.categoryId) qs.set("category_id", opts.categoryId);
  if (opts?.fulfillment) qs.set("fulfillment", opts.fulfillment);
  if (opts?.search?.trim()) qs.set("search", opts.search.trim());
  if (opts?.sort) qs.set("sort", opts.sort);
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
    privacy_consent_accepted: boolean;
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

export function computeStorefrontCheckoutPreview(input: {
  subtotal: number;
  deliveryFee: number;
  totalQty: number;
  promo: PublicPromotion | null;
  taxEnabled: boolean;
  taxRatePct: number;
  serviceChargePct: number;
}) {
  const exact = computeCheckoutPreviewExact({
    subtotal: parseScale4(String(input.subtotal)),
    deliveryFee: parseScale4(String(input.deliveryFee)),
    totalQty: input.totalQty,
    promo: input.promo,
    taxEnabled: input.taxEnabled,
    taxRatePct: String(input.taxRatePct),
    serviceChargePct: String(input.serviceChargePct),
  });
  const toNum = (v: bigint) => Number(v) / 10_000;
  return {
    subtotal: toNum(exact.subtotal),
    discount: toNum(exact.discount),
    serviceCharge: toNum(exact.serviceCharge),
    tax: toNum(exact.tax),
    deliveryFee: toNum(exact.deliveryFee),
    total: toNum(exact.total),
  };
}
