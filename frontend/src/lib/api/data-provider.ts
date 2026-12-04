import {
  getAllProducts as getSqliteProducts,
  getOrderByNumber as getSqliteOrderByNumber,
  getOrdersByUserId as getSqliteOrdersByUserId,
  getProductBySlug as getSqliteProductBySlug,
  getStoreSettings as getSqliteSettings,
  getUserAddresses as getSqliteUserAddresses,
} from "@/lib/db";
import {
  getAdminUser as getSqliteAdminUser,
  getCurrentUser as getSqliteCurrentUser,
} from "@/lib/auth/session";
import type { Order, Product, SavedAddress, StoreSettings, User } from "@/lib/db/types";
import {
  getLaravelAdminToken,
  getLaravelApiUrl,
  getLaravelToken,
  laravelServerFetch,
} from "./laravel-bridge";

export async function fetchAdminUser(): Promise<User | null> {
  if (!getLaravelApiUrl()) {
    return getSqliteAdminUser();
  }
  const token = await getLaravelAdminToken();
  if (!token) return null;
  try {
    const { status, data } = await laravelServerFetch<{ user: User | null }>(
      "/api/v1/auth/session",
      { headers: { Authorization: `Bearer ${token}` } }
    );
    return status === 200 && data.user?.role === "admin" ? data.user : null;
  } catch {
    return null;
  }
}

export async function fetchCurrentUser(): Promise<User | null> {
  if (!getLaravelApiUrl()) {
    return getSqliteCurrentUser();
  }
  const token = await getLaravelToken();
  if (!token) return null;
  try {
    const { status, data } = await laravelServerFetch<{ user: User | null }>("/api/v1/auth/session");
    return status === 200 ? data.user : null;
  } catch {
    return null;
  }
}

export async function fetchStoreSettings(): Promise<StoreSettings> {
  if (!getLaravelApiUrl()) {
    return getSqliteSettings();
  }
  const { data } = await laravelServerFetch<{ settings: StoreSettings }>("/api/v1/settings");
  return data.settings;
}

export async function fetchAllProducts(): Promise<Product[]> {
  if (!getLaravelApiUrl()) {
    return getSqliteProducts(false);
  }
  const { data } = await laravelServerFetch<{ products: Product[] }>("/api/v1/products");
  return data.products ?? [];
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  if (!getLaravelApiUrl()) {
    return getSqliteProductBySlug(slug, false);
  }
  const { status, data } = await laravelServerFetch<{ product?: Product }>(
    `/api/v1/products/${encodeURIComponent(slug)}`
  );
  return status === 200 ? data.product ?? null : null;
}

export async function fetchUserOrders(userId: number): Promise<Order[]> {
  if (!getLaravelApiUrl()) {
    return getSqliteOrdersByUserId(userId);
  }
  const { status, data } = await laravelServerFetch<{ orders?: Order[] }>("/api/v1/orders");
  return status === 200 ? data.orders ?? [] : [];
}

export async function fetchUserAddresses(userId: number): Promise<SavedAddress[]> {
  if (!getLaravelApiUrl()) {
    return getSqliteUserAddresses(userId);
  }
  const { status, data } = await laravelServerFetch<{ addresses?: SavedAddress[] }>(
    "/api/v1/account/addresses"
  );
  return status === 200 ? data.addresses ?? [] : [];
}

export async function fetchOrderByNumber(orderNumber: string): Promise<Order | null> {
  if (!getLaravelApiUrl()) {
    return getSqliteOrderByNumber(orderNumber);
  }
  const { status, data } = await laravelServerFetch<{ order?: Order }>(
    `/api/v1/orders/${encodeURIComponent(orderNumber)}`
  );
  return status === 200 ? data.order ?? null : null;
}
