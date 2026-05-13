import { useState } from "react";
import { ShoppingBag, BarChart2, Package, HelpCircle, X, Sparkles } from "lucide-react";
import type { InventoryItem, SalesRecord, TabType } from "./types";
import InventoryTab from "./components/InventoryTab";
import SalesDashboard from "./components/SalesDashboard";
import { sampleInventory, sampleSales } from "./utils/sampleData";

// Needed so React JSX works
type ReactElementType = React.ElementType;

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>("inventory");
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);
  const [salesRecords, setSalesRecords] = useState<SalesRecord[]>([]);
  const [showHelp, setShowHelp] = useState(false);

  const loadSampleData = () => {
    setInventoryItems(sampleInventory);
    setSalesRecords(sampleSales);
  };

  const tabs: { id: TabType; label: string; icon: ReactElementType; count?: number }[] = [
    {
      id: "inventory",
      label: "Inventory Tracker",
      icon: Package,
      count: inventoryItems.length || undefined,
    },
    {
      id: "sales",
      label: "Sales Dashboard",
      icon: BarChart2,
      count: salesRecords.length || undefined,
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/80 backdrop-blur-md shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-orange-400 to-orange-600 shadow-md shadow-orange-200">
                <ShoppingBag className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-base font-bold text-slate-900 leading-tight">
                  Etsy Inventory & Sales Tracker
                </h1>
                <p className="text-xs text-slate-400 leading-tight hidden sm:block">
                  Import your Etsy CSV exports • All data stays in your browser
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={loadSampleData}
                className="flex items-center gap-1.5 rounded-lg bg-orange-50 border border-orange-200 px-3 py-1.5 text-xs font-medium text-orange-600 hover:bg-orange-100 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Load Sample Data</span>
                <span className="sm:hidden">Demo</span>
              </button>
              <button
                onClick={() => setShowHelp(!showHelp)}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              >
                <HelpCircle className="h-4 w-4" />
                <span className="hidden sm:inline">How to export from Etsy</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Help Banner */}
      {showHelp && (
        <div className="border-b border-orange-100 bg-orange-50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5">
            <div className="flex justify-between items-start gap-4">
              <div className="grid gap-5 sm:grid-cols-2 flex-1">
                <div className="rounded-xl bg-white border border-orange-100 p-4">
                  <h3 className="text-xs font-bold text-orange-800 uppercase tracking-wide mb-2 flex items-center gap-2">
                    <Package className="h-3.5 w-3.5" /> Inventory Tab — Listings CSV
                  </h3>
                  <ol className="text-xs text-slate-600 space-y-1.5 list-decimal list-inside">
                    <li>Go to <strong>Etsy Shop Manager</strong></li>
                    <li>Click <strong>Settings → Options</strong></li>
                    <li>Scroll to <strong>Download Data</strong></li>
                    <li>Under "Currently for sale listings" → <strong>Download CSV</strong></li>
                    <li>Upload that file in the <strong>Inventory Tracker</strong> tab</li>
                  </ol>
                  <div className="mt-3 rounded-lg bg-orange-50 px-3 py-2 text-xs text-orange-600">
                    <strong>Key columns:</strong> TITLE, SKU, QUANTITY, PRICE, VARIATION_NAME, VARIATION_VALUES
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-orange-100 p-4">
                  <h3 className="text-xs font-bold text-orange-800 uppercase tracking-wide mb-2 flex items-center gap-2">
                    <BarChart2 className="h-3.5 w-3.5" /> Sales Dashboard — Order Items CSV
                  </h3>
                  <ol className="text-xs text-slate-600 space-y-1.5 list-decimal list-inside">
                    <li>Go to <strong>Etsy Shop Manager</strong></li>
                    <li>Click <strong>Settings → Options</strong></li>
                    <li>Scroll to <strong>Download Data → Orders section</strong></li>
                    <li>CSV Type: select <strong>"Order Items"</strong></li>
                    <li>Choose your year/month → <strong>Download CSV</strong></li>
                    <li>Upload that file in the <strong>Sales Dashboard</strong> tab</li>
                  </ol>
                  <div className="mt-3 rounded-lg bg-orange-50 px-3 py-2 text-xs text-orange-600">
                    <strong>Key columns:</strong> Sale Date, Item Name, Quantity, Item Total, SKU, Variations, Ship Country
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowHelp(false)}
                className="shrink-0 rounded-full p-1.5 text-orange-400 hover:bg-orange-100 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-100 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="flex gap-1 -mb-px">
            {tabs.map(({ id, label, icon: Icon, count }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`relative flex items-center gap-2 border-b-2 px-5 py-4 text-sm font-medium transition-all ${
                  activeTab === id
                    ? "border-orange-500 text-orange-600"
                    : "border-transparent text-slate-500 hover:border-slate-200 hover:text-slate-700"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {count !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      activeTab === id
                        ? "bg-orange-100 text-orange-600"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === "inventory" ? (
          <InventoryTab
            items={inventoryItems}
            onItemsChange={setInventoryItems}
          />
        ) : (
          <SalesDashboard
            records={salesRecords}
            onRecordsChange={setSalesRecords}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-8 border-t border-slate-100 bg-white py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-center text-xs text-slate-400">
            🔒 All data is processed locally in your browser — nothing is uploaded to any server.
          </p>
        </div>
      </footer>
    </div>
  );
}
