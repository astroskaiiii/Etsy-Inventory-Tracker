// Etsy Listing CSV columns (from "Currently for sale" download)
export interface EtsyListingRow {
  LISTING_ID?: string;
  TITLE?: string;
  DESCRIPTION?: string;
  PRICE?: string;
  CURRENCY_CODE?: string;
  QUANTITY?: string;
  TAGS?: string;
  MATERIALS?: string;
  SKU?: string;
  VARIATION_TYPE_1?: string;
  VARIATION_NAME_1?: string;
  VARIATION_VALUES_1?: string;
  VARIATION_TYPE_2?: string;
  VARIATION_NAME_2?: string;
  VARIATION_VALUES_2?: string;
  [key: string]: string | undefined;
}

// Etsy Order Items CSV columns
export interface EtsyOrderItemRow {
  "Sale Date"?: string;
  "Item Name"?: string;
  "Buyer"?: string;
  "Quantity"?: string;
  "Price"?: string;
  "Coupon Code"?: string;
  "Discount Amount"?: string;
  "Order Shipping"?: string;
  "Order Sales Tax"?: string;
  "Item Total"?: string;
  "Currency"?: string;
  "Transaction ID"?: string;
  "Listing ID"?: string;
  "Date Paid"?: string;
  "Date Shipped"?: string;
  "Ship Name"?: string;
  "Ship Address1"?: string;
  "Ship City"?: string;
  "Ship State"?: string;
  "Ship Zipcode"?: string;
  "Ship Country"?: string;
  "Order ID"?: string;
  "Variations"?: string;
  "SKU"?: string;
  [key: string]: string | undefined;
}

// Normalized inventory item
export interface InventoryItem {
  id: string;
  title: string;
  sku: string;
  quantity: number;
  price: number;
  variants: string;
  listingId: string;
  lowStockThreshold: number;
}

// Normalized sales record
export interface SalesRecord {
  date: string;
  itemName: string;
  sku: string;
  quantity: number;
  price: number;
  itemTotal: number;
  variations: string;
  orderId: string;
  buyer: string;
  country: string;
}

export type TabType = "inventory" | "sales";
export type CsvType = "listing" | "orders";
