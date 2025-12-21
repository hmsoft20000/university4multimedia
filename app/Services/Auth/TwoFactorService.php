<?php

namespace App\Services\Auth;

use App\Mail\TwoFactorCodeMail;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Carbon\Carbon;

class TwoFactorService
{
    protected $totpService;

    public function __construct(TotpService $totpService)
    {
        $this->totpService = $totpService;
    }

    /**
     * Handle logic when user tries to login with 2FA enabled.
     */
    public function handleLoginAttempt(User $user)
    {
        if ($user->two_fa_type === 'email') {
            $this->sendEmailOtp($user);
        }

        return [
            'requires_2fa' => true,
            'type' => $user->two_fa_type,
            'message' => $user->two_fa_type === 'email'
                ? 'An OTP has been sent to your email.'
                : 'Please enter code from Google Authenticator.'
        ];
    }

    /**
     * Verify the code provided during login.
     */
    public function verifyLoginCode(User $user, string $code): bool
    {
        if ($user->two_fa_type === 'totp') {
            return $this->totpService->verify($user->two_fa_secret, $code);
        }

        if ($user->two_fa_type === 'email') {
            if (!$user->two_fa_email_code || Carbon::now()->gt($user->two_fa_email_expires_at)) {
                return false;
            }
            // Verify hashed code
            if (Hash::check($code, $user->two_fa_email_code)) {
                // Clear code after success
                $user->update([
                    'two_fa_email_code' => null,
                    'two_fa_email_expires_at' => null
                ]);
                return true;
            }
        }

        return false;
    }
    public function confirmEmail(User $user, string $code): bool
    {
        if (!$user->two_fa_email_code || Carbon::now()->gt($user->two_fa_email_expires_at)) {
            return false;
        }
        $isValid = Hash::check($code, $user->two_fa_email_code);
        if (!$isValid) {
            return false;
        }
        $user->update([
            'two_fa_type' => 'email',
            'two_fa_enabled' => true,
            'two_fa_secret' => null,
            'two_fa_email_code' => null,
            'two_fa_email_expires_at' => null
        ]);
        return true;
    }

    // --- Setup Methods ---

    public function prepareTotpSetup(User $user)
    {
        $secret = $this->totpService->generateSecret();
        $appName = config('app.name');
        $qrUrl = $this->totpService->getQrUrl($appName, $user->email, $secret);

        // For Base64 QR: usually requires a library like 'simplesoftwareio/simple-qrcode'.
        // Here we return the Data, frontend should render it using qrcode.js or similar.
        // Or we can use a public API for the image source (QuickChart) for this example.
        $qrImage = 'https://quickchart.io/qr?text=' . urlencode($qrUrl);

        return [
            'secret' => $secret,
            'qr_code_url' => $qrUrl,
            'qr_image' => $qrImage // Frontend can display this directly
        ];
    }

    public function confirmTotp(User $user, string $secret, string $code): bool
    {
        if ($this->totpService->verify($secret, $code)) {
            $user->update([
                'two_fa_enabled' => true,
                'two_fa_type' => 'totp',
                'two_fa_secret' => $secret
            ]);
            return true;
        }
        return false;
    }

    public function enableEmail(User $user): bool
    {
        $user->update([
            'two_fa_enabled' => true,
            'two_fa_type' => 'email',
            'two_fa_secret' => null // Clear TOTP secret if switching
        ]);
        return true;
    }

    public function disableTwoFactor(User $user, string $password): bool
    {
        if (!Hash::check($password, $user->password)) {
            return false;
        }

        $user->update([
            'two_fa_enabled' => false,
            'two_fa_type' => null,
            'two_fa_secret' => null,
            'two_fa_email_code' => null,
            'two_fa_email_expires_at' => null
        ]);

        return true;
    }

    // --- Helpers ---

    public function sendEmailOtp(User $user)
    {
        $code = (string) random_int(100000, 999999);

        $user->update([
            'two_fa_email_code' => Hash::make($code),
            'two_fa_email_expires_at' => Carbon::now()->addMinutes(5)
        ]);

        Mail::to($user->email)->send(new TwoFactorCodeMail($code));
    }
}
