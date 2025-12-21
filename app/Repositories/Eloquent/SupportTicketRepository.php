<?php

namespace App\Repositories\Eloquent;

use App\Enums\SupportTicketStatusEnum;
use App\Enums\UserTypeEnum;
use App\Models\Ticket\SupportTicket;
use App\Models\Ticket\SupportTicketHistory;
use App\Models\User;
use App\Repositories\Contracts\SupportTicketRepositoryInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Arr;
use App\Services\TelegramService;
use Illuminate\Support\Str;
use Exception;

class SupportTicketRepository implements SupportTicketRepositoryInterface
{
    public function __construct(
        private readonly SupportTicket $model,
        private readonly TelegramService $telegramService
    ) {}

    public function store(array $data, User $user): Model
    {
        return DB::transaction(function () use ($data, $user) {

            $createData = Arr::except($data, []);
            $createData['request_user_id'] = $user->id;
            $createData['company_id'] = $user->company_id;

            // الحالة الافتراضية
            if (!isset($createData['status_id'])) {
                $createData['status_id'] = SupportTicketStatusEnum::new->value;
            }

            $model = $this->model->create($createData);
            $model->load('requester', 'company');

            $this->addHistoryRecord($model, 'ticket', null, 'created', null);
            $this->notifyUser($model->requester, "🎫 <b>تم استلام تذكرتك بنجاح</b>\nرقم التذكرة: <code>{$model->code}</code>\nسنقوم بمراجعتها والرد عليك قريباً.");

            $adminMessage = "🔔 <b>تذكرة جديدة #{$model->code}</b>\n" .
                "👤 العميل: {$user->first_name} {$user->last_name}\n" .
                "🏢 الشركة: " . ($model->company->name ?? 'غير محدد') . "\n" .
                "📝 النص: " . Str::limit($model->message, 50);

            $this->notifyAdmins($adminMessage);

            return $this->show($model);
        });
    }

    public function show(SupportTicket $model): Model
    {
        return $model->load([
            'company',
            'requester',
            'parentTicket',
            'history.user',
            'status.translations',
            'priority',
            'assignee' => function ($query) {
                $query->withoutGlobalScopes(['company_id']);
            }
        ]);
    }

    public function update(SupportTicket $ticket, array $data, User $user): Model
    {
        return DB::transaction(function () use ($ticket, $data, $user) {

            $oldTicket = $ticket->replicate();
            $updatePayload = [];

            // ---------------------------------------------------------
            // 1. منطق العميل (Client Logic)
            // ---------------------------------------------------------
            if (in_array($user->type, [UserTypeEnum::client->value, UserTypeEnum::adminClient->value])) {

                if ($ticket->request_user_id !== $user->id) {
                    abort(403);
                }

                // أ) القبول/الرفض
                if (isset($data['action'])) {

                    if ($ticket->status_id !== SupportTicketStatusEnum::resolved->value) {
                        throw new Exception("Actions are only available for resolved tickets.");
                    }

                    // 1. قبول الحل (Close)
                    if ($data['action'] === 'close') {
                        $updatePayload['status_id'] = SupportTicketStatusEnum::closed->value;

                        // هنا التعديل: نحدث وقت الإغلاق فقط، ونحافظ على وقت انتهاء الجلسة كما هو
                        $updatePayload['closed_at'] = now();

                        if (isset($data['rating'])) $updatePayload['rating'] = $data['rating'];
                        if (isset($data['feedback'])) $updatePayload['feedback'] = $data['feedback'];
                    }
                    // 2. رفض الحل (Reject)
                    elseif ($data['action'] === 'reject') {
                        $updatePayload['status_id'] = SupportTicketStatusEnum::inProgress->value;
                        $ticket->increment('rejection_count');

                        // عند الرفض، نصفر وقت انتهاء الجلسة لأن العمل عاد من جديد
                        $updatePayload['finished_at'] = null;

                        if (!empty($data['rejection_reason'])) {
                            $this->addHistoryRecord($ticket, 'rejection_reason', null, $data['rejection_reason'], $user);
                        }
                    }
                }
                // ب) التعديل العادي
                elseif ($ticket->status_id === SupportTicketStatusEnum::new->value) {
                    $updatePayload = Arr::only($data, ['message', 'remote_id']);
                }
            }

            // ---------------------------------------------------------
            // 2. منطق الموظف والمدير (Agent & Admin Logic)
            // ---------------------------------------------------------
            else {
                $allowedFields = ['status_id', 'priority_id', 'scheduled_at', 'resolution_notes', 'assignee_id', 'remote_id'];
                $filtered = Arr::only($data, $allowedFields);

                if ($user->type === UserTypeEnum::agent->value) {
                    if (isset($filtered['assignee_id']) && $filtered['assignee_id'] != $user->id) {
                        unset($filtered['assignee_id']);
                    }
                }

                $updatePayload = array_merge($updatePayload, $filtered);

                if (isset($updatePayload['status_id'])) {
                    $newStatus = $updatePayload['status_id'];

                    // بدء المهمة
                    if ($newStatus === SupportTicketStatusEnum::inProgress->value && $ticket->status_id !== SupportTicketStatusEnum::inProgress->value) {
                        $updatePayload['started_at'] = now();
                        // تأكد من تصفير وقت النهاية إذا عادت الحالة للعمل
                        $updatePayload['finished_at'] = null;
                        $updatePayload['closed_at'] = null;
                    }

                    // الحل (Resolved) - هنا نسجل وقت انتهاء عمل الموظف
                    if ($newStatus === SupportTicketStatusEnum::resolved->value && $ticket->status_id !== SupportTicketStatusEnum::resolved->value) {
                        $updatePayload['finished_at'] = now();
                    }
                }
            }

            // ---------------------------------------------------------
            // 3. التنفيذ
            // ---------------------------------------------------------
            if (!empty($updatePayload)) {
                $ticket->update($updatePayload);
                $this->detectAndLogChanges($oldTicket, $ticket, $user);
            }

            return $this->show($ticket);
        });
    }


