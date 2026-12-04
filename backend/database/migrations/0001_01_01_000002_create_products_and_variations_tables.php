<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('slug', 160)->unique();
            $table->string('name', 180);
            $table->string('subtitle', 220)->default('');
            $table->text('description');
            $table->string('origin_note', 500)->default('');
            $table->text('storage_info');
            $table->json('benefits_json');
            $table->json('faqs_json');
            $table->json('gallery_images_json');
            $table->boolean('featured')->default(true);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('product_variations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained('products')->cascadeOnDelete();
            $table->string('weight_label', 40);
            $table->decimal('weight_kg', 6, 2);
            $table->string('sku', 60)->unique();
            $table->unsignedInteger('price_kes');
            $table->unsignedInteger('stock_quantity')->default(0);
            $table->boolean('is_available')->default(true);
            $table->string('image_url', 512);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['product_id', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_variations');
        Schema::dropIfExists('products');
    }
};
