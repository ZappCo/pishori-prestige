<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('order_number', 40)->unique();
            $table->foreignId('user_id')->constrained('users');
            $table->string('customer_name', 160);
            $table->string('customer_email', 191);
            $table->string('customer_phone', 32);
            $table->string('county', 80);
            $table->string('town', 100);
            $table->string('estate_area', 160);
            $table->text('delivery_instructions')->nullable();
            $table->string('delivery_method', 60);
            $table->unsignedInteger('subtotal_kes');
            $table->unsignedInteger('delivery_fee_kes');
            $table->unsignedInteger('total_kes');
            $table->enum('status', [
                'Pending Payment',
                'Paid',
                'Processing',
                'Ready for Dispatch',
                'Out for Delivery',
                'Delivered',
                'Cancelled',
            ])->default('Pending Payment');
            $table->string('payment_provider', 40)->default('mpesa');
            $table->enum('payment_status', ['unpaid', 'pending', 'paid', 'failed'])->default('unpaid');
            $table->timestamps();

            $table->index(['user_id', 'created_at']);
            $table->index('status');
        });

        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products');
            $table->foreignId('variation_id')->constrained('product_variations');
            $table->string('product_name', 180);
            $table->string('weight_label', 40);
            $table->string('sku', 60);
            $table->unsignedInteger('unit_price_kes');
            $table->unsignedInteger('quantity');
            $table->unsignedInteger('line_total_kes');
            $table->string('image_url', 512);
        });

        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained('orders')->cascadeOnDelete();
            $table->string('provider', 40)->default('mpesa');
            $table->enum('status', ['pending', 'completed', 'failed'])->default('pending');
            $table->unsignedInteger('amount_kes');
            $table->string('phone_number', 32)->nullable();
            $table->string('merchant_request_id', 120)->nullable();
            $table->string('checkout_request_id', 120)->nullable()->unique();
            $table->string('mpesa_receipt_number', 80)->nullable();
            $table->integer('result_code')->nullable();
            $table->string('result_description', 255)->nullable();
            $table->longText('raw_callback_json')->nullable();
            $table->timestamps();
        });

        Schema::create('email_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->nullable()->constrained('orders')->nullOnDelete();
            $table->string('recipient_email', 191);
            $table->string('subject', 255);
            $table->text('body_preview');
            $table->string('delivery_status', 60);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('email_logs');
        Schema::dropIfExists('payments');
        Schema::dropIfExists('order_items');
        Schema::dropIfExists('orders');
    }
};
