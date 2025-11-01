<?php

namespace App\Http\Requests\Auth;

use App\Http\Requests\MyRequest;

class RegisterRequest extends MyRequest
{
    /**
     * Determine if the user is authorized to make this request.
     *
     * @return bool
     */
    public function authorize()
    {
        return true;
    }

    public function messages()
    {
        return trans('cms::auth.validation.register.messages');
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
            'first_name' => ['required', 'string', 'max:255', $name_validation_rule],
            'last_name' => ['required', 'string', 'max:255', $name_validation_rule],
            // 'first_name' => ['required', 'string', 'max:255'],
            // 'last_name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'mobile' => ['required', 'string', 'unique:users,mobile'], // Validate uniqueness on the full number
            'password' => [
                'required',
                'uncompromised',
                // 'min:8',
                // 'regex:/[a-z]/',      // يجب أن تحتوي على حروف صغيرة على الأقل
                // 'regex:/[A-Z]/',      // يجب أن تحتوي على حروف كبيرة على الأقل
                // 'regex:/[0-9]/',      // يجب أن تحتوي على أرقام على الأقل
                // 'regex:/[@$!%*?&]/',  // يجب أن تحتوي على رمز واحد على الأقل
            ],
            //'password' => ['required', 'min:8'], // Example: Password::defaults()
            // 'password' => [
            //     'required',
            //     Password::min(8) // يجب ألا تقل عن 8 أحرف
            //         ->letters()     // يجب أن تحتوي على حروف
            //         ->mixedCase()   // يجب أن تحتوي على حروف كبيرة وصغيرة (Uppercase & Lowercase)
            //         ->numbers()     // يجب أن تحتوي على أرقام
            //         ->symbols()     // يجب أن تحتوي على رموز (مثل @, $, !, %, *, ?, &)
            //         ->uncompromised(), // (مهم جداً) يتأكد أن كلمة المرور لم تظهر في تسريبات بيانات سابقة
            // ],
            'password_confirmation' => ['required', 'same:password'], // Example: Password::defaults()
            'agreeTerms' => ['accepted'],

        ];
        return  $rules;
    }

    public function attributes()
    {
        return trans('cms::auth.validation.register.attributes');
    }
}
