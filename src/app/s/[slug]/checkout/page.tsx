import { StorefrontCheckoutForm } from "@/features/storefront/StorefrontCheckoutForm";

export default async function TenantStorefrontCheckoutPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <StorefrontCheckoutForm slug={slug} basePath={`/s/${slug}`} />;
}
