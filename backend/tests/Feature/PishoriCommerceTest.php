<?php

namespace Tests\Feature;

use App\Models\ProductVariation;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PishoriCommerceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(DatabaseSeeder::class);
    }

    public function test_guest_checkout_is_forbidden(): void
    {
        $response = $this->postJson('/api/v1/orders', [
            'items' => [['variationId' => 1, 'quantity' => 1]],
        ]);

        $response->assertStatus(401);
    }

    public function test_order_recalculates_prices_on_server_and_blocks_customer_from_admin(): void
    {
        $customer = User::query()->create([
            'google_uid' => 'test-uid-1',
            'email' => 'buyer@example.com',
            'name' => 'Test Buyer',
            'role' => 'customer',
        ]);

        $this->actingAs($customer, 'sanctum');

        // Customer must be denied admin endpoints
        $this->getJson('/api/v1/admin/overview')->assertStatus(403);

        $variation = ProductVariation::query()->where('sku', 'PP-MWEA-05KG')->firstOrFail();

        $res = $this->postJson('/api/v1/orders', [
            'customerName' => 'Test Buyer',
            'customerPhone' => '0712345678',
            'county' => 'Nairobi',
            'town' => 'Westlands',
            'estateArea' => 'Woodvale Grove',
            'deliveryMethod' => 'nairobi_dispatch',
            'items' => [['variationId' => $variation->id, 'quantity' => 1]],
            'totalKes' => 1, // Tampered amount ignored by server
        ]);

        $res->assertStatus(201)
            ->assertJsonPath('order.subtotalKes', 1800)
            ->assertJsonPath('order.deliveryFeeKes', 250)
            ->assertJsonPath('order.totalKes', 2050)
            ->assertJsonPath('order.status', 'Pending Payment');
    }
}
