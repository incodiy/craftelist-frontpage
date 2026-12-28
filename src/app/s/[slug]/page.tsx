import type { Metadata } from "next";
import { StorefrontExperience } from "@/features/storefront/StorefrontExperience";
import { fetchProductsServer, fetchStorefrontServer } from "@/lib/storefront-server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const sf = await fetchStorefrontServer(slug);
  if (!sf) {
    return {
      title: "Toko Tidak Ditemukan — Craftelist",
      description: "Alamat toko bakery yang Anda cari tidak tersedia.",
    };
  }
  const title = `${sf.business_name} — Pesan Segar Online`;
  const description =
    sf.tagline?.trim() ||
    `Pesan produk bakery & pastry segar langsung dari ${sf.business_name}.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: sf.hero_banner_public_url
        ? [{ url: sf.hero_banner_public_url }]
        : sf.logo_public_url
          ? [{ url: sf.logo_public_url }]
          : undefined,
    },
  };
}

export default async function TenantStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const sf = await fetchStorefrontServer(slug);
  const defaultOutlet = sf?.outlets.find((o) => o.is_open)?.outlet_id ?? sf?.outlets[0]?.outlet_id;
  const products = sf ? await fetchProductsServer(slug, defaultOutlet) : [];

  return (
    <StorefrontExperience
      slug={slug}
      basePath={`/s/${slug}`}
      initialStorefront={sf}
      initialProducts={products}
    />
  );
}
