import type { InventoryItem, SalesRecord } from "../types";

export const sampleInventory: InventoryItem[] = [
  {
    id: "1001",
    title: "Personalized Name Necklace - Sterling Silver",
    sku: "NK-SS-001",
    quantity: 24,
    price: 34.99,
    variants: "Metal: Sterling Silver | Length: 16 inch, 18 inch, 20 inch",
    listingId: "1001",
    lowStockThreshold: 5,
  },
  {
    id: "1002",
    title: "Custom Birth Flower Ring",
    sku: "RG-BF-002",
    quantity: 3,
    price: 28.5,
    variants: "Metal: Gold Filled, Rose Gold Filled | Size: 5, 6, 7, 8, 9",
    listingId: "1002",
    lowStockThreshold: 5,
  },
  {
    id: "1003",
    title: "Minimalist Bar Earrings",
    sku: "ER-MB-003",
    quantity: 0,
    price: 19.99,
    variants: "Metal: Gold, Silver, Rose Gold",
    listingId: "1003",
    lowStockThreshold: 5,
  },
  {
    id: "1004",
    title: "Engraved Leather Keychain",
    sku: "KC-LT-004",
    quantity: 42,
    price: 15.0,
    variants: "Color: Tan, Dark Brown, Black | Style: Rectangle, Oval",
    listingId: "1004",
    lowStockThreshold: 5,
  },
  {
    id: "1005",
    title: "Hand-Stamped Copper Bracelet",
    sku: "BR-CP-005",
    quantity: 8,
    price: 22.0,
    variants: "Size: XS (5.5\"), S (6\"), M (6.5\"), L (7\"), XL (7.5\")",
    listingId: "1005",
    lowStockThreshold: 5,
  },
  {
    id: "1006",
    title: "Boho Tassel Earrings Set",
    sku: "ER-TS-006",
    quantity: 2,
    price: 12.99,
    variants: "Color: Turquoise, Coral, Navy, Sage",
    listingId: "1006",
    lowStockThreshold: 5,
  },
  {
    id: "1007",
    title: "Personalized Wax Seal Stamp",
    sku: "WS-PS-007",
    quantity: 17,
    price: 18.5,
    variants: "Initial: A-Z | Handle: Wood, Acrylic",
    listingId: "1007",
    lowStockThreshold: 5,
  },
  {
    id: "1008",
    title: "Crystal Evil Eye Bracelet",
    sku: "BR-EE-008",
    quantity: 0,
    price: 16.99,
    variants: "Color: Blue, White, Pink | Size: Adjustable",
    listingId: "1008",
    lowStockThreshold: 5,
  },
  {
    id: "1009",
    title: "Pressed Flower Resin Ring",
    sku: "RG-PF-009",
    quantity: 11,
    price: 24.0,
    variants: "Flower: Daisy, Lavender, Rose | Size: 5-10",
    listingId: "1009",
    lowStockThreshold: 5,
  },
  {
    id: "1010",
    title: "Macramé Wall Hanging – Small",
    sku: "WH-MC-010",
    quantity: 6,
    price: 38.0,
    variants: "Color: Natural, Dyed Terracotta, Dyed Sage",
    listingId: "1010",
    lowStockThreshold: 5,
  },
];

function randomItem() {
  return sampleInventory[Math.floor(Math.random() * sampleInventory.length)];
}

const buyers = [
  "Sarah M.",
  "Jessica L.",
  "Emily K.",
  "Rachel T.",
  "Amanda W.",
  "Laura B.",
  "Megan R.",
  "Hannah C.",
  "Olivia P.",
  "Sophia D.",
];

const countries = [
  "United States",
  "United States",
  "United States",
  "United Kingdom",
  "Canada",
  "Australia",
  "Germany",
  "France",
  "Netherlands",
  "Sweden",
];

export const sampleSales: SalesRecord[] = (() => {
  const records: SalesRecord[] = [];
  const now = new Date();
  for (let i = 0; i < 80; i++) {
    const daysAgo = Math.floor(Math.random() * 180);
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    const item = randomItem();
    const qty = Math.random() < 0.8 ? 1 : Math.floor(Math.random() * 3) + 2;
    const price = item.price;
    const total = parseFloat((price * qty * (1 - Math.random() * 0.05)).toFixed(2));
    records.push({
      date: date.toISOString().split("T")[0],
      itemName: item.title,
      sku: item.sku,
      quantity: qty,
      price,
      itemTotal: total,
      variations: item.variants.split(" | ")[0] || "",
      orderId: `${1000000 + Math.floor(Math.random() * 9000000)}`,
      buyer: buyers[Math.floor(Math.random() * buyers.length)],
      country: countries[Math.floor(Math.random() * countries.length)],
    });
  }
  return records.sort((a, b) => b.date.localeCompare(a.date));
})();
