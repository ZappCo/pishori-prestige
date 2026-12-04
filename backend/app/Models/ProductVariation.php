<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProductVariation extends Model
{
    protected $fillable = [
        'product_id',
        'weight_label',
        'weight_kg',
        'sku',
        'price_kes',
        'stock_quantity',
        'is_available',
        'image_url',
        'sort_order',
    ];

    protected $casts = [
        'weight_kg' => 'float',
        'price_kes' => 'integer',
        'stock_quantity' => 'integer',
        'is_available' => 'boolean',
        'sort_order' => 'integer',
    ];

    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }
}
