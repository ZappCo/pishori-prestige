<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\DtoMapper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function me(Request $request): JsonResponse
    {
        return response()->json(['user' => DtoMapper::user($request->user())]);
    }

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
        $token = $user->createToken('pishori-web')->plainTextToken;
        return response()->json(['user' => DtoMapper::user($user), 'token' => $token]);
    }

    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:160'],
            'email' => ['required', 'email', 'max:191'],
            'password' => ['required', 'string', 'min:8', 'max:128'],
        ]);
        $email = strtolower(trim($validated['email']));
        if (User::query()->where('email', $email)->exists()) {
            return response()->json(['error' => 'An account with this email already exists.'], 409);
        }
        $user = User::query()->create([
            'email' => $email,
            'name' => trim($validated['name']),
            'password_hash' => Hash::make($validated['password']),
            'role' => 'customer',
        ]);
        $token = $user->createToken('pishori-web')->plainTextToken;
        return response()->json(['user' => DtoMapper::user($user), 'token' => $token], 201);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();
        return response()->json(['ok' => true]);
    }
}
