<?php

namespace App\Repositories\Contracts;

use Illuminate\Http\Request;

interface AuthRepositoryInterface
{
    public function register(array $data);

    public function login(array $data);

    public function logout(Request $request);

    public function user(Request $request);

    public function sendResetLinkEmail(array $data);

    public function resetPassword(array $data);

    public function updateProfile(array $data);

    public function verifyOtp(array $data);
}
