import type { OrderStatus, PaymentStatus } from "@/lib/constants";

export interface ProductVariation {
  id: number;
  productId: number;
  weightLabel: string;
  weightKg: number;
  sku: string;
  priceKes: number;
  stockQuantity: number;
  isAvailable: boolean;
  imageUrl: string;
  sortOrder: number;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  originNote: string;
  storageInfo: string;
  benefits: string[];
  faqs: { question: string; answer: string }[];
  galleryImages: string[];
  featured: boolean;
  isActive: boolean;
  variations: ProductVariation[];
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: number;
  googleUid: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  phone: string | null;
  role: "customer" | "admin";
  createdAt: string;
  updatedAt: string;
}

export interface SavedAddress {
  id: number;
  userId: number;
  label: string;
  county: string;
  town: string;
  estateArea: string;
  instructions: string | null;
  isDefault: boolean;
  createdAt: string;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  variationId: number;
  productName: string;
  weightLabel: string;
  sku: string;
  unitPriceKes: number;
  quantity: number;
  lineTotalKes: number;
  imageUrl: string;
}

export interface PaymentRecord {
  id: number;
  orderId: number;
  provider: string;
  status: "pending" | "completed" | "failed";
  amountKes: number;
  phoneNumber: string | null;
  merchantRequestId: string | null;
  checkoutRequestId: string | null;
  mpesaReceiptNumber: string | null;
  resultCode: number | null;
  resultDescription: string | null;
  rawCallbackJson: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  county: string;
  town: string;
  estateArea: string;
  deliveryInstructions: string | null;
  deliveryMethod: string;
  subtotalKes: number;
  deliveryFeeKes: number;
  totalKes: number;
  status: OrderStatus;
  paymentProvider: string;
  paymentStatus: PaymentStatus;
  items: OrderItem[];
  payments?: PaymentRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface StoreSettings {
  store_name: string;
  store_tagline: string;
  contact_email: string;
  contact_phone: string;
  store_address: string;
  support_hours: string;
  promo_banner_enabled: string;
  promo_banner_text: string;
  hero_headline: string;
  hero_subheadline: string;
  delivery_nairobi_fee: string;
  delivery_upcountry_fee: string;
  delivery_pickup_fee: string;
  free_delivery_threshold_kes: string;
  mpesa_enabled: string;
  mpesa_environment: string;
  card_payments_enabled: string;
  social_instagram: string;
  social_facebook: string;
  social_whatsapp: string;
}
