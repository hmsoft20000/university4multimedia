<?php

namespace App\Repositories\Eloquent;

use App\Exceptions\CredentialsDoNotMatchException;
use App\Models\User;
use App\Repositories\Contracts\AuthRepositoryInterface;
use App\Services\Auth\TwoFactorService;
use App\Services\PasswordResetService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use App\Traits\FileManagerTrait;
use App\Traits\NotificationTrait;
use Exception;
use Kreait\Firebase\Auth as FirebaseAuth;
use Kreait\Firebase\Factory;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Auth;

class AuthRepository implements AuthRepositoryInterface
{
    protected PasswordResetService $passwordResetService;
    protected TwoFactorService $twoFactorService;
    protected FirebaseAuth $firebaseAuth;

    use FileManagerTrait;
    use NotificationTrait;

    public function __construct(
        PasswordResetService $passwordResetService,
        TwoFactorService $twoFactorService // Inject
    ) {
        $this->passwordResetService = $passwordResetService;
        $this->twoFactorService = $twoFactorService;
        try {
            // $this->passwordResetService = new PasswordResetService();
            $firebase = (new Factory())->withServiceAccount(config('firebase.projects.app.credentials'));
            $this->firebaseAuth = $firebase->createAuth();
        } catch (\Throwable $th) {
        }
    }

    public function register(array $data)
    {
        $data['password'] = Hash::make($data['password']);
        $user = User::create($data);

        return $user;
    }

    public function loginWithFirebase(string $idToken)
    {
        try {
            // Verify the Firebase ID Token
            $verifiedIdToken = $this->firebaseAuth->verifyIdToken($idToken);

            $uid = $verifiedIdToken->claims()->get('sub');
            $firebaseUser = $this->firebaseAuth->getUser($uid);

            // Find the user in your database by email
            $user = User::where('email', $firebaseUser->email)->first();

            // If the user doesn't exist, you can create a new one.
            if (!$user) {

                $user = User::create([
                    'name' => $firebaseUser->displayName ?? $firebaseUser->email,
                    'email' => $firebaseUser->email,
                    'password' => Hash::make(Str::random(16)), // Create a random password since Firebase handles it
                ]);
            }

            // Create and return a Sanctum token for this user
            $token = $user->createToken('api-token')->plainTextToken;

            return [
                'user'  => $user,
                'token' => $token
            ];
        } catch (Exception $e) {
            throw new \Exception('Invalid Firebase ID token.');
        } catch (\Exception $e) {
            throw $e;
        }
    }


    public function subscribeToTopic($user, string $topicName)
    {
        if ($user->fcm_token) {
            $this->subscribeToTopicHandler($topicName, $user->fcm_token);
        } else {
            throw new \Illuminate\Http\Exceptions\HttpResponseException(
                errorResponse(
                    message: __('notifications.no_fcm_token_found'),
                    state: 400
                )
            );
        }
    }


    public function login(array $data, bool $shouldLoginSession = false)
    {
        $loginIdentifier = $data['login_identifier'];

        // Determine login field type
        if (filter_var($loginIdentifier, FILTER_VALIDATE_EMAIL)) {
            $field = 'email';
        } else {
            $field = 'mobile';
        }

        // Fetch the user
        $user = User::where($field, $loginIdentifier)->first();

        $applicationType = request()->header('X-Application');

        try {

            // Check if user exists
            if (! $user) {
                throw new CredentialsDoNotMatchException(__('auth.credentials_do_not_match'));
            }

            if (!$user->isAdmin && $applicationType == "admin") {
                throw new CredentialsDoNotMatchException(__('auth.credentials_do_not_match'));
            }

            // Check if password matches
            if (! Hash::check($data['password'], $user->password)) {
                throw new CredentialsDoNotMatchException(__('auth.credentials_do_not_match'));
            }


            // Check if account is active
            if ($user->is_active != true) {
                throw new CredentialsDoNotMatchException(__('auth.account_not_active'));
            }

            // --- 2FA INTERCEPTION START ---
            if ($user->two_fa_enabled) {
                $response = $this->twoFactorService->handleLoginAttempt($user);

                // Return specific structure to Controller
                return [
                    'requires_2fa' => true,
                    'user_id' => $user->id, // Frontend needs this for the verify step
                    'type' => $response['type'],
                    'message' => $response['message']
                ];
            }
        } catch (\Exception $e) {
            throw $e;
        }

        // --- 2FA INTERCEPTION END ---

        // Create Sanctum token

        $token = [
            'token' => null,
            'token_type' => null
        ];

        if ($shouldLoginSession) {
            Auth::guard('web')->login($user);
            $token['token_type'] = 'Cookie';
            $token['token'] = request()->cookie('XSRF-TOKEN');
        } else {
            $token['token'] = $user->createToken('api-token');
            $token['token_type'] = 'Bearer';
        }

        return [
            'user'  => $user,
            'token' => $token
        ];
    }


