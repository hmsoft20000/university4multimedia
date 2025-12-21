<?php

namespace App\Http\Requests\Ticket;

use App\Enums\UserTypeEnum;
use App\Http\Requests\MyRequest;
use App\Models\Ticket\SupportTicket;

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

        // القواعد الخاصة بالموظفين والمدراء (Agents & Admins)
        if ($user->type === UserTypeEnum::admin->value || $user->type === UserTypeEnum::agent->value) {
            $rules['status_id'] = ['sometimes', 'string', 'exists:support_ticket_statuses,id'];
            $rules['priority_id'] = ['sometimes', 'string', 'exists:support_priorities,key'];
            $rules['scheduled_at'] = ['nullable', 'date'];
            $rules['resolution_notes'] = ['nullable', 'string'];
        }

        // القواعد الحصرية للمدير (Admin) - مثلاً إعادة تعيين البطاقة لموظف آخر
        if ($user->type === UserTypeEnum::admin->value) {
            $rules['assignee_id'] = ['nullable', 'exists:users,id'];
        }

        if (in_array($user->type, [UserTypeEnum::admin->value, UserTypeEnum::adminClient->value]) || $ticket->requester_id == $user->id) {
            $rules['remote_id'] = ['sometimes', 'string'];
        }

        // يمكن للـ Agent سحب البطاقة لنفسه فقط (Assign to me)
        // سيتم معالجة منطق "سحب البطاقة" في الـ Repository، هنا نسمح بتمرير الـ ID
        if ($user->type === UserTypeEnum::agent->value) {
            $rules['assignee_id'] = ['nullable', 'exists:users,id'];
        }

        return $rules;
    }
}
