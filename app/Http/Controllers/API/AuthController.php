<?php

namespace App\Http\Controllers\Api;

use App\Http\Requests\Auth\{LoginRequest, RegisterRequest, ForgotPasswordRequest, ResetPasswordRequest, UpdateProfileRequest, VerifyOtpRequest};
use App\Repositories\Contracts\AuthRepositoryInterface;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Resources\UserResource;
use App\Exceptions\CredentialsDoNotMatchException;
use App\Http\Controllers\Controller;


class AuthController extends Controller
{
    public function __construct(protected AuthRepositoryInterface $repo) {}

    public function register(RegisterRequest $request): JsonResponse
    {
        try {
            $user = $this->repo->register($request->validated());
            return successResponse(__('auth.registered'), ['user' => new UserResource($user)], 201);
        } catch (\Exception $e) {
            return errorResponse(__('auth.registration_failed'), 500);
        }
    }

    public function login(LoginRequest $request): JsonResponse
    {
        try {
            $result = $this->repo->login($request->validated());
            $user = $result['user'];
            return successResponse(__('auth.logged_in_successfully'), [
                'user' => new UserResource($user),
                'token' => $result['token'],
            ]);
        } catch (CredentialsDoNotMatchException $e) {
            return errorResponse($e->getMessage(), 422);
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('auth.login_failed'), 500);
        }
    }

    public function logout(Request $request): JsonResponse
    {
        try {

            $this->repo->logout($request);
            return successResponse(__('auth.logged_out_successfully'));
        } catch (\Exception $e) {
            return errorResponse(__('auth.logout_failed'), 500);
        }
    }

    public function user(Request $request): JsonResponse
    {
        try {
            $user = $this->repo->user($request);
            return successResponse(__('auth.user_retrieved'), [
                'user' => new UserResource($user),
                'token' => $request->bearerToken(),
            ]);
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('auth.user_retrieval_failed'), 500);
        }
    }

    public function sendResetLinkEmail(ForgotPasswordRequest $request): JsonResponse
    {
        try {
            $this->repo->sendResetLinkEmail($request->validated());
            return successResponse(__('auth.password_reset_code_sent'));
        } catch (\Exception $e) {
            return errorResponse(__('auth.password_reset_failed'), 500);
        }
    }

    public function verifyResetLinkEmail(ForgotPasswordRequest $request): JsonResponse
    {
        try {
            $this->repo->sendResetLinkEmail($request->validated());
            return successResponse(__('auth.password_reset_code_sent'));
        } catch (\Exception $e) {
            return errorResponse(__('auth.password_reset_failed'), 500);
        }
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        try {
            $this->repo->resetPassword($request->validated());
            return successResponse(__('auth.password_reset_successful'));
        } catch (\Exception $e) {
            return errorResponse(__('auth.password_reset_failed'), 500);
        }
    }

    public function profile(Request $request): JsonResponse
    {
        try {
            $user = $this->repo->user($request);
            return successResponse(__('auth.profile_retrieved'), [
                'user' => new UserResource($user),
                'token' => $request->bearerToken(),
            ]);
        } catch (\Exception $e) {
            return errorResponse(__('auth.profile_retrieval_failed'), 500);
        }
    }

    public function updateProfile(UpdateProfileRequest $request): JsonResponse
    {
        try {

            $data = collect($request->validated())->except([
                'old_password'
            ])->toArray();

            $data['id'] = $request->user()->getKey();
            $user = $this->repo->updateProfile($data);
            return successResponse(__('auth.profile_updated'), ['user' => new UserResource($user)]);
        } catch (\Exception $e) {
            return errorResponse(__('auth.profile_update_failed'), 500);
        }
    }

    public function verifyOtp(VerifyOtpRequest $request): JsonResponse
    {
        try {
            $this->repo->verifyOtp($request->validated());
            return successResponse(__('auth.otp_verified_successfully'));
        } catch (\Exception $e) {
            return errorResponse(__('auth.otp_verification_failed'), 400);
        }
    }
}
