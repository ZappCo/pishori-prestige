<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        DB::table('store_settings')->whereIn('key', ['mpesa_enabled', 'mpesa_environment'])->delete();
    }

    public function down(): void
    {
        // Old integration settings are intentionally not recreated.
    }
};
