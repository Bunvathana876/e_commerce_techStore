import type { ApiProduct } from "./api";
import { NEUTRAL_PRODUCT_PLACEHOLDER, resolveProductImage } from "./store-catalog";

export function selectHeroCandidates(products: ApiProduct[], failedIds = new Set<number>()): ApiProduct[] {
  return products.filter((product) =>
    product.is_active !== false &&
    product.stock > 0 &&
    !failedIds.has(product.id) &&
    resolveProductImage(product) !== NEUTRAL_PRODUCT_PLACEHOLDER
  ).slice(0, 4);
}

export function canOptimizeHeroImage(url: string): boolean {
  return url.startsWith("https://resource.logitech.com/content/dam/logitech/");
}
