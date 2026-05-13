import Papa from "papaparse";
import type {
  EtsyListingRow,
  EtsyOrderItemRow,
  InventoryItem,
  SalesRecord,
} from "../types";

export function parseCSV<T>(file: File): Promise<T[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<T>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete: (results) => resolve(results.data),
      error: (err) => reject(err),
    });
  });
}

// Detect CSV type by checking header keys
export function detectCsvType(
  headers: string[]
): "listing" | "orders" | "unknown" {
  const lower = headers.map((h) => h.toLowerCase().trim());
  if (
    lower.includes("listing_id") ||
    lower.includes("title") && lower.includes("quantity") && lower.includes("sku") && !lower.includes("item name")
  ) {
    return "listing";
  }
  if (lower.includes("item name") || lower.includes("transaction id")) {
    return "orders";
  }
  // fallback: try to guess
  if (lower.some((h) => h.includes("listing"))) return "listing";
  if (lower.some((h) => h.includes("item name") || h.includes("sale date")))
    return "orders";
  return "unknown";
}

function normalizeKey(row: Record<string, string | undefined>, ...keys: string[]): string {
  for (const k of keys) {
    const found = Object.keys(row).find(
      (rk) => rk.trim().toLowerCase() === k.toLowerCase()
    );
    if (found && row[found] !== undefined && row[found] !== "") {
      return (row[found] as string).trim();
    }
  }
  return "";
}

export function parseListingRows(rows: EtsyListingRow[]): InventoryItem[] {
  return rows
    .map((row, idx) => {
      const title = normalizeKey(row as Record<string, string | undefined>, "TITLE", "title", "Title");
      const sku = normalizeKey(row as Record<string, string | undefined>, "SKU", "sku", "Sku");
      const quantityStr = normalizeKey(row as Record<string, string | undefined>, "QUANTITY", "quantity", "Quantity");
      const priceStr = normalizeKey(row as Record<string, string | undefined>, "PRICE", "price", "Price");
      const listingId = normalizeKey(row as Record<string, string | undefined>, "LISTING_ID", "listing_id", "Listing ID");

      // Build variants string
      const varType1 = normalizeKey(row as Record<string, string | undefined>, "VARIATION_TYPE_1", "variation_type_1");
      const varName1 = normalizeKey(row as Record<string, string | undefined>, "VARIATION_NAME_1", "variation_name_1");
      const varValues1 = normalizeKey(row as Record<string, string | undefined>, "VARIATION_VALUES_1", "variation_values_1");
      const varType2 = normalizeKey(row as Record<string, string | undefined>, "VARIATION_TYPE_2", "variation_type_2");
      const varName2 = normalizeKey(row as Record<string, string | undefined>, "VARIATION_NAME_2", "variation_name_2");
      const varValues2 = normalizeKey(row as Record<string, string | undefined>, "VARIATION_VALUES_2", "variation_values_2");

      const varParts: string[] = [];
      if (varName1 || varValues1) {
        const label = varName1 || varType1;
        varParts.push(label ? `${label}: ${varValues1}` : varValues1);
      }
      if (varName2 || varValues2) {
        const label = varName2 || varType2;
        varParts.push(label ? `${label}: ${varValues2}` : varValues2);
      }
      const variants = varParts.join(" | ");

      if (!title) return null;

      return {
        id: listingId || `listing-${idx}`,
        title,
        sku,
        quantity: parseInt(quantityStr) || 0,
        price: parseFloat(priceStr) || 0,
        variants,
        listingId,
        lowStockThreshold: 5,
      } as InventoryItem;
    })
    .filter(Boolean) as InventoryItem[];
}

export function parseOrderRows(rows: EtsyOrderItemRow[]): SalesRecord[] {
  return rows
    .map((row, idx) => {
      const r = row as Record<string, string | undefined>;
      const date = normalizeKey(r, "Sale Date", "sale date", "date");
      const itemName = normalizeKey(r, "Item Name", "item name", "title");
      const sku = normalizeKey(r, "SKU", "sku");
      const qtyStr = normalizeKey(r, "Quantity", "quantity", "qty");
      const priceStr = normalizeKey(r, "Price", "price");
      const itemTotalStr = normalizeKey(r, "Item Total", "item total", "order value", "Order Value");
      const variations = normalizeKey(r, "Variations", "variations");
      const orderId = normalizeKey(r, "Order ID", "order id", "Order_ID");
      const buyer = normalizeKey(r, "Buyer", "buyer", "Full Name", "full name");
      const country = normalizeKey(r, "Ship Country", "ship country", "Ship_Country");

      if (!itemName && !orderId) return null;

      return {
        date,
        itemName: itemName || "Unknown Item",
        sku,
        quantity: parseInt(qtyStr) || 1,
        price: parseFloat(priceStr) || 0,
        itemTotal: parseFloat(itemTotalStr) || 0,
        variations,
        orderId: orderId || `order-${idx}`,
        buyer,
        country,
      } as SalesRecord;
    })
    .filter(Boolean) as SalesRecord[];
}
