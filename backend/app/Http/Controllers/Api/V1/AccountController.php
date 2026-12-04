<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SavedAddress;
use App\Services\MpesaDarajaService;
use App\Support\DtoMapper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AccountController extends Controller
{
    public function updateProfile(Request $request, MpesaDarajaService $mpesa): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:160'],
            'phone' => ['nullable', 'string', 'regex:/^(?:\+?254|0)(?:7\d{8}|1\d{8})$/'],
        ]);

        $user = $request->user();
        $user->update([
            'name' => trim($validated['name']),
            'phone' => ! empty($validated['phone']) ? $mpesa->normalizePhone($validated['phone']) : null,
        ]);

        return response()->json(['user' => DtoMapper::user($user->fresh())]);
    }

    public function addresses(Request $request): JsonResponse
    {
        $addresses = $request->user()->addresses->map(fn (SavedAddress $a) => DtoMapper::address($a));
        return response()->json(['addresses' => $addresses]);
    }

    public function storeAddress(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'label' => ['required', 'string', 'max:60'],
            'county' => ['required', 'string', 'max:80'],
            'town' => ['required', 'string', 'min:2', 'max:100'],
            'estateArea' => ['required', 'string', 'min:2', 'max:160'],
            'instructions' => ['nullable', 'string', 'max:400'],
            'isDefault' => ['sometimes', 'boolean'],
        ]);

        $user = $request->user();
        if (! empty($validated['isDefault'])) {
            SavedAddress::query()->where('user_id', $user->id)->update(['is_default' => false]);
        }

        SavedAddress::query()->create([
            'user_id' => $user->id,
            'label' => $validated['label'],
            'county' => $validated['county'],
            'town' => $validated['town'],
            'estate_area' => $validated['estateArea'],
            'instructions' => $validated['instructions'] ?? null,
            'is_default' => (bool) ($validated['isDefault'] ?? false),
        ]);

        $addresses = $user->addresses()->get()->map(fn (SavedAddress $a) => DtoMapper::address($a));
        return response()->json(['addresses' => $addresses], 201);
    }

    public function deleteAddress(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        SavedAddress::query()->where('id', $id)->where('user_id', $user->id)->delete();
        $addresses = $user->addresses()->get()->map(fn (SavedAddress $a) => DtoMapper::address($a));
        return response()->json(['addresses' => $addresses]);
    }
}