    private function filterDataByRole(array $data, User $user): array
    {
        // العميل
        if ($user->type === UserTypeEnum::client->value) {
            return Arr::only($data, ['message']);
        }

        // الوكيل (Agent)
        if ($user->type === UserTypeEnum::agent->value) {
            $allowed = ['status_id', 'priority_id', 'scheduled_at', 'resolution_notes', 'assignee_id'];

            // منع الوكيل من إسناد المهمة لغيره
            if (isset($data['assignee_id']) && $data['assignee_id'] != $user->id) {
                unset($data['assignee_id']);
            }

            return Arr::only($data, $allowed);
        }

        // الأدمن
        return $data;
    }

    private function detectAndLogChangesOld(SupportTicket $old, SupportTicket $new, User $user): void
    {
        // 1. تغير الحالة
        if ($old->status_id !== $new->status_id) {
            $this->addHistoryRecord($new, 'status_id', $old->status_id, $new->status_id, $user);

            // في حالة الرفض من العميل
            if ($old->status_id === SupportTicketStatusEnum::resolved->value && $new->status_id === SupportTicketStatusEnum::inProgress->value) {
                info("LOG: Ticket #{$new->code} was REJECTED by client.");
            }
        }

        // 2. تغير الموعد المجدول
        if ($old->scheduled_at != $new->scheduled_at) {
            $this->addHistoryRecord($new, 'scheduled_at', $old->scheduled_at, $new->scheduled_at, $user);
            info("LOG: Ticket #{$new->code} rescheduled to: {$new->scheduled_at}");
        }

        // 3. تغير المسؤول
        if ($old->assignee_id != $new->assignee_id) {
            $this->addHistoryRecord($new, 'assignee_id', $old->assignee_id, $new->assignee_id, $user);
            info("LOG: Ticket #{$new->code} assigned to user ID: {$new->assignee_id}");
        }

        // 4. إضافة ملاحظات الحل
        if ($old->resolution_notes != $new->resolution_notes && !empty($new->resolution_notes)) {
            $this->addHistoryRecord($new, 'resolution_notes', null, 'added', $user);
            info("LOG: Resolution notes added to Ticket #{$new->code}");
        }

        // 5. إضافة التقييم (عند الإغلاق)
        if ($old->rating != $new->rating && !empty($new->rating)) {
            $this->addHistoryRecord($new, 'rating', null, $new->rating, $user);
        }
    }

