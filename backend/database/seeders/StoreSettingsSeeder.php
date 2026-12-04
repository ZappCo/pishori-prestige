<?php

namespace Database\Seeders;

use App\Models\StoreSetting;
use Illuminate\Database\Seeder;

class StoreSettingsSeeder extends Seeder
{
    public function run(): void
    {
        $defaults = [
            'store_name' => 'Pishori Prestige',
            'store_tagline' => 'Pure by Nature. Prestige in Every Grain.',
            'contact_email' => 'orders@pishori-prestige.example',
            'contact_phone' => 'Configure store phone in Admin Settings',
            'store_address' => 'Kirinyaga Sourcing & Nairobi Dispatch Hub',
            'support_hours' => 'Monday – Saturday, 8:00 AM – 6:00 PM EAT',
            'promo_banner_enabled' => 'true',
            'promo_banner_text' => "Authentic Pure Mwea Pishori Rice — Direct from Kirinyaga's Harvest",
            'hero_headline' => 'GOOD FOOD BEGINS WITH GREAT RICE.',
            'hero_subheadline' => 'Discover the rich aroma, natural elegance and exceptional quality of authentic Pure Mwea Pishori Rice. Carefully selected for every meal worth remembering.',
            'delivery_nairobi_fee' => '250',
            'delivery_upcountry_fee' => '450',
            'delivery_pickup_fee' => '0',
            'free_delivery_threshold_kes' => '10000',
            'mpesa_enabled' => 'false',
            'mpesa_environment' => env('MPESA_ENV', 'sandbox'),
            'card_payments_enabled' => 'false',
            'social_instagram' => 'https://instagram.com',
            'social_facebook' => 'https://facebook.com',
            'social_whatsapp' => '',
        ];

        foreach ($defaults as $key => $value) {
            StoreSetting::query()->updateOrCreate(['key' => $key], ['value' => $value]);
        }
    }
}
