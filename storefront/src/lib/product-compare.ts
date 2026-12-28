import type { ApiProduct } from "./api";
import { getDiscountPercent, getEffectivePrice } from "./store-catalog";

export const MAX_COMPARE_PRODUCTS = 4;

export interface CompareToggleResult {
  next: ApiProduct[];
  status: "added" | "removed" | "limit_reached";
}

export function toggleCompareProduct(
  current: ApiProduct[],
  product: ApiProduct
): CompareToggleResult {
  const exists = current.some((item) => item.id === product.id);
  if (exists) {
    return {
      next: current.filter((item) => item.id !== product.id),
      status: "removed",
    };
  }
  if (current.length >= MAX_COMPARE_PRODUCTS) {
    return {
      next: current,
      status: "limit_reached",
    };
  }
  return {
    next: [...current, product],
    status: "added",
  };
}

export interface CompareHighlights {
  lowestPriceId: number | null;
  highestRatedId: number | null;
  bestDiscountId: number | null;
}

export function getCompareHighlights(products: ApiProduct[]): CompareHighlights {
  if (products.length < 2) {
    return { lowestPriceId: null, highestRatedId: null, bestDiscountId: null };
  }

  let lowestPriceId: number | null = null;
  let lowestPrice = Number.POSITIVE_INFINITY;

  let highestRatedId: number | null = null;
  let highestRating = 0;

  let bestDiscountId: number | null = null;
  let bestDiscount = 0;

  for (const product of products) {
    const price = getEffectivePrice(product);
    if (price < lowestPrice) {
      lowestPrice = price;
      lowestPriceId = product.id;
    }

    const rating = Number(product.rating) || 0;
    if (rating > highestRating) {
      highestRating = rating;
      highestRatedId = product.id;
    }

    const discount = getDiscountPercent(product);
    if (discount > bestDiscount) {
      bestDiscount = discount;
      bestDiscountId = product.id;
    }
  }

  return {
    lowestPriceId,
    highestRatedId: highestRating > 0 ? highestRatedId : null,
    bestDiscountId: bestDiscount > 0 ? bestDiscountId : null,
  };
}
