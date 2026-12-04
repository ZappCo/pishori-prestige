<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\ProductVariation;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        if (Product::query()->exists()) {
            return;
        }

        $p1 = Product::query()->create([
            'slug' => 'pure-mwea-pishori-rice',
            'name' => 'Pure Mwea Pishori Rice',
            'subtitle' => 'Signature Single-Origin Aromatic Long-Grain',
            'description' => "Hand-selected from Kenya's Mwea plains, Pure Mwea Pishori Rice is celebrated for its unmistakable natural fragrance, pearlescent slender grains, and light, separate texture when steamed.",
            'origin_note' => 'Sourced from Mwea Irrigation Scheme growers in Kirinyaga County, Kenya.',
            'storage_info' => 'Store in a cool, dry place away from direct sunlight and moisture. Keep pouches tightly sealed or transfer bulk sacks into an airtight food-grade container after opening.',
            'benefits_json' => [
                'Unblended single-origin Mwea Basmati 370 (Pishori) long-grain rice',
                'Distinctive natural floral aroma when rinsed and steamed',
                'Slender grains that elongate cleanly without clumping',
                'Carefully sorted and cleaned for everyday and celebratory cooking',
            ],
            'faqs_json' => [
                [
                    'question' => 'What makes Pure Mwea Pishori Rice different from ordinary rice?',
                    'answer' => 'True Mwea Pishori is grown in the fertile volcanic soils and cool irrigation waters of the Mwea plains in Kirinyaga County, giving it signature fragrance and non-sticky texture.',
                ],
                [
                    'question' => 'Is this rice blended with non-aromatic varieties?',
                    'answer' => 'No. Pishori Prestige packages unblended Pure Mwea Pishori rice for consistent aroma and grain elongation.',
                ],
            ],
            'gallery_images_json' => [
                '/images/pishori-pouch-pack.jpg',
                '/images/catalog-uncooked-bowl.jpg',
                '/images/uncooked-grains-macro.jpg',
                '/images/hero-pishori-rice.jpg',
                '/images/pishori-sack-pack.jpg',
            ],
            'featured' => true,
            'is_active' => true,
        ]);

        foreach ([
            ['1 KG', 1, 'PP-MWEA-01KG', 380, 120, '/images/pishori-pouch-pack.jpg', 1],
            ['2 KG', 2, 'PP-MWEA-02KG', 740, 95, '/images/pishori-pouch-pack.jpg', 2],
            ['5 KG', 5, 'PP-MWEA-05KG', 1800, 60, '/images/pishori-pouch-pack.jpg', 3],
            ['10 KG', 10, 'PP-MWEA-10KG', 3500, 40, '/images/pishori-sack-pack.jpg', 4],
            ['25 KG', 25, 'PP-MWEA-25KG', 8500, 20, '/images/pishori-sack-pack.jpg', 5],
            ['50 KG', 50, 'PP-MWEA-50KG', 16500, 12, '/images/pishori-sack-pack.jpg', 6],
        ] as [$label, $kg, $sku, $price, $stock, $img, $order]) {
            ProductVariation::query()->create([
                'product_id' => $p1->id,
                'weight_label' => $label,
                'weight_kg' => $kg,
                'sku' => $sku,
                'price_kes' => $price,
                'stock_quantity' => $stock,
                'is_available' => true,
                'image_url' => $img,
                'sort_order' => $order,
            ]);
        }

        $p2 = Product::query()->create([
            'slug' => 'pure-mwea-pishori-aged-reserve',
            'name' => "Pure Mwea Pishori — Aged Reserve",
            'subtitle' => 'Seasoned Harvest for Pilau & Biryani',
            'description' => 'Rested under controlled dry conditions after harvest to naturally reduce grain moisture, our Aged Reserve Pishori elongates further in the pot and absorbs spiced stocks effortlessly.',
            'origin_note' => 'Selected dry-aged lots from Mwea, Kirinyaga County.',
            'storage_info' => 'Store sealed in a cool, dry pantry to preserve volatile aromatic notes.',
            'benefits_json' => [
                'Seasoned post-harvest for superior grain elongation and fluffiness',
                'Ideal for spiced pilau, saffron biryani, and celebratory hosting',
            ],
            'faqs_json' => [],
            'gallery_images_json' => [
                '/images/catalog-uncooked-bowl.jpg',
                '/images/uncooked-grains-macro.jpg',
                '/images/pishori-pouch-pack.jpg',
                '/images/kenyan-lifestyle-meal.jpg',
            ],
            'featured' => true,
            'is_active' => true,
        ]);

        foreach ([
            ['2 KG', 2, 'PP-AGED-02KG', 860, 45, '/images/catalog-uncooked-bowl.jpg', 1],
            ['5 KG', 5, 'PP-AGED-05KG', 2100, 30, '/images/pishori-pouch-pack.jpg', 2],
            ['10 KG', 10, 'PP-AGED-10KG', 4100, 18, '/images/pishori-sack-pack.jpg', 3],
        ] as [$label, $kg, $sku, $price, $stock, $img, $order]) {
            ProductVariation::query()->create([
                'product_id' => $p2->id,
                'weight_label' => $label,
                'weight_kg' => $kg,
                'sku' => $sku,
                'price_kes' => $price,
                'stock_quantity' => $stock,
                'is_available' => true,
                'image_url' => $img,
                'sort_order' => $order,
            ]);
        }

        $p3 = Product::query()->create([
            'slug' => 'pure-mwea-pishori-hospitality-sack',
            'name' => 'Pure Mwea Pishori — Estate & Hospitality Sack',
            'subtitle' => 'Bulk Woven Sack for Large Households & Kitchens',
            'description' => 'Packaged in breathable woven linen-lined bulk sacks for large households, private events, caterers, and boutique restaurants seeking dependable Mwea aroma.',
            'origin_note' => 'Direct bulk selection from Mwea growers, packed in breathable woven sacks.',
            'storage_info' => 'Elevate bulk sacks off the floor on a dry wooden pallet or shelf in a ventilated store room.',
            'benefits_json' => [
                'Consistent grain grading suited for high-volume kitchens',
                'Economical per-kilogram pricing without compromising purity',
            ],
            'faqs_json' => [],
            'gallery_images_json' => [
                '/images/pishori-sack-pack.jpg',
                '/images/uncooked-grains-macro.jpg',
                '/images/mwea-rice-fields.jpg',
            ],
            'featured' => true,
            'is_active' => true,
        ]);

        foreach ([
            ['25 KG', 25, 'PP-HOSP-25KG', 8350, 16, '/images/pishori-sack-pack.jpg', 1],
            ['50 KG', 50, 'PP-HOSP-50KG', 16200, 9, '/images/pishori-sack-pack.jpg', 2],
        ] as [$label, $kg, $sku, $price, $stock, $img, $order]) {
            ProductVariation::query()->create([
                'product_id' => $p3->id,
                'weight_label' => $label,
                'weight_kg' => $kg,
                'sku' => $sku,
                'price_kes' => $price,
                'stock_quantity' => $stock,
                'is_available' => true,
                'image_url' => $img,
                'sort_order' => $order,
            ]);
        }
    }
}
