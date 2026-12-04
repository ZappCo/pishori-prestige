import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import type {
  Order,
  OrderItem,
  PaymentRecord,
  Product,
  ProductVariation,
  SavedAddress,
  StoreSettings,
  User,
} from "./types";
import type { OrderStatus } from "@/lib/constants";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "pishori-prestige.db");

declare global {
  var __pishoriDb: DatabaseSync | undefined;
  var __pishoriDbInitialized: boolean | undefined;
}

export function getDb(): DatabaseSync {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!globalThis.__pishoriDb) {
    const db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA foreign_keys = ON;");
    globalThis.__pishoriDb = db;
  }
  if (!globalThis.__pishoriDbInitialized) {
    initializeSchema(globalThis.__pishoriDb);
    seedDatabase(globalThis.__pishoriDb);
    globalThis.__pishoriDbInitialized = true;
  }
  return globalThis.__pishoriDb;
}

function initializeSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL,
      origin_note TEXT NOT NULL DEFAULT '',
      storage_info TEXT NOT NULL DEFAULT '',
      benefits_json TEXT NOT NULL DEFAULT '[]',
      faqs_json TEXT NOT NULL DEFAULT '[]',
      gallery_images_json TEXT NOT NULL DEFAULT '[]',
      featured INTEGER NOT NULL DEFAULT 1,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS product_variations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      weight_label TEXT NOT NULL,
      weight_kg REAL NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      price_kes INTEGER NOT NULL,
      stock_quantity INTEGER NOT NULL DEFAULT 0,
      is_available INTEGER NOT NULL DEFAULT 1,
      image_url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      google_uid TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      avatar_url TEXT,
      phone TEXT,
      password_hash TEXT,
      role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS saved_addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      label TEXT NOT NULL,
      county TEXT NOT NULL,
      town TEXT NOT NULL,
      estate_area TEXT NOT NULL,
      instructions TEXT,
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id),
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      county TEXT NOT NULL,
      town TEXT NOT NULL,
      estate_area TEXT NOT NULL,
      delivery_instructions TEXT,
      delivery_method TEXT NOT NULL,
      subtotal_kes INTEGER NOT NULL,
      delivery_fee_kes INTEGER NOT NULL,
      total_kes INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending Payment',
      payment_provider TEXT NOT NULL DEFAULT 'mpesa',
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id INTEGER NOT NULL REFERENCES products(id),
      variation_id INTEGER NOT NULL REFERENCES product_variations(id),
      product_name TEXT NOT NULL,
      weight_label TEXT NOT NULL,
      sku TEXT NOT NULL,
      unit_price_kes INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      line_total_kes INTEGER NOT NULL,
      image_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      provider TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      amount_kes INTEGER NOT NULL,
      phone_number TEXT,
      merchant_request_id TEXT,
      checkout_request_id TEXT UNIQUE,
      mpesa_receipt_number TEXT,
      result_code INTEGER,
      result_description TEXT,
      raw_callback_json TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS newsletter_subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS email_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
      recipient_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      body_preview TEXT NOT NULL,
      delivery_status TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Safe migration for existing SQLite databases created before password_hash existed
  const userCols = db.prepare("PRAGMA table_info(users)").all() as { name: string }[];
  if (!userCols.some((c) => c.name === "password_hash")) {
    db.exec("ALTER TABLE users ADD COLUMN password_hash TEXT;");
  }
}

