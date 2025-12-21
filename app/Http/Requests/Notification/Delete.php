<?php

namespace App\Http\Requests\Notification;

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
        return Auth::user()->isAdmin;
    }

    public function prepareForValidation()
    {
        $this->merge([
            'id' =>  $this->route()?->originalParameter('notification'),
        ]);
    }

    public function messages()
    {
        return trans('notifications.validation.delete.messages');
    }

    public function attributes()
    {
        return trans('notifications.validation.delete.attributes');
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules()
    {
        return [
            'id' => [Rule::exists('notifications', 'id')],
        ];
    }
}
