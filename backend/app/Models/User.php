<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens;

    protected $fillable = [
        'google_uid',
        'email',
        'name',
        'avatar_url',
        'phone',
        'password_hash',
        'role',
    ];

    protected $hidden = [
        'password_hash',
    ];

    public function addresses(): HasMany
    {
        return $this->hasMany(SavedAddress::class)->orderByDesc('is_default')->orderByDesc('id');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class)->orderByDesc('id');
    }

    public function isAdmin(): bool
    {
        return $this->role === 'admin';
    }
}
