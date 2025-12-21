<?php

namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use App\Mail\ResetCodeMail;
use App\Models\User;
use Carbon\Carbon;
use Exception;

class PasswordResetService
{
    protected int $otpLength;
    protected int $otpExpiryMinutes;
    protected int $maxOtpRequests;
    protected int $maxWrongOtpAttempts;

    public function __construct()
    {
        $this->otpLength = config('passwordreset.otp_length', 6);
        $this->otpExpiryMinutes = config('passwordreset.otp_expiry_minutes', 15);
        $this->maxOtpRequests = config('passwordreset.max_otp_requests', 3);
        $this->maxWrongOtpAttempts = config('passwordreset.max_wrong_otp_attempts', 5);
    }

    /**
     * Send Otp to the given email with rate limiting.
     *
     * @param string $loginIdentifier
     * @param string $ip
     * @return void
     * @throws Exception
     */
    public function sendOtp(string $loginIdentifier, string $ip): void
    {
        $loginIdentifierKey = $this->emailCacheKey($loginIdentifier);
        $ipKey = $this->IPCacheKey($ip);

        // Check rate limit for email
        if (Cache::get($loginIdentifierKey, 0) >= $this->maxOtpRequests) {
            throw new Exception(__('messages.auth.too_many_otp_requests_email'));
        }

        // Check rate limit for IP
        if (Cache::get($ipKey, 0) >= $this->maxOtpRequests) {
            throw new Exception(__('messages.auth.too_many_otp_requests_ip'));
        }

        // Generate Otp
        $otp = $this->generateOtp();

        // Hash Otp
        $hashedOtp = Hash::make($otp);

        // Store hashed Otp in DB with created_at
        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $loginIdentifier],
            ['token' => $hashedOtp, 'created_at' => now()]
        );


        if (filter_var($loginIdentifier, FILTER_VALIDATE_EMAIL)) {
            Mail::raw('Your password reset code is: ' . $otp, function ($message) use ($loginIdentifier) {
                $message->to($loginIdentifier)->subject('Password Reset Code');
            });
        }

        // Send Otp email
        // Mail::to($loginIdentifier)->send(new ResetCodeMail($otp));


        // Increment rate limit counters with expiration
        Cache::put($loginIdentifierKey, Cache::get($loginIdentifierKey, 0) + 1, now()->addMinutes(15));
        Cache::put($ipKey, Cache::get($ipKey, 0) + 1, now()->addMinutes(15));

        // Reset wrong attempts counter on new Otp send
        $this->resetWrongAttempts($loginIdentifier);
        $this->resetEmail($loginIdentifier);
        $this->resetIP($loginIdentifier);
    }

    /**
     * Validate the Otp for the given email.
     *
     * @param string $loginIdentifier
     * @param string $otp
     * @return bool
     * @throws Exception
     */
    public function validateOtp(string $loginIdentifier, string $otp): bool
    {
        $record = DB::table('password_reset_tokens')->where('email', $loginIdentifier)->first();

        if (! $record) {
            throw new Exception(__('messages.auth.otp_invalid_or_expired'));
        }

        // Check expiry
        $createdAt = Carbon::parse($record->created_at);
        if ($createdAt->addMinutes($this->otpExpiryMinutes)->isPast()) {
            $this->deleteToken($loginIdentifier);
            throw new Exception(__('messages.auth.otp_invalid_or_expired'));
        }

        // Check wrong attempts
        if ($this->getWrongAttempts($loginIdentifier) >= $this->maxWrongOtpAttempts) {
            $this->deleteToken($loginIdentifier);
            throw new Exception(__('messages.auth.too_many_wrong_otp_attempts'));
        }

        // Check Otp hash
        if (! Hash::check($otp, $record->token)) {
            $this->incrementWrongAttempts($loginIdentifier);
            throw new Exception(__('messages.auth.otp_invalid_or_expired'));
        }

        return true;
    }

    /**
     * Reset the password and delete the token.
     *
     * @param string $loginIdentifier
     * @param string $newPassword
     * @return void
     * @throws Exception
     */
    public function resetPassword(string $loginIdentifier, string $newPassword): void
    {

        $user = User::where(
            filter_var($loginIdentifier, FILTER_VALIDATE_EMAIL) ? 'email' : 'mobile',
            $loginIdentifier
        )->first();

        if (! $user) {
            throw new Exception(__('messages.auth.password_reset_failed'));
        }
        $user->password = Hash::make($newPassword);
        $user->save();
        // $user->update([
        //     'password' => Hash::make($newPassword),
        // ]);

        $this->deleteToken($loginIdentifier);
        $this->resetWrongAttempts($loginIdentifier);
        $this->resetEmail($loginIdentifier);
        $this->resetIP($loginIdentifier);

        // Reset rate limit counters for email and IP
        $loginIdentifierKey = 'password_reset_otp_requests_email_' . sha1($loginIdentifier);
        Cache::forget($loginIdentifierKey);
        // IP key is not available here, so cannot reset it here
    }

    /**
     * Generate a numeric Otp of configured length.
     *
     * @return string
     */
    protected function generateOtp(): string
    {
        $digits = $this->otpLength;
        $min = (int) str_pad('1', $digits, '0', STR_PAD_RIGHT);
        $max = (int) str_pad('', $digits, '9', STR_PAD_RIGHT);
        return (string) random_int($min, $max);
    }

    /**
     * Delete the token for the email.
     *
     * @param string $loginIdentifier
     * @return void
     */
    protected function deleteToken(string $loginIdentifier): void
    {
        DB::table('password_reset_tokens')->where('email', $loginIdentifier)->delete();
    }

    /**
     * Get the number of wrong Otp attempts for the email.
     *
     * @param string $loginIdentifier
     * @return int
     */
    protected function getWrongAttempts(string $loginIdentifier): int
    {
        return Cache::get($this->wrongAttemptsCacheKey($loginIdentifier), 0);
    }

    /**
     * Increment the wrong Otp attempts counter for the email.
     *
     * @param string $loginIdentifier
     * @return void
     */
    protected function incrementWrongAttempts(string $loginIdentifier): void
    {
        $key = $this->wrongAttemptsCacheKey($loginIdentifier);
        $count = Cache::get($key, 0) + 1;
        Cache::put($key, $count, now()->addHour());
    }

    /**
     * Reset the wrong Otp attempts counter for the email.
     *
     * @param string $loginIdentifier
     * @return void
     */
    protected function resetWrongAttempts(string $loginIdentifier): void
    {
        Cache::forget($this->wrongAttemptsCacheKey($loginIdentifier));
    }


    protected function resetEmail(string $loginIdentifier): void
    {
        Cache::forget($this->emailCacheKey($loginIdentifier));
    }

    protected function resetIP(string $loginIdentifier): void
    {
        Cache::forget($this->IPCacheKey($loginIdentifier));
    }

    /**
     * Get the cache key for wrong Otp attempts.
     *
     * @param string $loginIdentifier
     * @return string
     */
    protected function wrongAttemptsCacheKey(string $loginIdentifier): string
    {
        return 'password_reset_wrong_attempts_' . sha1($loginIdentifier);
    }

    protected function emailCacheKey(string $loginIdentifier): string
    {
        return 'password_reset_otp_requests_email_' . sha1($loginIdentifier);
    }

    protected function IPCacheKey(string $loginIdentifier): string
    {
        return 'password_reset_otp_requests_ip_' . sha1($loginIdentifier);
    }
}
