<?php

namespace App\Http\Requests\Priority;

trait PriorityValidationRules
{
    protected function getPriorityRules(string $context = 'create'): array
    {
        $rules = [];
        $rules['name'] = [
            'string',
            'max:255',
        ];
        $rules['color'] = [
            'string',
            'max:255',
        ];


        switch ($context) {
            case 'update':
                $rules['name'][] = [
                    'sometimes',
                    'required'
                ];
                $rules['color'][] = [
                    'sometimes',
                    'required'
                ];
                break;
        }

        return $rules;
    }
}
