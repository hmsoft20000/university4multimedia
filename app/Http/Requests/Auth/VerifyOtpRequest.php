<?php

namespace App\Http\Requests\Auth;

use App\Http\Requests\MyRequest;
use App\Services\PasswordResetService;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Validation\ValidationException;

class VerifyOtpRequest extends MyRequest
{
    protected PasswordResetService $passwordResetService;

    public function __construct()
    {
        parent::__construct();
        $this->passwordResetService = new PasswordResetService();
    }

    public function rules()
    {
        return [
            'otp' => ['required', 'string'],
            'login_identifier' => 'required|email|exists:users,email',
        ];
    }

    protected function failedValidation(Validator $validator)
    {
        throw (new ValidationException($validator))
            ->errorBag($this->errorBag)
            ->redirectTo($this->getRedirectUrl());
    }

    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $email = $this->input('Identity');
            $otp = $this->input('Otp');

            try {
                $this->passwordResetService->validateOtp($email, $otp);
            } catch (\Exception $e) {
                $validator->errors()->add('Otp', $e->getMessage());
            }
        });
    }

    public function messages()
    {

        return trans('cms::auth.validation.verify_otp.messages');
    }

    public function attributes()
    {
        return trans('cms::auth.validation.verify_otp.attributes');
    }
}
