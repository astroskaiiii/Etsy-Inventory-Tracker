import { useState, useMemo } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  TrendingUp,
  ShoppingBag,
  DollarSign,
  Globe,
  Download,
  Search,
  ChevronUp,
  ChevronDown,
  Package,
} from "lucide-react";
import type { SalesRecord } from "../types";
import FileUpload from "./FileUpload";
import { parseCSV, detectCsvType, parseOrderRows } from "../utils/csvParser";

interface SalesDashboardProps {
  records: SalesRecord[];
  onRecordsChange: (records: SalesRecord[]) => void;
}

const CHART_COLORS = [
  "#f97316",
  "#fb923c",
  "#fdba74",
  "#fed7aa",
  "#fde68a",
  "#fcd34d",
  "#a3e635",
  "#34d399",
  "#22d3ee",
  "#818cf8",
];

function formatCurrency(val: number) {
  return `$${val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function SalesDashboard({
  records,
  onRecordsChange,
}: SalesDashboardProps) {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<keyof SalesRecord>("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const handleUpload = async (file: File) => {
    setLoading(true);
    setUploadError(null);
    try {
      const raw = await parseCSV<Record<string, string>>(file);
      if (!raw.length) throw new Error("CSV file is empty.");
      const headers = Object.keys(raw[0]);
      const type = detectCsvType(headers);
      if (type === "listing") {
        throw new Error(
          "This looks like a Listings CSV. For the Sales Dashboard, upload your Order Items CSV (Shop Manager → Settings → Options → Download Data → Orders → Order Items)."
        );
      }
      const parsed = parseOrderRows(raw as never[]);
      if (!parsed.length)
        throw new Error(
          "No valid order items found. Make sure you selected 'Order Items' CSV type."
        );
      onRecordsChange(parsed);
      setFileName(file.name);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : "Failed to parse CSV.");
    } finally {
      setLoading(false);
    }
  };

  // ── Analytics ────────────────────────────────────────────────────────────
  const analytics = useMemo(() => {
    if (!records.length)
      return {
        totalRevenue: 0,
        totalOrders: 0,
        totalUnitsSold: 0,
        avgOrderValue: 0,
        revenueByDay: [],
        topProducts: [],
        countryBreakdown: [],
        monthlySales: [],
      };

    const totalRevenue = records.reduce((s, r) => s + r.itemTotal, 0);
    const uniqueOrders = new Set(records.map((r) => r.orderId)).size;
    const totalUnitsSold = records.reduce((s, r) => s + r.quantity, 0);
    const avgOrderValue = totalRevenue / (uniqueOrders || 1);

    // Revenue by day (last 30 days if possible)
    const byDay: Record<string, number> = {};
    records.forEach((r) => {
      if (!r.date) return;
      const d = r.date.split(" ")[0];
      byDay[d] = (byDay[d] || 0) + r.itemTotal;
    });
    const revenueByDay = Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, revenue]) => ({ date, revenue: parseFloat(revenue.toFixed(2)) }));

    // Top products
    const byProduct: Record<string, { name: string; revenue: number; qty: number }> = {};
    records.forEach((r) => {
      const key = r.itemName;
      if (!byProduct[key])
        byProduct[key] = { name: r.itemName, revenue: 0, qty: 0 };
      byProduct[key].revenue += r.itemTotal;
      byProduct[key].qty += r.quantity;
    });
    const topProducts = Object.values(byProduct)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10)
      .map((p) => ({ ...p, revenue: parseFloat(p.revenue.toFixed(2)) }));

    // Country breakdown
    const byCountry: Record<string, number> = {};
    records.forEach((r) => {
      const c = r.country || "Unknown";
      byCountry[c] = (byCountry[c] || 0) + r.itemTotal;
    });
    const countryBreakdown = Object.entries(byCountry)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 8)
      .map(([country, revenue]) => ({ country, revenue: parseFloat(revenue.toFixed(2)) }));

    // Monthly
    const byMonth: Record<string, number> = {};
    records.forEach((r) => {
      if (!r.date) return;
      const [year, month] = r.date.split(/[-\/]/);
      const key = `${year}-${month?.padStart(2, "0")}`;
      byMonth[key] = (byMonth[key] || 0) + r.itemTotal;
    });
    const monthlySales = Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, revenue]) => ({ month, revenue: parseFloat(revenue.toFixed(2)) }));

    return {
      totalRevenue,
      totalOrders: uniqueOrders,
      totalUnitsSold,
      avgOrderValue,
      revenueByDay,
      topProducts,
      countryBreakdown,
      monthlySales,
    };
  }, [records]);

  // ── Filtered Table ────────────────────────────────────────────────────────
  const filteredRecords = useMemo(() => {
    let res = [...records];
    if (search) {
      const q = search.toLowerCase();
      res = res.filter(
        (r) =>
          r.itemName.toLowerCase().includes(q) ||
          r.orderId.toLowerCase().includes(q) ||
          r.sku.toLowerCase().includes(q) ||
          r.buyer.toLowerCase().includes(q)
      );
    }
    res.sort((a, b) => {
      const av = a[sortField];
      const bv = b[sortField];
      if (typeof av === "number" && typeof bv === "number") {
        return sortDir === "asc" ? av - bv : bv - av;
      }
      return sortDir === "asc"
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return res;
  }, [records, search, sortField, sortDir]);

  const handleSort = (field: keyof SalesRecord) => {
    if (field === sortField) setSortDir(sortDir === "asc" ? "desc" : "asc");
    else { setSortField(field); setSortDir("desc"); }
  };

  const exportCSV = () => {
    const headers = ["Date", "Item Name", "SKU", "Variations", "Qty", "Price", "Item Total", "Order ID", "Buyer", "Country"];
    const rows = filteredRecords.map((r) => [
      r.date,
      `"${r.itemName.replace(/"/g, '""')}"`,
      r.sku,
      `"${r.variations.replace(/"/g, '""')}"`,
      r.quantity,
      r.price.toFixed(2),
      r.itemTotal.toFixed(2),
      r.orderId,
      `"${r.buyer.replace(/"/g, '""')}"`,
      r.country,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "etsy_sales.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const SortIcon = ({ field }: { field: keyof SalesRecord }) => (
    <span className="inline-flex flex-col ml-1">
      <ChevronUp className={`h-3 w-3 ${sortField === field && sortDir === "asc" ? "text-orange-500" : "text-slate-300"}`} />
      <ChevronDown className={`h-3 w-3 -mt-1 ${sortField === field && sortDir === "desc" ? "text-orange-500" : "text-slate-300"}`} />
    </span>
  );

  const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: {value: number}[]; label?: string }) => {
    if (active && payload && payload.length) {
      return (
        <div className="rounded-lg border border-slate-100 bg-white px-3 py-2 shadow-lg text-xs">
          <p className="font-semibold text-slate-700">{label}</p>
          <p className="text-orange-500">{formatCurrency(payload[0].value)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* Upload */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
        <h2 className="mb-1 text-base font-semibold text-slate-800">
          Import Order Items CSV
        </h2>
        <p className="mb-4 text-xs text-slate-400">
          Export from Etsy:{" "}
          <span className="font-medium text-slate-500">
            Shop Manager → Settings → Options → Download Data → Orders → Select "Order Items" type → Download CSV
          </span>
        </p>
        <FileUpload
          onUpload={handleUpload}
          label="Upload your Etsy Order Items CSV"
          hint="Supports Etsy's Order Items export (transaction-level)"
          error={uploadError}
          fileName={fileName}
          onClear={() => {
            setFileName(null);
            onRecordsChange([]);
          }}
        />
        {loading && (
          <p className="mt-3 text-sm text-slate-500 animate-pulse">Parsing CSV...</p>
        )}
      </div>

      {records.length > 0 && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              {
                label: "Total Revenue",
                value: formatCurrency(analytics.totalRevenue),
                icon: DollarSign,
                color: "text-orange-700",
                bg: "bg-orange-50",
                border: "border-orange-100",
              },
              {
                label: "Total Orders",
                value: analytics.totalOrders,
                icon: ShoppingBag,
                color: "text-violet-700",
                bg: "bg-violet-50",
                border: "border-violet-100",
              },
              {
                label: "Units Sold",
                value: analytics.totalUnitsSold,
                icon: Package,
                color: "text-emerald-700",
                bg: "bg-emerald-50",
                border: "border-emerald-100",
              },
              {
                label: "Avg. Order Value",
                value: formatCurrency(analytics.avgOrderValue),
                icon: TrendingUp,
                color: "text-sky-700",
                bg: "bg-sky-50",
                border: "border-sky-100",
              },
            ].map(({ label, value, icon: Icon, color, bg, border }) => (
              <div key={label} className={`rounded-xl border ${border} ${bg} p-4 flex items-center gap-3`}>
                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white shadow-sm ${color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className={`text-xs font-medium ${color} opacity-60`}>{label}</div>
                  <div className={`text-xl font-bold ${color}`}>{value}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Charts Row 1 */}
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Revenue Over Time */}
            <div className="lg:col-span-2 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-sm font-semibold text-slate-700">
                Revenue Over Time
              </h3>
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={analytics.revenueByDay}>
                  <defs>
                    <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#f97316"
                    strokeWidth={2}
                    fill="url(#revenueGrad)"
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            {/* Sales by Country Pie */}
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-sm font-semibold text-slate-700">
                Revenue by Country
              </h3>
              {analytics.countryBreakdown.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={140}>
                    <PieChart>
                      <Pie
                        data={analytics.countryBreakdown}
                        dataKey="revenue"
                        nameKey="country"
                        cx="50%"
                        cy="50%"
                        outerRadius={65}
                        innerRadius={40}
                        strokeWidth={2}
                        stroke="#fff"
                      >
                        {analytics.countryBreakdown.map((_, i) => (
                          <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v: unknown) => formatCurrency(Number(v))}
                        contentStyle={{ fontSize: 12 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="mt-3 space-y-1.5 overflow-y-auto max-h-[140px]">
                    {analytics.countryBreakdown.map((c, i) => (
                      <div key={c.country} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <div
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                          />
                          <span className="text-slate-600 truncate max-w-[100px]">{c.country}</span>
                        </div>
                        <span className="font-medium text-slate-700">{formatCurrency(c.revenue)}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex h-[200px] items-center justify-center text-slate-300 text-xs">No country data</div>
              )}
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Top Products */}
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-sm font-semibold text-slate-700">
                Top Products by Revenue
              </h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={analytics.topProducts.slice(0, 7)}
                  layout="vertical"
                  margin={{ left: 8, right: 16 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={130}
                    tick={{ fontSize: 9, fill: "#94a3b8" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) =>
                      v.length > 22 ? v.slice(0, 22) + "…" : v
                    }
                  />
                  <Tooltip
                    formatter={(v: unknown) => [formatCurrency(Number(v)), "Revenue"]}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Bar dataKey="revenue" fill="#f97316" radius={[0, 4, 4, 0]} barSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Monthly Sales */}
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-sm font-semibold text-slate-700">
                Monthly Revenue
              </h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={analytics.monthlySales}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="month"
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: "#94a3b8" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `$${v}`}
                  />
                  <Tooltip
                    formatter={(v: unknown) => [formatCurrency(Number(v)), "Revenue"]}
                    contentStyle={{ fontSize: 12 }}
                  />
                  <Bar dataKey="revenue" fill="#fb923c" radius={[4, 4, 0, 0]} barSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Products Table */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              Top Products Summary
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50 text-xs">
                    <th className="px-4 py-2 text-left font-semibold uppercase tracking-wide text-slate-500">#</th>
                    <th className="px-4 py-2 text-left font-semibold uppercase tracking-wide text-slate-500">Product</th>
                    <th className="px-4 py-2 text-right font-semibold uppercase tracking-wide text-slate-500">Units Sold</th>
                    <th className="px-4 py-2 text-right font-semibold uppercase tracking-wide text-slate-500">Revenue</th>
                    <th className="px-4 py-2 text-right font-semibold uppercase tracking-wide text-slate-500">% of Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {analytics.topProducts.map((p, i) => (
                    <tr key={p.name} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-2.5 text-xs text-slate-400">{i + 1}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-800 max-w-[300px]">
                        <span className="line-clamp-1">{p.name}</span>
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-600">{p.qty}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-700">{formatCurrency(p.revenue)}</td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-orange-400"
                              style={{
                                width: `${Math.min(100, (p.revenue / analytics.totalRevenue) * 100).toFixed(1)}%`,
                              }}
                            />
                          </div>
                          <span className="text-xs text-slate-500 w-10 text-right">
                            {((p.revenue / analytics.totalRevenue) * 100).toFixed(1)}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Orders Table */}
          <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-700">All Sales Transactions</h3>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search transactions..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs text-slate-700 placeholder-slate-400 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100 w-52"
                  />
                </div>
                <button
                  onClick={exportCSV}
                  className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-orange-300 hover:text-orange-600 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" /> Export
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-xs">
                    {(
                      [
                        { label: "Date", field: "date" },
                        { label: "Item Name", field: "itemName" },
                        { label: "Variations", field: "variations" },
                        { label: "SKU", field: "sku" },
                        { label: "Qty", field: "quantity" },
                        { label: "Total", field: "itemTotal" },
                        { label: "Order ID", field: "orderId" },
                        { label: "Buyer", field: "buyer" },
                        { label: "Country", field: "country" },
                      ] as { label: string; field: keyof SalesRecord }[]
                    ).map(({ label, field }) => (
                      <th
                        key={label}
                        className="cursor-pointer select-none px-4 py-2.5 text-left font-semibold uppercase tracking-wide text-slate-500 hover:text-orange-500"
                        onClick={() => handleSort(field)}
                      >
                        <span className="inline-flex items-center">
                          {label}
                          <SortIcon field={field} />
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredRecords.slice(0, 100).map((r, i) => (
                    <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-4 py-2.5 text-xs text-slate-500 whitespace-nowrap">{r.date}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-800 max-w-[200px]">
                        <span className="line-clamp-1 text-xs">{r.itemName}</span>
                      </td>
                      <td className="px-4 py-2.5 max-w-[160px]">
                        <span className="text-xs text-slate-500 line-clamp-1">{r.variations || "—"}</span>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-400">{r.sku || "—"}</td>
                      <td className="px-4 py-2.5 text-center text-slate-600 font-semibold">{r.quantity}</td>
                      <td className="px-4 py-2.5 font-semibold text-slate-700 whitespace-nowrap">
                        {formatCurrency(r.itemTotal)}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs text-slate-400 whitespace-nowrap">{r.orderId}</td>
                      <td className="px-4 py-2.5 text-xs text-slate-600">{r.buyer || "—"}</td>
                      <td className="px-4 py-2.5 text-xs text-slate-500">{r.country || "—"}</td>
                    </tr>
                  ))}
                  {filteredRecords.length === 0 && (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center text-sm text-slate-400">
                        No transactions match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-400">
              Showing {Math.min(100, filteredRecords.length)} of {filteredRecords.length} transactions
              {filteredRecords.length > 100 && " (first 100 shown)"}
            </div>
          </div>
        </>
      )}

      {records.length === 0 && !uploadError && !loading && (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-100 bg-white py-16 text-center">
          <Globe className="h-12 w-12 text-slate-200 mb-3" />
          <p className="text-slate-400 text-sm">
            Upload your Etsy Order Items CSV to see your sales dashboard
          </p>
        </div>
      )}
    </div>
  );
}
