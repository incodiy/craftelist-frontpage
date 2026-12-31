const SCALE = 10_000n;
const ZERO = 0n;

/**
 * Exact fixed-point decimal arithmetic (scale 4) using BigInt.
 * Prevents IEEE-754 floating-point drift on storefront prices, promos, tax, and totals.
 * Final transaction totals remain 100% server-authoritative (`rust_decimal`).
 */
export function parseScale4(raw: string | number | null | undefined): bigint {
  if (raw === null || raw === undefined) return ZERO;
  const s = typeof raw === "number" ? String(raw) : raw.trim();
  if (!s) return ZERO;
  const neg = s.startsWith("-");
  const clean = s.replace(/^[+-]/, "").replace(/,/g, "");
  if (!/^\d+(?:\.\d+)?$/.test(clean)) return ZERO;
  const [intPart, fracPart = ""] = clean.split(".");
  const padded = (fracPart + "0000").slice(0, 4);
  const abs = BigInt(intPart) * SCALE + BigInt(padded);
  return neg ? -abs : abs;
}

export function addScale4(a: bigint, b: bigint): bigint {
  return a + b;
}

export function subScale4(a: bigint, b: bigint): bigint {
  return a - b;
}

export function mulScale4Int(value: bigint, qty: number): bigint {
  if (!Number.isFinite(qty) || qty <= 0) return ZERO;
  return value * BigInt(Math.trunc(qty));
}

export function mulScale4Percent(base: bigint, ratePct: bigint): bigint {
  // base * (ratePct / 100) where both are scale-4 -> divide by 100 * 10_000
  const denom = 100n * SCALE;
  const prod = base * ratePct;
  const half = denom / 2n;
  if (prod >= ZERO) return (prod + half) / denom;
  return -((-prod + half) / denom);
}

export function formatScale4(value: bigint): string {
  const neg = value < ZERO;
  const abs = neg ? -value : value;
  const intPart = abs / SCALE;
  const fracPart = String(abs % SCALE).padStart(4, "0");
  return `${neg ? "-" : ""}${intPart.toString()}.${fracPart}`;
}

export function formatIdrFromScale4(value: bigint): string {
  const neg = value < ZERO;
  const abs = neg ? -value : value;
  const roundedRupiah = (abs + 5_000n) / SCALE;
  const digits = roundedRupiah.toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${neg ? "-" : ""}Rp ${grouped}`;
}

export function formatIdr(raw: string | null | undefined): string {
  return formatIdrFromScale4(parseScale4(raw));
}

export function minScale4(values: readonly string[]): bigint {
  if (values.length === 0) return ZERO;
  let min = parseScale4(values[0]);
  for (let i = 1; i < values.length; i += 1) {
    const cur = parseScale4(values[i]);
    if (cur < min) min = cur;
  }
  return min;
}

export interface ExactCheckoutPreview {
  subtotal: bigint;
  discount: bigint;
  serviceCharge: bigint;
  tax: bigint;
  deliveryFee: bigint;
  total: bigint;
}

export function computeCheckoutPreviewExact(input: {
  subtotal: bigint;
  deliveryFee: bigint;
  totalQty: number;
  promo: {
    promo_type: "PERCENT" | "FIXED_AMOUNT" | "BUNDLE";
    discount_value: string;
    min_order_amount: string;
    max_discount_amount?: string | null;
    bundle_min_qty?: number;
  } | null;
  taxEnabled: boolean;
  taxRatePct: string;
  serviceChargePct: string;
}): ExactCheckoutPreview {
  const sub = input.subtotal > ZERO ? input.subtotal : ZERO;
  let discount = ZERO;
  if (input.promo) {
    const minOrder = parseScale4(input.promo.min_order_amount);
    if (sub >= (minOrder > ZERO ? minOrder : ZERO)) {
      const rawVal = parseScale4(input.promo.discount_value);
      const val = rawVal > ZERO ? rawVal : ZERO;
      if (input.promo.promo_type === "PERCENT") {
        const capped = val > 100n * SCALE ? 100n * SCALE : val;
        discount = mulScale4Percent(sub, capped);
        if (input.promo.max_discount_amount) {
          const capAmt = parseScale4(input.promo.max_discount_amount);
          if (capAmt > ZERO && discount > capAmt) discount = capAmt;
        }
      } else if (input.promo.promo_type === "FIXED_AMOUNT") {
        discount = val < sub ? val : sub;
      } else if (input.promo.promo_type === "BUNDLE" && input.totalQty >= Math.max(2, input.promo.bundle_min_qty ?? 2)) {
        discount = val < sub ? val : sub;
      }
    }
  }
  const netSub = sub > discount ? sub - discount : ZERO;
  const svcRate = parseScale4(input.serviceChargePct);
  const serviceCharge = svcRate > ZERO ? mulScale4Percent(netSub, svcRate) : ZERO;
  const taxRate = parseScale4(input.taxRatePct);
  const tax = input.taxEnabled && taxRate > ZERO ? mulScale4Percent(netSub + serviceCharge, taxRate) : ZERO;
  const deliveryFee = input.deliveryFee > ZERO ? input.deliveryFee : ZERO;
  return {
    subtotal: sub,
    discount,
    serviceCharge,
    tax,
    deliveryFee,
    total: netSub + serviceCharge + tax + deliveryFee,
  };
}
