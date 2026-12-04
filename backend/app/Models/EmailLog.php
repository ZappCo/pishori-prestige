<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class EmailLog extends Model
{
    protected $fillable = [
        'order_id',
        'recipient_email',
        'subject',
        'body_preview',
        'delivery_status',
    ];
}
