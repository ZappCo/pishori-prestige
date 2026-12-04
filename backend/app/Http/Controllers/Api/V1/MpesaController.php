<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Models\ProductVariation;
use App\Models\StoreSetting;
use App\Services\MpesaDarajaService;
use App\Services\OrderEmailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;

class MpesaController extends Controller
{
    public function stkPush(Request $request, MpesaDarajaService $mpesa): JsonResponse
    {
        $validated = $request->validate([
            'orderNumber' => ['required', 'string', 'min:5'],
            'phoneNumber' => ['required', 'string', 'regex:/^(?:\+?254|0)(?:7\d{8}|1\d{8})$/'],
        ]);

        $settings = StoreSetting::allAsMap();
        if (($settings['mpesa_enabled'] ?? 'true') !== 'true') {
            return response()->json(['error' => 'M-Pesa payments are currently disabled.'], 503);
        }

        $order = Order::query()->where('order_number', $validated['orderNumber'])->first();
        if (! $order) {
            return response()->json(['error' => 'Order not found'], 404);
        }

        $user = $request->user();
        if ($order->user_id !== $user->id && ! $user->isAdmin()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        if ($order->payment_status === 'paid') {
            return response()->json(['error' => 'This order has already been paid.'], 400);
        }

        $phone = $mpesa->normalizePhone($validated['phoneNumber']);

        try {
            $stk = $mpesa->initiateStkPush($order->order_number, $order->total_kes, $phone);

            Payment::query()->create([
                'order_id' => $order->id,
                'provider' => 'mpesa',
                'status' => 'pending',
                'amount_kes' => $order->total_kes,
                'phone_number' => $phone,
                'merchant_request_id' => $stk['MerchantRequestID'] ?? null,
                'checkout_request_id' => $stk['CheckoutRequestID'],
            ]);

            $order->update(['payment_status' => 'pending']);

            return response()->json([
                'ok' => true,
                'checkoutRequestId' => $stk['CheckoutRequestID'],
                'merchantRequestId' => $stk['MerchantRequestID'] ?? null,
                'customerMessage' => $stk['CustomerMessage'] ?? 'Check your phone and enter your M-Pesa PIN.',
            ]);
        } catch (Throwable $e) {
            if ($e->getMessage() === 'MPESA_NOT_CONFIGURED') {
                return response()->json([
                    'error' => 'M-Pesa Daraja credentials are not configured on the Laravel server. Order remains Pending Payment until verified provider confirmation.',
                    'code' => 'MPESA_NOT_CONFIGURED',
                ], 503);
            }
            return response()->json(['error' => $e->getMessage()], 502);
        }
    }

    public function callback(Request $request, OrderEmailService $emailer): JsonResponse
    {
        $webhookSecret = config('services.mpesa.webhook_secret');
        if ($webhookSecret && $request->query('token') !== $webhookSecret) {
            return response()->json(['error' => 'Invalid callback token'], 403);
        }

        $cb = $request->input('Body.stkCallback');
        if (! is_array($cb) || empty($cb['CheckoutRequestID'])) {
            return response()->json(['error' => 'Malformed Daraja callback payload'], 400);
        }

        $checkoutRequestId = (string) $cb['CheckoutRequestID'];

        $verifiedOrder = DB::transaction(function () use ($cb, $checkoutRequestId, $request) {
            $payment = Payment::query()
                ->where('checkout_request_id', $checkoutRequestId)
                ->lockForUpdate()
                ->first();

            if (! $payment) {
                return null;
            }
            if ($payment->status === 'completed') {
                return false;
            }

            $resultCode = (int) ($cb['ResultCode'] ?? -1);
            $resultDesc = (string) ($cb['ResultDesc'] ?? '');
            $items = collect($cb['CallbackMetadata']['Item'] ?? []);
            $receipt = $items->firstWhere('Name', 'MpesaReceiptNumber')['Value'] ?? null;
            $paidAmount = (int) ($items->firstWhere('Name', 'Amount')['Value'] ?? 0);

            $isVerifiedSuccess = $resultCode === 0 && ! empty($receipt) && $paidAmount >= $payment->amount_kes;

            if ($isVerifiedSuccess) {
                $payment->update([
                    'status' => 'completed',
                    'mpesa_receipt_number' => (string) $receipt,
                    'result_code' => $resultCode,
                    'result_description' => $resultDesc,
                    'raw_callback_json' => json_encode($request->all()),
                ]);

                $order = Order::query()->with('items')->lockForUpdate()->find($payment->order_id);
                if ($order) {
                    $order->update([
                        'status' => 'Paid',
                        'payment_status' => 'paid',
                    ]);

                    foreach ($order->items as $item) {
                        $variation = ProductVariation::query()->lockForUpdate()->find($item->variation_id);
                        if ($variation) {
                            $newStock = max(0, $variation->stock_quantity - $item->quantity);
                            $variation->update([
                                'stock_quantity' => $newStock,
                                'is_available' => $newStock > 0 ? $variation->is_available : false,
                            ]);
                        }
                    }
                    return [$order, (string) $receipt];
                }
            } else {
                $payment->update([
                    'status' => 'failed',
                    'result_code' => $resultCode,
                    'result_description' => $resultDesc,
                    'raw_callback_json' => json_encode($request->all()),
                ]);

                Order::query()
                    ->where('id', $payment->order_id)
                    ->where('payment_status', '!=', 'paid')
                    ->update(['payment_status' => 'failed']);
            }

            return null;
        });

        if (is_array($verifiedOrder)) {
            [$order, $receipt] = $verifiedOrder;
            $emailer->sendOrderNotification(
                $order,
                "Pishori Prestige — Payment Confirmed ({$order->order_number})",
                "Payment received for Order {$order->order_number}.",
                "Your M-Pesa payment ({$receipt}) has been verified. Dispatch preparation has begun."
            );
        }

        return response()->json(['ResultCode' => 0, 'ResultDesc' => 'Accepted']);
    }

    public function status(Request $request): JsonResponse
    {
        $orderNumber = (string) $request->query('orderNumber', '');
        if ($orderNumber === '') {
            return response()->json(['error' => 'orderNumber is required'], 400);
        }

        $order = Order::query()->where('order_number', $orderNumber)->with('payments')->first();
        if (! $order) {
            return response()->json(['error' => 'Order not found'], 404);
        }

        $user = $request->user();
        if ($order->user_id !== $user->id && ! $user->isAdmin()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        return response()->json([
            'orderNumber' => $order->order_number,
            'status' => $order->status,
            'paymentStatus' => $order->payment_status,
            'latestPayment' => $order->payments->first(),
        ]);
    }
}
