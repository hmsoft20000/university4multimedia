<?php

namespace App\Http\Requests\Ticket;

use App\Enums\UserTypeEnum;
use App\Enums\SupportTicketStatusEnum;
use App\Http\Requests\MyRequest;
use App\Models\Ticket\SupportTicket;
use Illuminate\Validation\Rule;

class UpdateRequest extends MyRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $user = $this->user();
        $ticketId = $this->route()->originalParameter('ticket');
        $ticket = SupportTicket::find($ticketId);

        $rules = [
            'message' => ['sometimes', 'string'],
        ];

        if (!$ticket) {
            return $rules;
        }

        if (in_array($user->type, [UserTypeEnum::client->value, UserTypeEnum::adminClient->value])) {

            // أ) حالة الرد على الحل (قبول/رفض) - متاحة فقط إذا كانت الحالة Resolved
            if ($ticket->status_id === SupportTicketStatusEnum::resolved->value) {

                $rules['action'] = [
                    'required',
                    Rule::in(['close', 'reject']) // العمليات المسموحة
                ];

                // إذا اختار "إغلاق" (قبول الحل) -> التقييم إجباري
                $rules['rating'] = [
                    'required_if:action,close',
                    'integer',
                    'min:1',
                    'max:5'
                ];
                $rules['feedback'] = ['nullable', 'string', 'max:1000'];

                // إذا اختار "رفض" -> سبب الرفض إجباري
                $rules['rejection_reason'] = [
                    'required_if:action,reject',
                    'string',
                    'min:5',
                    'max:1000'
                ];
            }
        }
        // القواعد الخاصة بالموظفين والمدراء (Agents & Admins)
        if ($user->type === UserTypeEnum::admin->value || $user->type === UserTypeEnum::agent->value) {
            $rules['status_id'] = ['sometimes', 'string', 'exists:support_ticket_statuses,id'];
            $rules['priority_id'] = ['sometimes', 'string', 'exists:support_priorities,key'];
            $rules['scheduled_at'] = ['nullable', 'date'];
            $rules['resolution_notes'] = ['nullable', 'string'];

            // القواعد الحصرية للمدير (Admin) - مثلاً إعادة تعيين البطاقة لموظف آخر
            if ($user->type === UserTypeEnum::admin->value) {
                $rules['assignee_id'] = ['nullable', 'exists:users,id'];
            }

            // الوكيل يمكنه إسناد المهمة لنفسه فقط (أو تركها كما كانت للتحقق لاحقاً)
            if ($user->type === UserTypeEnum::agent->value) {
                $rules['assignee_id'] = ['nullable', 'exists:users,id'];
            }
        }

        // ---------------------------------------------------------
        // 3. قواعد التعديل على الـ Remote ID
        // ---------------------------------------------------------
        // يسمح للمدراء أو لصاحب التذكرة بتعديل المعرف الخارجي
        if (in_array($user->type, [UserTypeEnum::admin->value, UserTypeEnum::adminClient->value]) || $ticket->requester_id == $user->id) {
            $rules['remote_id'] = ['sometimes', 'string'];
        }

        return $rules;
    }
}