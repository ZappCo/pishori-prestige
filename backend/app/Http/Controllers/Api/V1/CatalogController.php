<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\ContactInquiry;
use App\Models\NewsletterSubscriber;
use App\Models\Product;
use App\Models\StoreSetting;
use App\Support\DtoMapper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CatalogController extends Controller
{
    public function health(): JsonResponse
    {
        return response()->json([
            'status' => 'ok',
            'driver' => config('database.default'),
            'productsSeeded' => Product::query()->count(),
        ]);
    }

    public function products(): JsonResponse
    {
        $products = Product::query()
            ->where('is_active', true)
            ->with('variations')
            ->orderByDesc('featured')
            ->orderBy('id')
            ->get()
            ->map(fn (Product $p) => DtoMapper::product($p));

        return response()->json(['products' => $products]);
    }

    public function productBySlug(string $slug): JsonResponse
    {
        $product = Product::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->with('variations')
            ->first();

        if (! $product) {
            return response()->json(['error' => 'Product not found'], 404);
        }

        return response()->json(['product' => DtoMapper::product($product)]);
    }

    public function settings(): JsonResponse
    {
        return response()->json(['settings' => StoreSetting::allAsMap()]);
    }

    public function subscribeNewsletter(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:191'],
        ]);

        NewsletterSubscriber::query()->firstOrCreate([
            'email' => strtolower(trim($validated['email'])),
        ]);

        return response()->json([
            'ok' => true,
            'message' => 'Thank you for subscribing to Pishori Prestige updates.',
        ]);
    }

    public function submitContact(Request $request, \App\Services\OrderEmailService $emailer): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:160'],
            'email' => ['required', 'email', 'max:191'],
            'phone' => ['nullable', 'string', 'max:40'],
            'message' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        $name = trim($validated['name']);
        $email = strtolower(trim($validated['email']));
        $phone = $validated['phone'] ?? '';
        $message = trim($validated['message']);

        ContactInquiry::query()->create([
            'name' => $name,
            'email' => $email,
            'phone' => $phone,
            'message' => $message,
        ]);

        $emailer->sendContactInquiry($name, $email, $phone, $message);

        return response()->json([
            'ok' => true,
            'message' => 'Your inquiry has been received. Our team will respond shortly.',
        ]);
    }
}
