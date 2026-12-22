import { StorefrontHome } from "@/features/storefront/StorefrontHome";

export default async function TenantStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <StorefrontHome slug={slug} basePath={`/s/${slug}`} />;
}
