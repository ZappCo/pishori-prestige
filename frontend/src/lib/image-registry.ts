/**
 * Reusable Image Asset Registry for Pishori Prestige.
 *
 * All editorial and product imagery starts with clearly labeled AI-generated
 * placeholder assets under `/public/images/`. Replacing any file path here or
 * updating product/variation `imageUrl` entries in the Admin Dashboard
 * seamlessly swaps in authentic studio or farm photographs without touching
 * component code.
 */
export interface ManagedAsset {
  key: string;
  src: string;
  alt: string;
  caption: string;
  isAiPlaceholder: boolean;
}

export const BRAND_ASSETS: Record<string, ManagedAsset> = {
  heroEditorial: {
    key: "heroEditorial",
    src: "/images/hero-pishori-rice.jpg",
    alt: "Freshly steamed slender white Pure Mwea Pishori rice in a warm ivory ceramic serving bowl with wooden spoon, green cardamom pods, and forest green linen",
    caption: "Illustrative editorial food photography — replaceable with verified studio imagery in Admin.",
    isAiPlaceholder: true,
  },
  catalogUncookedBowl: {
    key: "catalogUncookedBowl",
    src: "/images/catalog-uncooked-bowl.jpg",
    alt: "Uncooked slender pearlescent white Pure Mwea Pishori rice grains in a shallow matte stoneware bowl",
    caption: "Illustrative product photography of uncooked long-grain aromatic rice.",
    isAiPlaceholder: true,
  },
  uncookedGrainsMacro: {
    key: "uncookedGrainsMacro",
    src: "/images/uncooked-grains-macro.jpg",
    alt: "Close-up of clean uncooked Pishori rice grains pouring from a handcrafted olivewood scoop onto cream linen",
    caption: "Illustrative macro grain texture imagery.",
    isAiPlaceholder: true,
  },
  pouchPackaging: {
    key: "pouchPackaging",
    src: "/images/pishori-pouch-pack.jpg",
    alt: "Minimalist warm ivory and forest green upright rice pouch packaging on natural travertine beside uncooked rice grains",
    caption: "Illustrative packaging concept — replaceable via Admin Product Media.",
    isAiPlaceholder: true,
  },
  sackPackaging: {
    key: "sackPackaging",
    src: "/images/pishori-sack-pack.jpg",
    alt: "Woven natural linen and kraft bulk rice sack with forest green band and gold-thread stitching beside a wooden rice scoop",
    caption: "Illustrative bulk sack packaging concept — replaceable via Admin Product Media.",
    isAiPlaceholder: true,
  },
  mweaLandscape: {
    key: "mweaLandscape",
    src: "/images/mwea-rice-fields.jpg",
    alt: "Lush green irrigated rice fields inspired by the Mwea plains at sunrise with morning mist and a distant mountain silhouette",
    caption: "Illustrative editorial landscape inspired by Kenya's Mwea rice-growing region.",
    isAiPlaceholder: true,
  },
  lifestyleMeal: {
    key: "lifestyleMeal",
    src: "/images/kenyan-lifestyle-meal.jpg",
    alt: "Kenyan family dining table featuring steamed white Pishori rice alongside braised beef stew, collard greens, and fresh kachumbari",
    caption: "Illustrative lifestyle dining photography.",
    isAiPlaceholder: true,
  },
};
