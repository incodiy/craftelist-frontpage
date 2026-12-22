import { headers } from "next/headers";
import { TENANT_SLUG_HEADER } from "@/middleware";
import { SlugEntryCard } from "@/features/storefront/SlugEntryCard";
import { StorefrontHome } from "@/features/storefront/StorefrontHome";

export default async function FrontpageHomePage() {
  const h = await headers();
  const subdomainSlug = h.get(TENANT_SLUG_HEADER);
  const envDefault = process.env.NEXT_PUBLIC_DEFAULT_STOREFRONT_SLUG?.trim() || undefined;
  const activeSlug = subdomainSlug || envDefault;

  if (subdomainSlug) {
    return <StorefrontHome slug={subdomainSlug} basePath="" />;
  }
  if (activeSlug) {
    return <StorefrontHome slug={activeSlug} basePath={`/s/${activeSlug}`} />;
  }
  return <SlugEntryCard defaultSlug={envDefault} />;
}
