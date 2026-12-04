<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class MpesaDarajaService
{
    public function normalizePhone(string $phone): string
    {
        $cleaned = preg_replace('/[\s\-()]/', '', $phone) ?? '';
        if (str_starts_with($cleaned, '+254')) {
            return substr($cleaned, 1);
        }
        if (str_starts_with($cleaned, '0')) {
            return '254' . substr($cleaned, 1);
        }
        return $cleaned;
    }

    public function isConfigured(): bool
    {
        $c = config('services.mpesa');
        return ! empty($c['consumer_key'])
            && ! empty($c['consumer_secret'])
            && ! empty($c['shortcode'])
            && ! empty($c['passkey'])
            && ! empty($c['callback_url']);
    }

    private function baseUrl(): string
    {
        return config('services.mpesa.env') === 'production'
            ? 'https://api.safaricom.co.ke'
            : 'https://sandbox.safaricom.co.ke';
    }

    private function accessToken(): string
    {
        $key = config('services.mpesa.consumer_key');
        $secret = config('services.mpesa.consumer_secret');
        $res = Http::withBasicAuth($key, $secret)
            ->timeout(15)
            ->get($this->baseUrl() . '/oauth/v1/generate?grant_type=client_credentials');

        if (! $res->successful() || empty($res->json('access_token'))) {
            throw new RuntimeException('Daraja OAuth authentication failed.');
        }

        return (string) $res->json('access_token');
    }

    public function initiateStkPush(string $orderNumber, int $amountKes, string $phoneNumber): array
    {
        if (! $this->isConfigured()) {
            throw new RuntimeException('MPESA_NOT_CONFIGURED');
        }

        $shortcode = (string) config('services.mpesa.shortcode');
        $passkey = (string) config('services.mpesa.passkey');
        $callbackUrl = (string) config('services.mpesa.callback_url');
        $timestamp = now()->format('YmdHis');
        $password = base64_encode($shortcode . $passkey . $timestamp);
        $normalizedPhone = $this->normalizePhone($phoneNumber);

        $res = Http::withToken($this->accessToken())
            ->timeout(20)
            ->post($this->baseUrl() . '/mpesa/stkpush/v1/processrequest', [
                'BusinessShortCode' => $shortcode,
                'Password' => $password,
                'Timestamp' => $timestamp,
                'TransactionType' => 'CustomerPayBillOnline',
                'Amount' => max(1, $amountKes),
                'PartyA' => $normalizedPhone,
                'PartyB' => $shortcode,
                'PhoneNumber' => $normalizedPhone,
                'CallBackURL' => $callbackUrl,
                'AccountReference' => substr($orderNumber, 0, 12),
                'TransactionDesc' => "Pishori Prestige {$orderNumber}",
            ]);

        $data = $res->json() ?? [];
        if (! $res->successful() || ($data['ResponseCode'] ?? null) !== '0' || empty($data['CheckoutRequestID'])) {
            throw new RuntimeException($data['errorMessage'] ?? $data['ResponseDescription'] ?? 'Failed to initiate M-Pesa STK Push.');
        }

        return $data;
    }
}
