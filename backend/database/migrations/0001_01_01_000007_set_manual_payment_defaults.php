<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('orders', fn (Blueprint $table) => $table->string('payment_provider', 40)->default('pilot')->change());
        Schema::table('payments', fn (Blueprint $table) => $table->string('provider', 40)->default('pilot')->change());
    }

    public function down(): void
    {
        Schema::table('orders', fn (Blueprint $table) => $table->string('payment_provider', 40)->default('mpesa')->change());
        Schema::table('payments', fn (Blueprint $table) => $table->string('provider', 40)->default('mpesa')->change());
    }
};
