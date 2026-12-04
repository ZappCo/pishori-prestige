<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    protected $fillable = [
        'order_number',
        'user_id',
        'customer_name',
        'customer_email',
        'customer_phone',
        'county',
        'town',
        'estate_area',
        'delivery_instructions',
        'delivery_method',
        'subtotal_kes',
        'delivery_fee_kes',
        'total_kes',
        'status',
        'payment_provider',
        'payment_status',
    ];

    protected $casts = [
        'subtotal_kes' => 'integer',
        'delivery_fee_kes' => 'integer',
        'total_kes' => 'integer',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }

    public function payments(): HasMany
    {
        return $this->hasMany(Payment::class)->orderByDesc('id');
    }
}
