import { headers } from "next/headers";
import { TENANT_SLUG_HEADER } from "@/middleware";
import { DiscoveryPortal } from "@/features/discovery/DiscoveryPortal";
import { StorefrontCheckoutForm } from "@/features/storefront/StorefrontCheckoutForm";
import { fetchDirectoryServer } from "@/lib/storefront-server";

export default async function SubdomainCheckoutPage() {
  const h = await headers();
  const slug =
    h.get(TENANT_SLUG_HEADER) || process.env.NEXT_PUBLIC_DEFAULT_STOREFRONT_SLUG?.trim() || "";
  if (!slug) {
    const directory = await fetchDirectoryServer();
    return <DiscoveryPortal initialOutlets={directory} />;
  }
  return <StorefrontCheckoutForm slug={slug} basePath="" />;
}
