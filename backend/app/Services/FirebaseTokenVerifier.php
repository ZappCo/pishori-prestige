<?php

namespace App\Services;

use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class FirebaseTokenVerifier
{
    public function verify(string $idToken): array
    {
        $projectId = config('services.firebase.project_id');
        if (! $projectId) {
            throw new RuntimeException('Firebase project ID is not configured on the Laravel server.');
        }

        $jwks = Cache::remember('firebase_google_jwks', now()->addHours(6), function () {
            $res = Http::timeout(10)->get(
                'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
            );
            if (! $res->successful()) {
                throw new RuntimeException('Unable to fetch Firebase public verification keys.');
            }
            return $res->json();
        });

        $keys = JWK::parseKeySet($jwks);
        $decoded = (array) JWT::decode($idToken, $keys);

        $expectedIssuer = "https://securetoken.google.com/{$projectId}";
        if (($decoded['iss'] ?? null) !== $expectedIssuer || ($decoded['aud'] ?? null) !== $projectId) {
            throw new RuntimeException('Invalid Firebase token issuer or audience.');
        }

        if (empty($decoded['sub']) || empty($decoded['email'])) {
            throw new RuntimeException('Google token is missing required user claims.');
        }

        if (($decoded['email_verified'] ?? true) === false) {
            throw new RuntimeException('Please verify your Google email address before continuing.');
        }

        $name = trim((string) ($decoded['name'] ?? ''));
        if ($name === '') {
            $name = explode('@', (string) $decoded['email'])[0];
        }

        return [
            'google_uid' => (string) $decoded['sub'],
            'email' => strtolower(trim((string) $decoded['email'])),
            'name' => $name,
            'avatar_url' => isset($decoded['picture']) ? (string) $decoded['picture'] : null,
        ];
    }
}
