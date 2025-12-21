<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TelegramService
{
    protected $botToken;
    protected $botUsername;


    public function __construct()
    {
        // 1. محاولة جلب الإعدادات من قاعدة البيانات
        $settings = getWebConfig('telegram');

        if ($settings && $settings) {
            // الوصول للبيانات حسب الهيكلية التي طلبتها: ['boot']['token']
            $this->botToken = $settings['boot']['token'] ?? null;
            $this->botUsername = $settings['boot']['username'] ?? null;
        }

        // 2. إذا لم توجد في القاعدة، نستخدم ملف .env كاحتياط (Fallback)
        if (empty($this->botToken)) {
            $this->botToken = env('TELEGRAM_BOT_TOKEN');
            $this->botUsername = env('TELEGRAM_BOT_USERNAME');
        }
    }

    public function getMe($token)
    {
        return Http::get("https://api.telegram.org/bot{$token}/getMe")->json();
    }

    public function setWebhook($token, $url)
    {
        return Http::get("https://api.telegram.org/bot{$token}/setWebhook?url={$url}")->json();
    }

    /**
     * 1. توليد رابط الربط للمستخدم
     */
    public function generateLinkingLink(User $user)
    {
        // نولد كود عشوائي قوي
        $token = Str::random(32);

        // نحفظه في قاعدة البيانات للمستخدم
        $user->update(['telegram_temp_token' => $token]);

        // نرجع الرابط العميق (Deep Link)
        // الصيغة: https://t.me/BOT_USERNAME?start=TOKEN
        return "https://t.me/{$this->botUsername}?start={$token}";
    }

    /**
     * 2. معالجة رسالة الـ Webhook القادمة من تيليجرام
     */
    public function handleWebhook(array $update)
    {
        // نتأكد أن الرسالة تحتوي على نص
        if (!isset($update['message']['text'])) {
            return;
        }

        // $chatId = $update['message']['chat']['id'];
        $chatId = (string) $update['message']['chat']['id'];
        // info("message: " ,$update);
        $text = $update['message']['text']; // المتوقع: "/start TOKEN"

        // التحقق هل هي رسالة Start مع توكن
        if (Str::startsWith($text, '/start ')) {
            $token = trim(Str::after($text, '/start '));

            if (!empty($token)) {
                $this->linkUser($token, $chatId);
            }
        }
    }

    /**
     * 3. ربط المستخدم بالـ Chat ID
     */
    protected function linkUser($token, $chatId)
    {
        // نبحث عن المستخدم صاحب هذا التوكن
        $user = User::where('telegram_temp_token', $token)->first();

        if ($user) {

            $updateData = [
                'telegram_chat_id' => $chatId,
                'telegram_temp_token' => null
            ];
            // نحرق التوكن لكي لا يستخدم مرة أخرى
            // info($updateData);
            DB::update(
                'UPDATE users 
                 SET telegram_chat_id = ?, telegram_temp_token = NULL 
                 WHERE id = ?',
                [(string) $chatId, $user->id]
            );
            // DB::execute("UPDATE users SET telegram_chat_id = $chatId, telegram_temp_token = null WHERE id = $user->id");
            // User::where('id', $user->id)->update($updateData);[]
            // تم العثور عليه! نقوم بالحفظ
            // $user->update([
            //     'telegram_chat_id' => $chatId,
            //     'telegram_temp_token' => null
            // ]);

            // نرسل رسالة نجاح للمستخدم عبر تيليجرام
            $this->sendMessage($chatId, "✅ أهلاً {$user->first_name}! تم ربط حسابك بنجاح. ستصلك إشعارات التذاكر هنا.");

            Log::info("User {$user->id} linked to Telegram Chat ID {$chatId}");
        } else {
            // التوكن غير صالح أو منتهي
            $this->sendMessage($chatId, "⚠️ عذراً، رابط الربط غير صالح أو منتهي الصلاحية. يرجى المحاولة من الموقع مرة أخرى.");
        }
    }


    public function sendMessage($chatId, $message)
    {
        if (!$this->botToken) {
            Log::error('Telegram Token is missing');
            return;
        }

        Http::post("https://api.telegram.org/bot{$this->botToken}/sendMessage", [
            'chat_id' => $chatId,
            'text' => $message,
            'parse_mode' => 'HTML'
        ]);
    }
}
