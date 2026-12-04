<?php

namespace App\Support;

use App\Models\Order;
use App\Models\Product;
use App\Models\ProductVariation;
use App\Models\SavedAddress;
use App\Models\User;

class DtoMapper
{
    public static function user(User $u): array
    {
        return [
            'id' => $u->id,
            'googleUid' => $u->google_uid,
            'email' => $u->email,
            'name' => $u->name,
            'avatarUrl' => $u->avatar_url,
            'phone' => $u->phone,
            'role' => $u->role,
            'createdAt' => $u->created_at?->toISOString(),
            'updatedAt' => $u->updated_at?->toISOString(),
        ];
    }

    public static function address(SavedAddress $a): array
    {
        return [
            'id' => $a->id,
            'userId' => $a->user_id,
            'label' => $a->label,
            'county' => $a->county,
            'town' => $a->town,
            'estateArea' => $a->estate_area,
            'instructions' => $a->instructions,
            'isDefault' => (bool) $a->is_default,
            'createdAt' => $a->created_at?->toISOString(),
        ];
    }

    public static function variation(ProductVariation $v): array
    {
        return [
            'id' => $v->id,
            'productId' => $v->product_id,
            'weightLabel' => $v->weight_label,
            'weightKg' => (float) $v->weight_kg,
            'sku' => $v->sku,
            'priceKes' => (int) $v->price_kes,
            'stockQuantity' => (int) $v->stock_quantity,
            'isAvailable' => (bool) $v->is_available && $v->stock_quantity > 0,
            'imageUrl' => $v->image_url,
            'sortOrder' => (int) $v->sort_order,
        ];
    }

    public static function product(Product $p): array
    {
        $p->loadMissing('variations');
        return [
            'id' => $p->id,
            'slug' => $p->slug,
            'name' => $p->name,
            'subtitle' => $p->subtitle,
            'description' => $p->description,
            'originNote' => $p->origin_note,
            'storageInfo' => $p->storage_info,
            'benefits' => $p->benefits_json ?? [],
            'faqs' => $p->faqs_json ?? [],
            'galleryImages' => $p->gallery_images_json ?? [],
            'featured' => (bool) $p->featured,
            'isActive' => (bool) $p->is_active,
            'variations' => $p->variations->map(fn ($v) => self::variation($v))->values()->all(),
            'createdAt' => $p->created_at?->toISOString(),
            'updatedAt' => $p->updated_at?->toISOString(),
        ];
    }

    public static function order(Order $o): array
    {
        $o->loadMissing(['items', 'payments']);
        return [
            'id' => $o->id,
            'orderNumber' => $o->order_number,
            'userId' => $o->user_id,
            'customerName' => $o->customer_name,
            'customerEmail' => $o->customer_email,
            'customerPhone' => $o->customer_phone,
            'county' => $o->county,
            'town' => $o->town,
            'estateArea' => $o->estate_area,
            'deliveryInstructions' => $o->delivery_instructions,
            'deliveryMethod' => $o->delivery_method,
            'subtotalKes' => (int) $o->subtotal_kes,
            'deliveryFeeKes' => (int) $o->delivery_fee_kes,
            'totalKes' => (int) $o->total_kes,
            'status' => $o->status,
            'paymentProvider' => $o->payment_provider,
            'paymentStatus' => $o->payment_status,
            'items' => $o->items->map(fn ($i) => [
                'id' => $i->id,
                'orderId' => $i->order_id,
                'productId' => $i->product_id,
                'variationId' => $i->variation_id,
                'productName' => $i->product_name,
                'weightLabel' => $i->weight_label,
                'sku' => $i->sku,
                'unitPriceKes' => (int) $i->unit_price_kes,
                'quantity' => (int) $i->quantity,
                'lineTotalKes' => (int) $i->line_total_kes,
                'imageUrl' => $i->image_url,
            ])->values()->all(),
            'payments' => $o->payments->map(fn ($p) => [
                'id' => $p->id,
                'orderId' => $p->order_id,
                'provider' => $p->provider,
                'status' => $p->status,
                'amountKes' => (int) $p->amount_kes,
                'phoneNumber' => $p->phone_number,
                'merchantRequestId' => $p->merchant_request_id,
                'checkoutRequestId' => $p->checkout_request_id,
                'mpesaReceiptNumber' => $p->mpesa_receipt_number,
                'resultCode' => $p->result_code,
                'resultDescription' => $p->result_description,
                'createdAt' => $p->created_at?->toISOString(),
                'updatedAt' => $p->updated_at?->toISOString(),
            ])->values()->all(),
            'createdAt' => $o->created_at?->toISOString(),
            'updatedAt' => $o->updated_at?->toISOString(),
        ];
    }
}
