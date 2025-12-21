<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Services\Auth\TwoFactorService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class TwoFactorSettingsController extends Controller
{
    protected TwoFactorService $twoFactorService;

    public function __construct(TwoFactorService $twoFactorService)
    {
        $this->twoFactorService = $twoFactorService;
    }

    public function enableTotp(Request $request)
    {
        $data = $this->twoFactorService->prepareTotpSetup(Auth::user());

        return successResponse(
            message: 'Scan this QR code with Google Authenticator',
            data: $data
        );
    }

    public function confirmTotp(Request $request)
    {
        $request->validate([
            'secret' => 'required|string',
            'code' => 'required|string|size:6'
        ]);

        $success = $this->twoFactorService->confirmTotp(
            Auth::user(),
            $request->secret,
            $request->code
        );

        if ($success) {
            return successResponse(
                message: 'TOTP 2FA has been enabled successfully.'
            );
        }

        return errorResponse('Invalid code. Please try again.', 422);
    }

    public function confirmEmail(Request $request)
    {
        $request->validate([
            'code' => 'required|string|size:6'
        ]);
        $success = $this->twoFactorService->confirmEmail(Auth::user(), $request->code);
        if ($success) {
            return successResponse(message: 'Email 2FA has been enabled successfully.');
        }
        return errorResponse('Invalid code. Please try again.', 422);
    }

    public function enableEmail(Request $request)
    {
        // $this->twoFactorService->enableEmail(Auth::user());
        $this->twoFactorService->sendEmailOtp(Auth::user());
        return successResponse(
            message: 'An OTP has been sent to your email.'
        );
    }

    public function disable(Request $request)
    {
        $request->validate([
            'password' => 'required|string'
        ]);

        $success = $this->twoFactorService->disableTwoFactor(
            Auth::user(),
            $request->password
        );

        if ($success) {
            return successResponse(
                message: 'Two-Factor Authentication has been disabled.'
            );
        }

        return errorResponse(
            message: 'Incorrect password.',
            state: 422
        );
    }
}
