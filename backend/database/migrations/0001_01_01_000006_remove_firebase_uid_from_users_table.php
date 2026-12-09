<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        if (Schema::hasColumn('users', 'google_uid')) {
            DB::statement('ALTER TABLE users DROP INDEX users_google_uid_unique');
            Schema::table('users', fn ($table) => $table->dropColumn('google_uid'));
        }
    }

    public function down(): void
    {
        if (! Schema::hasColumn('users', 'google_uid')) {
            Schema::table('users', function ($table) {
                $table->string('google_uid', 128)->nullable()->unique();
            });
        }
    }
};
