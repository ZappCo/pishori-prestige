<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    protected $fillable = [
        'slug',
        'name',
        'subtitle',
        'description',
        'origin_note',
        'storage_info',
        'benefits_json',
        'faqs_json',
        'gallery_images_json',
        'featured',
        'is_active',
    ];

    protected $casts = [
        'benefits_json' => 'array',
        'faqs_json' => 'array',
        'gallery_images_json' => 'array',
        'featured' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function variations(): HasMany
    {
        return $this->hasMany(ProductVariation::class)->orderBy('sort_order')->orderBy('weight_kg');
    }
}
