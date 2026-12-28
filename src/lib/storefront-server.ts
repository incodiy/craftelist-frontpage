import { readApiBaseUrl } from "./env";
import type {
  DirectoryOutlet,
  Envelope,
  PublicProduct,
  PublicStorefront,
} from "./storefront-api";

function getServerApiBase(): string {
  const internal = process.env.API_INTERNAL_URL?.trim();
  if (internal) return internal.replace(/\/+$/, "");
  return readApiBaseUrl();
}

async function serverPublicGet<T>(path: string): Promise<Envelope<T> | null> {
  const base = getServerApiBase().replace(/\/api\/v1$/, "");
  try {
    const res = await fetch(`${base}/api/v1${path}`, {
      headers: { "content-type": "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json().catch(() => null)) as Envelope<T> | null;
    return json?.success ? json : null;
  } catch {
    return null;
  }
}

export async function fetchStorefrontServer(slug: string): Promise<PublicStorefront | null> {
  const res = await serverPublicGet<PublicStorefront>(
    `/public/tenants/${encodeURIComponent(slug)}/storefront`,
  );
  return res?.data ?? null;
}

export async function fetchProductsServer(slug: string, outletId?: string): Promise<PublicProduct[]> {
  const qs = new URLSearchParams({ per_page: "60" });
  if (outletId) qs.set("outlet_id", outletId);
  const res = await serverPublicGet<PublicProduct[]>(
    `/public/tenants/${encodeURIComponent(slug)}/products?${qs.toString()}`,
  );
  return res?.data ?? [];
}

export async function fetchDirectoryServer(): Promise<DirectoryOutlet[]> {
  const res = await serverPublicGet<DirectoryOutlet[]>("/public/directory/outlets?page=1&per_page=24");
  return res?.data ?? [];
}
