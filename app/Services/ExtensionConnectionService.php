<?php

namespace App\Services;

use App\Models\User;

class ExtensionConnectionService
{
    /**
     * @return array{token: string, api_base: string}
     */
    public function mintFor(User $user, ?string $apiBase = null): array
    {
        $user->tokens()->where('name', 'extension')->delete();

        $token = $user->createToken('extension', ['profile:read']);

        return [
            'token' => $token->plainTextToken,
            'api_base' => rtrim($apiBase ?? (string) config('app.url'), '/'),
        ];
    }
}
