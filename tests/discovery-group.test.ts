import { describe, expect, it } from "vitest";
import { groupDirectoryByBrand } from "../src/features/discovery/DiscoveryBrandCards";
import type { DirectoryOutlet } from "../src/lib/storefront-api";

describe("groupDirectoryByBrand", () => {
  it("groups multi-outlet brands into one editorial card without duplicates", () => {
    const base: Omit<DirectoryOutlet, "id" | "outlet_name" | "city"> = {
      tenant_id: "t-1",
      tenant_slug: "oven-ibu",
      tenant_name: "Oven Ibu Bakery",
      is_open: true,
      qr_token: "qr",
      published_products_count: 4,
      banner_public_url: "http://localhost:9010/banner.jpg",
    };
    const grouped = groupDirectoryByBrand([
      { ...base, id: "o-1", outlet_name: "Outlet Pusat", city: "Bandung" },
      { ...base, id: "o-2", outlet_name: "Outlet Dago", city: "Bandung" },
      {
        ...base,
        id: "o-3",
        tenant_id: "t-2",
        tenant_slug: "roti-nusantara",
        tenant_name: "Roti Nusantara",
        outlet_name: "Outlet Kemang",
        city: "Jakarta Selatan",
        published_products_count: 1,
        banner_public_url: null,
      },
    ]);
    expect(grouped).toHaveLength(2);
    expect(grouped[0].slug).toBe("oven-ibu");
    expect(grouped[0].outlets).toHaveLength(2);
    expect(grouped[0].cities).toEqual(["Bandung"]);
    expect(grouped[1].slug).toBe("roti-nusantara");
  });
});
