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
