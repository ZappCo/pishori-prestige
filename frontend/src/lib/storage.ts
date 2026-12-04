import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ALLOWED_MIME_TYPES = new Map<string, string>([
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export async function uploadProductImage(file: File): Promise<{ url: string; storage: "cloudinary" | "local" }> {
  const ext = ALLOWED_MIME_TYPES.get(file.type);
  if (!ext) {
    throw new Error("Unsupported image format. Upload JPEG, PNG, or WebP.");
  }
  if (file.size > MAX_BYTES) {
    throw new Error("Image exceeds 8 MB limit.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudName && apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = "pishori-prestige";
    const signatureBase = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(signatureBase).digest("hex");

    const formData = new FormData();
    formData.append("file", new Blob([buffer], { type: file.type }), file.name);
    formData.append("api_key", apiKey);
    formData.append("timestamp", String(timestamp));
    formData.append("folder", folder);
    formData.append("signature", signature);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) {
      throw new Error("Cloudinary image upload failed.");
    }
    const json = (await res.json()) as { secure_url?: string };
    if (!json.secure_url) {
      throw new Error("Cloudinary response did not return a URL.");
    }
    return { url: json.secure_url, storage: "cloudinary" };
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  const safeName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  fs.writeFileSync(path.join(uploadDir, safeName), buffer);
  return { url: `/uploads/${safeName}`, storage: "local" };
}
