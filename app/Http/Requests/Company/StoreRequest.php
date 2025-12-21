<?php

namespace App\Http\Requests\Company;

use App\Http\Requests\MyRequest;

class StoreRequest extends MyRequest
{
    use CompanyValidationRules;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return $this->getCompanyRules('create');
    }
}
