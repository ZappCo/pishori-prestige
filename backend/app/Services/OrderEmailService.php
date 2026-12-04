<?php

namespace App\Services;

use App\Models\EmailLog;
use App\Models\Order;
use Illuminate\Support\Facades\Mail;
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
}
