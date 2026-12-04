<?php

namespace App\Services;

class OrderPricingService
{
    public function calculateDeliveryFee(
        int $subtotalKes,
        string $deliveryMethod,
        string $county,
        array $settings
    ): int {
        $threshold = (int) ($settings['free_delivery_threshold_kes'] ?? 0);
        if ($threshold > 0 && $subtotalKes >= $threshold) {
            return 0;
        }

        if ($deliveryMethod === 'pickup_point') {
            return max(0, (int) ($settings['delivery_pickup_fee'] ?? 0));
        }

        if ($deliveryMethod === 'nairobi_dispatch' || strtolower($county) === 'nairobi') {
            return max(0, (int) ($settings['delivery_nairobi_fee'] ?? 250));
        }

        return max(0, (int) ($settings['delivery_upcountry_fee'] ?? 450));
    }
}
