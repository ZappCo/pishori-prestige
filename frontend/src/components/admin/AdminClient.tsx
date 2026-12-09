"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  BarChart3,
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  LogOut,
  Mail,
  Menu,
  Package,
  Pencil,
  Plus,
  Search,
  Settings as SettingsIcon,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  TrendingUp,
  Upload,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { AdminAuthScreen } from "@/components/admin/AdminAuthScreen";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import {
  ORDER_STATUSES,
  formatKES,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/constants";
import type { Order, Product, ProductVariation, StoreSettings } from "@/lib/db/types";

type AdminTab =
  | "overview"
  | "products"
  | "orders"
  | "reports"
  | "customers"
  | "notifications"
  | "settings";

interface OverviewData {
  metrics: {
    totalRevenueKes: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders?: number;
    totalCustomers: number;
    totalUnitsSold: number;
  };
  recentEmails: {
    id: number;
    recipient_email: string;
    subject: string;
    delivery_status: string;
    created_at: string;
  }[];
  contactInquiries?: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    message: string;
    created_at: string;
  }[];
  monthlySeries?: {
    month: string;
    paidKes: number;
    pendingKes: number;
  }[];
  salesSeries?: Record<"12m" | "30d" | "7d" | "24h", {
    label: string;
    sales: number;
    revenueKes: number;
  }[]>;
  topProducts?: {
    id: number;
    productName: string;
    weightLabel: string;
    sku: string;
    imageUrl: string;
    totalSold: number;
    totalRevenueKes: number;
  }[];
  countyBreakdown?: {
    county: string;
    orderCount: number;
    totalKes: number;
  }[];
}

interface AdminCustomerRow {
  id: number;
  email: string;
  name: string;
  phone: string | null;
  role: string;
  createdAt: string;
  orderCount: number;
  totalSpentKes: number;
}

const SIDEBAR_ITEMS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "overview", label: "Dashboard", icon: BarChart3 },
  { id: "products", label: "Products", icon: Package },
  { id: "orders", label: "Orders", icon: ShoppingCart },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "customers", label: "Customers", icon: Users },
  { id: "notifications", label: "Inquiries & Logs", icon: Mail },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

