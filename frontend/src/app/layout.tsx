import type { Metadata } from "next";
import "@fontsource/cormorant-garamond/400.css";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/700.css";
import "@fontsource/cormorant-garamond/400-italic.css";
import "@fontsource/manrope/400.css";
import "@fontsource/manrope/500.css";
import "@fontsource/manrope/600.css";
import "@fontsource/manrope/700.css";
import "./globals.css";
import {
  fetchAdminUser,
  fetchAllProducts,
  fetchCurrentUser,
  fetchStoreSettings,
} from "@/lib/api/data-provider";
import { Providers } from "@/components/Providers";
import { StorefrontShell } from "@/components/layout/StorefrontShell";

export const metadata: Metadata = {
  title: "Pishori Prestige | Pure Mwea Pishori Rice",
  description:
    "Pure by Nature. Prestige in Every Grain. Discover authentic single-origin Pure Mwea Pishori Rice from 1 KG pouches to 50 KG sacks.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [user, adminUser, settings, products] = await Promise.all([
    fetchCurrentUser(),
    fetchAdminUser(),
    fetchStoreSettings(),
    fetchAllProducts(),
  ]);

  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#FAF8F1] text-[#242822]">
        <Providers
          initialUser={user}
          initialAdminUser={adminUser}
          initialSettings={settings}
          catalogProducts={products}
        >
          <StorefrontShell products={products} settings={settings}>
            {children}
          </StorefrontShell>
        </Providers>
      </body>
    </html>
  );
}
