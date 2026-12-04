"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Menu, Search, ShoppingBag, User as UserIcon, X, Shield } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { formatKES } from "@/lib/constants";
import type { Product, StoreSettings } from "@/lib/db/types";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop Rice" },
  { href: "/#our-story", label: "Our Story" },
  { href: "/#why-pishori", label: "Why Pishori?" },
  { href: "/#contact", label: "Contact" },
];

export function Navbar({
  products,
  settings,
}: {
  products: Product[];
  settings: StoreSettings;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, demoBypassEnabled, openAuthModal, signInDemoPreview } = useAuth();
  const { totalCount, openDrawer, cartBounceKey } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const dialog = searchDialogRef.current;
    if (!dialog) return;
    if (searchOpen && !dialog.open) {
      dialog.showModal();
    } else if (!searchOpen && dialog.open) {
      dialog.close();
    }
  }, [searchOpen]);

  useEffect(() => {
    const dialog = searchDialogRef.current;
    if (!dialog) return;
    const onClose = () => setSearchOpen(false);
    dialog.addEventListener("close", onClose);
    return () => dialog.removeEventListener("close", onClose);
  }, []);

  const filteredProducts = products.filter((p) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.subtitle.toLowerCase().includes(q) ||
      p.variations.some((v) => v.weightLabel.toLowerCase().includes(q) || v.sku.toLowerCase().includes(q))
    );
  });

  const handleAccountClick = async () => {
    if (user) {
      router.push("/account");
    } else if (demoBypassEnabled) {
      const previewUser = await signInDemoPreview("customer");
      if (previewUser) router.push("/account");
    } else {
      openAuthModal("/account");
    }
  };

  return (
    <>
      <a
        href="#main-content"
        className="visually-hidden fixed top-3 left-3 z-50 rounded-sm bg-[#102D25] px-4 py-2 text-sm font-medium text-[#FAF8F1]"
      >
        Skip to main content
      </a>

      {/* Top utility announcement strip */}
      {settings.promo_banner_enabled === "true" && (
        <div className="bg-[#102D25] text-[#FAF8F1] text-xs border-b border-[#C5A46D]/20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-4">
            <p className="truncate tracking-wide text-[#FAF8F1]/90">
              {settings.promo_banner_text || settings.store_tagline}
            </p>
            <div className="hidden sm:flex items-center gap-4 shrink-0 text-[#C5A46D]">
              {demoBypassEnabled && (
                <button
                  type="button"
                  onClick={async () => {
                    const nextRole = user?.role === "admin" ? "customer" : "admin";
                    const u = await signInDemoPreview(nextRole);
                    if (u) {
                      router.push(nextRole === "admin" ? "/admin" : "/account");
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-sm border border-[#C5A46D]/45 px-2.5 py-0.5 text-[11px] font-semibold hover:bg-[#173F32] transition-colors cursor-pointer"
                >
                  <Shield className="w-3 h-3" aria-hidden="true" />
                  <span>{user?.role === "admin" ? "Switch to Customer" : "Preview Admin"}</span>
                </button>
              )}
              {user?.role === "admin" && (
                <Link href="/admin" className="inline-flex items-center gap-1 hover:text-white transition-colors font-medium">
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                  Admin Dashboard
                </Link>
              )}
              <span className="text-[#FAF8F1]/75">{settings.store_tagline}</span>
            </div>
          </div>
        </div>
      )}

      <header
        className={`sticky top-0 z-40 transition-all duration-300 border-b ${
          scrolled
            ? "bg-[#FAF8F1]/95 backdrop-blur-md shadow-sm border-[#C5A46D]/30"
            : "bg-[#FAF8F1] border-[#EDE6D8]"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 sm:h-20 flex items-center justify-between gap-4">
          {/* Mobile menu trigger */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="w-11 h-11 inline-flex items-center justify-center rounded-sm hover:bg-[#EDE6D8] text-[#102D25] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>

          {/* Brand wordmark */}
          <Link href="/" className="shrink-0" aria-label="Pishori Prestige Home">
            <BrandLogo variant="dark" showTagline />
          </Link>

          {/* Desktop navigation */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-7">
            {NAV_LINKS.map((link) => {
              const isActive = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href.split("#")[0]) && link.href !== "/";
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`group relative py-1 text-xs uppercase tracking-[0.16em] font-semibold transition-colors ${
                    isActive ? "text-[#173F32]" : "text-[#242822]/80 hover:text-[#102D25]"
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute left-0 bottom-0 h-[1.5px] bg-[#C5A46D] transition-all duration-300 ${
                      isActive ? "w-full" : "w-0 group-hover:w-full"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search Pishori rice products"
              className="w-11 h-11 inline-flex items-center justify-center rounded-sm text-[#102D25] hover:bg-[#EDE6D8] transition-colors cursor-pointer"
            >
              <Search className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleAccountClick}
              aria-label={user ? `Account (${user.name})` : "Sign in to account"}
              className="h-11 px-2.5 inline-flex items-center gap-2 rounded-sm text-[#102D25] hover:bg-[#EDE6D8] transition-colors cursor-pointer"
            >
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name}
                  className="w-7 h-7 rounded-sm object-cover border border-[#C5A46D]"
                />
              ) : (
                <UserIcon className="w-5 h-5" />
              )}
              <span className="hidden md:inline text-xs font-semibold tracking-wide">
                {user ? user.name.split(" ")[0] : "Account"}
              </span>
            </button>

            <motion.button
              key={cartBounceKey}
              initial={cartBounceKey > 0 ? { scale: 1.15 } : false}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 450, damping: 16 }}
              type="button"
              onClick={openDrawer}
              aria-label={`Open shopping cart with ${totalCount} items`}
              className="relative h-11 px-3 inline-flex items-center gap-2 rounded-sm bg-[#173F32] hover:bg-[#102D25] text-[#FAF8F1] transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-[#C5A46D]" aria-hidden="true" />
              <span className="text-xs font-semibold tabular-nums">{totalCount}</span>
            </motion.button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div
            className="fixed inset-0 bg-[#102D25]/55 backdrop-blur-[2px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <nav
            aria-label="Mobile"
            className="relative z-10 w-[min(85vw,320px)] h-full bg-[#FAF8F1] border-r border-[#C5A46D]/30 p-6 flex flex-col justify-between shadow-2xl"
          >
            <div>
              <div className="flex items-center justify-between pb-6 border-b border-[#EDE6D8]">
                <BrandLogo variant="dark" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="w-11 h-11 inline-flex items-center justify-center rounded-sm hover:bg-[#EDE6D8] text-[#102D25]"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ul className="mt-6 space-y-2">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center min-h-12 px-3 rounded-sm text-base font-medium text-[#102D25] hover:bg-[#EDE6D8] transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                {user?.role === "admin" && (
                  <li>
                    <Link
                      href="/admin"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2 min-h-12 px-3 rounded-sm text-base font-semibold text-[#173F32] bg-[#EDE6D8]/70"
                    >
                      <Shield className="w-4 h-4 text-[#C5A46D]" />
                      Admin Dashboard
                    </Link>
                  </li>
                )}
              </ul>
            </div>

            <div className="pt-6 border-t border-[#EDE6D8] space-y-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleAccountClick();
                }}
                className="w-full min-h-12 rounded-sm border border-[#173F32] text-[#173F32] font-medium text-sm"
              >
                {user ? `Signed in as ${user.name}` : "Sign in with Google"}
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Search Modal (<dialog>) */}
      <dialog
        ref={searchDialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-labelledby="search-dialog-title"
        className="m-auto w-[min(94vw,600px)] rounded-sm bg-[#FAF8F1] text-[#242822] p-0 border border-[#C5A46D]/40 shadow-2xl"
      >
        <div className="p-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#EDE6D8]">
            <h1 id="search-dialog-title" className="font-serif text-2xl font-semibold text-[#102D25]">
              Search Pishori Prestige
            </h1>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="w-11 h-11 inline-flex items-center justify-center rounded-sm hover:bg-[#EDE6D8]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <search className="mt-4">
            <label htmlFor="nav-search-input" className="visually-hidden">
              Search by product name, pack weight, or SKU
            </label>
            <input
              id="nav-search-input"
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Pure Mwea Pishori Rice, 5 KG, 50 KG, SKU..."
              className="w-full min-h-12 rounded-sm border border-[#C5A46D]/40 bg-white px-4 py-3 text-sm text-[#242822]"
            />
          </search>

          <div className="mt-5 max-h-80 overflow-y-auto divide-y divide-[#EDE6D8]">
            {filteredProducts.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#242822]/70">
                No matching rice products found for &ldquo;{searchQuery}&rdquo;.
              </p>
            ) : (
              filteredProducts.map((product) => {
                const minPrice = Math.min(...product.variations.map((v) => v.priceKes));
                return (
                  <Link
                    key={product.id}
                    href={`/products/${product.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-4 py-3.5 hover:bg-[#EDE6D8]/50 px-2 rounded-sm transition-colors"
                  >
                    <img
                      src={product.galleryImages[0] || "/images/pishori-pouch-pack.jpg"}
                      alt={product.name}
                      className="w-14 h-14 rounded-xs object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-serif text-lg font-semibold text-[#102D25] truncate">
                        {product.name}
                      </p>
                      <p className="text-xs text-[#242822]/70 truncate">
                        {product.variations.map((v) => v.weightLabel).join(" · ")}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#173F32] shrink-0">
                      From {formatKES(minPrice)}
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
