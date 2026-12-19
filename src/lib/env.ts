export function readApiBaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!value || value.trim().length === 0) {
    throw new Error("Missing required env var: NEXT_PUBLIC_API_BASE_URL");
  }
  return value.trim().replace(/\/+$/, "");
}

export function readStorefrontBaseDomain(): string {
  const value = process.env.NEXT_PUBLIC_STOREFRONT_BASE_DOMAIN;
  if (!value || value.trim().length === 0) {
    throw new Error("Missing required env var: NEXT_PUBLIC_STOREFRONT_BASE_DOMAIN");
  }
  return value.trim().toLowerCase();
}
