<?php

namespace App\Http\Requests\Priority;

use App\Http\Requests\MyRequest;

class EditRequest extends MyRequest
{
    use PriorityValidationRules;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return $this->getPriorityRules('update');
    }
}
