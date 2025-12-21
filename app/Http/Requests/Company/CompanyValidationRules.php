<?php

namespace App\Http\Requests\Company;

use App\Models\Company;

trait CompanyValidationRules
{
    protected function getCompanyRules(string $context = 'create'): array
    {

        $rules = [];
        $rules['notes'] = [
            'nullable',
            'string',
        ];

        // admin rules
        $rules['admin.first_name'] = [
            'string',
            'max:255',
        ];
        $rules['admin.last_name'] = [
            'nullable',
            'string',
            'max:255',
        ];
        $rules['admin.email'] = [
            'email',
            'max:255',
        ];
        $rules['admin.mobile'] = [
            'string',
            'max:50',
        ];
        $rules['admin.password'] = [
            'string',
            'min:8',
        ];
        $rules['admin.password_confirmation'] = [
            'required_with:admin.password',
            'string',
            'min:8',
            'same:admin.password',
        ];


        $rules['expired_at'] = [];

        switch ($context) {
            case 'create':
                $rules['name'] = [
                    'required',
                    'string',
                    'max:255',
                ];
                $rules['admin.first_name'][] = [
                    'required'
                ];
                $rules['admin.last_name'][] = [
                    'required'
                ];
                $rules['admin.email'][] = [
                    'required',
                    'email',
                    'max:255',
                    'unique:users,email',
                ];
                $rules['admin.mobile'][] = [
                    'required',
                    'string',
                    'max:50',
                    'unique:users,mobile',
                ];
                $rules['admin.password'][] = [
                    'required'
                ];
                break;

            case 'update':

                $companyId = $this->route()->originalParameter('company');
                $companyAdminId = Company::find($companyId)?->admin_id;
                $rules['expired_at'][] = [
                    'date_format:Y-m-d',
                    'sometimes',
                    'required'
                ];
                $rules['name'] = [
                    'sometimes',
                    'string',
                    'max:255',
                ];
                $rules['admin.first_name'][] = [
                    'sometimes',
                    'required'
                ];
                $rules['admin.last_name'][] = [
                    'sometimes',
                    'required'
                ];
                $rules['admin.email'][] = [
                    'sometimes',
                    'required',
                    'email',
                    'max:255',
                    'unique:users,email,' . $companyAdminId,
                ];
                $rules['admin.mobile'][] = [
                    'sometimes',
                    'required',
                    'string',
                    'max:50',
                    'unique:users,mobile,' . $companyAdminId,
                ];
                $rules['admin.password'][] = [
                    'sometimes',
                    'required'
                ];
                break;
        }

        return $rules;
    }
}
