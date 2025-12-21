<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Requests\Auth\{LoginRequest, ForgotPasswordRequest, ResetPasswordRequest, UpdateProfileRequest, VerifyOtpRequest};
use App\Repositories\Contracts\AuthRepositoryInterface;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Exceptions\CredentialsDoNotMatchException;
use App\Models\User;
use App\Traits\NotificationTrait;
use Illuminate\Support\Facades\Auth;


class AuthController extends Controller
{
    use NotificationTrait;
    protected AuthRepositoryInterface $authRepository;

    public function __construct(AuthRepositoryInterface $authRepository)
    {
        $this->authRepository = $authRepository;
    }

    public function login(LoginRequest $request): JsonResponse
    {
        try {

            // $isSpa = \Laravel\Sanctum\Sanctum::hasValidSession($request)
            //     || $request->hasCookie('XSRF-TOKEN')
            //     || ! $request->header('X-Client-Application');

            //  فحص هل الطلب يحتوي على جلسة مفعلة؟
            // هذا الشرط سيكون true فقط إذا مر الطلب عبر الميدليوير الخاص بالـ SPA
            // وسيكون false إذا كان الطلب من الموبايل (Stateless)
            $isSpa = request()->hasSession();

            $result = $this->authRepository->login($request->validated(), $isSpa);

            // Check if 2FA is required
            if (isset($result['requires_2fa']) && $result['requires_2fa']) {
                return successResponse(
                    message: $result['message'],
                    data: [
                        'requires_2fa' => true,
                        'type' => $result['type'],
                        // We return ID so frontend can pass it to /verify. 
                        // In strict security, use a temp token, but ID is acceptable for this scope.
                        'user_id' => $result['user_id']
                    ]
                );
            }

            $resultTokenObject = $result['token'];
            $resultToken = $resultTokenObject['token'];
            $resultTokenType = $resultTokenObject['token_type'];

            switch ($resultTokenType) {
                case 'Bearer':
                    $resultToken = $resultToken->plainTextToken;
                    break;
            }

            // Normal Login
            $user = $result['user'];
            return successResponse(__('auth.logged_in_successfully'), [
                'user' => new UserResource($user),
                'token' => [
                    'access_token' => $resultToken,
                    'token_type' => $resultTokenType,
                ],
            ]);
        } catch (CredentialsDoNotMatchException $e) {
            return errorResponse($e->getMessage(), 422);
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('auth.login_failed'), 500);
        }
    }

    public function verifyTwoFactorLogin(Request $request): JsonResponse
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
            'code' => 'required|string',
        ]);

        try {

            $isSpa = request()->hasSession();

            // Note: Add verifyTwoFactor to AuthRepositoryInterface first!
            $result = $this->authRepository->verifyTwoFactor($request->all(), $isSpa);

            // return successResponse(__('auth.logged_in_successfully'), [
            //     'user' => new UserResource($result['user']),
            //     'token' => [
            //         'access_token' => $result['token'],
            //         'token_type' => 'Bearer',
            //     ],
            // ]);
            $resultTokenObject = $result['token'];
            $resultToken = $resultTokenObject['token'];
            $resultTokenType = $resultTokenObject['token_type'];

            switch ($resultTokenType) {
                case 'Bearer':
                    $resultToken = $resultToken->plainTextToken;
                    break;
            }

            // Normal Login
            $user = $result['user'];
            return successResponse(__('auth.logged_in_successfully'), [
                'user' => new UserResource($user),
                'token' => [
                    'access_token' => $resultToken,
                    'token_type' => $resultTokenType,
                ],
            ]);
        } catch (CredentialsDoNotMatchException $e) {
            return errorResponse($e->getMessage(), 422);
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('auth.login_failed'), 500);
        }
    }


    public function loginWithFirebase(Request $request): JsonResponse
    {
        $request->validate(['idToken' => 'required|string']);

        try {
            $result = $this->authRepository->loginWithFirebase($request->input('idToken'));

            return successResponse(__('auth.logged_in_successfully'), [
                'user' => new UserResource($result['user']),
                'token' => [
                    'access_token' => $result['token'],
                    'token_type' => 'Bearer',
                ],
            ]);
        } catch (\Exception $e) {
            return errorResponse($e->getMessage(), 401);
        }
    }


    /**
     * Subscribe the authenticated user's device to a Firebase topic.
     *
     * @param Request $request
     * @return JsonResponse
     */
    public function subscribeToTopic(Request $request): JsonResponse
    {
        $request->validate([
            'topic_name' => 'required|string',
        ]);
        try {
            $this->subscribeToTopicHandler($request->input('topic_name'), Auth::user()->fcm_token);
            return successResponse(__('notifications.subscription_successful'));
        } catch (\Exception $e) {
            return errorResponse(__('notifications.subscription_failed'), 500);
        }
    }


    public function saveFcmToken(Request $request)
    {

        $request->validate([
            'fcm_token' => 'required|string',
        ]);

        /** @var User $user */
        $user = Auth::user();
        $user->fcm_token = $request->input('fcm_token');
        $user->save();

        return response()->json(['message' => 'FCM token saved successfully.']);
    }

    public function logout(Request $request): JsonResponse
    {
        try {
            $isSpa = request()->hasSession();
            $this->authRepository->logout($request, $isSpa);
            return successResponse(__('auth.logged_out_successfully'));
        } catch (\Exception $e) {
            return errorResponse(__('auth.logout_failed'), 500);
        }
    }

    public function user(Request $request): JsonResponse
    {
        try {
            $user = $this->authRepository->user($request);

            $token = $request->bearerToken();
            $isSpa = request()->hasSession();
            $tokenType = null;

            if ($isSpa) {
                $token = $request->cookie('XSRF-TOKEN');
                $tokenType = 'Cookie';
            } else {
                $tokenType = 'Bearer';
            }

            return successResponse(__('auth.user_retrieved'), [
                'user' => new UserResource($user),
                'token' => [
                    'access_token' => $token,
                    'token_type' => $tokenType,
                ],
            ]);
        } catch (\Exception $e) {
            return errorResponse(__('auth.user_retrieval_failed'), 500);
        }
    }

    public function sendResetLinkEmail(ForgotPasswordRequest $request): JsonResponse
    {
        try {
            $this->authRepository->sendResetLinkEmail($request->validated());
            return successResponse(__('auth.password_reset_code_sent'));
        } catch (\Exception $e) {
            throw $e;
            return errorResponse(__('auth.password_reset_failed'), 500);
        }
    }

    public function verifyResetLinkEmail(ForgotPasswordRequest $request): JsonResponse
    {
        try {
            $this->authRepository->sendResetLinkEmail($request->validated());
            return successResponse(__('auth.password_reset_code_sent'));
        } catch (\Exception $e) {
            return errorResponse(__('auth.password_reset_failed'), 500);
        }
    }

    public function resetPassword(ResetPasswordRequest $request): JsonResponse
    {
        try {
            $this->authRepository->resetPassword($request->validated());
            return successResponse(__('auth.password_reset_successful'));
        } catch (\Exception $e) {
            return errorResponse(__('auth.password_reset_failed'), 500);
        }
    }

    public function profile(Request $request): JsonResponse
    {
        try {
            $user = $this->authRepository->user($request);
            return successResponse(__('auth.profile_retrieved'), [
                'user' => new UserResource($user),
                'token' => [
                    'access_token' => $request->bearerToken(),
                    'token_type' => 'Bearer',
                ],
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
            $user = $this->authRepository->updateProfile($data);
            return successResponse(__('auth.profile_updated'), ['user' => new UserResource($user)]);
        } catch (\Exception $e) {
            return errorResponse(__('auth.profile_update_failed'), 500);
        }
    }

    public function verifyOtp(VerifyOtpRequest $request): JsonResponse
    {
        try {
            $this->authRepository->verifyOtp($request->validated());
            return successResponse(__('auth.otp_verified_successfully'));
        } catch (\Exception $e) {
            return errorResponse(__('auth.otp_verification_failed'), 400);
        }
    }
}
