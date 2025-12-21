<?php

namespace App\Http\Requests\Ticket;

use App\Enums\UserTypeEnum;
use App\Http\Requests\MyRequest;

class StoreRequest extends MyRequest
{
    use TicketValidationRules;

    public function authorize(): bool
    {
        $userType = $this->user()?->type;
        return in_array($userType, [UserTypeEnum::admin->value, UserTypeEnum::adminClient->value, UserTypeEnum::client->value]);
    }

    public function rules(): array
    {
        return $this->getTicketRules('create');
    }
}