export function AdminClient() {
  const router = useRouter();
  const { adminUser, refreshUser, signOut } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [settings, setSettings] = useState<StoreSettings | null>(null);

  // Top bar search & chart controls
  const [globalSearch, setGlobalSearch] = useState("");
  const [timeframe, setTimeframe] = useState<"12m" | "30d" | "7d" | "24h">("12m");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");
  const [orderPriceFilter, setOrderPriceFilter] = useState("ALL");
  const [orderSort, setOrderSort] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");
  const [reportPeriod, setReportPeriod] = useState<"all" | "today" | "7d" | "30d" | "90d" | "custom">("30d");
  const [reportDateFrom, setReportDateFrom] = useState("");
  const [reportDateTo, setReportDateTo] = useState("");
  const [reportStatus, setReportStatus] = useState("ALL");
  const [reportPayment, setReportPayment] = useState("ALL");

  // New Product form
  const [showNewProduct, setShowNewProduct] = useState(false);
  const [newProdName, setNewProdName] = useState("");
  const [newProdSlug, setNewProdSlug] = useState("");
  const [newProdSub, setNewProdSub] = useState("");
  const [newProdDesc, setNewProdDesc] = useState("");
  const [newProdImg, setNewProdImg] = useState("/images/pishori-pouch-pack.jpg");
  const [newProdWeightLabel, setNewProdWeightLabel] = useState("1 KG");
  const [newProdWeightKg, setNewProdWeightKg] = useState("1");
  const [newProdPriceKes, setNewProdPriceKes] = useState("");

  // Edit / Delete Product state
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [editProdName, setEditProdName] = useState("");
  const [editProdSlug, setEditProdSlug] = useState("");
  const [editProdSub, setEditProdSub] = useState("");
  const [editProdDesc, setEditProdDesc] = useState("");
  const [editProdOrigin, setEditProdOrigin] = useState("");
  const [editProdStorage, setEditProdStorage] = useState("");
  const [editProdImg, setEditProdImg] = useState("/images/pishori-pouch-pack.jpg");
  const [editProdFeatured, setEditProdFeatured] = useState(true);
  const [editProdActive, setEditProdActive] = useState(true);
  const [savingEditProd, setSavingEditProd] = useState(false);
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<number | null>(null);
  const [deletingProdId, setDeletingProdId] = useState<number | null>(null);

  // Add Variation state
  const [addingVarForProduct, setAddingVarForProduct] = useState<number | null>(null);
  const [newVarLabel, setNewVarLabel] = useState("1 KG");
  const [newVarKg, setNewVarKg] = useState("1");
  const [newVarSku, setNewVarSku] = useState("");
  const [newVarPrice, setNewVarPrice] = useState("400");

  const [selectedCustomerEmail, setSelectedCustomerEmail] = useState<string | null>(null);
  const [customerOrderNumberFilter, setCustomerOrderNumberFilter] = useState("");
  const [customerOrderDateFrom, setCustomerOrderDateFrom] = useState("");
  const [customerOrderDateTo, setCustomerOrderDateTo] = useState("");

  const fetchAdminData = useCallback(async () => {
    if (!adminUser || adminUser.role !== "admin") return;
    try {
      const [ovRes, prodRes, ordRes, custRes, setRes] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/admin/orders", { cache: "no-store" }),
        fetch("/api/admin/customers", { cache: "no-store" }),
        fetch("/api/admin/settings", { cache: "no-store" }),
      ]);
      if (ovRes.ok) setOverview((await ovRes.json()) as OverviewData);
      if (prodRes.ok) setProducts(((await prodRes.json()) as { products: Product[] }).products);
      if (ordRes.ok) setOrders(((await ordRes.json()) as { orders: Order[] }).orders);
      if (custRes.ok) setCustomers(((await custRes.json()) as { customers: AdminCustomerRow[] }).customers);
      if (setRes.ok) setSettings(((await setRes.json()) as { settings: StoreSettings }).settings);
    } finally {
      setLoading(false);
    }
  }, [adminUser]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) void fetchAdminData();
    });
    return () => {
      active = false;
    };
  }, [fetchAdminData]);

  const loadAll = fetchAdminData;

  const filteredOrders = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const matchStatus = orderStatusFilter === "ALL" || o.status === orderStatusFilter;
      const matchPrice = orderPriceFilter === "ALL"
        || (orderPriceFilter === "under500" && o.totalKes < 500)
        || (orderPriceFilter === "500to1500" && o.totalKes >= 500 && o.totalKes <= 1500)
        || (orderPriceFilter === "over1500" && o.totalKes > 1500);
      const matchQ =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        o.county.toLowerCase().includes(q);
      return matchStatus && matchPrice && matchQ;
    }).sort((a, b) => {
      if (orderSort === "oldest") return a.createdAt.localeCompare(b.createdAt);
      if (orderSort === "highest") return b.totalKes - a.totalKes;
      if (orderSort === "lowest") return a.totalKes - b.totalKes;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }, [orders, orderStatusFilter, orderPriceFilter, orderSort, globalSearch]);

  const filteredProducts = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.variations.some((v) => v.sku.toLowerCase().includes(q) || v.weightLabel.toLowerCase().includes(q))
    );
  }, [products, globalSearch]);

  const filteredCustomers = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((customer) =>
      [customer.name, customer.email, customer.phone ?? "", customer.role]
        .some((value) => value.toLowerCase().includes(q))
    );
  }, [customers, globalSearch]);

  const filteredReportOrders = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const nairobiDate = (value: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi" }).format(new Date(value));
    const today = nairobiDate(new Date().toISOString());
    const cutoff = new Date(`${today}T00:00:00+03:00`);
    if (reportPeriod === "7d") cutoff.setDate(cutoff.getDate() - 6);
    else if (reportPeriod === "30d") cutoff.setDate(cutoff.getDate() - 29);
    else if (reportPeriod === "90d") cutoff.setDate(cutoff.getDate() - 89);
    const cutoffDate = nairobiDate(cutoff.toISOString());

    return orders.filter((order) => {
      if (reportStatus !== "ALL" && order.status !== reportStatus) return false;
      if (reportPayment !== "ALL" && order.paymentStatus !== reportPayment) return false;
      const date = nairobiDate(order.createdAt);
      if (reportPeriod === "custom") {
        if (reportDateFrom && date < reportDateFrom) return false;
        if (reportDateTo && date > reportDateTo) return false;
      } else if (reportPeriod !== "all" && date < cutoffDate) return false;
      if (q && ![
        order.orderNumber,
        order.customerName,
        order.customerEmail,
        ...order.items.map((item) => item.productName),
      ].some((value) => value.toLowerCase().includes(q))) return false;
      return true;
    }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [orders, globalSearch, reportPeriod, reportDateFrom, reportDateTo, reportStatus, reportPayment]);

  const reportSummary = useMemo(() => {
    const activeOrders = filteredReportOrders.filter((order) => order.status !== "Cancelled");
    const paidOrders = activeOrders.filter((order) => order.paymentStatus === "paid");
    const grouped = new Map<string, { productName: string; weightLabel: string; units: number; revenue: number; orders: Set<number> }>();
    for (const order of paidOrders) {
      for (const item of order.items) {
        const key = `${item.productName}::${item.weightLabel}`;
        const row = grouped.get(key) ?? { productName: item.productName, weightLabel: item.weightLabel, units: 0, revenue: 0, orders: new Set<number>() };
        row.units += item.quantity;
        row.revenue += item.lineTotalKes;
        row.orders.add(order.id);
        grouped.set(key, row);
      }
    }
    return {
      orderCount: filteredReportOrders.length,
      paidCount: paidOrders.length,
      paidRevenue: paidOrders.reduce((sum, order) => sum + order.totalKes, 0),
      pendingValue: activeOrders.filter((order) => order.paymentStatus !== "paid").reduce((sum, order) => sum + order.totalKes, 0),
      unitsSold: paidOrders.reduce((sum, order) => sum + order.items.reduce((units, item) => units + item.quantity, 0), 0),
      products: [...grouped.values()].sort((a, b) => b.revenue - a.revenue),
    };
  }, [filteredReportOrders]);

  // Strict RBAC gate in UI (server enforces RBAC on every /api/admin/* route)
  if (!adminUser || adminUser.role !== "admin") {
    return <AdminAuthScreen initialMode="login" />;
  }

  const handleUploadImage = async (file: File): Promise<string | null> => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
    const data = (await res.json()) as { url?: string; error?: string };
    if (!res.ok || !data.url) {
      showToast(data.error || "Image upload failed", "error");
      return null;
    }
    showToast("Image uploaded successfully.");
    return data.url;
  };

  const handleUpdateVariation = async (
    variation: ProductVariation,
    patch: Partial<{ priceKes: number; sku: string; imageUrl: string }>
  ) => {
    const res = await fetch(`/api/admin/variations/${variation.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { products?: Product[]; error?: string };
    if (!res.ok) {
      showToast(data.error || "Failed to update variation", "error");
    } else {
      if (data.products) setProducts(data.products);
      showToast(`Saved ${variation.weightLabel} (${variation.sku}).`);
      void loadAll();
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newProdName,
        slug: newProdSlug,
        subtitle: newProdSub,
        description: newProdDesc,
        originNote: "Mwea, Kirinyaga County",
        storageInfo: "Store in a cool, dry pantry.",
        benefits: ["Unblended Pure Mwea Pishori grain"],
        faqs: [],
        galleryImages: [newProdImg],
        initialVariation: {
          weightLabel: newProdWeightLabel,
          weightKg: Number(newProdWeightKg),
          sku: `PP-${newProdSlug.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 35)}-${newProdWeightKg.replace(/\./g, "-")}KG`,
          priceKes: Number(newProdPriceKes),
        },
        featured: true,
        isActive: true,
      }),
    });
    const data = (await res.json()) as { products?: Product[]; error?: string };
    if (!res.ok) {
      showToast(data.error || "Could not create product", "error");
    } else {
      if (data.products) setProducts(data.products);
      setShowNewProduct(false);
      setNewProdName("");
      setNewProdSlug("");
      setNewProdSub("");
      setNewProdDesc("");
      setNewProdWeightLabel("1 KG");
      setNewProdWeightKg("1");
      setNewProdPriceKes("");
      showToast("Product created.");
      void loadAll();
    }
  };

  const startEditProduct = (product: Product) => {
    if (editingProductId === product.id) {
      setEditingProductId(null);
      return;
    }
    setEditingProductId(product.id);
    setConfirmDeleteProdId(null);
    setEditProdName(product.name);
    setEditProdSlug(product.slug);
    setEditProdSub(product.subtitle || "");
    setEditProdDesc(product.description || "");
    setEditProdOrigin(product.originNote || "");
    setEditProdStorage(product.storageInfo || "");
    setEditProdImg(product.galleryImages[0] || "/images/pishori-pouch-pack.jpg");
    setEditProdFeatured(product.featured);
    setEditProdActive(product.isActive);
  };

  const handleSaveEditProduct = async (e: React.FormEvent, product: Product) => {
    e.preventDefault();
    setSavingEditProd(true);
    try {
      const updatedGallery = [
        editProdImg,
        ...product.galleryImages.filter((img) => img !== editProdImg),
      ];
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editProdName,
          slug: editProdSlug,
          subtitle: editProdSub,
          description: editProdDesc,
          originNote: editProdOrigin,
          storageInfo: editProdStorage,
          galleryImages: updatedGallery,
          featured: editProdFeatured,
          isActive: editProdActive,
        }),
      });
      const data = (await res.json()) as { products?: Product[]; error?: string };
      if (!res.ok) {
        showToast(data.error || "Could not update product", "error");
      } else {
        if (data.products) setProducts(data.products);
        setEditingProductId(null);
        showToast(`Saved changes to ${editProdName}.`);
        void loadAll();
      }
    } finally {
      setSavingEditProd(false);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    setDeletingProdId(product.id);
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as {
        products?: Product[];
        message?: string;
        error?: string;
      };
      if (!res.ok) {
        showToast(data.error || "Could not delete product", "error");
      } else {
        if (data.products) setProducts(data.products);
        setConfirmDeleteProdId(null);
        if (editingProductId === product.id) setEditingProductId(null);
        showToast(data.message || `${product.name} removed.`);
        void loadAll();
      }
    } finally {
      setDeletingProdId(null);
    }
  };

  const handleCreateVariation = async (e: React.FormEvent, productId: number) => {
    e.preventDefault();
    const res = await fetch("/api/admin/variations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId,
        weightLabel: newVarLabel,
        weightKg: Number(newVarKg),
        sku: newVarSku,
        priceKes: Number(newVarPrice),
        imageUrl: Number(newVarKg) >= 10 ? "/images/pishori-sack-pack.jpg" : "/images/pishori-pouch-pack.jpg",
        sortOrder: 9,
      }),
    });
    const data = (await res.json()) as { products?: Product[]; error?: string };
    if (!res.ok) {
      showToast(data.error || "Could not add variation", "error");
    } else {
      if (data.products) setProducts(data.products);
      setAddingVarForProduct(null);
      setNewVarSku("");
      showToast("Variation added.");
    }
  };

  const handleUpdateOrder = async (
    orderNumber: string,
    patch: { status?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    const res = await fetch(`/api/admin/orders/${orderNumber}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { order?: Order; error?: string };
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        void refreshUser();
      }
      showToast(data.error || "Failed to update order", "error");
    } else if (data.order) {
      setOrders((prev) => prev.map((o) => (o.orderNumber === orderNumber ? data.order! : o)));
      const msg = patch.paymentStatus
        ? `Order ${orderNumber} payment updated to ${data.order.paymentStatus.toUpperCase()} (${data.order.status}) & customer notified.`
        : `Order ${orderNumber} updated to ${data.order.status} & customer notified.`;
      showToast(msg);
      void loadAll();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (!res.ok) {
      showToast("Failed to save store settings", "error");
    } else {
      showToast("Store settings updated across the platform.");
    }
  };

  const activeTitle =
    tab === "overview"
      ? "Dashboard Overview"
      : tab === "products"
      ? "Products & Variations"
      : tab === "orders"
      ? "Order Management"
      : tab === "reports"
      ? "Reports & Insights"
      : tab === "customers"
      ? "Customers"
      : tab === "notifications"
      ? "Order Notifications"
      : "Store Settings";

  const todayFormatted = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const alertCount = overview?.metrics.pendingOrders ?? 0;
  const selectedHistoryCustomer = customers.find((customer) => customer.email === selectedCustomerEmail);
  const activeSalesSeries = overview?.salesSeries?.[timeframe] ?? [];
  const periodRevenueKes = activeSalesSeries.reduce((sum, point) => sum + point.revenueKes, 0);
  const periodSales = activeSalesSeries.reduce((sum, point) => sum + point.sales, 0);
  const customerHistoryOrders = selectedCustomerEmail
    ? orders
        .filter((order) => order.customerEmail === selectedCustomerEmail)
        .filter((order) => {
          const search = customerOrderNumberFilter.trim().toLowerCase();
          if (search && !order.orderNumber.toLowerCase().includes(search)) return false;
          const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi" }).format(
            new Date(order.createdAt)
          );
          if (customerOrderDateFrom && date < customerOrderDateFrom) return false;
          if (customerOrderDateTo && date > customerOrderDateTo) return false;
          return true;
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  return (
    <div className="min-h-screen flex bg-[#F7F6F2] text-[#242822]">
      {/* Desktop Left Sidebar */}
      <aside
        className={`hidden lg:flex flex-col justify-between bg-[#102D25] text-[#FAF8F1] border-r border-[#173F32] sticky top-0 h-screen z-40 shrink-0 transition-all duration-200 ${
          sidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Collapse Toggle Pill on Right Edge */}
        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3.5 top-7 z-40 w-7 h-7 rounded-sm bg-[#173F32] border border-[#C5A46D]/50 shadow-sm flex items-center justify-center text-[#FAF8F1] hover:bg-[#1e4e3f] cursor-pointer"
        >
          {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>

        <div>
          {/* Brand Header (non-clickable) */}
          <div className={`h-20 flex items-center border-b border-[#FAF8F1]/15 ${sidebarCollapsed ? "justify-center px-2" : "px-6"}`}>
            {sidebarCollapsed ? (
              <span className="font-serif text-2xl font-bold text-[#FAF8F1] select-none">
                PP
              </span>
            ) : (
              <div className="cursor-default select-none">
                <BrandLogo variant="light" />
              </div>
            )}
          </div>

          {/* Vertical Nav Items */}
          <nav aria-label="Admin Navigation" className="p-3 space-y-1 mt-2">
            {SIDEBAR_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full relative flex items-center justify-between rounded-sm px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? "bg-[#173F32] text-[#FAF8F1] font-semibold"
                      : "text-[#FAF8F1]/75 hover:bg-[#173F32]/60 hover:text-[#FAF8F1]"
                  }`}
                >
                  {active && (
                    <span
                      className="absolute left-0 top-2 bottom-2 w-1 rounded-r-xs bg-[#C5A46D]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-[18px] h-[18px] shrink-0 ${
                        active ? "text-[#C5A46D]" : "text-[#FAF8F1]/60"
                      }`}
                    />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!sidebarCollapsed && (
                    <ChevronRight
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? "text-[#C5A46D]" : "text-[#FAF8F1]/30"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Storefront Link & Sign Out */}
        <div className="p-4 border-t border-[#FAF8F1]/15 space-y-2">
          <Link
            href="/"
            className={`w-full flex items-center gap-2.5 rounded-sm px-3.5 py-2.5 text-xs font-semibold text-[#102D25] bg-[#C5A46D] hover:bg-[#d3b37d] transition-colors ${
              sidebarCollapsed ? "justify-center" : ""
            }`}
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>View Storefront</span>}
          </Link>
          <button
            type="button"
            onClick={async () => {
              await signOut("admin");
              router.push("/admin/login");
            }}
            className={`w-full flex items-center gap-2.5 rounded-sm px-3.5 py-2 text-xs font-semibold text-[#FAF8F1]/85 hover:bg-[#9E2A2B]/35 hover:text-white transition-colors cursor-pointer ${
              sidebarCollapsed ? "justify-center" : ""
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex" role="dialog" aria-modal="true" aria-label="Admin menu">
          <div className="fixed inset-0 bg-[#102D25]/60" onClick={() => setMobileSidebarOpen(false)} />
          <aside className="relative z-10 w-64 bg-[#102D25] text-[#FAF8F1] h-full p-4 flex flex-col justify-between shadow-2xl">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-[#FAF8F1]/15">
                <div className="cursor-default select-none">
                  <BrandLogo variant="light" />
                </div>
                <button
                  type="button"
                  onClick={() => setMobileSidebarOpen(false)}
                  aria-label="Close admin menu"
                  className="p-2 rounded-sm text-[#FAF8F1] hover:bg-[#173F32]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="mt-4 space-y-1">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setMobileSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 rounded-sm px-3.5 py-3 text-sm font-medium ${
                        active ? "bg-[#173F32] text-[#FAF8F1] font-semibold" : "text-[#FAF8F1]/75"
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? "text-[#C5A46D]" : "text-[#FAF8F1]/60"}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="space-y-2 pt-3 border-t border-[#FAF8F1]/15">
              <Link
                href="/"
                className="flex items-center gap-2 rounded-sm px-3.5 py-2.5 text-xs font-bold text-[#102D25] bg-[#C5A46D] hover:bg-[#d3b37d]"
              >
                <ExternalLink className="w-4 h-4" />
                <span>View Live Storefront</span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await signOut("admin");
                  router.push("/admin/login");
                }}
                className="w-full flex items-center gap-2 rounded-sm px-3.5 py-2 text-xs font-semibold text-[#FAF8F1]/85 hover:bg-[#9E2A2B]/35 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar (matches reference header: Title+Date left, Search + Bell + User Profile right) */}
        <header className="bg-white/90 backdrop-blur-sm border-b border-[#EAE6DC] px-4 sm:px-8 h-20 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-sm hover:bg-[#EDE6D8] text-[#102D25]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-sans text-lg sm:text-xl font-bold text-[#102D25] truncate">
                {activeTitle}
              </h1>
              <p className="text-xs text-[#242822]/60">{todayFormatted}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="relative hidden md:block w-72">
              <Search className="w-4 h-4 text-[#242822]/45 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                aria-label="Search the current admin section"
                placeholder={
                  tab === "customers"
                    ? "Search customers, email, phone..."
                    : tab === "products"
                    ? "Search products and SKUs..."
                    : tab === "orders"
                    ? "Search orders and customers..."
                    : tab === "reports"
                    ? "Search report orders, customers, products..."
                    : "Search orders, products, customers..."
                }
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                className="w-full h-10 rounded-sm border border-[#EAE6DC] bg-[#F7F6F2] pl-10 pr-4 text-xs text-[#242822] placeholder:text-[#242822]/45"
              />
            </div>

            <button
              type="button"
              onClick={() => setTab("notifications")}
              aria-label={`Notifications and alerts (${alertCount})`}
              className="relative w-10 h-10 rounded-sm border border-[#EAE6DC] bg-white hover:bg-[#FAF8F1] flex items-center justify-center text-[#102D25] cursor-pointer"
            >
              <Bell className="w-[18px] h-[18px]" />
              {alertCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-sm bg-[#C5A46D] text-[#102D25] text-[10px] font-bold flex items-center justify-center">
                  {alertCount}
                </span>
              )}
            </button>

            <div className="flex items-center gap-2.5 pl-1">
              {adminUser.avatarUrl ? (
                <img
                  src={adminUser.avatarUrl}
                  alt={adminUser.name}
                  className="w-9 h-9 rounded-sm object-cover border border-[#C5A46D]"
                />
              ) : (
                <div className="w-9 h-9 rounded-sm bg-[#173F32] text-[#FAF8F1] flex items-center justify-center text-xs font-bold">
                  {adminUser.name[0]}
                </div>
              )}
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-bold text-[#102D25]">{adminUser.name}</p>
                <p className="text-[11px] text-[#242822]/60">Store Admin</p>
              </div>
            </div>
          </div>
        </header>

        {/* Workspace Content */}
        <div className="flex-1 p-4 sm:p-8 max-w-[1440px] w-full mx-auto">
          {loading ? (
            <div className="py-24 flex items-center justify-center gap-2.5 text-sm text-[#102D25]">
              <Loader2 className="w-5 h-5 animate-spin text-[#173F32]" />
              <span>Loading store analytics...</span>
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB — Bento layout matching reference dashboard */}
              {tab === "overview" && overview && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      {
                        title: "Total Revenue",
                        value: formatKES(overview.metrics.totalRevenueKes),
                        note: "From paid orders",
                        icon: TrendingUp,
                        tone: "text-[#173F32] bg-[#173F32]/10",
                      },
                      {
                        title: "Total Orders",
                        value: overview.metrics.totalOrders.toLocaleString(),
                        note: `${overview.metrics.pendingOrders.toLocaleString()} awaiting fulfillment`,
                        icon: ShoppingCart,
                        tone: "text-[#8B6A32] bg-[#C5A46D]/20",
                      },
                      {
                        title: "Total Customers",
                        value: overview.metrics.totalCustomers.toLocaleString(),
                        note: "Registered customers",
                        icon: Users,
                        tone: "text-[#102D25] bg-[#102D25]/10",
                      },
                      {
                        title: "Units Sold",
                        value: overview.metrics.totalUnitsSold.toLocaleString(),
                        note: "Across paid orders",
                        icon: Package,
                        tone: "text-[#9E2A2B] bg-[#9E2A2B]/10",
                      },
                    ].map((metric, index) => {
                      const Icon = metric.icon;
                      return (
                        <motion.article
                          key={metric.title}
                          initial={{ opacity: 0, y: 14 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3, delay: index * 0.06, ease: "easeOut" }}
                          whileHover={{ y: -3, boxShadow: "0 14px 28px rgba(16,45,37,0.08)" }}
                          className="rounded-sm border border-[#EAE6DC] bg-white p-5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-xs font-semibold text-[#242822]/60">{metric.title}</p>
                              <p className="mt-2 font-sans text-2xl font-bold text-[#102D25] tabular-nums">{metric.value}</p>
                            </div>
                            <span className={`inline-flex h-10 w-10 items-center justify-center rounded-sm ${metric.tone}`}>
                              <Icon className="h-5 w-5" />
                            </span>
                          </div>
                          <p className="mt-3 text-[11px] text-[#242822]/50">{metric.note}</p>
                        </motion.article>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  {/* LEFT 8 COLUMNS: Sales Overview Bar Chart + Top Selling Products Table */}
                  <div className="xl:col-span-8 space-y-6">
                    {/* Sales Overview Card */}
                    <motion.section
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.35, ease: "easeOut" }}
                      className="rounded-sm bg-white border border-[#EAE6DC] p-6"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-[#242822]/75">Sales &amp; Revenue</p>
                          <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                            <p className="font-sans text-3xl font-bold text-[#102D25] tabular-nums">
                              {formatKES(periodRevenueKes)}
                            </p>
                            <p className="text-sm font-semibold text-[#173F32] tabular-nums">
                              {periodSales.toLocaleString()} units sold
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="inline-flex items-center rounded-xs border border-[#EAE6DC] bg-[#FAF8F1] p-0.5 text-xs">
                            {(
                              [
                                { id: "12m", label: "12 Months" },
                                { id: "30d", label: "30 days" },
                                { id: "7d", label: "7 days" },
                                { id: "24h", label: "24 hours" },
                              ] as const
                            ).map((tf) => (
                              <motion.button
                                key={tf.id}
                                type="button"
                                onClick={() => setTimeframe(tf.id)}
                                whileTap={{ scale: 0.96 }}
                                className={`px-2.5 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                                  timeframe === tf.id
                                    ? "bg-[#173F32] text-[#FAF8F1]"
                                    : "text-[#242822]/70 hover:text-[#102D25]"
                                }`}
                              >
                                {tf.label}
                              </motion.button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <SalesOverviewChart series={activeSalesSeries} />
                    </motion.section>

                    {/* Top Selling Products / Pack Variations Card */}
                    <motion.section
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.36, delay: 0.12 }}
                      className="rounded-sm bg-white border border-[#EAE6DC] p-6"
                    >
                      <div className="flex items-center justify-between gap-4 mb-4">
                        <h2 className="text-base font-bold text-[#102D25]">
                          Top Selling Products &amp; Packs
                        </h2>
                        <button
                          type="button"
                          onClick={() => setTab("products")}
                          className="inline-flex items-center gap-1 rounded-xs border border-[#EAE6DC] px-3 py-1.5 text-xs font-semibold text-[#173F32] hover:bg-[#FAF8F1] cursor-pointer"
                        >
                          <span>Manage All</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr className="bg-[#FAF8F1] text-[11px] font-semibold uppercase tracking-wider text-[#242822]/60">
                              <th className="py-2.5 px-3 rounded-l-xs">Product Name</th>
                              <th className="py-2.5 px-3">Total Sold</th>
                              <th className="py-2.5 px-3">Total Revenue</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F2EFE8]">
                            {(overview.topProducts ?? []).map((item) => (
                              <tr
                                key={`${item.id}-${item.sku}`}
                                onClick={() => setTab("products")}
                                className="hover:bg-[#FAF8F1]/70 transition-colors cursor-pointer"
                              >
                                <td className="py-3.5 px-3">
                                  <div className="flex items-center gap-3">
                                    <img
                                      src={item.imageUrl || "/images/pishori-pouch-pack.jpg"}
                                      alt={item.productName}
                                      className="w-10 h-10 rounded-sm object-cover border border-[#EAE6DC] shrink-0"
                                    />
                                    <div className="min-w-0">
                                      <p className="font-semibold text-[#102D25] truncate">
                                        {item.productName} ({item.weightLabel})
                                      </p>
                                      <p className="text-xs text-[#242822]/55 font-mono truncate">
                                        {item.sku}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3.5 px-3 font-medium tabular-nums text-[#242822]">
                                  {item.totalSold}
                                </td>
                                <td className="py-3.5 px-3 font-semibold tabular-nums text-[#102D25]">
                                  {formatKES(item.totalRevenueKes)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </motion.section>
                  </div>

                  {/* RIGHT 4 COLUMNS: Regional and order breakdowns */}
                  <div className="xl:col-span-4 space-y-6">
                    {/* Orders Breakdown Donuts Card */}
                    <section className="rounded-sm bg-white border border-[#EAE6DC] p-6 space-y-6">
                      <h2 className="text-base font-bold text-[#102D25]">
                        Order Fulfillment
                      </h2>

                      <DonutSummary
                        title="Orders by County"
                        centerLabel="Total Orders"
                        centerValue={String(overview.metrics.totalOrders)}
                        segments={
                          (overview.countyBreakdown ?? []).length > 0
                            ? (overview.countyBreakdown ?? []).map((c, idx) => ({
                                label: c.county,
                                value: c.orderCount,
                                color: ["#173F32", "#C5A46D", "#4D7C6B", "#9E8458"][idx % 4],
                              }))
                            : [
                                { label: "Nairobi", value: 0, color: "#173F32" },
                                { label: "Kirinyaga", value: 0, color: "#C5A46D" },
                                { label: "Other Counties", value: 0, color: "#EDE6D8" },
                              ]
                        }
                      />

                      <div className="pt-5 border-t border-[#F2EFE8]">
                        <DonutSummary
                          title="Fulfillment Status"
                          centerLabel="Pending"
                          centerValue={String(overview.metrics.pendingOrders)}
                          segments={[
                            {
                              label: `Completed (${overview.metrics.completedOrders})`,
                              value: overview.metrics.completedOrders,
                              color: "#173F32",
                            },
                            {
                              label: `Pending (${overview.metrics.pendingOrders})`,
                              value: overview.metrics.pendingOrders,
                              color: "#C5A46D",
                            },
                          ]}
                        />
                      </div>
                    </section>
                  </div>
                </div>
                </div>
              )}

              {/* PRODUCTS & VARIATIONS TAB */}
              {tab === "products" && (
                <div className="space-y-6">
                  <div className="flex justify-between items-center">
                    <h2 className="font-serif text-2xl font-semibold text-[#102D25]">
                      Catalogue &amp; Pack Variations
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowNewProduct((s) => !s)}
                      className="min-h-10 inline-flex items-center gap-1.5 rounded-sm bg-[#173F32] text-[#FAF8F1] px-5 py-2 text-xs font-bold uppercase tracking-wider cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>New Product</span>
                    </button>
                  </div>

                  {showNewProduct && (
                    <form
                      onSubmit={handleCreateProduct}
                      className="rounded-sm bg-white border border-[#C5A46D]/40 p-6 space-y-4"
                    >
                      <h3 className="font-serif text-2xl font-semibold text-[#102D25]">Create Product</h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <input
                          required
                          placeholder="Product Name"
                          value={newProdName}
                          onChange={(e) => {
                            setNewProdName(e.target.value);
                            if (!newProdSlug) {
                              setNewProdSlug(
                                e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
                              );
                            }
                          }}
                          className="min-h-11 rounded-sm border border-[#C5A46D]/40 px-3.5 text-sm"
                        />
                        <input
                          required
                          placeholder="url-slug"
                          value={newProdSlug}
                          onChange={(e) => setNewProdSlug(e.target.value)}
                          className="min-h-11 rounded-sm border border-[#C5A46D]/40 px-3.5 text-sm"
                        />
                        <input
                          placeholder="Subtitle"
                          value={newProdSub}
                          onChange={(e) => setNewProdSub(e.target.value)}
                          className="min-h-11 rounded-sm border border-[#C5A46D]/40 px-3.5 text-sm"
                        />
                      </div>
                      <textarea
                        required
                        minLength={10}
                        placeholder="Product description..."
                        rows={3}
                        value={newProdDesc}
                        onChange={(e) => setNewProdDesc(e.target.value)}
                        className="w-full rounded-sm border border-[#C5A46D]/40 p-3.5 text-sm"
                      />
                      <fieldset className="rounded-sm border border-[#C5A46D]/40 p-4 space-y-3">
                        <legend className="px-1 text-sm font-semibold text-[#102D25]">Initial pack and pricing</legend>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <label className="space-y-1 text-xs font-medium text-[#242822]/75">
                            Pack label
                            <input required maxLength={40} value={newProdWeightLabel} onChange={(e) => setNewProdWeightLabel(e.target.value)} placeholder="1 KG" className="w-full min-h-11 rounded-sm border border-[#C5A46D]/40 px-3 text-sm text-[#242822]" />
                          </label>
                          <label className="space-y-1 text-xs font-medium text-[#242822]/75">
                            Weight (KG)
                            <input required type="number" min="0.01" step="0.01" value={newProdWeightKg} onChange={(e) => setNewProdWeightKg(e.target.value)} className="w-full min-h-11 rounded-sm border border-[#C5A46D]/40 px-3 text-sm text-[#242822]" />
                          </label>
                          <label className="space-y-1 text-xs font-medium text-[#242822]/75">
                            Price (KES)
                            <input required type="number" min="1" step="1" value={newProdPriceKes} onChange={(e) => setNewProdPriceKes(e.target.value)} placeholder="e.g. 350" className="w-full min-h-11 rounded-sm border border-[#C5A46D]/40 px-3 text-sm text-[#242822]" />
                          </label>
                        </div>
                      </fieldset>
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102D25] cursor-pointer">
                          <Upload className="w-4 h-4" />
                          <span>Upload Primary Image</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            onChange={async (e) => {
                              const f = e.target.files?.[0];
                              if (f) {
                                const url = await handleUploadImage(f);
                                if (url) setNewProdImg(url);
                              }
                            }}
                          />
                        </label>
                        <span className="text-xs text-[#242822]/65 font-mono">{newProdImg}</span>
                        <button
                          type="submit"
                          className="ml-auto min-h-10 rounded-sm bg-[#173F32] text-[#FAF8F1] px-6 text-xs font-bold uppercase tracking-wider cursor-pointer"
                        >
                          Save Product
                        </button>
                      </div>
                    </form>
                  )}

                  {filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className="rounded-sm bg-white border border-[#EAE6DC] p-6 space-y-5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#F2EFE8]">
                        <div className="flex items-start gap-3.5">
                          <img
                            src={product.galleryImages[0] || "/images/pishori-pouch-pack.jpg"}
                            alt={product.name}
                            className="w-12 h-12 rounded-sm object-cover border border-[#EAE6DC] shrink-0"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-serif text-2xl font-semibold text-[#102D25]">
                                {product.name}
                              </h3>
                              {product.featured && (
                                <span className="rounded-sm bg-[#C5A46D]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#102D25]">
                                  Featured
                                </span>
                              )}
                              {!product.isActive && (
                                <span className="rounded-sm bg-[#9E2A2B]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#7F1D1D]">
                                  Hidden / Archived
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-[#242822]/65">
                              /products/{product.slug} · {product.variations.length} variations
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEditProduct(product)}
                            aria-label={`Edit ${product.name}`}
                            className={`min-h-10 inline-flex items-center gap-1.5 rounded-sm border px-4 text-xs font-bold uppercase tracking-wider cursor-pointer ${
                              editingProductId === product.id
                                ? "border-[#173F32] bg-[#173F32] text-[#FAF8F1]"
                                : "border-[#C5A46D]/60 text-[#102D25] hover:bg-[#FAF8F1]"
                            }`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>{editingProductId === product.id ? "Close Edit" : "Edit Product"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setAddingVarForProduct(
                                addingVarForProduct === product.id ? null : product.id
                              )
                            }
                            className="min-h-10 inline-flex items-center gap-1.5 rounded-sm border border-[#173F32]/30 px-4 text-xs font-bold uppercase tracking-wider text-[#102D25] cursor-pointer hover:bg-[#FAF8F1]"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Variation</span>
                          </button>

                          {confirmDeleteProdId === product.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={deletingProdId === product.id}
                                onClick={() => void handleDeleteProduct(product)}
                                className="min-h-10 inline-flex items-center gap-1.5 rounded-sm bg-[#9E2A2B] hover:bg-[#7F1D1D] text-white px-4 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>
                                  {deletingProdId === product.id ? "Deleting..." : "Confirm Delete"}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProdId(null)}
                                className="min-h-10 rounded-sm border border-[#EAE6DC] px-3.5 text-xs font-semibold text-[#242822] hover:bg-[#FAF8F1] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProdId(product.id)}
                              aria-label={`Delete ${product.name}`}
                              className="min-h-10 inline-flex items-center gap-1.5 rounded-sm border border-[#9E2A2B]/35 text-[#9E2A2B] hover:bg-[#9E2A2B]/10 px-4 text-xs font-bold uppercase tracking-wider cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {editingProductId === product.id && (
                        <form
                          onSubmit={(e) => void handleSaveEditProduct(e, product)}
                          className="rounded-sm bg-[#FAF8F1] border border-[#C5A46D]/45 p-5 space-y-4"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <h4 className="font-serif text-xl font-semibold text-[#102D25]">
                              Edit {product.name}
                            </h4>
                            <button
                              type="button"
                              onClick={() => setEditingProductId(null)}
                              className="text-xs font-semibold text-[#242822]/70 hover:text-[#102D25] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                            <label className="space-y-1 text-xs font-semibold text-[#102D25]">
                              <span>Product Name</span>
                              <input
                                required
                                value={editProdName}
                                onChange={(e) => setEditProdName(e.target.value)}
                                className="w-full min-h-10 rounded-sm border border-[#C5A46D]/40 bg-white px-3 text-sm font-normal"
                              />
                            </label>
                            <label className="space-y-1 text-xs font-semibold text-[#102D25]">
                              <span>URL Slug</span>
                              <input
                                required
                                pattern="[a-z0-9-]+"
                                value={editProdSlug}
                                onChange={(e) => setEditProdSlug(e.target.value)}
                                className="w-full min-h-10 rounded-sm border border-[#C5A46D]/40 bg-white px-3 text-sm font-mono font-normal"
                              />
                            </label>
                            <label className="space-y-1 text-xs font-semibold text-[#102D25]">
                              <span>Subtitle</span>
                              <input
                                value={editProdSub}
                                onChange={(e) => setEditProdSub(e.target.value)}
                                className="w-full min-h-10 rounded-sm border border-[#C5A46D]/40 bg-white px-3 text-sm font-normal"
                              />
                            </label>
                          </div>

                          <label className="block space-y-1 text-xs font-semibold text-[#102D25]">
                            <span>Description</span>
                            <textarea
                              required
                              minLength={10}
                              rows={3}
                              value={editProdDesc}
                              onChange={(e) => setEditProdDesc(e.target.value)}
                              className="w-full rounded-sm border border-[#C5A46D]/40 bg-white p-3 text-sm font-normal"
                            />
                          </label>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <label className="space-y-1 text-xs font-semibold text-[#102D25]">
                              <span>Origin Note</span>
                              <input
                                value={editProdOrigin}
                                onChange={(e) => setEditProdOrigin(e.target.value)}
                                className="w-full min-h-10 rounded-sm border border-[#C5A46D]/40 bg-white px-3 text-sm font-normal"
                              />
                            </label>
                            <label className="space-y-1 text-xs font-semibold text-[#102D25]">
                              <span>Storage Guidance</span>
                              <input
                                value={editProdStorage}
                                onChange={(e) => setEditProdStorage(e.target.value)}
                                className="w-full min-h-10 rounded-sm border border-[#C5A46D]/40 bg-white px-3 text-sm font-normal"
                              />
                            </label>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                            <div className="flex flex-wrap items-center gap-4">
                              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102D25] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={editProdFeatured}
                                  onChange={(e) => setEditProdFeatured(e.target.checked)}
                                  className="rounded border-[#C5A46D]"
                                />
                                <span>Featured on Homepage</span>
                              </label>
                              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#102D25] cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={editProdActive}
                                  onChange={(e) => setEditProdActive(e.target.checked)}
                                  className="rounded border-[#C5A46D]"
                                />
                                <span>Visible on Storefront</span>
                              </label>
                              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#173F32] cursor-pointer">
                                <Upload className="w-4 h-4" />
                                <span>Replace Image</span>
                                <input
                                  type="file"
                                  accept="image/jpeg,image/png,image/webp"
                                  className="sr-only"
                                  onChange={async (e) => {
                                    const f = e.target.files?.[0];
                                    if (f) {
                                      const url = await handleUploadImage(f);
                                      if (url) setEditProdImg(url);
                                    }
                                  }}
                                />
                              </label>
                              <span className="text-[11px] font-mono text-[#242822]/60">{editProdImg}</span>
                            </div>

                            <button
                              type="submit"
                              disabled={savingEditProd}
                              className="min-h-10 inline-flex items-center gap-1.5 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] px-6 text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{savingEditProd ? "Saving..." : "Save Product Changes"}</span>
                            </button>
                          </div>
                        </form>
                      )}

                      {addingVarForProduct === product.id && (
                        <form
                          onSubmit={(e) => void handleCreateVariation(e, product.id)}
                          className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 p-4 rounded-sm bg-[#FAF8F1] border border-[#EDE6D8]"
                        >
                          <input
                            required
                            placeholder="Weight (e.g. 5 KG)"
                            value={newVarLabel}
                            onChange={(e) => setNewVarLabel(e.target.value)}
                            className="rounded-xs border border-[#C5A46D]/40 px-2.5 py-2 text-xs"
                          />
                          <input
                            required
                            type="number"
                            step="0.1"
                            placeholder="KG"
                            value={newVarKg}
                            onChange={(e) => setNewVarKg(e.target.value)}
                            className="rounded-xs border border-[#C5A46D]/40 px-2.5 py-2 text-xs"
                          />
                          <input
                            required
                            placeholder="SKU"
                            value={newVarSku}
                            onChange={(e) => setNewVarSku(e.target.value)}
                            className="rounded-xs border border-[#C5A46D]/40 px-2.5 py-2 text-xs"
                          />
                          <input
                            required
                            type="number"
                            placeholder="Price KES"
                            value={newVarPrice}
                            onChange={(e) => setNewVarPrice(e.target.value)}
                            className="rounded-xs border border-[#C5A46D]/40 px-2.5 py-2 text-xs"
                          />
                          <button
                            type="submit"
                            className="rounded-xs bg-[#173F32] text-white text-xs font-bold uppercase cursor-pointer"
                          >
                            Add
                          </button>
                        </form>
                      )}

                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="border-b border-[#EDE6D8] text-[#242822]/65 uppercase tracking-wider">
                              <th className="py-2.5 pr-3">Pack</th>
                              <th className="py-2.5 pr-3">SKU</th>
                              <th className="py-2.5 pr-3">Price (KES)</th>
                              <th className="py-2.5 pr-3">Image</th>
                              <th className="py-2.5">Save</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EDE6D8]">
                            {product.variations.map((v) => (
                              <VariationEditorRow
                                key={v.id}
                                variation={v}
                                onSave={handleUpdateVariation}
                                onUpload={handleUploadImage}
                              />
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* REPORTS TAB */}
              {tab === "reports" && (
                <div className="space-y-5">
                  <section className="overflow-hidden rounded-sm border border-[#EAE6DC] bg-white">
                    <div className="flex flex-col gap-4 bg-[#173F32] px-5 py-6 text-[#FAF8F1] sm:flex-row sm:items-end sm:justify-between sm:px-7">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#D8C18F]">Pishori Prestige · Analytics</p>
                        <h2 className="mt-1 font-serif text-2xl font-semibold">Reports</h2>
                        <p className="mt-1 max-w-xl text-xs text-white/65">Review sales performance, outstanding order value and product movement.</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const cell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
                          const rows = [
                            ["Order number", "Customer", "Email", "Order status", "Payment status", "Total KES", "Date", "Products"],
                            ...filteredReportOrders.map((order) => [
                              order.orderNumber,
                              order.customerName,
                              order.customerEmail,
                              order.status,
                              order.paymentStatus,
                              order.totalKes,
                              new Date(order.createdAt).toISOString(),
                              order.items.map((item) => `${item.productName} (${item.weightLabel}) x ${item.quantity}`).join("; "),
                            ]),
                          ];
                          const csv = rows.map((row) => row.map(cell).join(",")).join("\r\n");
                          const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
                          const link = document.createElement("a");
                          link.href = url;
                          link.download = `pishori-orders-report-${new Date().toISOString().slice(0, 10)}.csv`;
                          link.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="min-h-10 rounded-sm border border-white/25 px-4 text-xs font-semibold text-white transition hover:bg-white/10"
                      >
                        Export filtered CSV
                      </button>
                    </div>

                    <div className="grid gap-3 border-b border-[#EAE6DC] bg-[#FCFBF8] p-4 sm:grid-cols-2 xl:grid-cols-4 sm:p-5">
                      <label className="space-y-1.5 text-[10px] font-bold uppercase tracking-wider text-[#242822]/55">
                        Reporting period
                        <select value={reportPeriod} onChange={(event) => setReportPeriod(event.target.value as typeof reportPeriod)} className="min-h-10 w-full rounded-sm border border-[#EAE6DC] bg-white px-3 text-xs font-medium normal-case tracking-normal text-[#242822] outline-none focus:border-[#C5A46D]">
                          <option value="all">All time</option><option value="today">Today</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option><option value="custom">Custom dates</option>
                        </select>
                      </label>
                      <label className="space-y-1.5 text-[10px] font-bold uppercase tracking-wider text-[#242822]/55">
                        Order status
                        <select value={reportStatus} onChange={(event) => setReportStatus(event.target.value)} className="min-h-10 w-full rounded-sm border border-[#EAE6DC] bg-white px-3 text-xs font-medium normal-case tracking-normal text-[#242822] outline-none focus:border-[#C5A46D]">
                          <option value="ALL">Any status</option>{ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                      </label>
                      <label className="space-y-1.5 text-[10px] font-bold uppercase tracking-wider text-[#242822]/55">
                        Payment
                        <select value={reportPayment} onChange={(event) => setReportPayment(event.target.value)} className="min-h-10 w-full rounded-sm border border-[#EAE6DC] bg-white px-3 text-xs font-medium normal-case tracking-normal text-[#242822] outline-none focus:border-[#C5A46D]">
                          <option value="ALL">Any payment</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="unpaid">Unpaid</option><option value="failed">Failed</option>
                        </select>
                      </label>
                      <div className="flex items-end text-[11px] text-[#242822]/55">
                        <span className="pb-2">Showing <strong className="text-[#173F32]">{filteredReportOrders.length}</strong> matching orders</span>
                      </div>
                      {reportPeriod === "custom" && (
                        <>
                          <label className="space-y-1.5 text-[10px] font-bold uppercase tracking-wider text-[#242822]/55">From date<input type="date" value={reportDateFrom} onChange={(event) => setReportDateFrom(event.target.value)} className="min-h-10 w-full rounded-sm border border-[#EAE6DC] bg-white px-3 text-xs font-medium text-[#242822]" /></label>
                          <label className="space-y-1.5 text-[10px] font-bold uppercase tracking-wider text-[#242822]/55">To date<input type="date" value={reportDateTo} onChange={(event) => setReportDateTo(event.target.value)} className="min-h-10 w-full rounded-sm border border-[#EAE6DC] bg-white px-3 text-xs font-medium text-[#242822]" /></label>
                        </>
                      )}
                    </div>

                    <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4 sm:p-5">
                      {[
                        { label: "Paid revenue", value: formatKES(reportSummary.paidRevenue), note: `${reportSummary.paidCount} paid orders`, tone: "text-[#173F32]" },
                        { label: "Units sold", value: reportSummary.unitsSold.toLocaleString(), note: "From paid orders", tone: "text-[#8B6A32]" },
                        { label: "Outstanding value", value: formatKES(reportSummary.pendingValue), note: "Unpaid and pending", tone: "text-[#9E2A2B]" },
                        { label: "Orders in report", value: reportSummary.orderCount.toLocaleString(), note: "Matches current filters", tone: "text-[#102D25]" },
                      ].map((metric, index) => (
                        <motion.article key={metric.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }} className="rounded-sm border border-[#EAE6DC] bg-white p-4">
                          <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#242822]/50">{metric.label}</p>
                          <p className={`mt-2 text-xl font-bold tabular-nums ${metric.tone}`}>{metric.value}</p>
                          <p className="mt-1 text-[10px] text-[#242822]/50">{metric.note}</p>
                        </motion.article>
                      ))}
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-sm border border-[#EAE6DC] bg-white">
                    <div className="border-b border-[#EAE6DC] px-5 py-4">
                      <p className="font-serif text-lg font-semibold text-[#102D25]">Sales by product</p>
                      <p className="mt-0.5 text-[11px] text-[#242822]/55">Paid units and line revenue for the selected filters.</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[580px] text-left text-xs">
                        <thead className="bg-[#FAF8F1] text-[9px] font-bold uppercase tracking-[0.13em] text-[#242822]/55"><tr><th className="px-5 py-3">Product / pack</th><th className="px-5 py-3">Units sold</th><th className="px-5 py-3">Orders</th><th className="px-5 py-3 text-right">Revenue</th></tr></thead>
                        <tbody className="divide-y divide-[#F0EDE6]">
                          {reportSummary.products.length ? reportSummary.products.map((product) => (
                            <tr key={`${product.productName}-${product.weightLabel}`} className="transition-colors hover:bg-[#FCFBF8]"><td className="px-5 py-3.5 font-semibold text-[#102D25]">{product.productName}<span className="ml-2 text-[10px] font-normal text-[#242822]/50">{product.weightLabel}</span></td><td className="px-5 py-3.5 tabular-nums">{product.units.toLocaleString()}</td><td className="px-5 py-3.5 tabular-nums">{product.orders.size}</td><td className="px-5 py-3.5 text-right font-semibold tabular-nums text-[#173F32]">{formatKES(product.revenue)}</td></tr>
                          )) : <tr><td colSpan={4} className="px-5 py-10 text-center text-[#242822]/55">No paid product sales match these filters.</td></tr>}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="overflow-hidden rounded-sm border border-[#EAE6DC] bg-white">
                    <div className="border-b border-[#EAE6DC] px-5 py-4"><p className="font-serif text-lg font-semibold text-[#102D25]">Filtered transactions</p><p className="mt-0.5 text-[11px] text-[#242822]/55">The same filtered set is included in the CSV export.</p></div>
                    <div className="divide-y divide-[#F0EDE6]">
                      {filteredReportOrders.slice(0, 8).map((order) => (
                        <button key={order.id} type="button" onClick={() => setViewingOrder(order)} className="grid w-full grid-cols-1 gap-2 px-5 py-3 text-left transition-colors hover:bg-[#FCFBF8] sm:grid-cols-[1fr_1fr_auto_auto] sm:items-center">
                          <span className="font-mono text-xs font-semibold text-[#173F32]">{order.orderNumber}<span className="ml-2 font-sans font-normal text-[#242822]/60">{order.customerName}</span></span>
                          <span className="text-[10px] text-[#242822]/55">{new Date(order.createdAt).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" })}</span>
                          <span className="text-[10px] text-[#242822]/65">{order.status} · {order.paymentStatus}</span>
                          <span className="text-xs font-semibold tabular-nums text-[#102D25]">{formatKES(order.totalKes)}</span>
                        </button>
                      ))}
                      {filteredReportOrders.length === 0 && <p className="px-5 py-10 text-center text-xs text-[#242822]/55">No transactions match these filters.</p>}
                      {filteredReportOrders.length > 8 && <p className="border-t border-[#F0EDE6] px-5 py-3 text-center text-[10px] text-[#242822]/50">Showing 8 of {filteredReportOrders.length}; export CSV for the full report.</p>}
                    </div>
                  </section>
                </div>
              )}

              {/* ORDERS TAB */}
              {tab === "orders" && (
                <div className="space-y-5">
                  <div className="flex flex-col gap-4 rounded-sm border border-[#EAE6DC] bg-white p-5 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#8B6A32]">Store operations</p>
                      <h2 className="mt-1 font-serif text-2xl font-semibold text-[#102D25]">Orders</h2>
                      <p className="mt-1 text-xs text-[#242822]/55">Search, sort and manage customer purchases.</p>
                    </div>
                    <div className="relative w-full sm:max-w-sm">
                      <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#242822]/45" />
                      <input
                        type="search"
                        placeholder="Search order, customer or email"
                        value={globalSearch}
                        onChange={(e) => setGlobalSearch(e.target.value)}
                        className="min-h-11 w-full rounded-sm border border-[#EAE6DC] bg-[#FAF8F1] pl-10 pr-4 text-sm outline-none transition focus:border-[#C5A46D] focus:ring-2 focus:ring-[#C5A46D]/20"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap gap-2">
                      <select
                        aria-label="Filter orders by status"
                        value={orderStatusFilter}
                        onChange={(e) => setOrderStatusFilter(e.target.value)}
                        className="min-h-10 rounded-sm border border-[#EAE6DC] bg-white px-3.5 text-xs font-semibold text-[#242822] outline-none focus:border-[#C5A46D]"
                      >
                        <option value="ALL">Any status</option>
                        {ORDER_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                      </select>
                      <select
                        aria-label="Filter orders by total"
                        value={orderPriceFilter}
                        onChange={(e) => setOrderPriceFilter(e.target.value)}
                        className="min-h-10 rounded-sm border border-[#EAE6DC] bg-white px-3.5 text-xs font-semibold text-[#242822] outline-none focus:border-[#C5A46D]"
                      >
                        <option value="ALL">Any total</option>
                        <option value="under500">Under KES 500</option>
                        <option value="500to1500">KES 500–1,500</option>
                        <option value="over1500">Over KES 1,500</option>
                      </select>
                    </div>
                    <select
                      aria-label="Sort orders"
                      value={orderSort}
                      onChange={(e) => setOrderSort(e.target.value as typeof orderSort)}
                      className="min-h-10 rounded-sm border border-[#EAE6DC] bg-white px-3.5 text-xs font-semibold text-[#242822] outline-none focus:border-[#C5A46D]"
                    >
                      <option value="newest">Sort by newest</option>
                      <option value="oldest">Sort by oldest</option>
                      <option value="highest">Highest total</option>
                      <option value="lowest">Lowest total</option>
                    </select>
                  </div>

                  <div className="overflow-hidden rounded-sm border border-[#EAE6DC] bg-white shadow-[0_8px_30px_rgba(16,45,37,0.035)]">
                    <div className="flex items-center justify-between border-b border-[#EAE6DC] bg-[#FAF8F1] px-4 py-3 sm:px-5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#242822]/60">Order ledger</p>
                      <span className="rounded-full bg-[#173F32]/8 px-2.5 py-1 text-[10px] font-bold text-[#173F32]">{filteredOrders.length} shown</span>
                    </div>
                    {filteredOrders.length === 0 ? (
                      <div className="p-12 text-center text-sm text-[#242822]/65">No matching orders found. Try changing your filters.</div>
                    ) : (
                      <>
                        <div className="hidden grid-cols-[minmax(180px,1.1fr)_minmax(220px,1.3fr)_minmax(145px,.95fr)_minmax(110px,.7fr)_minmax(125px,.8fr)_minmax(160px,1fr)] gap-4 border-b border-[#EAE6DC] px-5 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-[#242822]/55 lg:grid">
                          <span>Order</span><span>Customer</span><span className="text-left">Status</span><span className="text-left">Total</span><span className="text-left">Date</span><span className="text-right">Update</span>
                        </div>
                        <div className="divide-y divide-[#F0EDE6]">
                          {filteredOrders.map((order, index) => {
                            const displayStatus = order.status === "Cancelled" || order.status === "Delivered"
                              ? order.status
                              : order.paymentStatus === "paid" && order.status === "Pending Payment"
                              ? "Paid"
                              : order.paymentStatus !== "paid" && order.status === "Paid"
                              ? "Pending Payment"
                              : order.status;
                            const statusTone = displayStatus === "Delivered"
                              ? "bg-[#FCE8D5] text-[#9A4D16]"
                              : displayStatus === "Cancelled"
                              ? "bg-[#FBE9E7] text-[#9E2A2B]"
                              : displayStatus === "Pending Payment" || displayStatus === "Paid"
                              ? "bg-[#FFF2CC] text-[#80621F]"
                              : displayStatus === "Ready for Dispatch" || displayStatus === "Out for Delivery"
                              ? "bg-[#E4EFF7] text-[#315C79]"
                              : "bg-[#E5F3E9] text-[#276641]";
                            const initials = order.customerName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
                            return (
                              <motion.div
                                key={order.id}
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.18, delay: Math.min(index * 0.025, 0.2) }}
                                className="grid gap-3 px-4 py-4 transition-colors hover:bg-[#FCFBF8] sm:px-5 lg:grid-cols-[minmax(180px,1.1fr)_minmax(220px,1.3fr)_minmax(145px,.95fr)_minmax(110px,.7fr)_minmax(125px,.8fr)_minmax(160px,1fr)] lg:items-center lg:gap-4"
                              >
                                <div className="flex items-center justify-between gap-3 lg:block">
                                  <div>
                                    <span className="text-[9px] font-bold uppercase tracking-wider text-[#8B6A32] lg:hidden">Order</span>
                                    <button type="button" onClick={() => setViewingOrder(order)} aria-label={`View details for order ${order.orderNumber}`} className="font-mono text-left text-sm font-semibold text-[#102D25] underline decoration-[#C5A46D]/55 underline-offset-4 transition hover:text-[#8B6A32] hover:decoration-[#8B6A32]">{order.orderNumber}</button>
                                  </div>
                                  <p className="text-sm font-semibold tabular-nums text-[#102D25] lg:hidden">{formatKES(order.totalKes)}</p>
                                </div>
                                <div className="flex min-w-0 items-center gap-3">
                                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#C5A46D]/30 bg-[#F5F0E4] text-[10px] font-bold text-[#173F32]">{initials || "C"}</span>
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-[#102D25]">{order.customerName}</p>
                                    <p className="truncate text-[11px] text-[#242822]/55">{order.customerEmail}</p>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between gap-3 lg:block">
                                  <span className="text-[9px] font-bold uppercase tracking-wider text-[#242822]/45 lg:hidden">Status</span>
                                  <div className="flex flex-wrap items-center justify-start gap-1.5">
                                    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${statusTone}`}>{displayStatus}</span>
                                  </div>
                                </div>
                                <p className="hidden text-left text-sm font-semibold tabular-nums text-[#102D25] lg:block">{formatKES(order.totalKes)}</p>
                                <p className="text-left text-[11px] text-[#242822]/60 lg:text-sm">{new Date(order.createdAt).toLocaleDateString("en-KE", { timeZone: "Africa/Nairobi", day: "numeric", month: "short", year: "numeric" })}</p>
                                <div className="flex items-center justify-between gap-2 border-t border-[#F0EDE6] pt-3 lg:justify-end lg:border-0 lg:pt-0">
                                  <select
                                    aria-label={`Order status for ${order.orderNumber}`}
                                    value={displayStatus}
                                    onChange={(e) => void handleUpdateOrder(order.orderNumber, { status: e.target.value as OrderStatus })}
                                    className="min-h-9 min-w-0 flex-1 rounded-sm border border-[#EAE6DC] bg-white px-2 text-[10px] font-semibold text-[#102D25] lg:hidden"
                                  >
                                    {ORDER_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                                  </select>
                                  <select
                                    aria-label={`Order status for ${order.orderNumber}`}
                                    value={displayStatus}
                                    onChange={(e) => void handleUpdateOrder(order.orderNumber, { status: e.target.value as OrderStatus })}
                                    className="hidden min-h-9 max-w-[150px] rounded-sm border border-[#EAE6DC] bg-white px-2 text-[10px] font-semibold text-[#102D25] lg:block"
                                  >
                                    {ORDER_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                                  </select>
                                </div>
                              </motion.div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* CUSTOMERS TAB */}
              {tab === "customers" && (
                <div className="space-y-4">
                  <div className="rounded-sm bg-white border border-[#EAE6DC] overflow-hidden">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-[#EDE6D8] bg-[#FAF8F1] text-xs uppercase tracking-wider text-[#242822]/70">
                          <th className="py-3.5 px-5">Customer</th>
                          <th className="py-3.5 px-5">Contact</th>
                          <th className="py-3.5 px-5">Role</th>
                          <th className="py-3.5 px-5">Orders</th>
                          <th className="py-3.5 px-5">Paid Spend</th>
                          <th className="py-3.5 px-5">History</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EDE6D8]">
                        {filteredCustomers.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-5 py-10 text-center text-sm text-[#242822]/65">
                              {globalSearch.trim()
                                ? `No customers match “${globalSearch.trim()}”.`
                                : "No customers found."}
                            </td>
                          </tr>
                        ) : filteredCustomers.map((c) => (
                          <tr key={c.id}>
                            <td className="py-3.5 px-5 font-semibold text-[#102D25]">{c.name}</td>
                            <td className="py-3.5 px-5 text-xs">
                              <div>{c.email}</div>
                              <div className="text-[#242822]/65">{c.phone || "—"}</div>
                            </td>
                            <td className="py-3.5 px-5 text-xs uppercase font-bold text-[#173F32]">
                              {c.role}
                            </td>
                            <td className="py-3.5 px-5 tabular-nums">{c.orderCount}</td>
                            <td className="py-3.5 px-5 font-semibold tabular-nums">
                              {formatKES(c.totalSpentKes)}
                            </td>
                            <td className="py-3.5 px-5">
                              <button
                                type="button"
                                onClick={() => {
                                  setCustomerOrderNumberFilter("");
                                  setCustomerOrderDateFrom("");
                                  setCustomerOrderDateTo("");
                                  setSelectedCustomerEmail(c.email);
                                }}
                                className="text-xs font-bold text-[#173F32] underline cursor-pointer"
                              >
                                View Orders
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                </div>
              )}

              {/* NOTIFICATIONS & INQUIRIES TAB */}
              {tab === "notifications" && overview && (
                <div className="space-y-6">
                  <div className="rounded-sm bg-white border border-[#EAE6DC] p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-serif text-2xl font-semibold text-[#102D25]">
                          Customer Contact Inquiries
                        </h2>
                        <p className="text-xs text-[#242822]/65">
                          All messages submitted from the storefront contact form (routed to pmaina180@gmail.com &amp; dennismugo40@gmail.com when SMTP/Resend is configured).
                        </p>
                      </div>
                      <span className="rounded-sm bg-[#173F32] text-[#FAF8F1] px-3 py-1 text-xs font-bold">
                        {overview.contactInquiries?.length ?? 0} total
                      </span>
                    </div>

                    {!overview.contactInquiries || overview.contactInquiries.length === 0 ? (
                      <p className="text-sm text-[#242822]/70">No contact inquiries received yet.</p>
                    ) : (
                      <div className="divide-y divide-[#F2EFE8]">
                        {overview.contactInquiries.map((inq) => (
                          <div key={inq.id} className="py-4 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2 text-sm">
                                <span className="font-semibold text-[#102D25]">{inq.name}</span>
                                <a
                                  href={`mailto:${inq.email}`}
                                  className="text-xs font-medium text-[#173F32] underline"
                                >
                                  {inq.email}
                                </a>
                                {inq.phone && (
                                  <span className="text-xs text-[#242822]/70">· {inq.phone}</span>
                                )}
                              </div>
                              <span
                                className="text-[11px] text-[#242822]/55"
                                suppressHydrationWarning
                              >
                                {new Date(
                                  inq.created_at.endsWith("Z")
                                    ? inq.created_at
                                    : `${inq.created_at}Z`
                                ).toLocaleString("en-KE", {
                                  timeZone: "Africa/Nairobi",
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                })}
                              </span>
                            </div>
                            <p className="rounded-sm bg-[#FAF8F1] border border-[#EAE6DC] px-3.5 py-2.5 text-sm text-[#242822] whitespace-pre-wrap">
                              {inq.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-sm bg-white border border-[#EAE6DC] p-6 space-y-4">
                    <h2 className="font-serif text-2xl font-semibold text-[#102D25]">
                      Email Dispatch Log
                    </h2>
                    {overview.recentEmails.length === 0 ? (
                      <p className="text-sm text-[#242822]/70">No emails dispatched yet.</p>
                    ) : (
                      <div className="divide-y divide-[#F2EFE8] text-xs">
                        {overview.recentEmails.map((em) => (
                          <div key={em.id} className="py-3.5 flex items-center justify-between gap-4">
                            <div>
                              <p className="font-semibold text-[#102D25]">{em.subject}</p>
                              <p className="text-[#242822]/65">Recipient: {em.recipient_email}</p>
                            </div>
                            <span className="rounded-sm bg-[#FAF8F1] border border-[#EAE6DC] px-3 py-1 font-semibold text-[#173F32]">
                              {em.delivery_status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SETTINGS TAB */}
              {tab === "settings" && settings && (
                <form
                  onSubmit={handleSaveSettings}
                  className="rounded-sm bg-white border border-[#EAE6DC] p-6 sm:p-8 space-y-8"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h2 className="font-serif text-2xl font-semibold text-[#102D25]">
                        Delivery Charges (KES)
                      </h2>
                      {[
                        { key: "delivery_nairobi_fee", label: "Nairobi & Environs Courier Fee" },
                        { key: "delivery_upcountry_fee", label: "Regional County Courier Fee" },
                        { key: "delivery_pickup_fee", label: "Collection Point Pickup Fee" },
                        { key: "free_delivery_threshold_kes", label: "Free Delivery Order Threshold (0 to disable)" },
                      ].map((f) => (
                        <div key={f.key}>
                          <label className="block text-xs font-bold uppercase tracking-wider text-[#102D25] mb-1">
                            {f.label}
                          </label>
                          <input
                            type="number"
                            value={(settings as unknown as Record<string, string>)[f.key] || "0"}
                            onChange={(e) =>
                              setSettings((prev) => (prev ? { ...prev, [f.key]: e.target.value } : prev))
                            }
                            className="w-full min-h-11 rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] px-3.5 text-sm"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="space-y-4">
                      <h2 className="font-serif text-2xl font-semibold text-[#102D25]">
                        Store Information &amp; Payments
                      </h2>
                      {[
                        { key: "contact_email", label: "Store Contact Email" },
                        { key: "contact_phone", label: "Store Contact Phone" },
                        { key: "store_address", label: "Dispatch & Sourcing Address" },
                        { key: "support_hours", label: "Support Hours" },
                      ].map((f) => (
                        <div key={f.key}>
                          <label className="block text-xs font-bold uppercase tracking-wider text-[#102D25] mb-1">
                            {f.label}
                          </label>
                          <input
                            type="text"
                            value={(settings as unknown as Record<string, string>)[f.key] || ""}
                            onChange={(e) =>
                              setSettings((prev) => (prev ? { ...prev, [f.key]: e.target.value } : prev))
                            }
                            className="w-full min-h-11 rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] px-3.5 text-sm"
                          />
                        </div>
                      ))}

                      <div className="pt-2 flex flex-wrap gap-6 text-sm">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.card_payments_enabled === "true"}
                            onChange={(e) =>
                              setSettings((prev) =>
                                prev
                                  ? { ...prev, card_payments_enabled: e.target.checked ? "true" : "false" }
                                  : prev
                              )
                            }
                            className="accent-[#173F32]"
                          />
                          <span>Enable Card Gateway</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-[#EDE6D8] space-y-4">
                    <h2 className="font-serif text-2xl font-semibold text-[#102D25]">
                      Homepage Content &amp; Promotional Banner
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold uppercase tracking-wider mb-1">
                          Promotional Banner Text
                        </label>
                        <input
                          type="text"
                          value={settings.promo_banner_text}
                          onChange={(e) =>
                            setSettings((prev) =>
                              prev ? { ...prev, promo_banner_text: e.target.value } : prev
                            )
                          }
                          className="w-full min-h-11 rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] px-3.5 text-sm"
                        />
                      </div>
                      <div className="flex items-end pb-2">
                        <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                          <input
                            type="checkbox"
                            checked={settings.promo_banner_enabled === "true"}
                            onChange={(e) =>
                              setSettings((prev) =>
                                prev
                                  ? { ...prev, promo_banner_enabled: e.target.checked ? "true" : "false" }
                                  : prev
                              )
                            }
                            className="accent-[#173F32]"
                          />
                          <span>Show Top Promotional Banner</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider mb-1">
                        Hero Headline
                      </label>
                      <input
                        type="text"
                        value={settings.hero_headline}
                        onChange={(e) =>
                          setSettings((prev) => (prev ? { ...prev, hero_headline: e.target.value } : prev))
                        }
                        className="w-full min-h-11 rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] px-3.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider mb-1">
                        Hero Supporting Text
                      </label>
                      <textarea
                        rows={2}
                        value={settings.hero_subheadline}
                        onChange={(e) =>
                          setSettings((prev) =>
                            prev ? { ...prev, hero_subheadline: e.target.value } : prev
                          )
                        }
                        className="w-full rounded-sm border border-[#C5A46D]/40 bg-[#FAF8F1] p-3.5 text-sm"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="min-h-12 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] px-8 py-3 text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Save All Settings
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
      {selectedCustomerEmail && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#102D25]/65 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-order-history-title"
          onClick={() => setSelectedCustomerEmail(null)}
        >
          <section
            className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-sm bg-[#FAF8F1] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#EAE6DC] bg-[#FAF8F1] px-5 py-4 sm:px-7">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8B6A32]">Customer transactions</p>
                <h2 id="customer-order-history-title" className="mt-1 font-serif text-2xl font-semibold text-[#102D25]">
                  {selectedHistoryCustomer?.name ?? selectedCustomerEmail}
                </h2>
                <p className="mt-1 text-sm text-[#242822]/65">{selectedCustomerEmail}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomerEmail(null)}
                aria-label="Close customer order history"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#C5A46D]/40 text-[#102D25] hover:bg-[#EDE6D8]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="space-y-5 px-5 py-5 sm:px-7 sm:py-6">
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="space-y-1 text-xs font-semibold text-[#242822]/75">
                  Order number
                  <input
                    type="search"
                    value={customerOrderNumberFilter}
                    onChange={(event) => setCustomerOrderNumberFilter(event.target.value)}
                    placeholder="Search order number"
                    className="min-h-11 w-full rounded-sm border border-[#C5A46D]/40 bg-white px-3 text-sm font-normal text-[#242822]"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-[#242822]/75">
                  From date
                  <input
                    type="date"
                    value={customerOrderDateFrom}
                    onChange={(event) => setCustomerOrderDateFrom(event.target.value)}
                    className="min-h-11 w-full rounded-sm border border-[#C5A46D]/40 bg-white px-3 text-sm font-normal text-[#242822]"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-[#242822]/75">
                  To date
                  <input
                    type="date"
                    value={customerOrderDateTo}
                    onChange={(event) => setCustomerOrderDateTo(event.target.value)}
                    className="min-h-11 w-full rounded-sm border border-[#C5A46D]/40 bg-white px-3 text-sm font-normal text-[#242822]"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-3 text-xs text-[#242822]/65">
                <span>{customerHistoryOrders.length} transaction{customerHistoryOrders.length === 1 ? "" : "s"}</span>
                {(customerOrderNumberFilter || customerOrderDateFrom || customerOrderDateTo) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerOrderNumberFilter("");
                      setCustomerOrderDateFrom("");
                      setCustomerOrderDateTo("");
                    }}
                    className="font-bold text-[#173F32] underline"
                  >
                    Clear filters
                  </button>
                )}
              </div>

              <div className="overflow-x-auto rounded-sm border border-[#EAE6DC] bg-white">
                {customerHistoryOrders.length === 0 ? (
                  <p className="px-5 py-10 text-center text-sm text-[#242822]/65">
                    {orders.some((order) => order.customerEmail === selectedCustomerEmail)
                      ? "No orders match these filters."
                      : "This customer has no orders yet."}
                  </p>
                ) : (
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-[#F7F6F2] text-[11px] uppercase tracking-wider text-[#242822]/60">
                      <tr>
                        <th className="px-4 py-3">Order / date</th>
                        <th className="px-4 py-3">Items</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2EFE8]">
                      {customerHistoryOrders.map((order) => (
                        <tr key={order.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#102D25]">{order.orderNumber}</p>
                            <p className="mt-0.5 text-xs text-[#242822]/60">
                              {new Date(order.createdAt).toLocaleDateString("en-KE", {
                                dateStyle: "medium",
                                timeZone: "Africa/Nairobi",
                              })}
                            </p>
                          </td>
                          <td className="max-w-xs px-4 py-3 text-xs text-[#242822]/75">
                            {order.items.map((item) => `${item.productName} (${item.weightLabel}) × ${item.quantity}`).join(", ")}
                          </td>
                          <td className="px-4 py-3 text-xs">{order.status}</td>
                          <td className="px-4 py-3 text-xs uppercase">{order.paymentStatus}</td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatKES(order.totalKes)}</td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCustomerEmail(null);
                                setViewingOrder(order);
                              }}
                              className="text-xs font-bold text-[#173F32] underline"
                            >
                              Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
      {viewingOrder && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#102D25]/65 p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-order-details-title"
          onClick={() => setViewingOrder(null)}
        >
          <section
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-sm bg-[#FAF8F1] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#EAE6DC] bg-[#FAF8F1] px-5 py-4 sm:px-7">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8B6A32]">Order details</p>
                <h2 id="admin-order-details-title" className="mt-1 font-serif text-2xl font-semibold text-[#102D25]">
                  {viewingOrder.orderNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                aria-label="Close order details"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-[#C5A46D]/40 text-[#102D25] hover:bg-[#EDE6D8]"
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="space-y-6 px-5 py-5 sm:px-7 sm:py-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-sm bg-[#173F32] px-3 py-1 font-bold text-white">{viewingOrder.status}</span>
                <span className="rounded-sm bg-[#EDE6D8] px-3 py-1 font-bold text-[#102D25]">
                  Payment: {viewingOrder.paymentStatus.toUpperCase()}
                </span>
                <span className="text-[#242822]/60">
                  Placed {new Date(viewingOrder.createdAt).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" })}
                </span>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <section className="rounded-sm border border-[#EAE6DC] bg-white p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6A32]">Customer</h3>
                  <p className="mt-2 font-semibold text-[#102D25]">{viewingOrder.customerName}</p>
                  <p className="mt-1 break-all text-sm text-[#242822]/75">{viewingOrder.customerEmail}</p>
                  <p className="mt-1 text-sm text-[#242822]/75">{viewingOrder.customerPhone}</p>
                </section>
                <section className="rounded-sm border border-[#EAE6DC] bg-white p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#8B6A32]">Delivery</h3>
                  <p className="mt-2 text-sm text-[#102D25]">
                    {viewingOrder.estateArea}, {viewingOrder.town}, {viewingOrder.county}
                  </p>
                  <p className="mt-1 text-xs text-[#242822]/65">{viewingOrder.deliveryMethod.replaceAll("_", " ")}</p>
                  {viewingOrder.deliveryInstructions && (
                    <p className="mt-2 text-sm text-[#242822]/75">{viewingOrder.deliveryInstructions}</p>
                  )}
                </section>
              </div>

              <section>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#8B6A32]">Items</h3>
                <div className="overflow-x-auto rounded-sm border border-[#EAE6DC] bg-white">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead className="bg-[#F7F6F2] text-[11px] uppercase tracking-wider text-[#242822]/60">
                      <tr>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3 text-right">Qty</th>
                        <th className="px-4 py-3 text-right">Unit price</th>
                        <th className="px-4 py-3 text-right">Line total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F2EFE8]">
                      {viewingOrder.items.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#102D25]">{item.productName}</p>
                            <p className="mt-0.5 text-xs text-[#242822]/60">{item.weightLabel}</p>
                          </td>
                          <td className="px-4 py-3 text-right tabular-nums">{item.quantity}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{formatKES(item.unitPriceKes)}</td>
                          <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatKES(item.lineTotalKes)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="ml-auto max-w-sm space-y-2 border-t border-[#EAE6DC] pt-4 text-sm">
                <div className="flex justify-between gap-4"><span className="text-[#242822]/65">Subtotal</span><span>{formatKES(viewingOrder.subtotalKes)}</span></div>
                <div className="flex justify-between gap-4"><span className="text-[#242822]/65">Delivery fee</span><span>{formatKES(viewingOrder.deliveryFeeKes)}</span></div>
                <div className="flex justify-between gap-4 border-t border-[#EAE6DC] pt-3 font-bold text-[#102D25]"><span>Total</span><span>{formatKES(viewingOrder.totalKes)}</span></div>
              </section>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

function SalesOverviewChart({
  series,
}: {
  series: { label: string; sales: number; revenueKes: number }[];
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const width = 900;
  const height = 320;
  const padding = { top: 28, right: 62, bottom: 46, left: 68 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const revenueMax = Math.max(1, ...series.map((point) => point.revenueKes));
  const salesMax = Math.max(1, ...series.map((point) => point.sales));
  const points = series.map((point, index) => ({
    ...point,
    x: padding.left + (series.length <= 1 ? plotWidth / 2 : (index / (series.length - 1)) * plotWidth),
    revenueY: padding.top + plotHeight - (point.revenueKes / revenueMax) * plotHeight,
    salesY: padding.top + plotHeight - (point.sales / salesMax) * plotHeight,
  }));
  const makeCurve = (key: "revenueY" | "salesY") => {
    if (points.length === 0) return "";
    if (points.length === 1) return `M ${points[0].x} ${points[0][key]}`;
    return points.reduce((path, point, index) => {
      if (index === 0) return `M ${point.x} ${point[key]}`;
      const previous = points[index - 1];
      const midpoint = (previous.x + point.x) / 2;
      return `${path} C ${midpoint} ${previous[key]}, ${midpoint} ${point[key]}, ${point.x} ${point[key]}`;
    }, "");
  };
  const revenuePath = makeCurve("revenueY");
  const salesPath = makeCurve("salesY");
  const areaPath = points.length
    ? `${revenuePath} L ${points[points.length - 1].x} ${padding.top + plotHeight} L ${points[0].x} ${padding.top + plotHeight} Z`
    : "";
  const activePoint = activeIndex === null ? null : points[activeIndex] ?? null;
  const tickIndices = points.length <= 7
    ? points.map((_, index) => index)
    : Array.from(new Set([0, ...Array.from({ length: 5 }, (_, index) => Math.round((index + 1) * (points.length - 1) / 6)), points.length - 1]));

  useEffect(() => {
    setActiveIndex(points.length ? points.length - 1 : null);
  }, [series]);

  const selectAtPointer = (event: React.PointerEvent<SVGRectElement>) => {
    if (!points.length) return;
    const svgRect = event.currentTarget.ownerSVGElement?.getBoundingClientRect();
    if (!svgRect || svgRect.width === 0) return;
    const svgX = ((event.clientX - svgRect.left) / svgRect.width) * width;
    const relativeX = Math.max(0, Math.min(1, (svgX - padding.left) / plotWidth));
    setActiveIndex(Math.round(relativeX * (points.length - 1)));
  };

  const formatCompactKes = (value: number) => {
    if (value >= 1_000_000) return `KES ${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 10_000) return `KES ${(value / 1_000).toFixed(0)}k`;
    if (value >= 1_000) return `KES ${(value / 1_000).toFixed(1)}k`;
    return `KES ${Math.round(value)}`;
  };

  return (
    <div className="mt-5">
      <div className="mb-3 flex min-h-12 items-center justify-between gap-4 rounded-sm bg-[#F7F6F2] px-4 py-2.5">
        <div aria-live="polite" className="min-w-0 text-xs">
          {activePoint ? (
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activePoint.label}-${activePoint.sales}-${activePoint.revenueKes}`}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
                className="flex flex-wrap items-center gap-x-4 gap-y-1"
              >
                <span className="font-bold text-[#102D25]">{activePoint.label}</span>
                <span className="text-[#173F32]">Revenue <strong>{formatKES(activePoint.revenueKes)}</strong></span>
                <span className="text-[#8B6A32]">Sales <strong>{activePoint.sales.toLocaleString()} units</strong></span>
              </motion.div>
            </AnimatePresence>
          ) : (
            <span className="text-[#242822]/60">Move over the chart to inspect a period.</span>
          )}
        </div>
        <span className="hidden shrink-0 text-[10px] uppercase tracking-wider text-[#242822]/45 sm:inline">Revenue left · Units right</span>
      </div>

      {series.length === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-sm border border-dashed border-[#EAE6DC] text-sm text-[#242822]/55">
          Sales history will appear here as orders are recorded.
        </div>
      ) : (
        <div className="w-full overflow-hidden rounded-sm">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            preserveAspectRatio="none"
            className="h-56 w-full select-none sm:h-64"
            role="img"
            aria-label="Interactive sales and revenue chart. Hover over the chart to inspect each period."
          >
            <defs>
              <linearGradient id="revenue-area-gradient" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#173F32" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#173F32" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="revenue-line-gradient" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="#4D7C6B" />
                <stop offset="100%" stopColor="#173F32" />
              </linearGradient>
            </defs>

            {[0, 1, 2, 3].map((step) => {
              const ratio = step / 3;
              const y = padding.top + plotHeight - ratio * plotHeight;
              return (
                <g key={step}>
                  <line x1={padding.left} x2={width - padding.right} y1={y} y2={y} stroke="#EAE6DC" strokeDasharray="4 7" />
                  <text x={padding.left - 10} y={y + 4} textAnchor="end" className="fill-[#7A7C76] text-[11px]">
                    {formatCompactKes(revenueMax * ratio)}
                  </text>
                  <text x={width - padding.right + 10} y={y + 4} textAnchor="start" className="fill-[#9A7A43] text-[11px]">
                    {Math.round(salesMax * ratio).toLocaleString()}
                  </text>
                </g>
              );
            })}

            {activePoint && (
              <line
                x1={activePoint.x}
                x2={activePoint.x}
                y1={padding.top}
                y2={padding.top + plotHeight}
                stroke="#9A9D96"
                strokeDasharray="4 5"
                opacity="0.65"
              />
            )}

            <motion.path
              d={areaPath}
              fill="url(#revenue-area-gradient)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45 }}
            />
            <motion.path
              d={revenuePath}
              fill="none"
              stroke="url(#revenue-line-gradient)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8, ease: "easeOut" }}
            />
            <motion.path
              d={salesPath}
              fill="none"
              stroke="#C5A46D"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="7 6"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8, delay: 0.08, ease: "easeOut" }}
            />

            {points.map((point, index) => (
              <g key={`${point.label}-${index}`}>
                <circle cx={point.x} cy={point.revenueY} r={activeIndex === index ? 6 : 4} fill="#173F32" stroke="white" strokeWidth="2" />
                <circle cx={point.x} cy={point.salesY} r={activeIndex === index ? 6 : 4} fill="#C5A46D" stroke="white" strokeWidth="2" />
                <text
                  x={point.x}
                  y={height - 14}
                  textAnchor="middle"
                  className="fill-[#70736D] text-[11px]"
                >
                  {tickIndices.includes(index) ? point.label : ""}
                </text>
              </g>
            ))}

            <rect
              x={padding.left}
              y={padding.top}
              width={plotWidth}
              height={plotHeight}
              fill="transparent"
              onPointerMove={selectAtPointer}
              onPointerLeave={() => setActiveIndex(null)}
            />
          </svg>
          <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-[#F2EFE8] px-2 pt-3 text-xs text-[#242822]/75">
            <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#173F32]" />Paid revenue</span>
            <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-[#C5A46D]" />Units sold</span>
            <span className="ml-auto hidden text-[10px] text-[#242822]/45 sm:inline">Hover or touch the graph for exact values</span>
          </div>
        </div>
      )}
    </div>
  );
}

function DonutSummary({
  title,
  centerLabel,
  centerValue,
  segments,
}: {
  title: string;
  centerLabel: string;
  centerValue: string;
  segments: { label: string; value: number; color: string }[];
}) {
  const total = segments.reduce((acc, s) => acc + s.value, 0);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;

  const arcs = useMemo(() => {
    return segments.reduce<
      { label: string; value: number; color: string; strokeLength: number; dashOffset: number; endRatio: number }[]
    >((acc, seg) => {
      const prevRatio = acc.length > 0 ? acc[acc.length - 1].endRatio : 0;
      const ratio = total > 0 ? seg.value / total : 0;
      acc.push({
        ...seg,
        strokeLength: ratio * circumference,
        dashOffset: -prevRatio * circumference,
        endRatio: prevRatio + ratio,
      });
      return acc;
    }, []);
  }, [segments, total, circumference]);

  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold text-[#242822]/75">{title}</h3>
      <div className="flex items-center gap-5">
        <div className="relative w-28 h-28 shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#F2EFE8"
              strokeWidth="12"
            />
            {total > 0 &&
              arcs.map((arc) => (
                <circle
                  key={arc.label}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={arc.color}
                  strokeWidth="12"
                  strokeDasharray={`${arc.strokeLength} ${circumference}`}
                  strokeDashoffset={arc.dashOffset}
                  strokeLinecap="butt"
                />
              ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] text-[#242822]/60 leading-none">{centerLabel}</span>
            <span className="mt-1 text-base font-bold text-[#102D25] leading-none tabular-nums">
              {centerValue}
            </span>
          </div>
        </div>

        <ul className="space-y-2 text-xs flex-1 min-w-0">
          {segments.map((seg) => (
            <li key={seg.label} className="flex items-center gap-2 text-[#242822]/80 truncate">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: seg.color }}
                aria-hidden="true"
              />
              <span className="truncate">{seg.label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function VariationEditorRow({
  variation,
  onSave,
  onUpload,
}: {
  variation: ProductVariation;
  onSave: (
    v: ProductVariation,
    patch: Partial<{ priceKes: number; sku: string; imageUrl: string }>
  ) => Promise<void>;
  onUpload: (file: File) => Promise<string | null>;
}) {
  const [sku, setSku] = useState(variation.sku);
  const [price, setPrice] = useState(String(variation.priceKes));
  const [imageUrl, setImageUrl] = useState(variation.imageUrl);
  const [saving, setSaving] = useState(false);

  return (
    <tr>
      <td className="py-3 pr-3 font-bold text-[#102D25]">{variation.weightLabel}</td>
      <td className="py-3 pr-3">
        <input
          aria-label={`SKU for ${variation.weightLabel}`}
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          className="w-32 rounded-xs border border-[#C5A46D]/40 px-2.5 py-1.5 font-mono"
        />
      </td>
      <td className="py-3 pr-3">
        <input
          type="number"
          aria-label={`Price in KES for ${variation.weightLabel}`}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          className="w-24 rounded-xs border border-[#C5A46D]/40 px-2.5 py-1.5 tabular-nums"
        />
      </td>
      <td className="py-3 pr-3">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <img src={imageUrl} alt="" className="w-8 h-8 rounded object-cover" />
          <span className="underline text-[#173F32]">Replace</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) {
                const url = await onUpload(f);
                if (url) setImageUrl(url);
              }
            }}
          />
        </label>
      </td>
      <td className="py-3">
        <button
          type="button"
          disabled={saving}
          onClick={async () => {
            setSaving(true);
            await onSave(variation, {
              sku,
              priceKes: Number(price),
              imageUrl,
            });
            setSaving(false);
          }}
          className="inline-flex items-center gap-1 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-white px-3.5 py-1.5 font-bold cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Save</span>
        </button>
      </td>
    </tr>
  );
}
