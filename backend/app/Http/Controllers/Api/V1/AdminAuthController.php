<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\DtoMapper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AdminAuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::query()->where('email', strtolower(trim($validated['email'])))->first();

        if (! $user || ! $user->password_hash || ! Hash::check($validated['password'], $user->password_hash)) {
            return response()->json(['error' => 'Invalid email or password.'], 401);
        }

        if (! $user->isAdmin()) {
            return response()->json(['error' => 'This account does not have administrator privileges.'], 403);
        }

        $token = $user->createToken('pishori-admin')->plainTextToken;

        return response()->json([
            'user' => DtoMapper::user($user),
            'token' => $token,
        ]);
    }

    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:160'],
            'email' => ['required', 'email', 'max:191'],
            'password' => ['required', 'string', 'min:8', 'max:128'],
            'inviteCode' => ['nullable', 'string'],
        ]);

        $configuredKey = (string) env('ADMIN_REGISTRATION_KEY', '');
        $adminExists = User::query()->where('role', 'admin')->exists();

        if ($configuredKey !== '') {
            if (! hash_equals($configuredKey, (string) ($validated['inviteCode'] ?? ''))) {
                return response()->json(['error' => 'Invalid administrator invite key.'], 403);
            }
        } elseif ($adminExists && ! config('services.auth_bypass_demo') && app()->isProduction()) {
            return response()->json([
                'error' => 'Admin registration is closed. Set ADMIN_REGISTRATION_KEY to invite additional admins.',
            ], 403);
        }

        $email = strtolower(trim($validated['email']));
        if (User::query()->where('email', $email)->exists()) {
            return response()->json(['error' => 'An account with this email already exists.'], 409);
        }

        $user = User::query()->create([
            'google_uid' => 'admin-pwd-' . Str::uuid()->toString(),
            'email' => $email,
            'name' => trim($validated['name']),
            'password_hash' => Hash::make($validated['password']),
            'role' => 'admin',
        ]);

        $token = $user->createToken('pishori-admin')->plainTextToken;

        return response()->json([
            'user' => DtoMapper::user($user),
            'token' => $token,
        ], 201);
    }
}
