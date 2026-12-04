<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\FirebaseTokenVerifier;
use App\Support\DtoMapper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class AuthController extends Controller
{
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        return response()->json([
            'user' => $user ? DtoMapper::user($user) : null,
            'googleConfigured' => ! empty(config('services.firebase.project_id')),
            'demoBypassEnabled' => (bool) config('services.auth_bypass_demo'),
        ]);
    }

    public function googleExchange(Request $request, FirebaseTokenVerifier $verifier): JsonResponse
    {
        $validated = $request->validate([
            'idToken' => ['required', 'string'],
        ]);

        try {
            $identity = $verifier->verify($validated['idToken']);
        } catch (Throwable $e) {
            return response()->json(['error' => $e->getMessage()], 401);
        }

        $adminEmails = config('services.admin_emails', []);
        $isAdminEmail = in_array($identity['email'], $adminEmails, true);

        $user = User::query()
            ->where('google_uid', $identity['google_uid'])
            ->orWhere('email', $identity['email'])
            ->first();

        if ($user) {
            $user->update([
                'google_uid' => $identity['google_uid'],
                'email' => $identity['email'],
                'name' => $identity['name'],
                'avatar_url' => $identity['avatar_url'] ?? $user->avatar_url,
                'role' => $isAdminEmail ? 'admin' : $user->role,
            ]);
        } else {
            $user = User::query()->create([
                'google_uid' => $identity['google_uid'],
                'email' => $identity['email'],
                'name' => $identity['name'],
                'avatar_url' => $identity['avatar_url'],
                'role' => $isAdminEmail ? 'admin' : 'customer',
            ]);
        }

        $token = $user->createToken('pishori-web')->plainTextToken;

        return response()->json([
            'user' => DtoMapper::user($user),
            'token' => $token,
        ]);
    }

    public function demoPreview(Request $request): JsonResponse
    {
        if (! config('services.auth_bypass_demo')) {
            return response()->json(['error' => 'Demo preview bypass is disabled.'], 403);
        }

        $role = $request->input('role') === 'admin' ? 'admin' : 'customer';
        $email = $role === 'admin'
            ? 'demo-admin@pishori-prestige.local'
            : 'demo-customer@pishori-prestige.local';

        $user = User::query()->updateOrCreate(
            ['email' => $email],
            [
                'google_uid' => $role === 'admin' ? 'demo-preview-admin-uid' : 'demo-preview-customer-uid',
                'name' => $role === 'admin' ? 'Pishori Prestige Admin' : 'Wanjiku Kamau',
                'role' => $role,
            ]
        );

        $token = $user->createToken('pishori-preview')->plainTextToken;

        return response()->json([
            'user' => DtoMapper::user($user),
            'token' => $token,
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();
        return response()->json(['ok' => true]);
    }
}
