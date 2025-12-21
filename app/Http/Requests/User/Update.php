<?php

namespace App\Http\Requests\User;

use App\Enums\UserTypeEnum;
use App\Http\Requests\MyRequest;
use Illuminate\Validation\Rule;

class Update extends MyRequest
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

    public function prepareForValidation()
    {
        $this->merge([
            'id' =>  $this->route()?->originalParameter('user'),
        ]);
        if (isset($this->delete_image)) {
            $this->merge([
                'delete_image' => filter_var($this->delete_image, FILTER_VALIDATE_BOOLEAN),
            ]);
        }
        if (isset($this->is_active) && $this->user() && $this->user()->isAdmin) {
            $this->merge([
                'is_active' => filter_var($this->is_active, FILTER_VALIDATE_BOOLEAN),
            ]);
        } else {
            // remove the is_active from the request
            unset($this->is_active);
        }
    }

    public function messages()
    {
        $list = trans('users.validation.update.messages');
        return is_array($list) ? $list : [];
    }

    public function attributes()
    {
        $list = trans('users.validation.update.attributes');
        return is_array($list) ? $list : [];
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules()
    {
        $name_validation_rule = 'regex:/^[\p{L}\s\-]+$/u';
        $rules = [
            'id' => ['sometimes'],
            'is_active' => ['sometimes'],
            'first_name' => ['sometimes', 'string', 'max:255', $name_validation_rule],
            'last_name' =>  ['sometimes', 'string', 'max:255', $name_validation_rule],
            'mobile' => [
                'sometimes',
                Rule::unique('users', 'mobile')->ignore($this->id, 'id'),
                // 'phone:INTERNATIONAL'
            ],
            'image' => [
                'sometimes',
                'nullable',
                'file'
            ],
            'email' => [
                'sometimes',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($this->id, 'id'),
            ],
            'password' => [],
            'fcm_token' => [],
            'password_confirmation' => ['sometimes', 'same:password'],
            'image' => ['sometimes', 'nullable', 'image', 'file'],
            'delete_image' => [
                'sometimes',
                'nullable',
                Rule::in([true, false, 1, 0, 'true', 'false']),
            ],
        ];

        if (!$this->user()?->isAdmin) {
            unset($rules['password']);
            unset($rules['password_confirmation']);
        }
        return  $rules;
    }
}
