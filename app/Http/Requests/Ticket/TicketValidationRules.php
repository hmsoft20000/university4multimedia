<?php

namespace App\Http\Requests\Ticket;

use App\Enums\UserTypeEnum;

trait TicketValidationRules
{
    protected function getTicketRules(string $context = 'create'): array
    {

        $user = $this->user();
        $rules = [];

        switch ($context) {
            case 'create':
                $rules['remote_id'] = ['required', 'string', 'max:50'];
                $rules['message'] = ['required', 'string'];
                // $rules['scheduled_at'] = ['nullable', 'date'];
                $rules['request_date'] = ['nullable', 'date'];

                if ($user->type == UserTypeEnum::admin->value) {
                    $rules['assignee_id'] = ['nullable', 'exists:users,id'];
                }
                break;

            case 'resolution':
                $rules['resolution_notes'] = ['required', 'string', 'min:10'];
                break;

            case 'reopen':
                $rules['remote_id'] = ['required', 'string', 'max:50'];
                $rules['message'] = ['required', 'string'];
                break;
        }

        return $rules;
    }
}
