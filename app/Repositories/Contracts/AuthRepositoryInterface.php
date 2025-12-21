<?php

namespace App\Repositories\Contracts;

use Illuminate\Http\Request;

interface AuthRepositoryInterface
{
    public function register(array $data);

    public function login(array $data, bool $shouldLoginSession = false);

    public function logout(Request $request, bool $isSpa = false);

    public function user(Request $request);

    public function sendResetLinkEmail(array $data);

    public function resetPassword(array $data);

    public function updateProfile(array $data);

    public function verifyOtp(array $data);

    public function loginWithFirebase(string $idToken);

    public function verifyTwoFactor(array $data);
}
