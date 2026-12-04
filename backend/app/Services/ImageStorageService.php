<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class ImageStorageService
{
    public function store(UploadedFile $file): array
    {
        $cloudName = config('services.cloudinary.cloud_name');
        $apiKey = config('services.cloudinary.api_key');
        $apiSecret = config('services.cloudinary.api_secret');

        if ($cloudName && $apiKey && $apiSecret) {
            $timestamp = time();
            $folder = 'pishori-prestige';
            $signature = sha1("folder={$folder}&timestamp={$timestamp}{$apiSecret}");

            $res = Http::attach(
                'file',
                file_get_contents($file->getRealPath()),
                $file->getClientOriginalName()
            )->post("https://api.cloudinary.com/v1_1/{$cloudName}/image/upload", [
                'api_key' => $apiKey,
                'timestamp' => $timestamp,
                'folder' => $folder,
                'signature' => $signature,
            ]);

            if (! $res->successful() || empty($res->json('secure_url'))) {
                throw new RuntimeException('Cloudinary image upload failed.');
            }

            return ['url' => $res->json('secure_url'), 'storage' => 'cloudinary'];
        }

        $path = $file->store('products', 'public');
        return ['url' => '/storage/' . $path, 'storage' => 'local'];
    }
}
