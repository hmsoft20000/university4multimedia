<?php

namespace App\Http\Requests\Auth;

use App\Http\Requests\MyRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class UpdateProfileRequest extends MyRequest
{
    public function authorize()
    {
        return true;
    }

    public function rules()
    {
        $userId = Auth::user()->id;
        $name_validation_rule = 'regex:/^[\p{L}\s\-]+$/u';

        return [
            'first_name' => ['string', 'max:255', $name_validation_rule],
            'last_name' =>  ['string', 'max:255', $name_validation_rule],
            'address' => ['string'],
            'email' => ['email', 'max:255', Rule::unique('users', 'email')->ignore($userId, 'id')],
            'mobile' => [
                Rule::unique('users', 'mobile')->ignore($userId, 'id'),
                'phone:INTERNATIONAL'
            ],
            'image' => 'nullable|image|mimes:jpeg,png,jpg|max:2048',
            'password' => [],
            'current_password' => [
                'required_with:password',
                function ($attribute, $value, $fail) {
                    if (!Hash::check($value, Auth::user()->password)) {
                        $fail(__('validation.current_password'));
                    }
                }
            ],
            'password_confirmation' => ['same:password'],
            'image' => ['nullable', 'image', 'file'],
            'delete_image' => [
                'nullable',
                Rule::in([true, false, 1, 0, 'true', 'false']),
            ],
        ];
    }

    public function messages()
    {
        return trans('auth.update_profile.messages');
    }

    public function attributes()
    {
        return trans('auth.update_profile.attributes');
    }
}
