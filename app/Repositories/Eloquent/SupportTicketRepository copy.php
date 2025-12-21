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

class SupportTicketRepository implements SupportTicketRepositoryInterface
{
    public function __construct(private readonly SupportTicket $model) {}

    public function store(array $data, User $user): Model
    {
        return DB::transaction(function () use ($data, $user) {

            $createData = Arr::except($data, []);
            $createData['request_user_id'] = $user->id;
            $createData['company_id'] = $user->company_id;
            $model = $this->model->create($createData);

            $this->addHistoryRecord($model, 'ticket', null, 'created', null);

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

            // 1. فلترة البيانات (الأمان)
            $allowedData = $this->filterDataByRole($data, $user);

            // 2. معالجة التواريخ تلقائياً حسب الحالة (Business Logic)
            if (isset($allowedData['status_id'])) {
                $newStatus = $allowedData['status_id'];

                // أ) بدء المهمة: تعيين وقت البداية
                if ($newStatus === SupportTicketStatusEnum::inProgress->value && $ticket->status_id !== SupportTicketStatusEnum::inProgress->value) {
                    $allowedData['started_at'] = now();
                }

                // ب) إغلاق أو حل المهمة: تعيين وقت النهاية
                // نفترض أن resolved و closed هما حالات الإنتهاء
                if (in_array($newStatus, [SupportTicketStatusEnum::resolved->value, SupportTicketStatusEnum::closed->value]) && !in_array($ticket->status_id, [SupportTicketStatusEnum::resolved->value, SupportTicketStatusEnum::closed->value])) {
                    $allowedData['finished_at'] = now();
                }
            }

            // الاحتفاظ بالنسخة القديمة للمقارنة في الـ Log
            $oldTicket = $ticket->replicate();

            // 3. التنفيذ
            $ticket->update($allowedData);

            // 4. تسجيل التغييرات (Logs / Notifications)
            $this->detectAndLogChanges($oldTicket, $ticket, $user);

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

    private function detectAndLogChanges(SupportTicket $old, SupportTicket $new, User $user): void
    {
        // 1. تغير الحالة
        if ($old->status_id !== $new->status_id) {
            $this->addHistoryRecord($new, 'status_id', $old->status_id, $new->status_id, $user);
            info("LOG: Ticket #{$new->code} status changed: {$old->status_id} -> {$new->status_id}");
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
        return DB::transaction(function () use ($ticket, $user) {
            $oldStatus = $ticket->status;

            $ticket->update([
                'status' => 'in_progress',
                'started_at' => now(),
            ]);

            if ($oldStatus !== 'in_progress') {
                $this->addHistoryRecord($ticket, 'status', $oldStatus, 'in_progress', $user);
            }

            return $this->show($ticket);
        });
    }

    public function addResolutionNotes(SupportTicket $ticket, array $data, User $user): Model
    {
        return DB::transaction(function () use ($ticket, $data, $user) {
            $oldStatus = $ticket->status;
            $newStatus = 'resolved';

            $ticket->update([
                'resolution_notes' => $data['resolution_notes'],
                'finished_at' => now(),
                'status' => $newStatus
            ]);

            $this->addHistoryRecord($ticket, 'resolution_notes', null, 'added', $user);
            if ($oldStatus !== $newStatus) {
                $this->addHistoryRecord($ticket, 'status', $oldStatus, $newStatus, $user);
            }

            return $this->show($ticket);
        });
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