    /**
     * New Method for 2FA Verification
     */
    public function verifyTwoFactor(array $data, bool $shouldLoginSession = false)
    {
        $user = User::find($data['user_id']); // Ideally use ID, or find by email again

        if (!$user) {
            throw new CredentialsDoNotMatchException(__('auth.credentials_do_not_match'));
        }

        $isValid = $this->twoFactorService->verifyLoginCode($user, $data['code']);

        if (!$isValid) {
            throw new CredentialsDoNotMatchException(__('auth.invalid_otp_code'));
        }

        if ($shouldLoginSession) {
            Auth::guard('web')->login($user);
            $token['token_type'] = 'Cookie';
            $token['token'] = request()->cookie('XSRF-TOKEN');
        } else {
            $token['token'] = $user->createToken('api-token');
            $token['token_type'] = 'Bearer';
        }
        // If valid, issue token
        // $token = $user->createToken('api-token')->plainTextToken;

        return [
            'user' => $user,
            'token' => $token
        ];
    }

    public function logout(Request $request, bool $isSpa = false)
    {
        if ($isSpa) {
            Auth::guard('web')->logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        } else {
            $request->user()->tokens()->delete();
        }

        return true;
    }

    public function user(Request $request)
    {
        return $request->user();
    }

    public function sendResetLinkEmail(array $data)
    {
        $loginIdentifier = $data['login_identifier'];

        // Determine login field type
        if (filter_var($loginIdentifier, FILTER_VALIDATE_EMAIL)) {
            $field = 'email';
        } else {
            $field = 'mobile';
        }

        // Check if user exists in database before sending OTP
        $user = User::where($field, $loginIdentifier)->first();

        if (!$user) {
            throw new CredentialsDoNotMatchException(__('auth.credentials_do_not_match'));
        }

        $ip = request()->ip();

        $this->passwordResetService->sendOtp($loginIdentifier, $ip);

        return true;
    }

    public function resetpassword(array $data)
    {
        $loginIdentifier = $data['login_identifier'];
        $otp = $data['otp'];
        $newpassword = $data['password'];

        $this->passwordResetService->validateOtp($loginIdentifier, $otp);
        $this->passwordResetService->resetpassword($loginIdentifier, $newpassword);

        return true;
    }

    public function updateProfile(array $data)
    {
        $model = User::find($data['id'] ?? null);

        if (!$model) {
            throw new \Exception(__('auth.profile_update_failed'));
        }
        $hasOldImage = !is_null($model->image);
        if (isset($data['image'])) {
            // new or update
            $fileName = $this->proceedImage(file: $data['image'], oldFileName: $model->image);
            $data['image'] = $fileName;
        } else if ($hasOldImage == true && array_key_exists('delete_image', $data) && $data['delete_image'] == true) {
            // delete image.
            $this->proceedImageDelete($model->image);
            $data['image'] = null;
        }


        if (array_key_exists('password', $data)) {
            $data['password'] = Hash::make($data['password']);
        }
        $model->fill($data);
        $model->save();
        return $model;
    }

    public function verifyOtp(array $data)
    {
        $loginIdentifier = $data['login_identifier'];
        $otp = $data['otp'];

        $this->passwordResetService->validateOtp($loginIdentifier, $otp);

        return true;
    }


    /**
     * Uploads or updates a user's avatar.
     *
     * @param \Illuminate\Http\UploadedFile $file The new image file.
     * @param \App\Models\User $user The user model.
     * @return string The new filename.
     */
    public function updateUserAvatar($file, User $user): string
    {
        $folderPath = USERS_IMAGE_NAME;

        // Delete the old image if it exists
        if ($user->image) {
            $this->deleteFile(filePath: $folderPath . '/' . $user->image, disk: 'public');
        }

        // Upload the new image
        $newFileName = $this->upload(dir: $folderPath . '/', file: $file, disk: 'public');

        // Update ONLY the image field in the database
        $user->image = $newFileName;
        $user->save();

        return $newFileName;
    }


    /**
     * Deletes a user's avatar.
     *
     * @param \App\Models\User $user The user model.
     * @return void
     */
    public function deleteUserAvatar(User $user): void
    {
        if (!$user->image) {
            return; // Nothing to delete
        }

        $folderPath = USERS_IMAGE_NAME;

        // Delete the file from storage
        $this->deleteFile(filePath: $folderPath . '/' . $user->image, disk: 'public');

        // Update ONLY the image field in the database to null
        $user->image = null;
        $user->save();
    }

    public function proceedImage($file, string|null $oldFileName = null): bool|string
    {
        $folderPath = USERS_IMAGE_NAME;
        if ($oldFileName) {
            $image =  $this->updateFile(dir: $folderPath . '/', oldFile: $oldFileName, file: $file, disk: 'public');
        } else {
            $image =  $this->upload(dir: $folderPath . '/', file: $file, disk: 'public');
        }
        return $image;
    }

    public function proceedImageDelete($file, string|null $oldFileName = null)
    {
        $folderPath = USERS_IMAGE_NAME;
        return  $this->deleteFile(filePath: $folderPath . '/' . $oldFileName, disk: 'public');
    }
}
