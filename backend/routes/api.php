<?php

use App\Http\Controllers\Api\V1\AccountController;
use App\Http\Controllers\Api\V1\AdminAuthController;
use App\Http\Controllers\Api\V1\AdminController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CatalogController;
use App\Http\Controllers\Api\V1\MpesaController;
use App\Http\Controllers\Api\V1\OrderController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Public Storefront Endpoints
    Route::get('/health', [CatalogController::class, 'health']);
    Route::get('/products', [CatalogController::class, 'products']);
    Route::get('/products/{slug}', [CatalogController::class, 'productBySlug']);
    Route::get('/settings', [CatalogController::class, 'settings']);
    Route::post('/newsletter', [CatalogController::class, 'subscribeNewsletter']);
    Route::post('/contact', [CatalogController::class, 'submitContact']);

    // Google Auth & Session Exchange
    Route::get('/auth/session', [AuthController::class, 'me'])->middleware('auth:sanctum');
    Route::post('/auth/google', [AuthController::class, 'googleExchange']);
    Route::post('/auth/demo-preview', [AuthController::class, 'demoPreview']);
    Route::delete('/auth/session', [AuthController::class, 'logout'])->middleware('auth:sanctum');

    // Admin Email/Password Auth
    Route::post('/admin/auth/login', [AdminAuthController::class, 'login']);
    Route::post('/admin/auth/register', [AdminAuthController::class, 'register']);

    // Daraja M-Pesa Server Callback (no user auth; validated by webhook token & CheckoutRequestID)
    Route::post('/payments/mpesa/callback', [MpesaController::class, 'callback']);

    // Authenticated Customer Endpoints (Guest checkout strictly disabled)
    Route::middleware('auth:sanctum')->group(function () {
        Route::patch('/account/profile', [AccountController::class, 'updateProfile']);
        Route::get('/account/addresses', [AccountController::class, 'addresses']);
        Route::post('/account/addresses', [AccountController::class, 'storeAddress']);
        Route::delete('/account/addresses/{id}', [AccountController::class, 'deleteAddress']);

        Route::get('/orders', [OrderController::class, 'index']);
        Route::post('/orders', [OrderController::class, 'store']);
        Route::get('/orders/{orderNumber}', [OrderController::class, 'show']);

        Route::post('/payments/mpesa/stk-push', [MpesaController::class, 'stkPush']);
        Route::get('/payments/mpesa/status', [MpesaController::class, 'status']);
    });

    // Role-Protected Admin Endpoints
    Route::prefix('admin')->middleware(['auth:sanctum', 'admin'])->group(function () {
        Route::get('/overview', [AdminController::class, 'overview']);
        Route::get('/products', [AdminController::class, 'products']);
        Route::post('/products', [AdminController::class, 'storeProduct']);
        Route::patch('/products/{id}', [AdminController::class, 'updateProduct']);
        Route::delete('/products/{id}', [AdminController::class, 'deleteProduct']);
        Route::post('/variations', [AdminController::class, 'storeVariation']);
        Route::patch('/variations/{id}', [AdminController::class, 'updateVariation']);
        Route::delete('/variations/{id}', [AdminController::class, 'deleteVariation']);
        Route::get('/orders', [AdminController::class, 'orders']);
        Route::patch('/orders/{orderNumber}', [AdminController::class, 'updateOrderStatus']);
        Route::get('/customers', [AdminController::class, 'customers']);
        Route::get('/settings', [AdminController::class, 'settings']);
        Route::patch('/settings', [AdminController::class, 'updateSettings']);
        Route::post('/upload', [AdminController::class, 'uploadImage']);
    });
});
