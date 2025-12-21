<?php

namespace App\Services\Auth;

use Exception;

class TotpService
{
    protected const BASE32_CHARS='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    /**
     * Generate a random Base32 secret key.
     */
    public function generateSecret($length = 16): string
    {
        $secret = '';
        for ($i = 0; $i < $length; $i++) {
            $secret .= self::BASE32_CHARS[random_int(0, 31)];
        }
        return $secret;
    }

    /**
     * Generate the otpauth URL for QR codes.
     */
    public function getQrUrl(string $companyName, string $holderEmail, string $secret): string
    {
        $company = urlencode($companyName);
        $email = urlencode($holderEmail);
        return "otpauth://totp/{$company}:{$email}?secret={$secret}&issuer={$company}&digits=6&period=30";
    }

    /**
     * Verify a given code against the secret.
     * Allows for a 30-second clock drift (±1 period).
     */
    public function verify(string $secret, string $code): bool
    {
        if (strlen($code) !== 6) return false;

        $timestamp = time();
        for ($i = -1; $i <= 1; $i++) {
            $calculated = $this->getCode($secret, $timestamp + ($i * 30));
            if (hash_equals($calculated, $code)) {
                return true;
            }
        }
        return false;
    }

    /**
     * Calculate the code for a specific timestamp.
     */
    private function getCode(string $secret, int $timestamp): string
    {
        $binarySecret = $this->base32Decode($secret);
        $timeSlice = floor($timestamp / 30);

        // Pack time into 8-byte binary string (big-endian)
        $timePacked = pack('N*', 0) . pack('N*', $timeSlice);

        // HMAC-SHA1
        $hash = hash_hmac('sha1', $timePacked, $binarySecret, true);

        // Dynamic truncation
        $offset = ord(substr($hash, -1)) & 0x0F;
        $hashPart = substr($hash, $offset, 4);

        $value = unpack('N', $hashPart)[1];
        $value = $value & 0x7FFFFFFF;

        $modulo = $value % 1000000;
        return str_pad((string)$modulo, 6, '0', STR_PAD_LEFT);
    }

    /**
     * Helper: Decode Base32 string to binary.
     */
    private function base32Decode(string $base32): string
    {
        $base32charsFlipped = array_flip(str_split(self::BASE32_CHARS));

        $paddingCharCount = substr_count($base32, '=');
        $allowedValues = array(6, 4, 3, 1, 0);
        if (!in_array($paddingCharCount, $allowedValues)) return false;

        for ($i = 0; $i < 4; $i++) {
            if (
                $paddingCharCount == $allowedValues[$i] &&
                substr($base32, -$allowedValues[$i]) != str_repeat('=', $allowedValues[$i])
            ) return false;
        }

        $base32 = str_replace('=', '', $base32);
        $base32 = str_split($base32);
        $binaryString = '';

        foreach ($base32 as $char) {
            if (!isset($base32charsFlipped[$char])) return false;
            $binaryString .= str_pad(base_convert($base32charsFlipped[$char], 10, 2), 5, '0', STR_PAD_LEFT);
        }

        $finalBinaryString = '';
        $binaryArray = str_split($binaryString, 8);
        foreach ($binaryArray as $bin) {
            if (strlen($bin) < 8) break;
            $finalBinaryString .= chr(bindec($bin));
        }

        return $finalBinaryString;
    }
}