    private function detectAndLogChanges(SupportTicket $old, SupportTicket $new, User $user): void
    {
        $new->load('requester', 'company', 'assignee');
        $ticketCode = $new->code;

        // change the ticket status.
        if ($old->status_id !== $new->status_id) {
            // chnage  ticket status.
            $this->addHistoryRecord($new, 'status_id', $old->status_id, $new->status_id, $user);


            // resolved ticket. send to the requester.
            if ($new->status_id === SupportTicketStatusEnum::resolved->value) {
                $this->notifyUser($new->requester, "✅ <b>تم حل التذكرة #{$ticketCode}</b>\nيرجى مراجعة الحل وتأكيد الإغلاق أو الرفض.");
            }

            // rejected ticket. send to the assigneed agent.
            if ($old->status_id === SupportTicketStatusEnum::resolved->value && $new->status_id === SupportTicketStatusEnum::inProgress->value) {
                $message = "⚠️ <b>قام العميل برفض الحل للتذكرة #{$ticketCode}</b>\nالسبب: راجع سجل التذكرة.";
                if ($new->assignee) {
                    $this->notifyUser($new->assignee, $message);
                }

                $adminMessage = "🔔 <b>تذكرة رفضت الحل #{$ticketCode}</b>\n" .
                    "👤 العميل: {$user->first_name} {$user->last_name}\n" .
                    "🏢 الشركة: " . ($new->company->name ?? 'غير محدد') . "\n" .
                    "📝 النص: " . Str::limit($new->message, 50);
                $this->notifyAdmins($adminMessage);
            }

            // start ticket. send to the requester
            if ($new->status_id === SupportTicketStatusEnum::inProgress->value && $old->status_id === SupportTicketStatusEnum::new->value) {
                $this->notifyUser($new->requester, "👨‍💻 <b>بدأ العمل على تذكرتك #{$ticketCode}</b>\nسيتم التواصل معك قريباً.");
            }
        }

        // assigned. send to the new assignee.
        if ($old->assignee_id != $new->assignee_id) {
            $this->addHistoryRecord($new, 'assignee_id', $old->assignee_id, $new->assignee_id, $user);

            if ($new->assignee) {
                $assignerName = $user->first_name;
                $this->notifyUser($new->assignee, "🔔 <b>تم إسناد مهمة جديدة إليك</b>\nالتذكرة: #{$ticketCode}\nبواسطة: {$assignerName}");
            }
        }

        // change the  scheduled date. send to the requester and the assignee.
        if ($old->scheduled_at != $new->scheduled_at && !empty($new->scheduled_at)) {
            $this->addHistoryRecord($new, 'scheduled_at', $old->scheduled_at, $new->scheduled_at, $user);

            $date = \Carbon\Carbon::parse($new->scheduled_at)->format('Y-m-d H:i');
            $this->notifyUser($new->requester, "📅 <b>تم جدولة موعد للتذكرة #{$ticketCode}</b>\nالموعد: {$date}");
            // if ($new->assignee && $new->assignee_id !== $user->id) {
            if ($new->assignee) {
                $this->notifyUser($new->assignee, "📅 <b>تذكير بجدولة التذكرة #{$ticketCode}</b>\nالموعد: {$date}");
            }
        }

        // add resolution notes.
        if ($old->resolution_notes != $new->resolution_notes && !empty($new->resolution_notes)) {
            $this->addHistoryRecord($new, 'resolution_notes', null, 'added', $user);
        }

        // rating. send to the assignee.
        if ($old->rating != $new->rating && !empty($new->rating)) {
            $this->addHistoryRecord($new, 'rating', null, $new->rating, $user);
            $stars = str_repeat('⭐', ceil($new->rating / 20));
            $ratingMsg = "🌟 <b>تقييم جديد للتذكرة #{$ticketCode}</b>\nالتقييم: {$stars}";
            if ($new->assignee) {
                $this->notifyUser($new->assignee, $ratingMsg);
            }

            $adminMessage = "🔔 <b>تقييم جديد للتذكرة #{$ticketCode}</b>\n" .
                "👤 العميل: {$user->first_name} {$user->last_name}\n" .
                "🏢 الشركة: " . ($new->company->name ?? 'غير محدد') . "\n" .
                "📝 النص: " . Str::limit($new->message, 50) . "\n" .
                "👨‍💻 الموظف: " . ($new->assignee->first_name . ' ' . $new->assignee->last_name) . "\n" .
                "🌟 التقييم: {$stars}";
            $this->notifyAdmins($adminMessage);
        }
    }

    public function destroy(Model $model): bool
    {
        return $model->delete();
    }

    public function delete(Model $model): bool
    {
        return $model->delete();
    }

    // --- Specific Workflow Methods ---

    public function startSession(SupportTicket $ticket, User $user): Model
    {
        return $this->update($ticket, ['status_id' => SupportTicketStatusEnum::inProgress->value], $user);
    }

    public function addResolutionNotes(SupportTicket $ticket, array $data, User $user): Model
    {
        $data['status_id'] = SupportTicketStatusEnum::resolved->value;
        return $this->update($ticket, $data, $user);
    }

    private function notifyUser(?User $user, string $message): void
    {
        info("notifyUser: " . $message);
        info("notifyUser: " . $user->telegram_chat_id);
        if (!$user || !$user->telegram_chat_id) {
            return;
        }

        try {
            // استخدام الـ Service التي تم حقنها
            info("sendMessage: " . $message);
            $this->telegramService->sendMessage($user->telegram_chat_id, $message);

        } catch (Exception $e) {
            // نسجل الخطأ في اللوج فقط لكي لا نوقف عملية الحفظ الأساسية
            info("Failed to send Telegram notification to User {$user->id}: " . $e->getMessage());
        }
    }

    private function notifyAdmins(string $message): void
    {
        try {
            // جلب المستخدمين بصلاحية Admin والذين لديهم حساب تيليجرام مربوط
            $admins = User::where('type', UserTypeEnum::admin->value)
                ->whereNotNull('telegram_chat_id')
                ->get();

            foreach ($admins as $admin) {
                $this->notifyUser($admin, $message);
            }
        } catch (Exception $e) {
            info("Failed to notify admins: " . $e->getMessage());
        }
    }

    /** Helper to create history records consistently */
    private function addHistoryRecord(Model $ticket, string $column, mixed $old, mixed $new, ?User $user): void
    {
        SupportTicketHistory::create([
            'ticket_id' => $ticket->id,
            'user_id' => $user ? $user->id : null,
            'column_name' => $column,
            'old_value' => $old,
            'new_value' => $new,
        ]);
    }
}
