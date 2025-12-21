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
            'otp' => ['required'],
            'login_identifier' => 'required',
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
            $loginIdentifier = $this->input('login_identifier');
            $otp = $this->input('otp');

            try {
                $this->passwordResetService->validateOtp($loginIdentifier, $otp);
            } catch (\Exception $e) {
                $validator->errors()->add('otp', $e->getMessage());
            }
        });
    }

    public function messages()
    {

        return trans('auth.verify_otp.messages');
    }

    public function attributes()
    {
        return trans('auth.verify_otp.attributes');
    }
}
