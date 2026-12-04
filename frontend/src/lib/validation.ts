import { z } from "zod";
import { KENYAN_COUNTIES, ORDER_STATUSES, PAYMENT_STATUSES } from "./constants";

export const kenyanPhoneRegex = /^(?:\+?254|0)(?:7\d{8}|1\d{8})$/;

export function normalizeKenyanPhone(phone: string): string {
  const cleaned = phone.replace(/[\s\-()]/g, "");
  if (cleaned.startsWith("+254")) return cleaned.slice(1);
  if (cleaned.startsWith("254")) return cleaned;
  if (cleaned.startsWith("0")) return `254${cleaned.slice(1)}`;
  return cleaned;
}

export const checkoutOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Please enter your full name").max(120),
  customerPhone: z
    .string()
    .trim()
    .refine((val) => kenyanPhoneRegex.test(val.replace(/[\s\-()]/g, "")), {
      message: "Enter a valid Kenyan mobile number (e.g. 0712 345 678 or 254712345678)",
    }),
  county: z.string().refine((c) => (KENYAN_COUNTIES as readonly string[]).includes(c), {
    message: "Select a valid Kenyan county",
  }),
  town: z.string().trim().min(2, "Please enter your town or locality").max(100),
  estateArea: z.string().trim().min(2, "Please enter your estate or area").max(150),
  deliveryInstructions: z.string().trim().max(400).optional().default(""),
  deliveryMethod: z.enum(["nairobi_dispatch", "upcountry_courier", "pickup_point"]),
  paymentProvider: z.enum(["pilot", "mpesa", "card"]).default("pilot"),
  saveAddress: z.boolean().optional().default(false),
  addressLabel: z.string().trim().max(60).optional().default("Home"),
  items: z
    .array(
      z.object({
        variationId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(100),
      })
    )
    .min(1, "Your cart is empty"),
});

export const stkPushSchema = z.object({
  orderNumber: z.string().trim().min(5),
  phoneNumber: z
    .string()
    .trim()
    .refine((val) => kenyanPhoneRegex.test(val.replace(/[\s\-()]/g, "")), {
      message: "Enter a valid Safaricom M-Pesa phone number (e.g. 0712 345 678)",
    }),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(60),
  county: z.string().refine((c) => (KENYAN_COUNTIES as readonly string[]).includes(c)),
  town: z.string().trim().min(2).max(100),
  estateArea: z.string().trim().min(2).max(150),
  instructions: z.string().trim().max(400).optional().default(""),
  isDefault: z.boolean().optional().default(false),
});

export const adminProductSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(160)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  subtitle: z.string().trim().max(200).optional().default(""),
  description: z.string().trim().min(10).max(4000),
  originNote: z.string().trim().max(500).optional().default(""),
  storageInfo: z.string().trim().max(1000).optional().default(""),
  benefits: z.array(z.string().trim().min(1)).default([]),
  faqs: z
    .array(z.object({ question: z.string().trim().min(1), answer: z.string().trim().min(1) }))
    .default([]),
  galleryImages: z.array(z.string().trim().min(1)).default([]),
  featured: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

export const adminVariationSchema = z.object({
  productId: z.number().int().positive(),
  weightLabel: z.string().trim().min(1).max(40),
  weightKg: z.number().positive(),
  sku: z.string().trim().min(2).max(60),
  priceKes: z.number().int().positive(),
  stockQuantity: z.number().int().min(0),
  isAvailable: z.boolean().default(true),
  imageUrl: z.string().trim().min(1),
  sortOrder: z.number().int().min(0).default(0),
});

export const adminOrderStatusSchema = z
  .object({
    status: z.enum(ORDER_STATUSES).optional(),
    paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
  })
  .refine((data) => data.status !== undefined || data.paymentStatus !== undefined, {
    message: "Provide order status or payment status",
  });

export const newsletterSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(120),
  email: z.string().trim().email("Please enter a valid email address"),
  phone: z.string().trim().max(30).optional().default(""),
  message: z.string().trim().min(10, "Please enter a message of at least 10 characters").max(2000),
});
