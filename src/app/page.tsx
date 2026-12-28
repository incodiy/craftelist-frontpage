import { headers } from "next/headers";
import { TENANT_SLUG_HEADER } from "@/middleware";
import { DiscoveryPortal } from "@/features/discovery/DiscoveryPortal";
import { StorefrontExperience } from "@/features/storefront/StorefrontExperience";
import {
  fetchDirectoryServer,
  fetchProductsServer,
  fetchStorefrontServer,
} from "@/lib/storefront-server";

export default async function FrontpageHomePage() {
  const h = await headers();
  const subdomainSlug = h.get(TENANT_SLUG_HEADER);
  const envDefault = process.env.NEXT_PUBLIC_DEFAULT_STOREFRONT_SLUG?.trim() || undefined;
  const activeSlug = subdomainSlug || envDefault;

  if (activeSlug) {
    const sf = await fetchStorefrontServer(activeSlug);
    const defaultOutlet = sf?.outlets.find((o) => o.is_open)?.outlet_id ?? sf?.outlets[0]?.outlet_id;
    const products = sf ? await fetchProductsServer(activeSlug, defaultOutlet) : [];
    return (
      <StorefrontExperience
        slug={activeSlug}
        basePath={subdomainSlug ? "" : `/s/${activeSlug}`}
        initialStorefront={sf}
        initialProducts={products}
      />
    );
  }

  const directory = await fetchDirectoryServer();
  return <DiscoveryPortal initialOutlets={directory} />;
}