function seedDatabase(db: DatabaseSync) {
  const settingsCount = db.prepare("SELECT COUNT(*) as c FROM store_settings").get() as { c: number };
  if (settingsCount.c === 0) {
    const defaultSettings: Record<string, string> = {
      store_name: "Pishori Prestige",
      store_tagline: "Pure by Nature. Prestige in Every Grain.",
      contact_email: "orders@pishori-prestige.example",
      contact_phone: "Configure store phone in Admin Settings",
      store_address: "Kirinyaga Sourcing & Nairobi Dispatch Hub",
      support_hours: "Monday – Saturday, 8:00 AM – 6:00 PM EAT",
      promo_banner_enabled: "true",
      promo_banner_text: "Authentic Pure Mwea Pishori Rice — Direct from Kirinyaga's Harvest",
      hero_headline: "GOOD FOOD BEGINS WITH GREAT RICE.",
      hero_subheadline:
        "Discover the rich aroma, natural elegance and exceptional quality of authentic Pure Mwea Pishori Rice. Carefully selected for every meal worth remembering.",
      delivery_nairobi_fee: "250",
      delivery_upcountry_fee: "450",
      delivery_pickup_fee: "0",
      free_delivery_threshold_kes: "10000",
      mpesa_enabled: "false",
      mpesa_environment: process.env.MPESA_ENV || "sandbox",
      card_payments_enabled: "false",
      social_instagram: "https://instagram.com",
      social_facebook: "https://facebook.com",
      social_whatsapp: "",
    };
    const stmt = db.prepare("INSERT INTO store_settings (key, value) VALUES (?, ?)");
    for (const [k, v] of Object.entries(defaultSettings)) {
      stmt.run(k, v);
    }
  }

  const productCount = db.prepare("SELECT COUNT(*) as c FROM products").get() as { c: number };
  if (productCount.c === 0) {
    const insertProduct = db.prepare(`
      INSERT INTO products (
        slug, name, subtitle, description, origin_note, storage_info,
        benefits_json, faqs_json, gallery_images_json, featured, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertVariation = db.prepare(`
      INSERT INTO product_variations (
        product_id, weight_label, weight_kg, sku, price_kes,
        stock_quantity, is_available, image_url, sort_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const mainBenefits = [
      "Unblended single-origin Mwea Basmati 370 (Pishori) long-grain rice",
      "Distinctive natural floral aroma when rinsed and steamed",
      "Slender grains that elongate cleanly without clumping",
      "Carefully sorted and cleaned for everyday and celebratory cooking",
    ];

    const mainFaqs = [
      {
        question: "What makes Pure Mwea Pishori Rice different from ordinary rice?",
        answer:
          "True Mwea Pishori is grown in the fertile volcanic soils and cool irrigation waters of the Mwea plains in Kirinyaga County. It is prized across Kenya for its signature natural fragrance, delicate slender shape, and fluffy non-sticky finish after cooking.",
      },
      {
        question: "Is this rice blended with non-aromatic varieties?",
        answer:
          "No. Pishori Prestige packages unblended Pure Mwea Pishori rice so every pack delivers consistent aroma, grain length, and cooking behavior from the first scoop to the bottom of the bag.",
      },
      {
        question: "What is the recommended water-to-rice ratio?",
        answer:
          "Rinse the grains gently once or twice in cool water, optionally soak for 15–20 minutes, then simmer 1 cup of rice with 1.75 to 2 cups of water on low heat until tender and fragrant.",
      },
      {
        question: "How can I choose between the 1 KG – 5 KG pouches and 10 KG – 50 KG sacks?",
        answer:
          "Our 1 KG, 2 KG, and 5 KG sizes are ideal for trial tasting, smaller households, and weekly kitchen staples, while the 10 KG, 25 KG, and 50 KG sacks offer better value per kilogram for larger families, events, and hospitality kitchens.",
      },
    ];

    const mainGallery = [
      "/images/pishori-pouch-pack.jpg",
      "/images/catalog-uncooked-bowl.jpg",
      "/images/uncooked-grains-macro.jpg",
      "/images/hero-pishori-rice.jpg",
      "/images/pishori-sack-pack.jpg",
    ];

    const res1 = insertProduct.run(
      "pure-mwea-pishori-rice",
      "Pure Mwea Pishori Rice",
      "Signature Single-Origin Aromatic Long-Grain",
      "Hand-selected from Kenya's Mwea plains, Pure Mwea Pishori Rice is celebrated for its unmistakable natural fragrance, pearlescent slender grains, and light, separate texture when steamed. Whether paired with rich slow-braised stew, layered into coastal pilau, or served simply alongside greens, every grain brings quiet luxury to the table.",
      "Sourced from Mwea Irrigation Scheme growers in Kirinyaga County, Kenya.",
      "Store in a cool, dry place away from direct sunlight and moisture. Keep pouches tightly sealed or transfer bulk sacks into an airtight food-grade container after opening.",
      JSON.stringify(mainBenefits),
      JSON.stringify(mainFaqs),
      JSON.stringify(mainGallery),
      1,
      1
    );

    const p1Id = Number(res1.lastInsertRowid);
    const p1Variations = [
      { label: "1 KG", kg: 1, sku: "PP-MWEA-01KG", price: 380, stock: 120, img: "/images/pishori-pouch-pack.jpg", order: 1 },
      { label: "2 KG", kg: 2, sku: "PP-MWEA-02KG", price: 740, stock: 95, img: "/images/pishori-pouch-pack.jpg", order: 2 },
      { label: "5 KG", kg: 5, sku: "PP-MWEA-05KG", price: 1800, stock: 60, img: "/images/pishori-pouch-pack.jpg", order: 3 },
      { label: "10 KG", kg: 10, sku: "PP-MWEA-10KG", price: 3500, stock: 40, img: "/images/pishori-sack-pack.jpg", order: 4 },
      { label: "25 KG", kg: 25, sku: "PP-MWEA-25KG", price: 8500, stock: 20, img: "/images/pishori-sack-pack.jpg", order: 5 },
      { label: "50 KG", kg: 50, sku: "PP-MWEA-50KG", price: 16500, stock: 12, img: "/images/pishori-sack-pack.jpg", order: 6 },
    ];
    for (const v of p1Variations) {
      insertVariation.run(p1Id, v.label, v.kg, v.sku, v.price, v.stock, 1, v.img, v.order);
    }

    const res2 = insertProduct.run(
      "pure-mwea-pishori-aged-reserve",
      "Pure Mwea Pishori — Aged Reserve",
      "Seasoned Harvest for Pilau & Biryani",
      "Rested under controlled dry conditions after harvest to naturally reduce grain moisture, our Aged Reserve Pishori elongates even further in the pot and absorbs spiced stocks effortlessly—crafted especially for fragrant pilau, festive biryani, and Sunday table centerpieces.",
      "Selected dry-aged lots from Mwea, Kirinyaga County.",
      "Store sealed in a cool, dry pantry. Dry-aged grains benefit from an airtight jar or tin to preserve volatile aromatic notes.",
      JSON.stringify([
        "Seasoned post-harvest for superior grain elongation and fluffiness",
        "Ideal for spiced pilau, saffron biryani, and celebratory hosting",
        "Cleanly milled with minimal broken grains",
      ]),
      JSON.stringify([
        {
          question: "Why choose aged Pishori rice for pilau or biryani?",
          answer:
            "Aged grains hold their structure better during spiced simmering and resist splitting, leaving each grain distinct and fluffy.",
        },
        {
          question: "Does Aged Reserve require soaking?",
          answer:
            "A brief 20-minute soak after rinsing helps the seasoned grain hydrate evenly before steaming.",
        },
      ]),
      JSON.stringify([
        "/images/catalog-uncooked-bowl.jpg",
        "/images/uncooked-grains-macro.jpg",
        "/images/pishori-pouch-pack.jpg",
        "/images/kenyan-lifestyle-meal.jpg",
      ]),
      1,
      1
    );

    const p2Id = Number(res2.lastInsertRowid);
    for (const v of [
      { label: "2 KG", kg: 2, sku: "PP-AGED-02KG", price: 860, stock: 45, img: "/images/catalog-uncooked-bowl.jpg", order: 1 },
      { label: "5 KG", kg: 5, sku: "PP-AGED-05KG", price: 2100, stock: 30, img: "/images/pishori-pouch-pack.jpg", order: 2 },
      { label: "10 KG", kg: 10, sku: "PP-AGED-10KG", price: 4100, stock: 18, img: "/images/pishori-sack-pack.jpg", order: 3 },
    ]) {
      insertVariation.run(p2Id, v.label, v.kg, v.sku, v.price, v.stock, 1, v.img, v.order);
    }

    const res3 = insertProduct.run(
      "pure-mwea-pishori-hospitality-sack",
      "Pure Mwea Pishori — Estate & Hospitality Sack",
      "Bulk Woven Sack for Large Households & Kitchens",
      "Packaged in breathable woven linen-lined bulk sacks for large households, private events, caterers, and boutique restaurants seeking dependable Mwea aroma and consistent yield across large batch cooking.",
      "Direct bulk selection from Mwea growers, packed in breathable woven sacks.",
      "Elevate bulk sacks off the floor on a dry wooden pallet or shelf in a ventilated store room.",
      JSON.stringify([
        "Consistent grain grading suited for high-volume kitchens",
        "Economical per-kilogram pricing without compromising purity",
        "Double-stitched breathable woven outer sack",
      ]),
      JSON.stringify([
        {
          question: "Who is the Hospitality Sack designed for?",
          answer:
            "Large families, event hosts, restaurants, and institutions wanting authentic unblended Mwea Pishori rice in 25 KG and 50 KG quantities.",
        },
      ]),
      JSON.stringify([
        "/images/pishori-sack-pack.jpg",
        "/images/uncooked-grains-macro.jpg",
        "/images/mwea-rice-fields.jpg",
      ]),
      1,
      1
    );

    const p3Id = Number(res3.lastInsertRowid);
    for (const v of [
      { label: "25 KG", kg: 25, sku: "PP-HOSP-25KG", price: 8350, stock: 16, img: "/images/pishori-sack-pack.jpg", order: 1 },
      { label: "50 KG", kg: 50, sku: "PP-HOSP-50KG", price: 16200, stock: 9, img: "/images/pishori-sack-pack.jpg", order: 2 },
    ]) {
      insertVariation.run(p3Id, v.label, v.kg, v.sku, v.price, v.stock, 1, v.img, v.order);
    }
  }
}

interface RawProductRow {
  id: number;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  origin_note: string;
  storage_info: string;
  benefits_json: string;
  faqs_json: string;
  gallery_images_json: string;
  featured: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

interface RawVariationRow {
  id: number;
  product_id: number;
  weight_label: string;
  weight_kg: number;
  sku: string;
  price_kes: number;
  stock_quantity: number;
  is_available: number;
  image_url: string;
  sort_order: number;
}

function mapVariation(row: RawVariationRow): ProductVariation {
  return {
    id: row.id,
    productId: row.product_id,
    weightLabel: row.weight_label,
    weightKg: row.weight_kg,
    sku: row.sku,
    priceKes: row.price_kes,
    stockQuantity: row.stock_quantity,
    isAvailable: Boolean(row.is_available) && row.stock_quantity > 0,
    imageUrl: row.image_url,
    sortOrder: row.sort_order,
  };
}

function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapProduct(row: RawProductRow, variations: ProductVariation[]): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    subtitle: row.subtitle,
    description: row.description,
    originNote: row.origin_note,
    storageInfo: row.storage_info,
    benefits: safeJsonParse<string[]>(row.benefits_json, []),
    faqs: safeJsonParse<{ question: string; answer: string }[]>(row.faqs_json, []),
    galleryImages: safeJsonParse<string[]>(row.gallery_images_json, []),
    featured: Boolean(row.featured),
    isActive: Boolean(row.is_active),
    variations,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function getAllProducts(includeInactive = false): Product[] {
  const db = getDb();
  const rows = db
    .prepare(
      includeInactive
        ? "SELECT * FROM products ORDER BY featured DESC, id ASC"
        : "SELECT * FROM products WHERE is_active = 1 ORDER BY featured DESC, id ASC"
    )
    .all() as unknown as RawProductRow[];

  const variationRows = db
    .prepare("SELECT * FROM product_variations ORDER BY sort_order ASC, weight_kg ASC")
    .all() as unknown as RawVariationRow[];

  const grouped = new Map<number, ProductVariation[]>();
  for (const v of variationRows) {
    const list = grouped.get(v.product_id) ?? [];
    list.push(mapVariation(v));
    grouped.set(v.product_id, list);
  }

  return rows.map((row) => mapProduct(row, grouped.get(row.id) ?? []));
}

export function getProductBySlug(slug: string, includeInactive = false): Product | null {
  const db = getDb();
  const row = db
    .prepare(
      includeInactive
        ? "SELECT * FROM products WHERE slug = ?"
        : "SELECT * FROM products WHERE slug = ? AND is_active = 1"
    )
    .get(slug) as unknown as RawProductRow | undefined;

  if (!row) return null;
  const variationRows = db
    .prepare("SELECT * FROM product_variations WHERE product_id = ? ORDER BY sort_order ASC, weight_kg ASC")
    .all(row.id) as unknown as RawVariationRow[];

  return mapProduct(row, variationRows.map(mapVariation));
}

export function getStoreSettings(): StoreSettings {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM store_settings").all() as unknown as {
    key: string;
    value: string;
  }[];
  const record: Record<string, string> = {};
  for (const row of rows) {
    record[row.key] = row.value;
  }
  return record as unknown as StoreSettings;
}

export function calculateDeliveryFee(
  subtotalKes: number,
  deliveryMethod: string,
  county: string,
  settings: StoreSettings
): number {
  const threshold = Number(settings.free_delivery_threshold_kes || 0);
  if (threshold > 0 && subtotalKes >= threshold) {
    return 0;
  }
  if (deliveryMethod === "pickup_point") {
    return Math.max(0, Number(settings.delivery_pickup_fee || 0));
  }
  if (deliveryMethod === "nairobi_dispatch" || county.toLowerCase() === "nairobi") {
    return Math.max(0, Number(settings.delivery_nairobi_fee || 250));
  }
  return Math.max(0, Number(settings.delivery_upcountry_fee || 450));
}

export function getUserById(id: number): User | null {
  const db = getDb();
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id) as
    | {
        id: number;
        google_uid: string;
        email: string;
        name: string;
        avatar_url: string | null;
        phone: string | null;
        role: "customer" | "admin";
        created_at: string;
        updated_at: string;
      }
    | undefined;
  if (!row) return null;
  return {
    id: row.id,
    googleUid: row.google_uid,
    email: row.email,
    name: row.name,
    avatarUrl: row.avatar_url,
    phone: row.phone,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function upsertGoogleUser(input: {
  googleUid: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}): User {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();
  const adminList = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const shouldBeAdmin = adminList.includes(normalizedEmail);

  // Prevent duplicate accounts by checking both google_uid and email
  const existing = db
    .prepare("SELECT * FROM users WHERE google_uid = ? OR lower(email) = ? LIMIT 1")
    .get(input.googleUid, normalizedEmail) as
    | {
        id: number;
        role: "customer" | "admin";
      }
    | undefined;

  if (existing) {
    const nextRole = shouldBeAdmin ? "admin" : existing.role;
    db.prepare(
      `UPDATE users
       SET google_uid = ?, email = ?, name = ?, avatar_url = COALESCE(?, avatar_url), role = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(input.googleUid, normalizedEmail, input.name, input.avatarUrl, nextRole, existing.id);
    return getUserById(existing.id)!;
  }

  const res = db
    .prepare(
      `INSERT INTO users (google_uid, email, name, avatar_url, role)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(input.googleUid, normalizedEmail, input.name, input.avatarUrl, shouldBeAdmin ? "admin" : "customer");
  return getUserById(Number(res.lastInsertRowid))!;
}

export function getUserAddresses(userId: number): SavedAddress[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM saved_addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC")
    .all(userId) as unknown as {
    id: number;
    user_id: number;
    label: string;
    county: string;
    town: string;
    estate_area: string;
    instructions: string | null;
    is_default: number;
    created_at: string;
  }[];

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    label: r.label,
    county: r.county,
    town: r.town,
    estateArea: r.estate_area,
    instructions: r.instructions,
    isDefault: Boolean(r.is_default),
    createdAt: r.created_at,
  }));
}

interface RawOrderRow {
  id: number;
  order_number: string;
  user_id: number;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  county: string;
  town: string;
  estate_area: string;
  delivery_instructions: string | null;
  delivery_method: string;
  subtotal_kes: number;
  delivery_fee_kes: number;
  total_kes: number;
  status: OrderStatus;
  payment_provider: string;
  payment_status: "unpaid" | "pending" | "paid" | "failed";
  created_at: string;
  updated_at: string;
}

function hydrateOrders(db: DatabaseSync, rows: RawOrderRow[]): Order[] {
  if (rows.length === 0) return [];
  const orderIds = rows.map((r) => r.id);
  const placeholders = orderIds.map(() => "?").join(",");

  const itemRows = db
    .prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders})`)
    .all(...orderIds) as unknown as {
    id: number;
    order_id: number;
    product_id: number;
    variation_id: number;
    product_name: string;
    weight_label: string;
    sku: string;
    unit_price_kes: number;
    quantity: number;
    line_total_kes: number;
    image_url: string;
  }[];

  const paymentRows = db
    .prepare(`SELECT * FROM payments WHERE order_id IN (${placeholders}) ORDER BY id DESC`)
    .all(...orderIds) as unknown as {
    id: number;
    order_id: number;
    provider: string;
    status: "pending" | "completed" | "failed";
    amount_kes: number;
    phone_number: string | null;
    merchant_request_id: string | null;
    checkout_request_id: string | null;
    mpesa_receipt_number: string | null;
    result_code: number | null;
    result_description: string | null;
    raw_callback_json: string | null;
    created_at: string;
    updated_at: string;
  }[];

  const itemsMap = new Map<number, OrderItem[]>();
  for (const item of itemRows) {
    const arr = itemsMap.get(item.order_id) ?? [];
    arr.push({
      id: item.id,
      orderId: item.order_id,
      productId: item.product_id,
      variationId: item.variation_id,
      productName: item.product_name,
      weightLabel: item.weight_label,
      sku: item.sku,
      unitPriceKes: item.unit_price_kes,
      quantity: item.quantity,
      lineTotalKes: item.line_total_kes,
      imageUrl: item.image_url,
    });
    itemsMap.set(item.order_id, arr);
  }

  const payMap = new Map<number, PaymentRecord[]>();
  for (const p of paymentRows) {
    const arr = payMap.get(p.order_id) ?? [];
    arr.push({
      id: p.id,
      orderId: p.order_id,
      provider: p.provider,
      status: p.status,
      amountKes: p.amount_kes,
      phoneNumber: p.phone_number,
      merchantRequestId: p.merchant_request_id,
      checkoutRequestId: p.checkout_request_id,
      mpesaReceiptNumber: p.mpesa_receipt_number,
      resultCode: p.result_code,
      resultDescription: p.result_description,
      rawCallbackJson: p.raw_callback_json,
      createdAt: p.created_at,
      updatedAt: p.updated_at,
    });
    payMap.set(p.order_id, arr);
  }

  return rows.map((row) => ({
    id: row.id,
    orderNumber: row.order_number,
    userId: row.user_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    county: row.county,
    town: row.town,
    estateArea: row.estate_area,
    deliveryInstructions: row.delivery_instructions,
    deliveryMethod: row.delivery_method,
    subtotalKes: row.subtotal_kes,
    deliveryFeeKes: row.delivery_fee_kes,
    totalKes: row.total_kes,
    status: row.status,
    paymentProvider: row.payment_provider,
    paymentStatus: row.payment_status,
    items: itemsMap.get(row.id) ?? [],
    payments: payMap.get(row.id) ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export function getOrdersByUserId(userId: number): Order[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC")
    .all(userId) as unknown as RawOrderRow[];
  return hydrateOrders(db, rows);
}

export function getOrderByNumber(orderNumber: string): Order | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM orders WHERE order_number = ?")
    .get(orderNumber) as unknown as RawOrderRow | undefined;
  if (!row) return null;
  return hydrateOrders(db, [row])[0] ?? null;
}

export function getAllOrders(filters?: { status?: string; search?: string }): Order[] {
  const db = getDb();
  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (filters?.status && filters.status !== "ALL") {
    conditions.push("status = ?");
    params.push(filters.status);
  }
  if (filters?.search && filters.search.trim()) {
    const term = `%${filters.search.trim()}%`;
    conditions.push("(order_number LIKE ? OR customer_name LIKE ? OR customer_email LIKE ? OR customer_phone LIKE ?)");
    params.push(term, term, term, term);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const rows = db
    .prepare(`SELECT * FROM orders ${whereClause} ORDER BY id DESC`)
    .all(...params) as unknown as RawOrderRow[];
  return hydrateOrders(db, rows);
}
