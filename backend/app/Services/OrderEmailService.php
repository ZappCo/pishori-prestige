<?php

namespace App\Services;

use App\Models\EmailLog;
use App\Models\Order;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Throwable;

class OrderEmailService
{
    public function sendOrderNotification(Order $order, string $subject, string $headline, string $bodyText): void
    {
        $order->loadMissing('items');
        $lines = $order->items->map(
            fn ($item) => "- {$item->product_name} ({$item->weight_label}) x {$item->quantity}: KES " . number_format($item->line_total_kes)
        )->implode("\n");

        $fullBody = implode("\n", [
            $headline,
            '',
            $bodyText,
            '',
            "Order Number: {$order->order_number}",
            "Order Status: {$order->status}",
            'Payment Status: ' . strtoupper($order->payment_status),
            'Total: KES ' . number_format($order->total_kes),
            '',
            'Items:',
            $lines,
            '',
            "Delivery: {$order->county}, {$order->town} — {$order->estate_area}",
        ]);

        $status = 'logged_no_mailer';
        if (config('mail.default') && config('mail.mailers.smtp.host')) {
            try {
                Mail::raw($fullBody, function ($message) use ($order, $subject) {
                    $message->to($order->customer_email)->subject($subject);
                });
                $status = 'sent';
            } catch (Throwable) {
                $status = 'failed_smtp';
            }
        }

        EmailLog::query()->create([
            'order_id' => $order->id,
            'recipient_email' => $order->customer_email,
            'subject' => $subject,
            'body_preview' => mb_substr($fullBody, 0, 600),
            'delivery_status' => $status,
        ]);
    }

    public function sendWhatsAppOrderReceipt(Order $order): void
    {
        $token = (string) config('services.whatsapp.access_token');
        $phoneNumberId = (string) config('services.whatsapp.phone_number_id');
        if ($token === '' || $phoneNumberId === '') {
            return;
        }

        $phone = preg_replace('/\\D+/', '', $order->customer_phone) ?? '';
        if (str_starts_with($phone, '0')) {
            $phone = '254' . substr($phone, 1);
        }

        $order->loadMissing('items');
        $items = $order->items->map(
            fn ($item) => "{$item->product_name} ({$item->weight_label}) x {$item->quantity}: KES " . number_format($item->line_total_kes)
        )->implode(', ');
        $receiptDetails = $items . "; Delivery: {$order->county}, {$order->town} — {$order->estate_area}";
        $version = (string) config('services.whatsapp.graph_version', 'v27.0');

        try {
            $response = Http::withToken($token)->timeout(15)->post(
                "https://graph.facebook.com/{$version}/{$phoneNumberId}/messages",
                [
                    'messaging_product' => 'whatsapp',
                    'to' => $phone,
                    'type' => 'template',
                    'template' => [
                        'name' => config('services.whatsapp.order_template', 'order_receipt'),
                        'language' => ['code' => config('services.whatsapp.template_language', 'en')],
                        'components' => [[
                            'type' => 'body',
                            'parameters' => [
                                ['type' => 'text', 'text' => $order->customer_name],
                                ['type' => 'text', 'text' => $order->order_number],
                                ['type' => 'text', 'text' => 'KES ' . number_format($order->total_kes)],
                                ['type' => 'text', 'text' => mb_substr($receiptDetails, 0, 900)],
                            ],
                        ]],
                    ],
                ]
            );

            if (! $response->successful()) {
                Log::warning('WhatsApp order receipt failed', [
                    'order_number' => $order->order_number,
                    'http_status' => $response->status(),
                ]);
            }
        } catch (Throwable $error) {
            Log::warning('WhatsApp order receipt request failed', [
                'order_number' => $order->order_number,
                'message' => $error->getMessage(),
            ]);
        }
    }

    public function sendContactInquiry(string $name, string $email, string $phone, string $messageBody): void
    {
        $configured = env('CONTACT_RECIPIENTS', 'pmaina180@gmail.com,dennismugo40@gmail.com');
        $recipients = array_values(array_filter(array_map('trim', explode(',', (string) $configured))));
        if ($recipients === []) {
            $recipients = ['pmaina180@gmail.com', 'dennismugo40@gmail.com'];
        }

        $subject = "Pishori Prestige Contact Inquiry from {$name}";
        $fullBody = implode("\n", [
            'New customer contact form submission on Pishori Prestige:',
            '',
            "Name: {$name}",
            "Email: {$email}",
            'Phone: ' . ($phone !== '' ? $phone : 'Not provided'),
            '',
            'Message:',
            $messageBody,
        ]);

        $status = 'logged_no_mailer';
        if (config('mail.default') && config('mail.mailers.smtp.host')) {
            try {
                Mail::raw($fullBody, function ($message) use ($recipients, $email, $subject) {
                    $message->to($recipients)->replyTo($email)->subject($subject);
                });
                $status = 'sent';
            } catch (Throwable) {
                $status = 'failed_smtp';
            }
        }

        EmailLog::query()->create([
            'order_id' => null,
            'recipient_email' => implode(', ', $recipients),
            'subject' => $subject,
            'body_preview' => mb_substr($fullBody, 0, 600),
            'delivery_status' => $status,
        ]);
    }
}
