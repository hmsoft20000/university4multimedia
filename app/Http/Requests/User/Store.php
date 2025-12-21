<?php

namespace App\Http\Requests\User;

use App\Enums\UserTypeEnum;
use App\Http\Requests\MyRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class Store extends MyRequest
{
    /**
     * Determine if the user is authorized to make this request.
     *
     * @return bool
     */
    public function authorize()
    {
        return in_array($this->user()?->type, [
            UserTypeEnum::admin->value,
            UserTypeEnum::adminClient->value,
        ]);
    }


    public function messages()
    {
        $list = trans('users.validation.store.messages');
        return is_array($list) ? $list : [];
    }

    public function attributes()
    {
        $list = trans('users.validation.store.attributes');
        return is_array($list) ? $list : [];
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules()
    {

        $user = Auth::user();

        $userType = $user->type;

        $name_validation_rule = 'regex:/^[\p{L}\s\-]+$/u';
        $rules = [
            'first_name' => ['required', 'string', 'max:255', $name_validation_rule],
            'last_name' =>  ['required', 'string', 'max:255', $name_validation_rule],
            'mobile' => [
                'sometimes',
                Rule::unique('users', 'mobile'),
                // 'phone:INTERNATIONAL'
            ],
            'image' => [
                'sometimes',
                'nullable',
                'file'
            ],
            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email'),
            ],
            'password' => [
                'required',
            ],
            'fcm_token' => [],
            'password_confirmation' => ['required', 'same:password'],
            'image' => ['sometimes', 'nullable', 'image', 'file'],
            'delete_image' => [
                'sometimes',
                'nullable',
                Rule::in([true, false, 1, 0, 'true', 'false']),
            ],
        ];

        switch ($userType) {
            case UserTypeEnum::admin->value:
                $rules = [
                    ...$rules,
                    'type' =>  ['required', 'in:agent'],
                    'is_active' => []
                ];
                break;
            case  UserTypeEnum::adminClient->value:
                $rules = [
                    ...$rules,
                    'type' =>  ['required', 'in:client'],
                    'is_active' => []
                ];
                break;

            default:
                # code...
                break;
        }
        return  $rules;
    }
}
