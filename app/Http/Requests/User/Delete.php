<?php

namespace App\Http\Requests\User;

use App\Enums\UserTypeEnum;
use App\Http\Requests\MyRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class Delete extends MyRequest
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
    }

    public function messages()
    {
        $list = trans('users.validation.delete.messages');
        return is_array($list) ? $list : [];
    }

    public function attributes()
    {
        $list = trans('users.validation.delete.attributes');
        return is_array($list) ? $list : [];
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules()
    {
        return [
            'id' => [Rule::exists('users', 'id')],
        ];
    }
}
