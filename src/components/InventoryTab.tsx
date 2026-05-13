import { useState, useMemo } from "react";
import {
  Search,
  Filter,
  Download,
  Package,
  AlertTriangle,
  CheckCircle,
  XCircle,
  ChevronUp,
  ChevronDown,
  Edit3,
  Save,
  X,
} from "lucide-react";
import type { InventoryItem } from "../types";
import FileUpload from "./FileUpload";
import { parseCSV, detectCsvType, parseListingRows } from "../utils/csvParser";

interface InventoryTabProps {
  items: InventoryItem[];
  onItemsChange: (items: InventoryItem[]) => void;
}

type SortField = "title" | "sku" | "quantity" | "price" | "variants";
type SortDir = "asc" | "desc";
type StockFilter = "all" | "in_stock" | "low_stock" | "out_of_stock";

export default function InventoryTab({
  items,
  onItemsChange,
}: InventoryTabProps) {
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [sortField, setSortField] = useState<SortField>("title");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [editId, setEditId] = useState<string | null>(null);
  const [editValues, setEditValues] = useState<Partial<InventoryItem>>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleUpload = async (file: File) => {
    setLoading(true);
    setUploadError(null);
    try {
      const raw = await parseCSV<Record<string, string>>(file);
      if (!raw.length) throw new Error("CSV file is empty.");
      const headers = Object.keys(raw[0]);
      const type = detectCsvType(headers);
      if (type === "orders") {
        throw new Error(
          "This looks like an Orders CSV. For inventory, upload your Listings CSV (Shop Manager → Settings → Options → Download Data → Currently for sale)."
        );
      }
      const parsed = parseListingRows(raw as never[]);
      if (!parsed.length)
        throw new Error(
          "No valid listings found. Make sure the file has TITLE, SKU, and QUANTITY columns."
        );
      onItemsChange(parsed);
      setFileName(file.name);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "Failed to parse CSV.");
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: SortField) => {
    if (field === sortField) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  const filtered = useMemo(() => {
    let result = [...items];
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.sku.toLowerCase().includes(q) ||
          item.variants.toLowerCase().includes(q)
      );
    }
    if (stockFilter === "in_stock")
      result = result.filter(
        (i) => i.quantity > i.lowStockThreshold
      );
    else if (stockFilter === "low_stock")
      result = result.filter(
        (i) => i.quantity > 0 && i.quantity <= i.lowStockThreshold
      );
    else if (stockFilter === "out_of_stock")
      result = result.filter((i) => i.quantity === 0);

    result.sort((a, b) => {
      const av = a[sortField];
      const bv = b[sortField];
      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }
      return sortDir === "asc"
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return result;
  }, [items, search, stockFilter, sortField, sortDir]);

  const stats = useMemo(() => {
    const total = items.length;
    const outOfStock = items.filter((i) => i.quantity === 0).length;
    const lowStock = items.filter(
      (i) => i.quantity > 0 && i.quantity <= i.lowStockThreshold
    ).length;
    const inStock = total - outOfStock - lowStock;
    const totalValue = items.reduce(
      (sum, i) => sum + i.quantity * i.price,
      0
    );
    return { total, outOfStock, lowStock, inStock, totalValue };
  }, [items]);

  const startEdit = (item: InventoryItem) => {
    setEditId(item.id);
    setEditValues({ quantity: item.quantity, sku: item.sku, variants: item.variants });
  };

  const saveEdit = (id: string) => {
    onItemsChange(
      items.map((item) =>
        item.id === id ? { ...item, ...editValues } : item
      )
    );
    setEditId(null);
    setEditValues({});
  };

  const exportCSV = () => {
    const headers = ["Product Name", "Variants", "SKU", "Quantity", "Price", "Stock Status"];
    const rows = filtered.map((item) => [
      `"${item.title.replace(/"/g, '""')}"`,
      `"${item.variants.replace(/"/g, '""')}"`,
      `"${item.sku}"`,
      item.quantity,
      item.price.toFixed(2),
      item.quantity === 0
        ? "Out of Stock"
        : item.quantity <= item.lowStockThreshold
        ? "Low Stock"
        : "In Stock",
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "etsy_inventory.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const SortIcon = ({ field }: { field: SortField }) => (
    <span className="inline-flex flex-col ml-1">
      <ChevronUp
        className={`h-3 w-3 ${sortField === field && sortDir === "asc" ? "text-orange-500" : "text-slate-300"}`}
      />
      <ChevronDown
        className={`h-3 w-3 -mt-1 ${sortField === field && sortDir === "desc" ? "text-orange-500" : "text-slate-300"}`}
      />
    </span>
  );

  const stockBadge = (item: InventoryItem) => {
    if (item.quantity === 0)
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700">
          <XCircle className="h-3 w-3" /> Out of Stock
        </span>
      );
    if (item.quantity <= item.lowStockThreshold)
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-700">
          <AlertTriangle className="h-3 w-3" /> Low Stock
        </span>
      );
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
        <CheckCircle className="h-3 w-3" /> In Stock
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h2 className="mb-1 text-base font-semibold text-slate-800">
          Import Listings CSV
        </h2>
        <p className="mb-4 text-xs text-slate-400">
          Export from Etsy: <span className="font-medium text-slate-500">Shop Manager → Settings → Options → Download Data → "Currently for sale" → Download CSV</span>
        </p>
        <FileUpload
          onUpload={handleUpload}
          label="Upload your Etsy Listings CSV"
          hint="Supports Etsy's standard listing export format"
          error={uploadError}
          fileName={fileName}
          onClear={() => {
            setFileName(null);
            onItemsChange([]);
          }}
        />
        {loading && (
          <p className="mt-3 text-sm text-slate-500 animate-pulse">
            Parsing CSV...
          </p>
        )}
      </div>

      {items.length > 0 && (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {[
              {
                label: "Total Products",
                value: stats.total,
                icon: Package,
                color: "text-slate-700",
                bg: "bg-slate-50",
                border: "border-slate-100",
              },
              {
                label: "In Stock",
                value: stats.inStock,
                icon: CheckCircle,
                color: "text-emerald-700",
                bg: "bg-emerald-50",
                border: "border-emerald-100",
              },
              {
                label: "Low Stock",
                value: stats.lowStock,
                icon: AlertTriangle,
                color: "text-amber-700",
                bg: "bg-amber-50",
                border: "border-amber-100",
              },
              {
                label: "Out of Stock",
                value: stats.outOfStock,
                icon: XCircle,
                color: "text-red-700",
                bg: "bg-red-50",
                border: "border-red-100",
              },
              {
                label: "Total Value",
                value: `$${stats.totalValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
                icon: Package,
                color: "text-orange-700",
                bg: "bg-orange-50",
                border: "border-orange-100",
              },
            ].map(({ label, value, color, bg, border }) => (
              <div
                key={label}
                className={`rounded-xl border ${border} ${bg} p-4`}
              >
                <div className={`text-xs font-medium ${color} opacity-70`}>
                  {label}
                </div>
                <div className={`mt-1 text-2xl font-bold ${color}`}>
                  {value}
                </div>
              </div>
            ))}
          </div>

          {/* Filters & Search */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by product, SKU, or variant..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder-slate-400 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400 shrink-0" />
              {(["all", "in_stock", "low_stock", "out_of_stock"] as StockFilter[]).map(
                (f) => (
                  <button
                    key={f}
                    onClick={() => setStockFilter(f)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                      stockFilter === f
                        ? "bg-orange-500 text-white shadow-sm"
                        : "bg-white border border-slate-200 text-slate-600 hover:border-orange-200 hover:text-orange-600"
                    }`}
                  >
                    {f === "all"
                      ? "All"
                      : f === "in_stock"
                      ? "In Stock"
                      : f === "low_stock"
                      ? "Low Stock"
                      : "Out of Stock"}
                  </button>
                )
              )}
            </div>
            <button
              onClick={exportCSV}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-orange-300 hover:text-orange-600 transition-colors"
            >
              <Download className="h-3.5 w-3.5" /> Export
            </button>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50">
                    {(
                      [
                        { label: "Product Name", field: "title" },
                        { label: "Variants", field: "variants" },
                        { label: "SKU", field: "sku" },
                        { label: "Qty", field: "quantity" },
                        { label: "Price", field: "price" },
                        { label: "Status", field: null },
                        { label: "Actions", field: null },
                      ] as { label: string; field: SortField | null }[]
                    ).map(({ label, field }) => (
                      <th
                        key={label}
                        className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 ${
                          field ? "cursor-pointer select-none hover:text-orange-500" : ""
                        }`}
                        onClick={() => field && handleSort(field)}
                      >
                        <span className="inline-flex items-center">
                          {label}
                          {field && <SortIcon field={field} />}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-12 text-center text-sm text-slate-400"
                      >
                        No items match your filters.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/50 transition-colors"
                      >
                        <td className="px-4 py-3 font-medium text-slate-800 max-w-[240px]">
                          <span className="line-clamp-2">{item.title}</span>
                        </td>
                        <td className="px-4 py-3 text-slate-500 max-w-[200px]">
                          {editId === item.id ? (
                            <input
                              className="w-full rounded border border-orange-300 px-2 py-1 text-xs focus:outline-none"
                              value={editValues.variants ?? ""}
                              onChange={(e) =>
                                setEditValues((v) => ({
                                  ...v,
                                  variants: e.target.value,
                                }))
                              }
                            />
                          ) : (
                            <span className="text-xs line-clamp-2">
                              {item.variants || (
                                <span className="italic text-slate-300">—</span>
                              )}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">
                          {editId === item.id ? (
                            <input
                              className="w-24 rounded border border-orange-300 px-2 py-1 text-xs focus:outline-none"
                              value={editValues.sku ?? ""}
                              onChange={(e) =>
                                setEditValues((v) => ({
                                  ...v,
                                  sku: e.target.value,
                                }))
                              }
                            />
                          ) : (
                            item.sku || (
                              <span className="italic text-slate-300">—</span>
                            )
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-700 font-semibold">
                          {editId === item.id ? (
                            <input
                              type="number"
                              min={0}
                              className="w-16 rounded border border-orange-300 px-2 py-1 text-xs focus:outline-none"
                              value={editValues.quantity ?? 0}
                              onChange={(e) =>
                                setEditValues((v) => ({
                                  ...v,
                                  quantity: parseInt(e.target.value) || 0,
                                }))
                              }
                            />
                          ) : (
                            <span
                              className={
                                item.quantity === 0
                                  ? "text-red-600"
                                  : item.quantity <= item.lowStockThreshold
                                  ? "text-amber-600"
                                  : ""
                              }
                            >
                              {item.quantity}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {item.price > 0
                            ? `$${item.price.toFixed(2)}`
                            : "—"}
                        </td>
                        <td className="px-4 py-3">{stockBadge(item)}</td>
                        <td className="px-4 py-3">
                          {editId === item.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => saveEdit(item.id)}
                                className="rounded p-1 text-emerald-600 hover:bg-emerald-50"
                                title="Save"
                              >
                                <Save className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => setEditId(null)}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100"
                                title="Cancel"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => startEdit(item)}
                              className="rounded p-1 text-slate-400 hover:bg-orange-50 hover:text-orange-500 transition-colors"
                              title="Edit"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">
              Showing {filtered.length} of {items.length} listings
            </div>
          </div>
        </>
      )}

      {items.length === 0 && !uploadError && !loading && (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-100 bg-white py-16 text-center">
          <Package className="h-12 w-12 text-slate-200 mb-3" />
          <p className="text-slate-400 text-sm">
            Upload your Etsy Listings CSV to see your inventory
          </p>
        </div>
      )}
    </div>
  );
}
