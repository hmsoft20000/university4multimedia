<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\BusinessSetting;
use App\Services\TelegramService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class TelegramController extends Controller
{
    protected $telegramService;

    public function __construct(TelegramService $telegramService)
    {
        $this->telegramService = $telegramService;
    }

    public function getTelegramSettings()
    {
        $settings = getWebConfig('telegram');

        $data = [
            'token' => '',
            'username' => '',
            'webhook_url' => url('/api/webhooks/telegram') // الرابط الافتراضي للنظام
        ];

        if ($settings && $settings) {
            $data['token'] = $settings['boot']['token'] ?? '';
            $data['username'] = $settings['boot']['username'] ?? '';
            // نفضل استخدام الرابط المخزن، أو الافتراضي إذا لم يوجد
            $data['webhook_url'] = $settings['boot']['webhook_url'] ?? $data['webhook_url'];
        }

        return successResponse('', $data);
    }


    public function updateTelegramSettings(Request $request, TelegramService $telegramService)
    {
        $request->validate([
            'token' => 'required|string',
            'username' => 'required|string',
            'webhook_url' => 'required|url',
        ]);

        // 1. التأكد من صحة التوكن قبل الحفظ (اختياري لكن مفضل)
        $botInfo = $telegramService->getMe($request->token);
        if (!isset($botInfo['ok']) || !$botInfo['ok']) {
            return errorResponse('التوكن غير صحيح، يرجى التأكد من تيليجرام', 422);
        }

        // 2. تجهيز البيانات للحفظ
        $value = [
            'boot' => [
                'token' => $request->token,
                'username' => $request->username,
                'webhook_url' => $request->webhook_url
            ]
        ];

        // 3. الحفظ في قاعدة البيانات (Create or Update)
        BusinessSetting::updateOrCreate(
            ['type' => 'telegram'],
            ['value' => json_encode($value)]
        );

        // 4. خطوة مهمة جداً: تحديث الـ Webhook عند تيليجرام
        // لكي يبدأ البوت بإرسال الرسائل لهذا السيرفر الجديد/المحدث
        $telegramService->setWebhook($request->token, $request->webhook_url);

        return successResponse('تم حفظ إعدادات البوت وتفعيل الـ Webhook بنجاح');
    }

    /**
     * API: يجلب رابط الربط للمستخدم الحالي (يطلبه الـ React)
     * GET /api/auth/telegram/link
     */
    public function getLink(Request $request)
    {
        $user = $request->user();

        // إذا كان مربوطاً بالفعل
        if ($user->telegram_chat_id) {
            return successResponse('الحساب مربوط بالفعل', [
                'linked' => true,
            ]);
        }

        $link = $this->telegramService->generateLinkingLink($user);

        return successResponse('', [
            'linked' => false,
            'link' => $link
        ]);
    }

    /**
     * Webhook: يستقبل التحديثات من تيليجرام
     * POST /api/webhooks/telegram
     */
    public function handleWebhook(Request $request)
    {
        try {

            Log::info('Telegram Webhook Hit!');
            Log::info('Payload:', $request->all());

            $update = $request->all();
            $this->telegramService->handleWebhook($update);
            return response('ok', 200);
        } catch (\Exception $e) {
            Log::error('Telegram Webhook Error: ' . $e->getMessage());
            return response('error', 200);
            // return errorResponse('error');
            // return response('error', 200); // نرجع 200 دائماً لتيليجرام حتى لا يعيد الإرسال
        }
    }

    public function unlink(Request $request)
    {
        $user = $request->user();

        // التحقق مما إذا كان الحساب مربوطاً أصلاً
        if (! $user->telegram_chat_id) {
            return successResponse('الحساب غير مربوط مسبقاً.');
        }

        // 1. (اختياري) إرسال رسالة تنبيه قبل قطع الاتصال
        try {
            $this->telegramService->sendMessage(
                $user->telegram_chat_id,
                "🚫 تم إلغاء ربط حسابك بالموقع بنجاح. لن تستلم إشعارات بعد الآن."
            );
        } catch (\Exception $e) {
            // نتجاهل الخطأ هنا، لأن الهدف الأساسي هو الحذف من قاعدتنا
            // قد يكون المستخدم قام بحظر البوت أصلاً
        }

        // 2. حذف المعرف من قاعدة البيانات
        $user->update([
            'telegram_chat_id' => null
        ]);

        return successResponse('تم إلغاء الربط بنجاح.');
    }
}
